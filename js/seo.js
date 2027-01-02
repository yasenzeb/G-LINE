/* seo — canonical, social meta and JSON-LD built from one domain constant.
   Google renders JS, and keeping it here means the domain changes in one file. */
(function () {
  const SITE = window.GLINE_SITE || { domain: 'https://g-line-eta.vercel.app', brand: 'G-LINE', indexing: false };
  const domain = String(SITE.domain || '').replace(/\/+$/, '');
  const BRAND = SITE.brand || 'G-LINE';

  function head() { return document.head; }

  function setTag(selector, attrs) {
    let el = head().querySelector(selector);
    if (!el) {
      el = document.createElement(attrs.property ? 'meta' : (attrs.rel ? 'link' : 'meta'));
      head().appendChild(el);
    }
    Object.keys(attrs).forEach(k => el.setAttribute(k, attrs[k]));
    return el;
  }

  function setMeta(o) {
    if (o.title) document.title = o.title;
    if (o.description) setTag('meta[name="description"]', { name: 'description', content: o.description });
    if (o.canonical) setTag('link[rel="canonical"]', { rel: 'canonical', href: o.canonical });
    if (o.type) setTag('meta[property="og:type"]', { property: 'og:type', content: o.type });
    if (o.title) {
      setTag('meta[property="og:title"]', { property: 'og:title', content: o.title });
      setTag('meta[name="twitter:title"]', { name: 'twitter:title', content: o.title });
    }
    if (o.description) {
      setTag('meta[property="og:description"]', { property: 'og:description', content: o.description });
      setTag('meta[name="twitter:description"]', { name: 'twitter:description', content: o.description });
    }
    if (o.image) {
      setTag('meta[property="og:image"]', { property: 'og:image', content: o.image });
      setTag('meta[name="twitter:image"]', { name: 'twitter:image', content: o.image });
    }
    setTag('meta[property="og:url"]', { property: 'og:url', content: o.canonical || (domain + location.pathname) });
    setTag('meta[property="og:site_name"]', { property: 'og:site_name', content: BRAND });
    setTag('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' });
  }

  function jsonld(id, data) {
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement('script');
      el.type = 'application/ld+json';
      el.id = id;
      head().appendChild(el);
    }
    el.textContent = JSON.stringify(data);
    return data;
  }

  function organization() {
    return jsonld('ld-org', {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: BRAND,
      url: domain + '/',
      logo: domain + '/icon-512.png',
      image: domain + '/hero-og-2.jpg',
      sameAs: [
        'https://www.instagram.com/g_line1110/',
        'https://www.tiktok.com/@g_line1110'
      ],
      contactPoint: [{
        '@type': 'ContactPoint',
        contactType: 'customer support',
        telephone: '+201022106043',
        areaServed: 'EG',
        availableLanguage: ['ar']
      }]
    });
  }

  function website() {
    return jsonld('ld-site', {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: BRAND,
      url: domain + '/',
      inLanguage: 'ar-EG'
    });
  }

  function breadcrumbs(items) {
    return jsonld('ld-crumbs', {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: items.map((it, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: it.name,
        item: it.url ? (it.url.startsWith('http') ? it.url : domain + '/' + it.url.replace(/^\/+/, '')) : undefined,
      })),
    });
  }

  /** Product + Offer for one colour. availability follows the real stock badge. */
  function product(o) {
    const price = Number(o.price || SITE.price || 700);
    const inStock = !/خلص|نفد|غير متاح/.test(String(o.stock || ''));
    return jsonld('ld-product', {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: `شنطة ${BRAND} — ${o.name}`,
      alternateName: o.nameEn || undefined,
      sku: String(o.sku || o.id),
      image: [o.image, o.imageAlt].filter(Boolean),
      description: o.description,
      brand: { '@type': 'Brand', name: BRAND },
      color: o.color || undefined,
      material: o.material || 'جلد صناعي',
      offers: {
        '@type': 'Offer',
        url: o.url,
        priceCurrency: 'EGP',
        price: String(price),
        availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        itemCondition: 'https://schema.org/NewCondition',
        seller: { '@type': 'Organization', name: BRAND },
        hasMerchantReturnPolicy: {
          '@type': 'MerchantReturnPolicy',
          applicableCountry: 'EG',
          returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted'
        },
        shippingDetails: {
          '@type': 'OfferShippingDetails',
          shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'EG' },
          shippingRate: { '@type': 'MonetaryAmount', value: '80', currency: 'EGP' }
        }
      }
    });
  }

  window.GLINESEO = { domain, brand: BRAND, setMeta, jsonld, organization, website, breadcrumbs, product };

  /* every public page gets the organization + site graph, once */
  document.addEventListener('DOMContentLoaded', function () {
    /* the admin and invoice screens are internal: no graph there */
    const internal = /(^|\/)(admin|invoice|admin-settings)\.html/.test(location.pathname);
    if (internal) return;
    organization();
    website();
    /* breadcrumbs straight from the page's own crumb nav, when it has one */
    const crumbs = document.querySelector('nav.crumbs');
    if (crumbs) {
      const items = [...crumbs.querySelectorAll('a')].map(a => ({ name: a.textContent.trim(), url: a.getAttribute('href') || '' }));
      const last = crumbs.querySelector('strong');
      if (last) items.push({ name: last.textContent.trim(), url: '' });
      if (items.length) breadcrumbs(items);
    }
    const path = location.pathname.replace(/^\/+/, '') || 'index.html';
    const canon = domain + '/' + (path === 'index.html' ? '' : path) + (location.search || '');
    setTag('link[rel="canonical"]', { rel: 'canonical', href: canon });
  });
})();
