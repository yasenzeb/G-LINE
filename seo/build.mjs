#!/usr/bin/env node
/* seo/build.mjs — regenerate sitemap + robots from site.config.js (one domain).
   Indexing stays OFF while site.config.js says indexing:false (see SEO.md). */
import { writeFileSync, readFileSync, existsSync, mkdirSync, copyFileSync, unlinkSync } from 'node:fs';

/* the config is a browser script, so read its returned object instead of
   importing it (the project is type:module, which would treat it as ESM) */
const src = readFileSync(new URL('../site.config.js', import.meta.url), 'utf8');
const match = src.match(/return\s*(\{[\s\S]*?\});\s*\}\);/);
if (!match) { console.error('site.config.js: could not read the config object'); process.exit(1); }
const cfg = new Function('return ' + match[1])();
const DOMAIN = String(cfg.domain).replace(/\/+$/, '');
const today = new Date().toISOString().slice(0, 10);

const pages = [
  ['', '1.0', 'weekly'],
  ['product.html', '0.9', 'weekly'],
  ['shipping.html', '0.7', 'monthly'],
  ['faq.html', '0.6', 'monthly'],
  ['contact.html', '0.6', 'monthly'],
  ['about.html', '0.6', 'monthly'],
  ['track.html', '0.6', 'monthly'],
  ['terms.html', '0.3', 'yearly'],
  ['privacy.html', '0.3', 'yearly'],
];

const colors = Array.isArray(cfg.colors) ? cfg.colors : [];
const productUrls = colors.map(c => [`product.html?color=${encodeURIComponent(c.id)}`, '0.8', 'weekly']);

const urls = [...pages, ...productUrls]
  .map(([p, prio, freq]) => `  <url><loc>${DOMAIN}/${p}</loc><lastmod>${today}</lastmod><changefreq>${freq}</changefreq><priority>${prio}</priority></url>`)
  .join('\n');

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

if (!existsSync('seo')) mkdirSync('seo');
writeFileSync('seo/sitemap.xml', sitemap);

const robots = cfg.indexing
  ? `User-agent: *\nAllow: /\n\nSitemap: ${DOMAIN}/sitemap.xml\n`
  : `# ── SEO switch: indexing is OFF until the real domain is live ──
# To turn indexing on: set "indexing": true in site.config.js, run
#   node seo/build.mjs
# then remove the X-Robots-Tag header from vercel.json (see SEO.md).
User-agent: *
Disallow: /
`;
writeFileSync('robots.txt', robots);

/* indexing ON also means the sitemap has to be served at the root */
if (cfg.indexing) {
  copyFileSync('seo/sitemap.xml', 'sitemap.xml');
} else if (existsSync('sitemap.xml')) {
  unlinkSync('sitemap.xml');
}

console.log(`domain: ${DOMAIN}`);
console.log(`indexing: ${cfg.indexing ? 'ON' : 'OFF'}`);
console.log(`sitemap: seo/sitemap.xml (${pages.length + productUrls.length} urls)`);
console.log(`robots.txt: ${cfg.indexing ? 'Allow + Sitemap line' : 'Disallow: /'}`);
