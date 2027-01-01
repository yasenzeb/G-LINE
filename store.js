/* ============================================================
   G-LINE SHARED STORE, DATA, THEME, CART & MOTION ENGINE
   ============================================================ */

window.GLINE = {
  PRICE: 700,
  CART_KEY: 'gline_cart_v1',
  ORDERS_KEY: 'gline_orders_v1',
  RETURNS_KEY: 'gline_returns_v1',
  THEME_KEY: 'gline_theme_v1',
  PHONE_KEY: 'gline_customer_phone',

  PAY_INFO: {
    instapay: { label: 'إنستاباي', value: 'gline.eg@instapay', hint: 'حوّلي الإجمالي على عنوان إنستاباي ده وارفعي صورة الإيصال:' },
    vfcash:   { label: 'فودافون كاش', value: '0100 123 4567', hint: 'حوّلي الإجمالي على محفظة فودافون كاش وارفعي صورة الإيصال:' },
  },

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
    { id: 'merlot',    ar: 'نبيتي / بوردو', en: 'Merlot',        hex: '#6B1F2A', pantone: '19-1534 TCX', stock: 'متوفر — 9 قطع',  desc: 'درجة عميقة وراقية تناسب خروجات المساء واللبس الكلاسيكي.', cutout: './assets/cutouts/bag-merlot.png',    flatlay: './assets/real-bags/flatlay-merlot.jpg',    collage: './assets/real-bags/collage-merlot.jpg' },
    { id: 'yellow',    ar: 'أصفر زبدي',     en: 'Mellow Yellow', hex: '#EBD69F', pantone: '12-0720 TCX', stock: 'متوفر — 6 قطع',  desc: 'لون هادي وفرش يضيف لمسة صيفية لطيفة على أي أوتفيت.',     cutout: './assets/cutouts/bag-yellow.png',    flatlay: './assets/real-bags/flatlay-yellow.jpg',    collage: './assets/real-bags/collage-yellow.jpg' },
    { id: 'olive',     ar: 'زيتي',          en: 'Olive Branch',  hex: '#5A5A42', pantone: '18-0627 TCX', stock: 'الأكثر مبيعاً',  desc: 'درجة ترابية ترند جداً وتليق مع البيج، الأسود، والجينز.', cutout: './assets/cutouts/bag-olive.png',     flatlay: './assets/real-bags/collage-olive.jpg',     collage: './assets/real-bags/collage-olive.jpg' },
    { id: 'chocolate', ar: 'بني شوكولاتة',  en: 'Chocolate',     hex: '#4F3C35', pantone: 'Classic Tone',stock: 'متوفر — 7 قطع',  desc: 'دافي وفخم — بديل شيك جداً للأسود في الإطلالات اليومية.',  cutout: './assets/cutouts/bag-chocolate.png', flatlay: './assets/real-bags/flatlay-chocolate.jpg', collage: './assets/real-bags/collage-chocolate.jpg' },
    { id: 'cream',     ar: 'بيج كريمي',     en: 'Cream / Beige', hex: '#D3BFA6', pantone: 'Neutral Tone',stock: 'متوفر — 11 قطعة',desc: 'القطعة الأساسية اللي بتمشي مع كل الألوان في دولابك.',     cutout: './assets/cutouts/bag-cream.png',     flatlay: './assets/real-bags/flatlay-cream.jpg',     collage: './assets/real-bags/flatlay-cream.jpg' },
    { id: 'black',     ar: 'أسود',          en: 'Black',         hex: '#2F2F2D', pantone: 'Timeless',    stock: 'متوفر — 14 قطعة',desc: 'الكلاسيك اللي مينفعش يغيب — عملي لكل يوم وكل مناسبة.',   cutout: './assets/cutouts/bag-black.png',     flatlay: './assets/real-bags/flatlay-black.jpg',     collage: './assets/real-bags/collage-black.jpg' },
  ],

  REVIEWS: [
    { name: 'مريم طارق', city: 'القاهرة', color: 'زيتي', text: 'الخامة تحفة بجد والشكل على الكتف أشيك من الصور، وتشيل الموبايل والمحفظة بسهولة.' },
    { name: 'سلمى خالد', city: 'الجيزة', color: 'نبيتي', text: 'طلبت Merlot ووصلتني تاني يوم! تفاصيل الأزرار الذهبي والخياطة نضيفة جداً.' },
    { name: 'نوران علي', city: 'الإسكندرية', color: 'أصفر زبدي', text: 'لون هادي أوي وبيليق على الصيف. تجربة الطلب ورفع الإيصال كانت في ثواني.' },
    { name: 'ملك محمود', city: 'المنصورة', color: 'بني شوكولاتة', text: 'دي تاني مرة أطلب من G-LINE — ب 700 جنيه قيمة مقابل سعر ممتازة.' },
  ],

  getColor(id) {
    return this.COLORS.find(c => c.id === id) || this.COLORS[0];
  },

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
    if (ex) ex.qty += qty;
    else cart.push({ id: colorId, qty });
    this.saveCart(cart);
    const c = this.getColor(colorId);
    this.toast(`تمت إضافة «${c.ar}» إلى الحقيبة`);
  },

  getCartCount() {
    return this.getCart().reduce((s, i) => s + i.qty, 0);
  },

  getCartSubtotal() {
    return this.getCart().reduce((s, i) => s + i.qty * this.PRICE, 0);
  },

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
    const count = this.getCartCount();
    document.querySelectorAll('[data-cart-badge]').forEach(el => { el.textContent = count; });
  },

  toast(msg) {
    let t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => t.classList.remove('show'), 2300);
  },

  initShell(activePage) {
    const marqueeHTML = `
      <div class="announcement-bar" aria-label="تنبيهات المتجر">
        <div class="marquee-track">
          <span class="marquee-item">شحن لكل محافظات مصر خلال 1–4 أيام</span><span class="marquee-sep">|</span>
          <span class="marquee-item">الدفع إنستاباي أو فودافون كاش</span><span class="marquee-sep">|</span>
          <span class="marquee-item">استبدال مجاني خلال 14 يوم</span><span class="marquee-sep">|</span>
          <span class="marquee-item">شحن لكل محافظات مصر خلال 1–4 أيام</span><span class="marquee-sep">|</span>
          <span class="marquee-item">الدفع إنستاباي أو فودافون كاش</span><span class="marquee-sep">|</span>
          <span class="marquee-item">استبدال مجاني خلال 14 يوم</span><span class="marquee-sep">|</span>
        </div>
      </div>`;

    const sunSvg = '<svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
    const moonSvg = '<svg class="icon" viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>';

    const headerHTML = `
      <div class="scroll-progress" id="scrollProgress"></div>
      ${marqueeHTML}
      <header class="site-header">
        <div class="container header-inner">
          <nav class="nav-links" aria-label="التنقل الرئيسي">
            <a href="index.html" class="${activePage === 'home' ? 'active' : ''}">الرئيسية</a>
            <a href="index.html#collection">المجموعة</a>
            <a href="product.html" class="${activePage === 'product' ? 'active' : ''}">تفاصيل الشنطة</a>
            <a href="my-orders.html" class="${activePage === 'orders' ? 'active' : ''}">طلباتي</a>
            <a href="return.html" class="${activePage === 'return' ? 'active' : ''}">استبدال منتج</a>
          </nav>

          <a href="index.html" class="brand-logo" aria-label="G-LINE الرئيسية">
            <img src="./assets/gline-logo.jpg" alt="G-LINE" />
          </a>

          <div class="header-actions">
            <button class="icon-btn" type="button" id="themeToggle" aria-label="تبديل الوضع"></button>
            <a class="icon-btn" href="my-orders.html" aria-label="طلباتي">
              <svg class="icon" viewBox="0 0 24 24"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/></svg>
            </a>
            <a class="icon-btn" href="cart.html" aria-label="الحقيبة">
              <svg class="icon" viewBox="0 0 24 24"><path d="M6 8h12l1 12H5L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>
              <span class="badge-count" data-cart-badge>0</span>
            </a>
          </div>
        </div>
      </header>`;

    const footerHTML = `
      <div class="container">
        <footer class="site-footer">
          <div class="footer-logo"><img src="./assets/gline-logo.jpg" alt="G-LINE" /></div>
          <div class="footer-cols">
            <div>
              <h4>التصفح</h4>
              <ul>
                <li><a href="index.html">الرئيسية</a></li>
                <li><a href="product.html">شنطة G-LINE</a></li>
                <li><a href="cart.html">الحقيبة</a></li>
              </ul>
            </div>
            <div>
              <h4>الطلبات والخدمة</h4>
              <ul>
                <li><a href="my-orders.html">تتبع طلباتي</a></li>
                <li><a href="return.html">استبدال خلال 14 يوم</a></li>
                <li><a href="checkout.html">إتمام الطلب</a></li>
              </ul>
            </div>
            <div>
              <h4>عن G-LINE</h4>
              <ul>
                <li>«بصمتك الخاصة.. لأنكِ تستاهلي تكوني مميزة في كل تفصيلة.»</li>
                <li><a href="https://www.tiktok.com/@g_line1110" target="_blank" rel="noopener">TikTok @g_line1110</a></li>
                <li><a href="https://www.instagram.com/gs2315312/" target="_blank" rel="noopener">Instagram</a></li>
              </ul>
            </div>
          </div>
          <div class="footer-bottom">
            <span>© 2027 G-LINE — جميع الحقوق محفوظة</span>
            <div class="payment-badges">
              <span class="pay-badge">InstaPay</span>
              <span class="pay-badge">Vodafone Cash</span>
            </div>
          </div>
        </footer>
      </div>
      <div class="mobile-spacer"></div>
      <nav class="mobile-bottom-bar" aria-label="تنقل الموبايل">
        <a href="index.html" class="mob-tab ${activePage === 'home' ? 'active' : ''}">
          <svg class="icon" viewBox="0 0 24 24"><path d="m3 10.5 9-7 9 7V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z"/></svg>
          <span>الرئيسية</span>
        </a>
        <a href="product.html" class="mob-tab ${activePage === 'product' ? 'active' : ''}">
          <svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r="1"/><circle cx="15" cy="10" r="1"/><circle cx="12" cy="14" r="1"/></svg>
          <span>الشنطة</span>
        </a>
        <a href="my-orders.html" class="mob-tab ${activePage === 'orders' ? 'active' : ''}">
          <svg class="icon" viewBox="0 0 24 24"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/></svg>
          <span>طلباتي</span>
        </a>
        <a href="cart.html" class="mob-tab ${activePage === 'cart' ? 'active' : ''}">
          <svg class="icon" viewBox="0 0 24 24"><path d="M6 8h12l1 12H5L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>
          <span class="mob-badge" data-cart-badge>0</span>
          <span>السلة</span>
        </a>
      </nav>
      <div class="toast" id="toast"></div>`;

    const hSlot = document.getElementById('shellHeader');
    const fSlot = document.getElementById('shellFooter');
    if (hSlot) hSlot.innerHTML = headerHTML;
    if (fSlot) fSlot.innerHTML = footerHTML;

    // Theme
    const toggle = document.getElementById('themeToggle');
    const applyTheme = t => {
      document.documentElement.setAttribute('data-theme', t);
      if (toggle) toggle.innerHTML = t === 'dark' ? sunSvg : moonSvg;
      try { localStorage.setItem(this.THEME_KEY, t); } catch {}
    };
    let saved = 'light';
    try { saved = localStorage.getItem(this.THEME_KEY) || 'light'; } catch {}
    applyTheme(saved);
    if (toggle) {
      toggle.onclick = () => {
        const cur = document.documentElement.getAttribute('data-theme') || 'light';
        applyTheme(cur === 'dark' ? 'light' : 'dark');
      };
    }

    this.syncBadges();
    this.initMotion();
  },

  initMotion() {
    const progress = document.getElementById('scrollProgress');
    const header = document.querySelector('.site-header');
    window.addEventListener('scroll', () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      if (progress) progress.style.width = h > 0 ? `${(window.scrollY / h) * 100}%` : '0%';
      if (header) header.classList.toggle('scrolled', window.scrollY > 20);
    }, { passive: true });

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || typeof window.gsap === 'undefined') return;
    gsap.registerPlugin(ScrollTrigger);

    if (typeof window.Lenis !== 'undefined') {
      const lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.92 });
      lenis.on('scroll', ScrollTrigger.update);
      const tick = t => lenis.raf(t * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      window.addEventListener('beforeunload', () => {
        gsap.ticker.remove(tick);
        lenis.destroy();
      });
    }

    gsap.utils.toArray('[data-anim]').forEach(el => {
      gsap.from(el, {
        y: 28,
        opacity: 0,
        duration: 0.75,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 86%', once: true },
      });
    });

    if (document.querySelector('.hero-frame img')) {
      gsap.to('.hero-frame img', {
        y: 22,
        ease: 'none',
        scrollTrigger: { trigger: '.hero-frame', start: 'top top', end: 'bottom top', scrub: 1 },
      });
    }
  },
};
