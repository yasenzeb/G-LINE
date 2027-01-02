/* One place for the public domain. Loaded by the browser as a script and by
   seo/build.mjs in node, so sitemap/robots and the pages never drift apart.
   When the real domain arrives: change `domain` here, then run `node seo/build.mjs`. */
(function (root, factory) {
  const cfg = factory();
  if (typeof module === 'object' && module.exports) module.exports = cfg;
  else root.GLINE_SITE = cfg;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  return {
    domain: 'https://g-line-eta.vercel.app',
    brand: 'G-LINE',
    indexing: false,
    colors: [
      { id: 'merlot', name: 'برغندي', en: 'Merlot' },
      { id: 'yellow', name: 'أصفر', en: 'Yellow' },
      { id: 'olive', name: 'زيتي', en: 'Olive' },
      { id: 'chocolate', name: 'شوكولاتة', en: 'Chocolate' },
      { id: 'cream', name: 'بيتش كريمي', en: 'Cream' },
      { id: 'black', name: 'أسود', en: 'Black' },
      { id: 'beige', name: 'بيج', en: 'Beige' }
    ],
    price: 700
  };
});
