# SEO switch (indexing on/off)

The store must not show up in search results while it lives on `g-line-eta.vercel.app`.
Everything that keeps crawlers out sits in **three places**, all reversible in a minute.

## Now: indexing OFF

1. `vercel.json` → the single `headers` block for `/(.*)` contains:
   `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet`
   That header is the real switch: it applies to every response, including HTML pages.
2. `robots.txt` → `User-agent: *` + `Disallow: /`, no `Sitemap:` line.
3. `sitemap.xml` is **not served at all** — it lives in `seo/sitemap.xml`, so `/sitemap.xml` returns 404.
   Nothing links to it and robots.txt does not advertise it.

## When the new domain is live: indexing ON

1. Delete the `X-Robots-Tag` entry from the `headers` block in `vercel.json`.
2. `robots.txt` → replace `Disallow: /` with `Allow: /` and add
   `Sitemap: https://<new-domain>/sitemap.xml`.
2b. Drop the page-level meta tag from every page in one command:
   `grep -rl 'name="robots" content="noindex, nofollow"' *.html | xargs sed -i '/name="robots" content="noindex, nofollow"/d'`
3. Move the sitemap back to the site root: `git mv seo/sitemap.xml sitemap.xml`
4. Replace `https://g-line-eta.vercel.app` with the new domain in:
   - `sitemap.xml` (every `<loc>`)
   - `og:url` / `og:image` meta tags in `index.html`, `product.html`, `about.html`, `faq.html`
   - the `SITE`/canonical constant in `store.js` if present
5. Then do the full SEO pass (titles, descriptions, structured data, Search Console).

`admin.html`, `invoice.html`, `checkout.html`, `cart.html`, `my-orders.html` stay `noindex` for good.

## The one-variable way (current)

`site.config.js` is the single source of truth: `domain`, `brand`, `indexing`, the
colour list and the base price. The browser loads it as a script (`window.GLINE_SITE`),
and `js/seo.js` builds canonical, `og:*`, Twitter meta and the JSON-LD graph
(Organization, WebSite, BreadcrumbList, Product + Offer) from it.

```bash
node seo/build.mjs      # regenerates seo/sitemap.xml + robots.txt from site.config.js
```

* `indexing: false` → `robots.txt` keeps `Disallow: /`, the sitemap stays in
  `seo/sitemap.xml` (not served), and `vercel.json` keeps the `X-Robots-Tag` header.
* `indexing: true` → the script writes `Allow: /` plus the `Sitemap:` line, copies the
  sitemap to the site root, and prints the one manual step left (drop the header in
  `vercel.json`). Page-level `noindex` meta tags are dropped with the command above.

Moving to the new domain is: change `domain` in `site.config.js` → `node seo/build.mjs`
→ remove the header block. Nothing else carries the domain.

`404.html` is the custom not-found page (Vercel serves it automatically); it is
`noindex` and links back to the shop.
