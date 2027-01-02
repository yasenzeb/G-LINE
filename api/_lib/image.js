// api/_lib/image.js — receipt uploads: real type sniffing, 3 MB cap, server-side shrink to JPEG
export const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;   // 3 MB, checked on the decoded bytes
export const TARGET_BYTES = 500 * 1024;            // aim under 500 KB after shrinking
export const MAX_WIDTH = 1600;

export const IMAGE_ERRORS = {
  missing: 'ارفعي صورة الإيصال الأول.',
  notImage: 'الملف ده مش صورة. ارفعي صورة الإيصال (JPG أو PNG أو HEIC أو أي صيغة صور) — الفيديوهات والملفات التانية مش مقبولة.',
  tooBig: 'الصورة كبيرة — الحد الأقصى 3 ميجا. صوّري الإيصال تاني بجودة أقل.',
  broken: 'الملف ده مش صورة سليمة. جرّبي صورة تانية.',
  compressor: 'خدمة ضغط الصور مش متاحة دلوقتي. ابعتي الإيصال على واتساب.',
};

/* Image families we accept. The bytes decide, never the file name. */
const ISO_BRANDS = {
  heic: ['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'hevm', 'hevs', 'mif1', 'msf1', 'heif'],
  avif: ['avif', 'avis'],
};

/** What the bytes really are — never the file name or the browser's Content-Type. */
export function sniffImage(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47
      && buffer[4] === 0x0d && buffer[5] === 0x0a && buffer[6] === 0x1a && buffer[7] === 0x0a) return 'image/png';
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  const head = buffer.toString('ascii', 0, 6);
  if (head === 'GIF87a' || head === 'GIF89a') return 'image/gif';
  if (buffer[0] === 0x42 && buffer[1] === 0x4d) return 'image/bmp';
  if ((buffer[0] === 0x49 && buffer[1] === 0x49 && buffer[2] === 0x2a && buffer[3] === 0x00)
      || (buffer[0] === 0x4d && buffer[1] === 0x4d && buffer[2] === 0x00 && buffer[3] === 0x2a)) return 'image/tiff';
  if (buffer.toString('ascii', 4, 8) === 'ftyp') {
    const brand = buffer.toString('ascii', 8, 12).toLowerCase();
    if (ISO_BRANDS.heic.includes(brand)) return 'image/heic';
    if (ISO_BRANDS.avif.includes(brand)) return 'image/avif';
    return null; // mp4 / mov / other containers are not receipts
  }
  return null;
}

/** Decode a data URL into a buffer, with the size limit and the messages the customer sees. */
export function decodeReceipt(dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl.trim()) throw new Error(IMAGE_ERRORS.missing);
  const m = /^data:([a-z0-9.+/-]+);base64,([A-Za-z0-9+/=\s]+)$/i.exec(dataUrl.trim());
  if (!m) throw new Error(IMAGE_ERRORS.notImage);
  const declared = m[1].toLowerCase();
  if (!declared.startsWith('image/')) throw new Error(IMAGE_ERRORS.notImage); // video/, application/pdf, …
  const buffer = Buffer.from(m[2].replace(/\s/g, ''), 'base64');
  if (!buffer.length) throw new Error(IMAGE_ERRORS.notImage);
  if (buffer.length > MAX_UPLOAD_BYTES) throw new Error(IMAGE_ERRORS.tooBig);
  return { buffer, declaredMime: declared, mime: sniffImage(buffer) };
}

/** Shrink to max 1600px wide JPEG around 80% quality, stepping down until it is under the target. */
export async function shrinkReceipt(buffer) {
  let sharp;
  try {
    sharp = (await import('sharp')).default;
  } catch (e) {
    console.error('[image] sharp unavailable', e && e.message);
    const err = new Error(IMAGE_ERRORS.compressor);
    err.statusCode = 503;
    throw err;
  }
  let meta;
  try {
    meta = await sharp(buffer, { failOn: 'error', limitInputPixels: 40_000_000 }).metadata();
  } catch (e) {
    throw new Error(IMAGE_ERRORS.notImage);
  }
  // anything sharp cannot read as a picture (video, pdf, text) is not a receipt
  if (!meta || !meta.width || !meta.height || !meta.format) throw new Error(IMAGE_ERRORS.notImage);
  const width = Math.min(MAX_WIDTH, meta.width);
  let quality = 82;
  let out = await sharp(buffer, { limitInputPixels: 40_000_000 })
    .rotate().resize({ width, withoutEnlargement: true }).jpeg({ quality, mozjpeg: true }).toBuffer();
  while (out.length > TARGET_BYTES && quality > 35) {
    quality -= 10;
    out = await sharp(buffer, { limitInputPixels: 40_000_000 })
      .rotate().resize({ width, withoutEnlargement: true }).jpeg({ quality, mozjpeg: true }).toBuffer();
  }
  return { buffer: out, mime: 'image/jpeg', width, quality, bytes: out.length, sourceFormat: meta.format };
}
