// api/_handlers/admin-settings.js — the store's look & copy, edited from the CMS page
import { requireDb } from '../_lib/supabase.js';
import { setCors, fail, cleanText } from '../_lib/http.js';
import { requireAdmin } from '../_lib/auth.js';

const KEY = 'cms';

/* the shipped look: if a field is missing or the row does not exist yet, the
   storefront keeps exactly what it has today */
export const CMS_DEFAULTS = {
  colors: { primary: '#C42D5C', accent: '#D64471', background: '#FBF6F3', text: '#17100F' },
  logo_url: './gl-logo.webp',
  copy: {
    hero_title: 'G-LINE — شنطة واحدة، سبعة أمزجة. سعر موحّد 700 ج.م',
    hero_subtitle: 'سبع ألوان من نفس الموديل. كل لون بيغيّر المزاج، والسعر ثابت.',
    price_label: '700 ج.م مش ألف',
    footer_line: 'شنطة واحدة، سبعة أمزجة، وسعر واحد. بنصنع قطعة تنفع كل يوم وكل لبس.',
  },
};

const HEX_RE = /^#[0-9A-Fa-f]{6}$/;
const COPY_LIMITS = { hero_title: 120, hero_subtitle: 300, price_label: 60, footer_line: 200 };

function cleanColors(input, base) {
  const out = { ...base };
  if (!input || typeof input !== 'object') return out;
  for (const key of Object.keys(out)) {
    const v = input[key];
    if (v === undefined || v === null || v === '') continue;
    const hex = String(v).trim();
    if (!HEX_RE.test(hex)) throw Object.assign(new Error(`اللون ${key} لازم يكون بصيغة #RRGGBB.`), { statusCode: 400 });
    out[key] = hex.toUpperCase();
  }
  return out;
}

function cleanCopy(input, base) {
  const out = { ...base };
  if (!input || typeof input !== 'object') return out;
  for (const key of Object.keys(out)) {
    const v = input[key];
    if (v === undefined) continue;
    const text = cleanText(String(v), COPY_LIMITS[key]);
    if (!text) throw Object.assign(new Error(`النص ${key} مينفعش يكون فاضي.`), { statusCode: 400 });
    out[key] = text;
  }
  return out;
}

function cleanLogo(value, fallback) {
  if (value === undefined) return fallback;
  const url = String(value || '').trim();
  if (!url) return CMS_DEFAULTS.logo_url;
  if (url.startsWith('./') || url.startsWith('/')) return url;
  if (/^https:\/\/[^\s"']+$/i.test(url)) return url;
  throw Object.assign(new Error('رابط اللوجو لازم يبدأ بـ https أو يكون مسار داخلي زي ./gl-logo.webp'), { statusCode: 400 });
}

function lum(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

function contrast(a, b) {
  const la = lum(a);
  const lb = lum(b);
  if (la === null || lb === null) return 21;
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

/* a theme that cannot be read is worse than no theme at all */
function assertReadable(colors) {
  if (contrast(colors.background, colors.text) < 4.5) {
    throw Object.assign(new Error('التباين بين لون الخلفية ولون النص ضعيف (لازم 4.5 على الأقل) — النص هيبقى مش مقروء.'), { statusCode: 400 });
  }
  if (contrast(colors.background, colors.primary) < 3) {
    throw Object.assign(new Error('اللون الأساسي قريب جدًا من لون الخلفية (لازم تباين 3 على الأقل).'), { statusCode: 400 });
  }
}

function shape(row) {
  const value = row && typeof row === 'object' ? row : {};
  return {
    colors: cleanColors(value.colors, CMS_DEFAULTS.colors),
    copy: cleanCopy(value.copy, CMS_DEFAULTS.copy),
    logo_url: cleanLogo(value.logo_url, CMS_DEFAULTS.logo_url),
  };
}

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (!requireAdmin(req)) return fail(res, 401, 'غير مصرح.');
  const db = requireDb();

  try {
    if (req.method === 'GET') {
      const { data, error } = await db.from('gline_settings').select('value').eq('key', KEY).maybeSingle();
      if (error) throw error;
      const value = (data && data.value) || {};
      return res.status(200).json({ success: true, settings: shape(value), has_previous: !!value.previous });
    }

    if (req.method === 'PUT' || req.method === 'POST') {
      const body = req.body || {};
      const { data: existing } = await db.from('gline_settings').select('value').eq('key', KEY).maybeSingle();
      const rawValue = (existing && existing.value) || {};
      const current = shape(rawValue);
      const next = {
        colors: cleanColors(body.colors, current.colors),
        copy: cleanCopy(body.copy, current.copy),
        logo_url: cleanLogo(body.logo_url, current.logo_url),
      };
      assertReadable(next.colors);
      /* keep exactly one previous version so a wrong save is one click away */
      /* shape() only carries the live fields, so the stored history is read raw */
      const storedPrevious = rawValue.previous && typeof rawValue.previous === 'object' ? rawValue.previous : null;
      if (body.restore && !storedPrevious) return fail(res, 400, 'مفيش نسخة سابقة محفوظة.');
      const previous = body.restore ? null : { colors: current.colors, copy: current.copy, logo_url: current.logo_url };
      const value = body.restore
        ? { ...shape(storedPrevious), previous: { colors: current.colors, copy: current.copy, logo_url: current.logo_url } }
        : { ...next, previous };
      const { error } = await db
        .from('gline_settings')
        .upsert([{ key: KEY, value, updated_at: new Date().toISOString() }], { onConflict: 'key' });
      if (error) throw error;
      return res.status(200).json({ success: true, settings: shape(value), has_previous: !!value.previous });
    }

    return fail(res, 405, 'Method not allowed');
  } catch (err) {
    console.error('[admin-settings]', err);
    return fail(res, err.statusCode || 400, err.message || 'حصل خطأ.');
  }
}
