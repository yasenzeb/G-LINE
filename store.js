
/* a marketing label ("الأكثر مبيعاً") is separate from the stock line:
   anything that reads like a stock phrase is ignored here */
function marketingBadge(p) {
  const label = String(p.stock_label || '').trim();
  if (!label) return '';
  if (/^(متوفر|متاح|خلص|نفد|آخر قطعة|غير متوفر)/.test(label)) return '';
  return label;
}

/* the number the customer reads comes from stock_qty itself */
function stockText(p) {
  const q = p.stock_qty;
  if (q === null || q === undefined || q === '') return p.stock_label || 'متوفر';
  const n = Number(q);
  if (!Number.isFinite(n)) return p.stock_label || 'متوفر';
  if (n <= 0) return 'خلص';
  if (n === 1) return 'متوفر — قطعة واحدة';
  if (n === 2) return 'متوفر — قطعتين';
  if (n <= 10) return `متوفر — ${n} قطع`;
  return `متوفر — ${n} قطعة`;
}
/* ============================================================
   G-LINE — shared shell, data, cart, theme, motion
   Vanilla JS. No framework, no build step.
   ============================================================ */

window.GLINE = {
  BRAND: 'G-LINE',
  PRICE: 700,
  CURRENCY: 'ج.م',
  CART_KEY: 'gline_cart_v1',
  ORDERS_KEY: 'gline_orders_v1',
  THEME_KEY: 'gline_theme_v1',
  PHONE_KEY: 'gline_customer_phone',

  /* fill these when the brand gives real channels — empty values hide the card */
  CONTACT: {
    whatsapp: 'g_line111',
    email: '',
    instagram: 'https://www.instagram.com/g_line1110/',
    tiktok: 'https://www.tiktok.com/@g_line1110',
  },

  PAY_INFO: {
    instapay: { label: 'إنستاباي', value: '01022106043', hint: 'حوّلي الإجمالي على عنوان إنستاباي ده وارفعي صورة الإيصال:' },
    vfcash:   { label: 'فودافون كاش', value: '01022106043', hint: 'حوّلي الإجمالي على محفظة فودافون كاش وارفعي صورة الإيصال:' },
  },

  SPECS: [
    { k: 'المقاس', v: '27 × 11 × 7 سم' },
    { k: 'الخامة', v: 'جلد صناعي مستورد مات' },
    { k: 'الجيوب', v: 'جيب رئيسي + داخلي بسحاب' },
    { k: 'الوزن والحزام', v: '340 جم · حزام 29 سم' },
  ],

  GOVERNORATES: [
    { id: 'cairo',        name: 'القاهرة',        fee: 80, eta: '1–2 يوم عمل' },
    { id: 'giza',         name: 'الجيزة',         fee: 80, eta: '1–2 يوم عمل' },
    { id: 'alex',         name: 'الإسكندرية',     fee: 80, eta: '2–3 أيام عمل' },
    { id: 'qalyubia',     name: 'القليوبية',      fee: 80, eta: '2–3 أيام عمل' },
    { id: 'sharqia',      name: 'الشرقية',        fee: 80, eta: '2–3 أيام عمل' },
    { id: 'dakahlia',     name: 'الدقهلية',       fee: 80, eta: '2–3 أيام عمل' },
    { id: 'gharbia',      name: 'الغربية',        fee: 80, eta: '2–3 أيام عمل' },
    { id: 'monufia',      name: 'المنوفية',       fee: 80, eta: '2–3 أيام عمل' },
    { id: 'beheira',      name: 'البحيرة',        fee: 80, eta: '2–3 أيام عمل' },
    { id: 'kafr',         name: 'كفر الشيخ',      fee: 80, eta: '2–3 أيام عمل' },
    { id: 'damietta',     name: 'دمياط',          fee: 80, eta: '2–3 أيام عمل' },
    { id: 'portsaid',     name: 'بورسعيد',        fee: 80, eta: '2–3 أيام عمل' },
    { id: 'ismailia',     name: 'الإسماعيلية',    fee: 80, eta: '2–3 أيام عمل' },
    { id: 'suez',         name: 'السويس',         fee: 80, eta: '2–3 أيام عمل' },
    { id: 'fayoum',       name: 'الفيوم',         fee: 120, eta: '3–5 أيام عمل' },
    { id: 'benisuef',     name: 'بني سويف',       fee: 120, eta: '3–5 أيام عمل' },
    { id: 'minya',        name: 'المنيا',         fee: 120, eta: '3–5 أيام عمل' },
    { id: 'asyut',        name: 'أسيوط',          fee: 120, eta: '3–5 أيام عمل' },
    { id: 'sohag',        name: 'سوهاج',          fee: 120, eta: '3–5 أيام عمل' },
    { id: 'qena',         name: 'قنا',            fee: 120, eta: '3–5 أيام عمل' },
    { id: 'luxor',        name: 'الأقصر',         fee: 120, eta: '3–5 أيام عمل' },
    { id: 'aswan',        name: 'أسوان',          fee: 120, eta: '3–5 أيام عمل' },
    { id: 'redsea',       name: 'البحر الأحمر',   fee: 120, eta: '4–6 أيام عمل' },
    { id: 'matrouh',      name: 'مطروح',          fee: 120, eta: '4–6 أيام عمل' },
    { id: 'northsinai',   name: 'شمال سيناء',     fee: 120, eta: '4–6 أيام عمل' },
    { id: 'southsinai',   name: 'جنوب سيناء',     fee: 120, eta: '4–6 أيام عمل' },
    { id: 'newvalley',    name: 'الوادي الجديد',  fee: 120, eta: '4–6 أيام عمل' },
  ],

  COLORS: [
    { id: 'merlot',    ar: 'برغندي', en: 'Merlot',        hex: '#6B1F2A', pantone: '19-1534 TCX',  stock: 'متوفر — 9 قطع',   desc: 'درجة عميقة وراقية، بتليق على خروجات المساء واللبس الكلاسيكي.', img: './gl-merlot-front.webp',  studio: './gl-studio-merlot.webp', alt: './gl-merlot-angle.webp',
      views: [
        { key: 'front',  label: 'قدام',    src: './gl-merlot-front.webp',  mode: 'contain' },
        { key: 'angle',  label: 'من الجنب', src: './gl-merlot-angle.webp',  mode: 'cover' },
        { key: 'open',   label: 'من فوق',   src: './gl-merlot-open.webp',   mode: 'cover' },
        { key: 'detail', label: 'تفاصيل',   src: './gl-merlot-detail.webp', mode: 'cover' },
      ] },
    { id: 'yellow',    ar: 'أصفر زبدي',     en: 'Mellow Yellow', hex: '#EBD69F', pantone: '12-0720 TCX',  stock: 'متوفر — 6 قطع',   desc: 'لون هادي وفرش، بيضيف لمسة صيفية لطيفة على أي أوتفيت.',         img: './gl-bag-yellow.webp',    studio: './gl-studio-yellow.webp', alt: './gl-side-yellow.webp',
      views: [
        { key: 'front', label: 'قدام', src: './gl-yellow-front.webp', mode: 'cover' },
        { key: 'angle', label: 'من الجنب', src: './gl-yellow-angle.webp', mode: 'cover' },
        { key: 'open', label: 'من فوق', src: './gl-yellow-open.webp', mode: 'cover' },
        { key: 'detail', label: 'تفاصيل', src: './gl-yellow-detail.webp', mode: 'cover' },
      ] },
    { id: 'olive',     ar: 'زيتي',          en: 'Olive Branch',  hex: '#5A5A42', pantone: '18-0627 TCX',  stock: 'الأكثر مبيعاً',   desc: 'درجة ترابية ترند جداً، وبتليق مع البيج والأسود والجينز.',        img: './gl-bag-olive.webp',     studio: './gl-studio-olive.webp', alt: './gl-side-olive.webp',
      views: [
        { key: 'front', label: 'قدام', src: './gl-olive-front.webp', mode: 'cover' },
        { key: 'angle', label: 'من الجنب', src: './gl-olive-angle.webp', mode: 'cover' },
        { key: 'open', label: 'من فوق', src: './gl-olive-open.webp', mode: 'cover' },
        { key: 'detail', label: 'تفاصيل', src: './gl-olive-detail.webp', mode: 'cover' },
      ] },
    { id: 'chocolate', ar: 'بني شيكولاتة',  en: 'Chocolate',     hex: '#4F3C35', pantone: 'Classic Tone', stock: 'متوفر — 7 قطع',   desc: 'دافي وفخم، بديل شيك جداً للأسود في الإطلالات اليومية.',          img: './gl-bag-chocolate.webp', studio: './gl-studio-chocolate.webp', alt: './gl-side-chocolate.webp',
      views: [
        { key: 'front', label: 'قدام', src: './gl-chocolate-front.webp', mode: 'cover' },
        { key: 'angle', label: 'من الجنب', src: './gl-chocolate-angle.webp', mode: 'cover' },
        { key: 'open', label: 'من فوق', src: './gl-chocolate-open.webp', mode: 'cover' },
        { key: 'detail', label: 'تفاصيل', src: './gl-chocolate-detail.webp', mode: 'cover' },
      ] },
    { id: 'cream',     ar: 'بيتش كريمي',     en: 'Cream / Beige', hex: '#D3BFA6', pantone: 'Neutral Tone', stock: 'متوفر — 11 قطعة', desc: 'القطعة الأساسية اللي بتمشي مع كل الألوان في دولابك.',            img: './gl-bag-cream.webp',     studio: './gl-studio-cream.webp', alt: './gl-side-cream.webp',
      views: [
        { key: 'front', label: 'قدام', src: './gl-cream-front.webp', mode: 'cover' },
        { key: 'angle', label: 'من الجنب', src: './gl-cream-angle.webp', mode: 'cover' },
        { key: 'open', label: 'من فوق', src: './gl-cream-open.webp', mode: 'cover' },
        { key: 'detail', label: 'تفاصيل', src: './gl-cream-detail.webp', mode: 'cover' },
      ] },
    { id: 'black',     ar: 'أسود',          en: 'Black',         hex: '#2F2F2D', pantone: 'Timeless',     stock: 'متوفر — 14 قطعة', desc: 'الكلاسيك اللي مينفعش يغيب، عملي لكل يوم وكل مناسبة.',            img: './gl-bag-black.webp',     studio: './gl-studio-black.webp', alt: './gl-side-black.webp',
      views: [
        { key: 'front', label: 'قدام', src: './gl-black-front.webp', mode: 'cover' },
        { key: 'angle', label: 'من الجنب', src: './gl-black-angle.webp', mode: 'cover' },
        { key: 'open', label: 'من فوق', src: './gl-black-open.webp', mode: 'cover' },
        { key: 'detail', label: 'تفاصيل', src: './gl-black-detail.webp', mode: 'cover' },
      ] },
    { id: 'beige',     ar: 'بيج نود',       en: 'Nude Beige',    hex: '#D8C0A0', pantone: 'Warm Neutral', stock: 'متوفر', desc: 'درجة نود هادية بتليق مع أي لون، خفيفة على العين وبتليق من الصبح للمساء.', img: './gl-beige-front.webp', studio: './gl-beige-front.webp', alt: './gl-side-beige.webp',
      views: [
        { key: 'front',  label: 'قدام',    src: './gl-beige-front.webp',  mode: 'cover' },
        { key: 'side',   label: 'من الجنب', src: './gl-side-beige.webp',   mode: 'cover' },
        { key: 'back',   label: 'من ورا',   src: './gl-alt-beige.webp',    mode: 'cover' },
        { key: 'detail', label: 'تفاصيل',   src: './gl-beige-detail.webp', mode: 'cover' },
        { key: 'open',   label: 'من جوه',   src: './gl-beige-open.webp',   mode: 'cover' },
        { key: 'bottom', label: 'من تحت',   src: './gl-beige-bottom.webp', mode: 'cover' },
      ] },
  ],

  /* storefront look & copy, owned by the admin CMS (empty = keep the shipped look) */
  CMS: null,

  REVIEWS: [],

  NAV: [
    { href: 'index.html', label: 'الرئيسية', key: 'home' },
    { href: 'index.html#collection', label: 'المجموعة', key: 'collection' },
    { href: 'product.html', label: 'الشنطة', key: 'product' },
    { href: 'about.html', label: 'عن البراند', key: 'about' },
    { href: 'faq.html', label: 'الأسئلة', key: 'faq' },
    { href: 'contact.html', label: 'تواصل', key: 'contact' },
  ],

  /* ---------- data helpers ---------- */
  getColor(id) { return this.COLORS.find(c => c.id === id) || this.COLORS[0]; },
  /* HTML-escape anything that comes from a customer or the API before it goes into innerHTML */
  esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
  },

  /* ---------- admin CMS: colours, logo, copy ---------- */
  _mix(hex, target, amount) {
    const m = /^#([0-9a-f]{6})$/i.exec(String(hex || ''));
    if (!m) return null;
    const n = parseInt(m[1], 16);
    const a = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    const b = target;
    const out = a.map((v, i) => Math.round(v + (b[i] - v) * amount));
    return '#' + out.map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
  },

  applyCms() {
    const cms = this.CMS;
    if (!cms) return;
    const colors = cms.colors || {};
    const root = document.documentElement.style;
    if (colors.primary) {
      root.setProperty('--brand', colors.primary);
      const deep = this._mix(colors.primary, [0, 0, 0], 0.28);
      const soft = this._mix(colors.primary, [255, 255, 255], 0.9);
      const line = this._mix(colors.primary, [255, 255, 255], 0.72);
      if (deep) root.setProperty('--brand-deep', deep);
      if (soft) root.setProperty('--brand-soft', soft);
      if (line) root.setProperty('--brand-line', line);
    }
    if (colors.background) {
      root.setProperty('--paper', colors.background);
      const p2 = this._mix(colors.background, [0, 0, 0], 0.04);
      const p3 = this._mix(colors.background, [0, 0, 0], 0.08);
      if (p2) root.setProperty('--paper-2', p2);
      if (p3) root.setProperty('--paper-3', p3);
    }
    if (colors.text) {
      root.setProperty('--ink', colors.text);
      const ink2 = this._mix(colors.text, [255, 255, 255], 0.12);
      if (ink2) root.setProperty('--ink-2', ink2);
    }

    const copy = cms.copy || {};
    const slots = [
      ['hero_title', 'main .hero h1.sr-only'],
      ['hero_subtitle', '#collection .sec-head p'],
      ['price_label', '.ticker .marquee-track span:first-child'],
      ['footer_line', '.site-footer .footer-brand p'],
    ];
    for (const [key, sel] of slots) {
      const text = (copy[key] || '').toString().trim();
      if (!text) continue;
      document.querySelectorAll(sel).forEach(el => { el.textContent = text; });
    }

    const logo = (cms.logo_url || '').toString().trim();
    if (logo) {
      document.querySelectorAll('img[src$="gl-logo.webp"]').forEach(img => {
        if (img.getAttribute('src') !== logo) img.setAttribute('src', logo);
      });
    }
  },

  priceOf(id) {
    const c = this.COLORS.find(x => x.id === id);
    return c ? (Number(c.price) || this.PRICE) : this.PRICE;
  },

  /* ---------- live data (Supabase through /api) ----------
     On GitHub Pages there is no backend, so the built-in catalogue above is
     used and nothing is fetched. On the Vercel deploy the admin panel owns
     products, shipping fees and payment handles. */
  /* the GitHub Pages copy is static, so it talks to the Vercel API cross-origin
     (allowed server-side by an explicit CORS allowlist, not a wildcard) */
  API: (typeof location === 'undefined') ? null
    : (/(^|\.)github\.io$/i.test(location.hostname) ? 'https://g-line-eta.vercel.app' : location.origin),
  _dataReady: false,
  _dataErrors: [],
  _dataHooks: [],
  _dataPromise: null,

  onData(fn) {
    if (this._dataReady) { try { fn(); } catch (e) { console.error(e); } return; }
    this._dataHooks.push(fn);
  },

  loadData() {
    if (this._dataPromise) return this._dataPromise;
    if (!this.API) { this._dataReady = true; return Promise.resolve(false); }

    this._dataPromise = (async () => {
      try {
        /* sequential on purpose: two parallel calls to the same cold function
           occasionally lose one of them, and a lost settings call leaves the
           checkout on the built-in governorate list */
        const getJson = async (path, tries = 2) => {
          for (let i = 0; i < tries; i++) {
            try {
              const res = await fetch(`${this.API}${path}`, { cache: 'no-store' });
              if (res.ok) return await res.json();
              this._dataErrors.push(`${path}:${res.status}`);
            } catch (e) {
              this._dataErrors.push(`${path}:${e && e.message}`);
            }
            await new Promise(r => setTimeout(r, 400));
          }
          return null;
        };
        const [prodRes, setRes, revRes] = await Promise.all([
          getJson('/api/products'),
          getJson('/api/settings'),
          getJson('/api/reviews'),
        ]);

        if (prodRes && Array.isArray(prodRes.products) && prodRes.products.length) {
          const self = this;
          this.COLORS = prodRes.products.map(p => ({
            id: p.slug,
            ar: p.name_ar,
            en: p.name_en || '',
            hex: p.hex || '#2F2F2D',
            pantone: p.pantone || '',
            price: Number(p.price) || self.PRICE,
            stock: stockText(p),
            badge: marketingBadge(p),
            stockQty: (p.stock_qty === null || p.stock_qty === undefined) ? null : Number(p.stock_qty),
            outOfStock: !!p.is_out_of_stock || (p.stock_qty !== null && p.stock_qty !== undefined && Number(p.stock_qty) <= 0),
            desc: p.description || '',
            img: p.main_image || `./gl-bag-${p.slug}.webp`,
            studio: p.studio_image || p.main_image || `./gl-studio-${p.slug}.webp`,
            alt: p.alt_image || p.main_image || `./gl-side-${p.slug}.webp`,
            views: Array.isArray(p.views) && p.views.length ? p.views : null,
          }));
        }

        if (setRes && setRes.settings) {
          const s = setRes.settings;
          if (s.cms && typeof s.cms === 'object') this.CMS = s.cms;
          if (Array.isArray(s.shipping) && s.shipping.length) this.GOVERNORATES = s.shipping;
          if (s.pay && Object.keys(s.pay).length) this.PAY_INFO = s.pay;
          if (s.site) this.CONTACT = { ...this.CONTACT, ...s.site };
        }

        try {
          if (revRes && Array.isArray(revRes.reviews) && revRes.reviews.length) {
            this.REVIEWS = revRes.reviews.map(r => ({
              name: r.name,
              text: r.text,
              city: r.city || '',
              color: r.color || '',
              rating: Number(r.rating) || 5,
            }));
          }
        } catch (e) { /* reviews are optional */ }

        this._dataReady = true;
      } catch (err) {
        console.warn('[GLINE] live data unavailable — using the built-in catalogue', err);
      }

      try { this.applyCms(); } catch (e) { console.error(e); }

      const hooks = this._dataHooks.slice();
      this._dataHooks = [];
      hooks.forEach(fn => { try { fn(); } catch (e) { console.error(e); } });

      /* the hooks re-render the shell, so the logo and copy go on again */
      try { this.applyCms(); } catch (e) { console.error(e); }
      return this._dataReady;
    })();

    return this._dataPromise;
  },

  /* ---------- orders API ---------- */
  async postCheckout(payload) {
    if (!this.API) throw new Error('offline');
    const res = await fetch(`${this.API}/api/checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || data.success === false) {
      throw new Error((data && data.error) || 'مقدرناش نسجل الطلب.');
    }
    return data.order;
  },

  async fetchOrder(code, phone) {
    if (!this.API) return null;
    try {
      const q = new URLSearchParams({ code });
      if (phone) q.set('phone', String(phone).replace(/[\s-]/g, ''));
      const res = await fetch(`${this.API}/api/order?${q.toString()}`);
      if (!res.ok) return null;
      const data = await res.json();
      return data.success ? data.order : null;
    } catch { return null; }
  },

  async checkPromo(code, subtotal) {
    if (!this.API) return null;
    try {
      const res = await fetch(`${this.API}/api/promo-check?code=${encodeURIComponent(code)}&subtotal=${subtotal}`);
      const data = await res.json();
      return data && data.success ? data : null;
    } catch { return null; }
  },

  async fetchOrdersByPhone(phone) {
    if (!this.API) return null;
    try {
      const res = await fetch(`${this.API}/api/orders-by-phone?phone=${encodeURIComponent(phone)}`);
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || !data.success) return null;
      return data.orders || [];
    } catch { return null; }
  },

  /* ---------- cart ---------- */
  getCart() {
    try { return JSON.parse(localStorage.getItem(this.CART_KEY) || '[]'); } catch { return []; }
  },
  saveCart(cart) {
    try { localStorage.setItem(this.CART_KEY, JSON.stringify(cart)); } catch {}
    this.syncBadges();
  },
  addToCart(colorId, qty = 1) {
    const color = this.getColor(colorId);
    if (color && color.outOfStock) {
      this.toast('اللون ده خلص من المخزون — جرّبي لون تاني');
      return;
    }
    const cart = this.getCart();
    const ex = cart.find(i => i.id === colorId);
    if (ex) ex.qty += qty; else cart.push({ id: colorId, qty });
    this.saveCart(cart);
    const c = this.getColor(colorId);
    this.toast(`تمت إضافة «${c.ar}» إلى الحقيبة`);
  },
  getCartCount() { return this.getCart().reduce((s, i) => s + i.qty, 0); },
  getCartSubtotal() { return this.getCart().reduce((s, i) => s + i.qty * this.priceOf(i.id), 0); },

  /* ---------- orders ---------- */
  getOrders() {
    try { return JSON.parse(localStorage.getItem(this.ORDERS_KEY) || '[]'); } catch { return []; }
  },
  saveOrder(order) {
    const list = this.getOrders();
    list.unshift(order);
    try {
      localStorage.setItem(this.ORDERS_KEY, JSON.stringify(list));
      localStorage.setItem(this.PHONE_KEY, order.phone || '');
    } catch {}
  },

  syncBadges() {
    const n = this.getCartCount();
    document.querySelectorAll('[data-cart-badge]').forEach(el => { el.textContent = n; });
  },

  toast(msg) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
  },

  money(n) { return `${n} ${this.CURRENCY}`; },

  /* ---------- shell ---------- */
  initShell(activePage) {
    document.documentElement.classList.add('js-ready');
    document.body.dataset.page = activePage || '';
    const ic = this.ic = {
      bag: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8h12l1 12H5L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
      box: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/></svg>',
      sun: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
      moon: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>',
      menu: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
      close: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
      instagram: '<svg class="soc-ic" viewBox="0 0 24 24" aria-hidden="true"><defs><radialGradient id="ig-grad" cx="0.28" cy="1.06" r="1.45"><stop offset="0" stop-color="#FDF497"/><stop offset=".06" stop-color="#FDF497"/><stop offset=".44" stop-color="#FD5949"/><stop offset=".62" stop-color="#D6249F"/><stop offset=".9" stop-color="#285AEB"/></radialGradient></defs><rect width="24" height="24" rx="6.4" fill="url(#ig-grad)"/><rect x="5.3" y="5.3" width="13.4" height="13.4" rx="4.2" fill="none" stroke="#fff" stroke-width="1.7"/><circle cx="12" cy="12" r="3.4" fill="none" stroke="#fff" stroke-width="1.7"/><circle cx="16.6" cy="7.4" r="1.05" fill="#fff"/></svg>',
      tiktok: '<svg class="soc-ic" viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="6.4" fill="#010101"/><g transform="translate(3.1 3) scale(.745)"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" fill="#25F4EE" transform="translate(-.7 -.45)"/><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" fill="#FE2C55" transform="translate(.7 .45)"/><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" fill="#fff"/></g></svg>',
      home: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10.5 9-7 9 7V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z"/></svg>',
      ruler: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9.2 9.2 3 21 14.8 14.8 21 3 9.2Z"/><path d="M7.2 7.4l1.9 1.9M10.4 10.6l1.9 1.9M13.6 13.8l1.9 1.9"/></svg>',
      swatch: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h10.5L20 9.5V20H4V4Z"/><path d="M14.5 4v5.5H20"/><path d="M8 14.5h8"/></svg>',
      truck: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 6.5h11v10h-11zM13.5 10h3.6l3.4 3.4v3.1h-7z"/><circle cx="6.6" cy="18" r="1.7"/><circle cx="17" cy="18" r="1.7"/></svg>',
      swap: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 8.5h12l-3.2-3.2M20.5 15.5h-12l3.2 3.2"/></svg>',
      shield: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2 19 6v5.8c0 4-2.9 7.2-7 8.4-4.1-1.2-7-4.4-7-8.4V6l7-2.8Z"/><path d="m9.2 12 2 2 3.6-3.6"/></svg>',
      instapay: '<img class="pay-logo" src="./gl-pay-instapay.webp" alt="InstaPay" width="928" height="120" loading="lazy" />',
      vcash: '<img class="pay-logo" src="./gl-pay-vodafone.svg" alt="Vodafone" width="500" height="357" loading="lazy" />',
      cookie: '<svg class="ck-ic" viewBox="0 0 48 48" aria-hidden="true"><defs><radialGradient id="ck-body" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#E8A75A"/><stop offset=".55" stop-color="#C98234"/><stop offset="1" stop-color="#A5641F"/></radialGradient></defs><circle cx="24" cy="24" r="19" fill="url(#ck-body)"/><circle cx="24" cy="24" r="19" fill="none" stroke="#8A4F14" stroke-opacity=".45" stroke-width="1.2"/><g fill="#6B3B0C" fill-opacity=".55"><circle cx="17" cy="17" r="2.6"/><circle cx="30" cy="14.5" r="2"/><circle cx="32" cy="27" r="2.9"/><circle cx="20" cy="31.5" r="2.2"/><circle cx="26" cy="22" r="1.6"/></g><path d="M30 6.5a19 19 0 0 1 11.4 11.6" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2.2" stroke-linecap="round"/></svg>',
      sliders: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2.4"/><circle cx="10" cy="17" r="2.4"/></svg>',
      lock: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="10" width="15" height="10.5" rx="2.6"/><path d="M8.3 10V7.6a3.7 3.7 0 0 1 7.4 0V10"/></svg>',
      chart: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V9.5M10 20V4.5M16 20v-7M22 20H2"/></svg>',
      mega: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.5v3a2 2 0 0 0 2 2h2l7.5 4.2V4.3L7 8.5H5a2 2 0 0 0-2 2Z"/><path d="M18.5 9a4.5 4.5 0 0 1 0 6"/></svg>',
    };

    const ticker = [
      'شحن لكل محافظات مصر — المدة حسب المحافظة',
      'الدفع إنستاباي أو فودافون كاش',
      'الدفع عند الاستلام',
      'سعر موحّد 700 ج.م',
    ];
    const tickerHTML = ticker.map(t => `<span>${t}<i>·</i></span>`).join('');

    const navHTML = this.NAV.map(n =>
      `<a href="${n.href}" ${activePage === n.key ? 'aria-current="page"' : ''}>${n.label}</a>`
    ).join('');

    const headerHTML = `
      <div class="scroll-progress" id="scrollProgress"></div>
      <div class="marquee" aria-hidden="true"><div class="marquee-track" data-mq="header">${tickerHTML}</div></div>
      <header class="site-header">
        <div class="wrap header-inner">
          <nav class="nav" aria-label="التنقل الرئيسي">${navHTML}</nav>
          <a href="index.html" class="brand" aria-label="G-LINE — الرئيسية">
            <img src="./gl-logo.webp" width="44" height="44" alt="G-LINE" />
          </a>
          <div class="header-actions">
            <button class="icon-btn" type="button" id="themeToggle" aria-label="تبديل الوضع الليلي"></button>
            <a class="icon-btn" href="track.html" aria-label="طلباتي">${ic.box}</a>
            <a class="icon-btn" href="cart.html" aria-label="الحقيبة">${ic.bag}<span class="badge" data-cart-badge>0</span></a>
            <button class="icon-btn menu-btn" type="button" id="menuOpen" aria-label="القائمة" aria-expanded="false">${ic.menu}</button>
          </div>
        </div>
      </header>
      <div class="drawer" id="drawer" aria-hidden="true">
        <div class="drawer-top">
          <a href="index.html" class="brand"><img src="./gl-logo.webp" width="44" height="44" alt="G-LINE" /></a>
          <button class="icon-btn" type="button" id="menuClose" aria-label="إغلاق القائمة">${ic.close}</button>
        </div>
        <nav aria-label="قائمة الموبايل">
          ${this.NAV.map(n => `<a href="${n.href}">${n.label}<span>←</span></a>`).join('')}
          <a href="cart.html">الحقيبة<span>←</span></a>
          <a href="track.html">طلباتي<span>←</span></a>
        </nav>
        <div class="drawer-foot">
          <span>${this.CONTACT.tiktok ? `<a href="${this.CONTACT.tiktok}" target="_blank" rel="noopener">تيك توك @g_line1110</a>` : ''}</span>
          <span>سعر موحّد 700 ج.م · شحن لكل المحافظات</span>
        </div>
      </div>`;

    const footerHTML = `
      <footer class="site-footer">
      <div class="wrap footer-inner">
        <div class="footer-top">
          <div class="footer-brand">
            <img src="./gl-logo.webp" width="56" height="56" alt="G-LINE" />
            <p>شنطة واحدة، سبعة أمزجة، وسعر واحد. بنصنع قطعة تنفع كل يوم وكل لبس.</p>
            <div class="footer-social">
              ${this.CONTACT.tiktok ? `<a href="${this.CONTACT.tiktok}" target="_blank" rel="noopener" aria-label="تيك توك" title="تيك توك">${ic.tiktok}</a>` : ''}
              ${this.CONTACT.instagram ? `<a href="${this.CONTACT.instagram}" target="_blank" rel="noopener" aria-label="إنستجرام" title="إنستجرام">${ic.instagram}</a>` : ''}
            </div>
          </div>
          <div class="footer-col">
            <h3>تسوّقي</h3>
            <a href="index.html">الرئيسية</a>
            <a href="index.html#collection">المجموعة</a>
            <a href="product.html">شنطة G-LINE</a>
            <a href="cart.html">الحقيبة</a>
            <a href="track.html">طلباتي</a>
          </div>
          <div class="footer-col">
            <h3>المساعدة</h3>
            <a href="faq.html">الأسئلة الشائعة</a>
            <a href="shipping.html">الشحن والتوصيل</a>
            <a href="contact.html">تواصل معنا</a>
          </div>
          <div class="footer-col">
            <h3>معلومات</h3>
            <a href="about.html">عن البراند</a>
            <a href="terms.html">شروط الاستخدام</a>
            <a href="terms.html#returns">الاستبدال والاسترجاع</a>
            <a href="privacy.html">الخصوصية</a>
            <a href="track.html">تتبّع الطلب</a>
          </div>
        </div>
        <div class="footer-bottom">
          <span class="footer-copy">© 2027 G-LINE — كل الحقوق محفوظة</span>
          <span class="dev-credit">Developed by <a class="codo-credit" href="https://codo1.vercel.app/" target="_blank" rel="noopener"><img src="./codo-mark.webp" alt="c" width="17" height="17" /><span>odo</span></a></span>
          <div class="footer-bottom-end">
            <button type="button" class="cookie-link" id="cookieSettingsLink">إعدادات الكوكيز</button>
            <div class="pay-badges">
              <span class="pay-badge">${ic.instapay}<span>InstaPay</span></span>
              <span class="pay-badge">${ic.vcash}<span>Vodafone Cash</span></span>
            </div>
          </div>
        </div>
      </div>
      <img class="footer-wm" src="./codo-mark.webp" alt="" aria-hidden="true" width="230" height="230" loading="lazy" />
      </footer>`;

    const bottomHTML = `
      <div class="bottom-spacer"></div>
      <nav class="bottom-bar" aria-label="تنقل سريع">
        <a href="index.html" class="tab" ${activePage === 'home' ? 'aria-current="page"' : ''}>${ic.home}<span>الرئيسية</span></a>
        <a href="product.html" class="tab" ${activePage === 'product' ? 'aria-current="page"' : ''}>${ic.bag}<span>الشنطة</span></a>
        <a href="track.html" class="tab" ${activePage === 'orders' ? 'aria-current="page"' : ''}>${ic.box}<span>طلباتي</span></a>
        <a href="cart.html" class="tab" ${activePage === 'cart' ? 'aria-current="page"' : ''}>
          <span class="tab-badge-wrap">${ic.bag}<span class="badge" data-cart-badge>0</span></span><span>الحقيبة</span>
        </a>
      </nav>
      <div class="toast" id="toast" role="status" aria-live="polite"></div>`;

    const hSlot = document.getElementById('shellHeader');
    const fSlot = document.getElementById('shellFooter');
    if (hSlot) hSlot.innerHTML = headerHTML;
    if (fSlot) fSlot.innerHTML = footerHTML;
    document.body.insertAdjacentHTML('beforeend', bottomHTML);


    /* theme */
    const toggle = document.getElementById('themeToggle');
    const applyTheme = t => {
      document.documentElement.setAttribute('data-theme', t);
      if (toggle) toggle.innerHTML = t === 'dark' ? ic.sun : ic.moon;
      try { localStorage.setItem(this.THEME_KEY, t); } catch {}
    };
    let saved = 'light';
    try { saved = localStorage.getItem(this.THEME_KEY) || 'light'; } catch {}
    applyTheme(saved);
    if (toggle) toggle.onclick = () => applyTheme(
      document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'
    );

    /* drawer */
    const drawer = document.getElementById('drawer');
    const openBtn = document.getElementById('menuOpen');
    const closeBtn = document.getElementById('menuClose');
    const setDrawer = open => {
      if (!drawer) return;
      drawer.classList.toggle('open', open);
      drawer.setAttribute('aria-hidden', String(!open));
      if (openBtn) openBtn.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    };
    if (openBtn) openBtn.onclick = () => setDrawer(true);
    if (closeBtn) closeBtn.onclick = () => setDrawer(false);
    if (drawer) drawer.addEventListener('click', e => { if (e.target.closest('a')) setDrawer(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setDrawer(false); });

    this.syncBadges();
    this.initMotion();
    this.initAccordions();
    this.initMagnetic();
    this.initStickyBuy();
    this.initTickers();
    this.initCookies();
  },

  /* ---------- accordions ---------- */
  initAccordions() {
    document.querySelectorAll('[data-acc]').forEach(root => {
      root.querySelectorAll('.acc-btn').forEach(btn => {
        const panel = btn.nextElementSibling;
        if (!panel) return;
        btn.setAttribute('aria-expanded', 'false');
        panel.style.height = '0px';
        btn.addEventListener('click', () => {
          const open = btn.getAttribute('aria-expanded') === 'true';
          root.querySelectorAll('.acc-btn').forEach(b => {
            if (b === btn) return;
            b.setAttribute('aria-expanded', 'false');
            b.nextElementSibling.style.height = '0px';
          });
          btn.setAttribute('aria-expanded', String(!open));
          panel.style.height = open ? '0px' : panel.scrollHeight + 'px';
        });
      });
    });
  },

  /* ---------- motion ---------- */
  initMotion() {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* scroll progress + header shadow + parallax, all in one rAF loop */
    const bar = document.getElementById('scrollProgress');
    const header = document.querySelector('.site-header');
    const parallax = [...document.querySelectorAll('[data-parallax]')];
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        const h = document.documentElement.scrollHeight - window.innerHeight;
        if (bar) bar.style.width = h > 0 ? `${Math.min(100, (y / h) * 100)}%` : '0%';
        if (header) header.classList.toggle('scrolled', y > 8);
        if (!reduce) {
          parallax.forEach(el => {
            const r = el.getBoundingClientRect();
            if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
            const mid = r.top + r.height / 2 - window.innerHeight / 2;
            const strength = Number(el.dataset.parallax) || 18;
            el.style.transform = `translate3d(0, ${(-mid / window.innerHeight) * strength}px, 0)`;
          });
        }
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    this.initReveals();
    this.initCounters();
  },

  /* ---------- reveals ---------- */
  initReveals() {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const items = [...document.querySelectorAll('[data-reveal]:not(.is-in)')];
    if (!items.length) return;
    if (reduce || !('IntersectionObserver' in window)) { items.forEach(el => el.classList.add('is-in')); return; }
    if (!this._io) {
      this._io = new IntersectionObserver(entries => {
        entries.forEach(en => {
          if (en.isIntersecting) { en.target.classList.add('is-in'); this._io.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    }
    items.forEach(el => this._io.observe(el));
  },

  refreshReveals() { this.initReveals(); this.initCounters(); },

  /* ---------- count up ---------- */
  initCounters() {
    const els = [...document.querySelectorAll('[data-count]:not(.counted)')];
    if (!els.length) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const run = el => {
      el.classList.add('counted');
      const target = Number(el.dataset.count) || 0;
      if (reduce) { el.textContent = target.toLocaleString('en-US'); return; }
      const from = Math.round(target * 0.72);   // never flash 0 (a price of zero reads as broken)
      const t0 = performance.now(), dur = 700;
      const step = now => {
        const k = Math.min(1, (now - t0) / dur);
        el.textContent = Math.round(from + (target - from) * (1 - Math.pow(1 - k, 3))).toLocaleString('en-US');
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    if (!('IntersectionObserver' in window)) { els.forEach(run); return; }
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { run(en.target); io.unobserve(en.target); } });
    }, { threshold: 0.4 });
    els.forEach(el => io.observe(el));
  },

  /* ---------- custom cursor (disabled) ---------- */
  initCursorOff() {
    if (!window.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (document.querySelector('.cursor-ring')) return;
    const dot = document.createElement('div'); dot.className = 'cursor-dot'; dot.setAttribute('aria-hidden', 'true');
    const ring = document.createElement('div'); ring.className = 'cursor-ring'; ring.setAttribute('aria-hidden', 'true');
    document.body.append(dot, ring);
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my, shown = false;
    window.addEventListener('mousemove', e => {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      if (!shown) { shown = true; dot.classList.add('on'); ring.classList.add('on'); }
    }, { passive: true });
    document.addEventListener('mouseleave', () => { dot.classList.remove('on'); ring.classList.remove('on'); shown = false; });
    const loop = () => {
      rx += (mx - rx) * 0.16; ry += (my - ry) * 0.16;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    document.addEventListener('mouseover', e => {
      const hot = e.target.closest('a, button, .pcard, [data-cursor]');
      ring.classList.toggle('grow', !!hot);
    });
  },

  /* ---------- magnetic buttons ---------- */
  initMagnetic() {
    if (!window.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.querySelectorAll('[data-magnetic]').forEach(el => {
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
        const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        el.style.transform = `translate(${dx * 8}px, ${dy * 6}px)`;
      });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });
  },

  /* ---------- sticky buy bar (product page) ---------- */
  initStickyBuy() {
    const bar = document.getElementById('stickyBuy');
    const anchor = document.getElementById('addBtn');
    if (!bar || !anchor) return;
    const check = () => {
      const r = anchor.getBoundingClientRect();
      // show when the inline add button is out of view, either scrolled past or still below the fold
      bar.classList.toggle('show', r.bottom < 0 || r.top > window.innerHeight);
    };
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    check();
  },


  /* ---------- infinite tickers: rAF + modulo, never a gap, never stops ---------- */
  initTickers() {
    if (this._mqCleanup) { this._mqCleanup.forEach(fn => fn()); }
    this._mqCleanup = [];
    const SPEED = 62;                       /* px per second */
    this._mqSource = this._mqSource || new WeakMap();
    document.querySelectorAll('[data-mq]').forEach(track => {
      const alreadyBuilt = track.firstElementChild && track.firstElementChild.classList.contains('mq-unit');
      if (!alreadyBuilt) this._mqSource.set(track, track.innerHTML);
      const source = this._mqSource.get(track);
      const unit = document.createElement('div');
      unit.className = 'mq-unit';
      unit.innerHTML = source;
      track.innerHTML = '';
      track.appendChild(unit);
      track.style.animation = 'none';

      let unitW = 1, x = 0, raf = 0, visible = true, last = 0;

      const build = () => {
        [...track.children].forEach((u, i) => { if (i) u.remove(); });
        unitW = unit.getBoundingClientRect().width;
        if (unitW < 8) { unitW = Math.max(8, track.scrollWidth || 8); }
        const cw = (track.parentElement && track.parentElement.getBoundingClientRect().width) || window.innerWidth;
        const need = Math.min(40, Math.max(2, Math.ceil((cw + unitW) / unitW) + 1));
        for (let i = 1; i < need; i++) track.appendChild(unit.cloneNode(true));
        if (x <= -unitW) x += unitW;
        track.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
      };

      const step = now => {
        if (!last) last = now;
        const dt = Math.min(80, now - last);
        last = now;
        if (visible) {
          x -= SPEED * dt / 1000;
          if (x <= -unitW) x += unitW;
          track.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
        }
        raf = requestAnimationFrame(step);
      };

      build();
      raf = requestAnimationFrame(step);

      let io = null;
      if ('IntersectionObserver' in window) {
        io = new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { rootMargin: '120px' });
        io.observe(track.parentElement || track);
      }
      let rt = 0;
      const onResize = () => { clearTimeout(rt); rt = setTimeout(() => { last = 0; build(); }, 180); };
      window.addEventListener('resize', onResize);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { last = 0; build(); });

      this._mqCleanup.push(() => {
        cancelAnimationFrame(raf); window.removeEventListener('resize', onResize);
        if (io) io.disconnect(); clearTimeout(rt);
      });
    });
  },

  /* ---------- cookie consent ---------- */
  COOKIE_KEY: 'gline_cookies_v1',

  getCookies() { try { return JSON.parse(localStorage.getItem(this.COOKIE_KEY) || 'null'); } catch { return null; } },

  initCookies() {
    const link = document.getElementById('cookieSettingsLink');
    if (link) link.onclick = () => this.openCookieSettings();
    const saved = this.getCookies();
    if (saved) return;
    this.openCookieSettings(true);
  },

  openCookieSettings(firstTime) {
    const existing = document.querySelector('.ck');
    if (existing && !firstTime) { existing.classList.add('ck-open'); existing.querySelector('.ck-panel').hidden = false; existing.querySelector('.ck-settings').setAttribute('aria-expanded', 'true'); return; }
    if (existing) return;

    const saved = this.getCookies() || { analytics: false, ads: false };
    const el = document.createElement('div');
    el.className = 'ck';
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', 'إعدادات الكوكيز');
    el.innerHTML = `
      <div class="ck-shell">
        <div class="ck-bar">
          <span class="ck-plate" aria-hidden="true">${this.ic.cookie}</span>
          <p class="ck-text"><span class="ck-long">بنستخدم كوكيز ضرورية لتشغيل الموقع (زي سلة الطلب وتفضيل الوضع الليلي) وكوكيز إحصائية مجهولة علشان نعرف الصفحات اللي بتتفوق. مفيش إعلانات ولا بيع بيانات، والموقع شغال عادي لو رفضت.</span><span class="ck-short">كوكيز ضرورية وإحصائية بس — مفيش إعلانات ولا بيع بيانات.</span></p>
          <div class="ck-actions">
            <button type="button" class="ck-btn ck-btn-solid ck-only-closed" data-ck="accept">موافق</button>
            <button type="button" class="ck-btn ck-btn-line ck-only-closed" data-ck="reject">رفض</button>
            <button type="button" class="ck-settings ck-only-closed" aria-label="إعدادات الكوكيز" aria-expanded="false">${this.ic.sliders}</button>
            <button type="button" class="ck-btn ck-btn-line ck-only-open" data-ck="save">احفظ اختياري</button>
            <button type="button" class="ck-btn ck-btn-solid ck-only-open" data-ck="accept">موافق على الكل</button>
          </div>
        </div>
        <div class="ck-panel" hidden>
          <h2>إعدادات الكوكيز</h2>
          <p class="ck-sub">اختاري اللي موافقة عليه. تقدري تغيّري رأيك في أي وقت من «إعدادات الكوكيز» تحت في الفوتر.</p>
          <ul class="ck-opts">
            <li class="ck-opt">
              <span class="ck-opt-ic" aria-hidden="true">${this.ic.lock}</span>
              <div class="ck-opt-copy"><b>ضرورية</b><p>دي اللي بتخلي الموقع شغال: الحقيبة، الطلب، وتفضيلاتك. مش بتتوقف ومش بتتغير.</p></div>
              <label class="ck-switch"><input type="checkbox" checked disabled aria-label="ضرورية — مفعّلة دايمًا" /><span></span></label>
            </li>
            <li class="ck-opt">
              <span class="ck-opt-ic" aria-hidden="true">${this.ic.chart}</span>
              <div class="ck-opt-copy"><b>قياس الزيارات</b><p>بنعرف منها أي صفحة بتتفتح أكتر وأي لون الناس بتحبه، علشان نظبّط الموقع على مزاجك.</p></div>
              <label class="ck-switch"><input type="checkbox" data-ck-opt="analytics" ${saved.analytics ? 'checked' : ''} aria-label="قياس الزيارات" /><span></span></label>
            </li>
            <li class="ck-opt">
              <span class="ck-opt-ic" aria-hidden="true">${this.ic.mega}</span>
              <div class="ck-opt-copy"><b>الإعلانات</b><p>بتخلينا نعرض لك العروض اللي تهمك فعلًا، ومش بنبيع بياناتك لحد.</p></div>
              <label class="ck-switch"><input type="checkbox" data-ck-opt="ads" ${saved.ads ? 'checked' : ''} aria-label="الإعلانات" /><span></span></label>
            </li>
          </ul>
        </div>
      </div>`;
    document.body.appendChild(el);
    document.body.classList.add('has-ck');
    requestAnimationFrame(() => el.classList.add('ck-in'));

    const close = () => {
      el.classList.add('ck-out');
      document.body.classList.remove('has-ck');
      setTimeout(() => el.remove(), 420);
    };
    const store = choice => {
      try { localStorage.setItem(this.COOKIE_KEY, JSON.stringify({ ...choice, ts: Date.now() })); } catch {}
      close();
    };
    const panel = el.querySelector('.ck-panel');
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-ck]');
      if (b) {
        const act = b.dataset.ck;
        if (act === 'accept') store({ necessary: true, analytics: true, ads: true });
        else if (act === 'reject') store({ necessary: true, analytics: false, ads: false });
        else if (act === 'save') store({
          necessary: true,
          analytics: !!el.querySelector('[data-ck-opt="analytics"]').checked,
          ads: !!el.querySelector('[data-ck-opt="ads"]').checked,
        });
        return;
      }
      const s = e.target.closest('.ck-settings');
      if (s) {
        const open = panel.hidden;
        panel.hidden = !open;
        s.setAttribute('aria-expanded', String(open));
        el.classList.toggle('ck-open', open);
      }
    });
    document.addEventListener('keydown', function esc(e) {
      if (e.key === 'Escape' && !panel.hidden) { panel.hidden = true; el.querySelector('.ck-settings').setAttribute('aria-expanded', 'false'); }
      if (!document.body.contains(el)) document.removeEventListener('keydown', esc);
    });
  },

  /* ---------- helpers ---------- */
  stars(n = 5) {
    return Array.from({ length: n }, () => '<svg class="ic ic-sm ic-fill" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21 7 14.2 2 9.3l6.9-1Z"/></svg>').join('');
  },

  swatchHTML(activeId, attrs = '') {
    return this.COLORS.map(c => `
      <button type="button" class="swatch" data-color="${this.esc(c.id)}" aria-pressed="${c.id === activeId}" ${attrs}>
        <span class="dot" style="background:${this.esc(c.hex)}" aria-hidden="true"></span>
        <span>${this.esc(c.ar)}</span>
      </button>`).join('');
  },

};
