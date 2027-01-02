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
export async function shrinkReceipt(buffer, declaredMime = '') {
  let sharp;
  try {
    sharp = (await import('sharp')).default;
  } catch (e) {
    console.error('[image] sharp unavailable', e && e.message);
    const err = new Error(IMAGE_ERRORS.compressor);
    err.statusCode = 503;
    throw err;
  }

  const OPTS = { failOn: 'none', limitInputPixels: 40_000_000 };
  let meta = null;
  try {
    meta = await sharp(buffer, OPTS).metadata();
  } catch (e) {
    meta = null;
  }

  let makePipeline = null;
  let sourceFormat = meta && meta.format ? meta.format : null;
  const looksHeic = sniffImage(buffer) === 'image/heic'
    || /hei/i.test(String(declaredMime || ''))
    || /^hei/i.test(String(sourceFormat || ''));

  if (!looksHeic && meta && meta.width && meta.height && meta.format) {
    makePipeline = (w, quality) => sharp(buffer, OPTS)
      .rotate().resize({ width: w, withoutEnlargement: true }).jpeg({ quality, mozjpeg: true });
  } else {
    // HEIC/HEIF: the sharp build on the server has no HEVC decoder, so decode it in WASM first
    if (!looksHeic) throw new Error(IMAGE_ERRORS.notImage);
    let raw = null;
    try {
      const mod = await import('heic-decode');
      const decode = mod.default || mod;
      raw = await decode({ buffer });
    } catch (e) {
      console.error('[image] heic decode failed', e && e.message);
    }
    if (!raw || !raw.width || !raw.height || !raw.data) throw new Error(IMAGE_ERRORS.notImage);
    sourceFormat = 'heic';
    const { width, height, data } = raw;
    makePipeline = (w, quality) => {
      const target = Math.min(w, width);
      return sharp(Buffer.from(data), { raw: { width, height, channels: 4 }, limitInputPixels: 40_000_000 })
        .resize({ width: target, withoutEnlargement: true }).jpeg({ quality, mozjpeg: true });
    };
    meta = { width, height };
  }

  const width = Math.min(MAX_WIDTH, meta.width);
  let quality = 82;
  let out;
  try {
    out = await makePipeline(width, quality).toBuffer();
    while (out.length > TARGET_BYTES && quality > 35) {
      quality -= 10;
      out = await makePipeline(width, quality).toBuffer();
    }
  } catch (e) {
    console.error('[image] shrink failed', e && e.message);
    throw new Error(IMAGE_ERRORS.broken);
  }
  return { buffer: out, mime: 'image/jpeg', width, quality, bytes: out.length, sourceFormat };
}
