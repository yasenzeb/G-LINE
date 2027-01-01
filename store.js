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
    whatsapp: '',
    email: '',
    instagram: 'https://www.instagram.com/gs2315312/',
    tiktok: 'https://www.tiktok.com/@g_line1110',
  },

  PAY_INFO: {
    instapay: { label: 'إنستاباي', value: 'gline.eg@instapay', hint: 'حوّلي الإجمالي على عنوان إنستاباي ده وارفعي صورة الإيصال:' },
    vfcash:   { label: 'فودافون كاش', value: '0100 123 4567', hint: 'حوّلي الإجمالي على محفظة فودافون كاش وارفعي صورة الإيصال:' },
  },

  SPECS: [
    { k: 'المقاس', v: '27 × 11 × 7 سم' },
    { k: 'الخامة', v: 'جلد صناعي مستورد مات' },
    { k: 'الجيوب', v: 'جيب رئيسي + داخلي بسحاب' },
    { k: 'الوزن والحزام', v: '340 جم · حزام 29 سم' },
  ],

  GOVERNORATES: [
    { id: 'cairo',      name: 'القاهرة',       fee: 60, eta: '1–2 يوم عمل' },
    { id: 'giza',       name: 'الجيزة',        fee: 60, eta: '1–2 يوم عمل' },
    { id: 'alex',       name: 'الإسكندرية',    fee: 75, eta: '2–3 أيام عمل' },
    { id: 'qalyubia',   name: 'القليوبية',     fee: 70, eta: '2–3 أيام عمل' },
    { id: 'dakahlia',   name: 'الدقهلية',      fee: 75, eta: '2–3 أيام عمل' },
    { id: 'gharbia',    name: 'الغربية',       fee: 75, eta: '2–3 أيام عمل' },
    { id: 'sharqia',    name: 'الشرقية',       fee: 75, eta: '2–3 أيام عمل' },
    { id: 'monufia',    name: 'المنوفية',      fee: 75, eta: '2–3 أيام عمل' },
    { id: 'beheira',    name: 'البحيرة',       fee: 75, eta: '2–3 أيام عمل' },
    { id: 'kafr',       name: 'كفر الشيخ',     fee: 80, eta: '2–3 أيام عمل' },
    { id: 'damietta',   name: 'دمياط',         fee: 80, eta: '2–3 أيام عمل' },
    { id: 'ismailia',   name: 'الإسماعيلية',   fee: 80, eta: '2–3 أيام عمل' },
    { id: 'portsaid',   name: 'بورسعيد',       fee: 80, eta: '2–3 أيام عمل' },
    { id: 'suez',       name: 'السويس',        fee: 80, eta: '2–3 أيام عمل' },
    { id: 'fayoum',     name: 'الفيوم',        fee: 90, eta: '3–4 أيام عمل' },
    { id: 'benisuef',   name: 'بني سويف',      fee: 90, eta: '3–4 أيام عمل' },
    { id: 'minya',      name: 'المنيا',        fee: 95, eta: '3–4 أيام عمل' },
    { id: 'asyut',      name: 'أسيوط',         fee: 95, eta: '3–4 أيام عمل' },
    { id: 'sohag',      name: 'سوهاج',         fee: 95, eta: '3–4 أيام عمل' },
    { id: 'qena',       name: 'قنا',           fee: 95, eta: '3–4 أيام عمل' },
    { id: 'luxor',      name: 'الأقصر',        fee: 100, eta: '3–4 أيام عمل' },
    { id: 'aswan',      name: 'أسوان',         fee: 100, eta: '3–4 أيام عمل' },
    { id: 'redsea',     name: 'البحر الأحمر',  fee: 120, eta: '4–5 أيام عمل' },
    { id: 'matrouh',    name: 'مطروح',         fee: 120, eta: '4–5 أيام عمل' },
    { id: 'sinai',      name: 'سيناء',         fee: 130, eta: '4–5 أيام عمل' },
    { id: 'newvalley',  name: 'الوادي الجديد', fee: 130, eta: '4–5 أيام عمل' },
  ],

  COLORS: [
    { id: 'merlot',    ar: 'برغندي', en: 'Merlot',        hex: '#6B1F2A', pantone: '19-1534 TCX',  stock: 'متوفر — 9 قطع',   desc: 'درجة عميقة وراقية، بتليق على خروجات المساء واللبس الكلاسيكي.', img: './gl-bag-merlot.webp',    studio: './gl-studio-merlot.webp', alt: './gl-side-merlot.webp' },
    { id: 'yellow',    ar: 'أصفر زبدي',     en: 'Mellow Yellow', hex: '#EBD69F', pantone: '12-0720 TCX',  stock: 'متوفر — 6 قطع',   desc: 'لون هادي وفرش، بيضيف لمسة صيفية لطيفة على أي أوتفيت.',         img: './gl-bag-yellow.webp',    studio: './gl-studio-yellow.webp', alt: './gl-side-yellow.webp' },
    { id: 'olive',     ar: 'زيتي',          en: 'Olive Branch',  hex: '#5A5A42', pantone: '18-0627 TCX',  stock: 'الأكثر مبيعاً',   desc: 'درجة ترابية ترند جداً، وبتليق مع البيج والأسود والجينز.',        img: './gl-bag-olive.webp',     studio: './gl-studio-olive.webp', alt: './gl-side-olive.webp' },
    { id: 'chocolate', ar: 'بني شيكولاتة',  en: 'Chocolate',     hex: '#4F3C35', pantone: 'Classic Tone', stock: 'متوفر — 7 قطع',   desc: 'دافي وفخم، بديل شيك جداً للأسود في الإطلالات اليومية.',          img: './gl-bag-chocolate.webp', studio: './gl-studio-chocolate.webp', alt: './gl-side-chocolate.webp' },
    { id: 'cream',     ar: 'بيتش كريمي',     en: 'Cream / Beige', hex: '#D3BFA6', pantone: 'Neutral Tone', stock: 'متوفر — 11 قطعة', desc: 'القطعة الأساسية اللي بتمشي مع كل الألوان في دولابك.',            img: './gl-bag-cream.webp',     studio: './gl-studio-cream.webp', alt: './gl-side-cream.webp' },
    { id: 'black',     ar: 'أسود',          en: 'Black',         hex: '#2F2F2D', pantone: 'Timeless',     stock: 'متوفر — 14 قطعة', desc: 'الكلاسيك اللي مينفعش يغيب، عملي لكل يوم وكل مناسبة.',            img: './gl-bag-black.webp',     studio: './gl-studio-black.webp', alt: './gl-side-black.webp' },
  ],

  REVIEWS: [
    { name: 'مريم طارق', city: 'القاهرة', color: 'زيتي', text: 'الخامة تحفة بجد والشكل على الكتف أشيك من الصور، وتشيل الموبايل والمحفظة بسهولة.' },
    { name: 'سلمى خالد', city: 'الجيزة', color: 'نبيتي', text: 'طلبت Merlot ووصلتني تاني يوم! تفاصيل الأزرار الذهبي والخياطة نضيفة جداً.' },
    { name: 'نوران علي', city: 'الإسكندرية', color: 'أصفر زبدي', text: 'لون هادي أوي وبيليق على الصيف. تجربة الطلب ورفع الإيصال كانت في ثواني.' },
    { name: 'ملك محمود', city: 'المنصورة', color: 'بني شوكولاتة', text: 'دي تاني مرة أطلب من G-LINE، وبـ700 جنيه القيمة مقابل السعر ممتازة.' },
  ],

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

  /* ---------- cart ---------- */
  getCart() {
    try { return JSON.parse(localStorage.getItem(this.CART_KEY) || '[]'); } catch { return []; }
  },
  saveCart(cart) {
    try { localStorage.setItem(this.CART_KEY, JSON.stringify(cart)); } catch {}
    this.syncBadges();
  },
  addToCart(colorId, qty = 1) {
    const cart = this.getCart();
    const ex = cart.find(i => i.id === colorId);
    if (ex) ex.qty += qty; else cart.push({ id: colorId, qty });
    this.saveCart(cart);
    const c = this.getColor(colorId);
    this.toast(`تمت إضافة «${c.ar}» إلى الحقيبة`);
  },
  getCartCount() { return this.getCart().reduce((s, i) => s + i.qty, 0); },
  getCartSubtotal() { return this.getCart().reduce((s, i) => s + i.qty * this.PRICE, 0); },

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
    const ic = {
      bag: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8h12l1 12H5L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
      box: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/></svg>',
      sun: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
      moon: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>',
      menu: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
      close: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
      instagram: '<svg class="brand-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227-.224.562-.479.96-.899 1.382-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm7.846-10.405a1.441 1.441 0 01-2.88 0 1.44 1.44 0 012.88 0z"/></svg>',
      tiktok: '<svg class="brand-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>',
      home: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10.5 9-7 9 7V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z"/></svg>',
    };

    const ticker = [
      'شحن لكل محافظات مصر خلال 1–4 أيام',
      'الدفع إنستاباي أو فودافون كاش',
      'استبدال خلال 14 يوم',
      'سعر موحّد 700 ج.م',
    ];
    const tickerHTML = ticker.concat(ticker, ticker, ticker).map(t => `<span>${t}<i>·</i></span>`).join('');

    const navHTML = this.NAV.map(n =>
      `<a href="${n.href}" ${activePage === n.key ? 'aria-current="page"' : ''}>${n.label}</a>`
    ).join('');

    const headerHTML = `
      <div class="scroll-progress" id="scrollProgress"></div>
      <div class="marquee" aria-hidden="true"><div class="marquee-track">${tickerHTML}</div></div>
      <header class="site-header">
        <div class="wrap header-inner">
          <nav class="nav" aria-label="التنقل الرئيسي">${navHTML}</nav>
          <a href="index.html" class="brand" aria-label="G-LINE — الرئيسية">
            <img src="./gl-logo.webp" width="44" height="44" alt="G-LINE" />
            <span class="brand-price">700 <small>ج.م</small></span>
          </a>
          <div class="header-actions">
            <button class="icon-btn" type="button" id="themeToggle" aria-label="تبديل الوضع الليلي"></button>
            <a class="icon-btn" href="my-orders.html" aria-label="طلباتي">${ic.box}</a>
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
          <a href="my-orders.html">طلباتي<span>←</span></a>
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
            <p>شنطة واحدة، ستة أمزجة، وسعر واحد. بنصنع قطعة تنفع كل يوم وكل لبس.</p>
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
            <a href="my-orders.html">طلباتي</a>
          </div>
          <div class="footer-col">
            <h3>المساعدة</h3>
            <a href="faq.html">الأسئلة الشائعة</a>
            <a href="shipping.html">الشحن والتوصيل</a>
            <a href="returns.html">الاستبدال والاسترجاع</a>
            <a href="contact.html">تواصل معنا</a>
          </div>
          <div class="footer-col">
            <h3>معلومات</h3>
            <a href="about.html">عن البراند</a>
            <a href="terms.html">شروط الاستخدام</a>
            <a href="privacy.html">الخصوصية</a>
            <a href="return.html">طلب استبدال</a>
          </div>
        </div>
        <div class="footer-bottom">
          <span>© 2027 G-LINE — كل الحقوق محفوظة</span>
          <div class="pay-badges">
            <span class="pay-badge">InstaPay</span>
            <span class="pay-badge">Vodafone Cash</span>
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
        <a href="my-orders.html" class="tab" ${activePage === 'orders' ? 'aria-current="page"' : ''}>${ic.box}<span>طلباتي</span></a>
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
      const t0 = performance.now(), dur = 900;
      const step = now => {
        const k = Math.min(1, (now - t0) / dur);
        el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3))).toLocaleString('en-US');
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
      bar.classList.toggle('show', r.bottom < 0);
    };
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    check();
  },

  /* ---------- helpers ---------- */
  stars(n = 5) {
    return Array.from({ length: n }, () => '<svg class="ic ic-sm ic-fill" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21 7 14.2 2 9.3l6.9-1Z"/></svg>').join('');
  },

  swatchHTML(activeId, attrs = '') {
    return this.COLORS.map(c => `
      <button type="button" class="swatch" data-color="${c.id}" aria-pressed="${c.id === activeId}" ${attrs}>
        <span class="dot" style="background:${c.hex}" aria-hidden="true"></span>
        <span>${c.ar}</span>
      </button>`).join('');
  },

};
