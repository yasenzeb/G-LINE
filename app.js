/* ============================================================
   G-LINE STOREFRONT LOGIC & GSAP + SCROLLTRIGGER + LENIS
   ============================================================ */

const PRICE = 700;
const CART_KEY = 'gline_cart_v1';
const ORDERS_KEY = 'gline_orders_v1';
const THEME_KEY = 'gline_theme_v1';

const PAY_INFO = {
  instapay: { label: 'إنستاباي', value: 'gline.eg@instapay', hint: 'حوّلي الإجمالي على عنوان إنستاباي ده وارفعي صورة الإيصال:' },
  vfcash:   { label: 'فودافون كاش', value: '0100 123 4567', hint: 'حوّلي الإجمالي على محفظة فودافون كاش وارفعي صورة الإيصال:' },
};

const ICONS = {
  heart: '<svg class="icon" viewBox="0 0 24 24"><path d="M19.5 12.6 12 20l-7.5-7.4a5 5 0 0 1 7.1-7.1l.4.4.4-.4a5 5 0 1 1 7.1 7.1Z"/></svg>',
  heartFilled: '<svg class="icon icon-filled" viewBox="0 0 24 24"><path d="M19.5 12.6 12 20l-7.5-7.4a5 5 0 0 1 7.1-7.1l.4.4.4-.4a5 5 0 1 1 7.1 7.1Z"/></svg>',
  bag: '<svg class="icon icon-sm" viewBox="0 0 24 24"><path d="M6 8h12l1 12H5L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
  plus: '<svg class="icon icon-sm" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg class="icon icon-sm" viewBox="0 0 24 24"><path d="M5 12h14"/></svg>',
  trash: '<svg class="icon icon-sm" viewBox="0 0 24 24"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>',
  sun: '<svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  moon: '<svg class="icon" viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>',
};

const COLORS = [
  { id: 'merlot',    ar: 'نبيتي / بوردو', en: 'Merlot',        hex: '#6B1F2A', pantone: '19-1534 TCX', stock: 'متوفر — 9 قطع',  desc: 'درجة عميقة وراقية تناسب خروجات المساء واللبس الكلاسيكي.', cutout: './assets/cutouts/bag-merlot.png',    flatlay: './assets/real-bags/flatlay-merlot.jpg',    collage: './assets/real-bags/collage-merlot.jpg' },
  { id: 'yellow',    ar: 'أصفر زبدي',     en: 'Mellow Yellow', hex: '#EBD69F', pantone: '12-0720 TCX', stock: 'متوفر — 6 قطع',  desc: 'لون هادي وفرش يضيف لمسة صيفية لطيفة على أي أوتفيت.',     cutout: './assets/cutouts/bag-yellow.png',    flatlay: './assets/real-bags/flatlay-yellow.jpg',    collage: './assets/real-bags/collage-yellow.jpg' },
  { id: 'olive',     ar: 'زيتي',          en: 'Olive Branch',  hex: '#5A5A42', pantone: '18-0627 TCX', stock: 'الأكثر مبيعاً',  desc: 'درجة ترابية ترند جداً وتليق مع البيج، الأسود، والجينز.', cutout: './assets/cutouts/bag-olive.png',     flatlay: './assets/real-bags/collage-olive.jpg',     collage: './assets/real-bags/collage-olive.jpg' },
  { id: 'chocolate', ar: 'بني شوكولاتة',  en: 'Chocolate',     hex: '#4F3C35', pantone: 'Classic Tone',stock: 'متوفر — 7 قطع',  desc: 'دافي وفخم — بديل شيك جداً للأسود في الإطلالات اليومية.',  cutout: './assets/cutouts/bag-chocolate.png', flatlay: './assets/real-bags/flatlay-chocolate.jpg', collage: './assets/real-bags/collage-chocolate.jpg' },
  { id: 'cream',     ar: 'بيج كريمي',     en: 'Cream / Beige', hex: '#D3BFA6', pantone: 'Neutral Tone',stock: 'متوفر — 11 قطعة',desc: 'القطعة الأساسية اللي بتمشي مع كل الألوان في دولابك.',     cutout: './assets/cutouts/bag-cream.png',     flatlay: './assets/real-bags/flatlay-cream.jpg',     collage: './assets/real-bags/flatlay-cream.jpg' },
  { id: 'black',     ar: 'أسود',          en: 'Black',         hex: '#2F2F2D', pantone: 'Timeless',    stock: 'متوفر — 14 قطعة',desc: 'الكلاسيك اللي مينفعش يغيب — عملي لكل يوم وكل مناسبة.',   cutout: './assets/cutouts/bag-black.png',     flatlay: './assets/real-bags/flatlay-black.jpg',     collage: './assets/real-bags/collage-black.jpg' },
];

const REVIEWS = [
  { name: 'مريم طارق', city: 'القاهرة', color: 'زيتي', text: 'الخامة تحفة بجد والشكل على الكتف أشيك من الصور، وتشيل الموبايل والمحفظة بسهولة.' },
  { name: 'سلمى خالد', city: 'الجيزة', color: 'نبيتي', text: 'طلبت Merlot ووصلتني تاني يوم! تفاصيل الأزرار الذهبي والخياطة نضيفة جداً.' },
  { name: 'نوران علي', city: 'الإسكندرية', color: 'أصفر زبدي', text: 'لون هادي أوي وبيليق على الصيف. تجربة الطلب ورفع الإيصال كانت في ثواني.' },
  { name: 'ملك محمود', city: 'المنصورة', color: 'بني شوكولاتة', text: 'دي تاني مرة أطلب من G-LINE — ب 700 جنيه بصراحة قيمة مقابل سعر ممتازة.' },
];

let selectedColorId = 'merlot';
let activeMediaTab = 'cutout';
let cart = [];
try { cart = JSON.parse(localStorage.getItem(CART_KEY) || '[]'); } catch { cart = []; }
let wishlist = new Set();
let selectedPayment = 'instapay';
let lenisInstance = null;

// DOM Refs
const moodStrip = document.getElementById('moodStrip');
const productsGrid = document.getElementById('productsGrid');
const reviewsGrid = document.getElementById('reviewsGrid');
const featuredMedia = document.getElementById('featuredMedia');
const featuredImg = document.getElementById('featuredImg');
const featuredTitle = document.getElementById('featuredTitle');
const featuredColorMeta = document.getElementById('featuredColorMeta');
const featuredStock = document.getElementById('featuredStock');
const featuredDesc = document.getElementById('featuredDesc');
const featuredWishBtn = document.getElementById('featuredWishBtn');
const cartCountEl = document.getElementById('cartCount');
const wishCountEl = document.getElementById('wishCount');
const cartDrawer = document.getElementById('cartDrawer');
const cartBody = document.getElementById('cartBody');
const cartSubtotalEl = document.getElementById('cartSubtotal');
const overlay = document.getElementById('overlay');
const checkoutModal = document.getElementById('checkoutModal');
const toastEl = document.getElementById('toast');
const toastText = document.getElementById('toastText');
const headerEl = document.querySelector('.site-header');
const scrollProgress = document.getElementById('scrollProgress');
const themeToggle = document.getElementById('themeToggle');

function showToast(msg) {
  toastText.textContent = msg;
  toastEl.classList.add('show');
  setTimeout(() => toastEl.classList.remove('show'), 2300);
}

function pulseBadge(el) {
  el.classList.remove('pop');
  void el.offsetWidth;
  el.classList.add('pop');
}

function getSelectedColor() {
  return COLORS.find(c => c.id === selectedColorId) || COLORS[0];
}

function renderMoodStrip() {
  moodStrip.innerHTML = COLORS.map(c => `
    <button type="button" class="mood-pill ${c.id === selectedColorId ? 'active' : ''}" data-id="${c.id}">
      <div class="mood-swatch" style="background:${c.hex}"></div>
      <div class="ar">${c.ar}</div>
      <div class="en">${c.en}</div>
    </button>
  `).join('');

  moodStrip.querySelectorAll('.mood-pill').forEach(btn => {
    btn.onclick = () => {
      selectedColorId = btn.dataset.id;
      renderMoodStrip();
      renderFeatured(true);
    };
  });
}

function renderFeatured(animate = false) {
  const c = getSelectedColor();
  const applyContent = () => {
    featuredImg.src = c[activeMediaTab];
    featuredImg.alt = `شنطة G-LINE - ${c.ar}`;
    featuredMedia.classList.toggle('cover-mode', activeMediaTab !== 'cutout');
    featuredImg.classList.remove('switching');
  };
  if (animate) {
    featuredImg.classList.add('switching');
    setTimeout(applyContent, 160);
  } else {
    applyContent();
  }
  featuredTitle.textContent = `شنطة G-LINE — ${c.ar}`;
  featuredColorMeta.innerHTML = `اللون: <strong>${c.en}</strong> &bull; كود البانتون: <strong>${c.pantone}</strong>`;
  featuredStock.textContent = c.stock;
  featuredDesc.textContent = c.desc;
  featuredWishBtn.classList.toggle('liked', wishlist.has(c.id));
  featuredWishBtn.innerHTML = wishlist.has(c.id) ? ICONS.heartFilled : ICONS.heart;

  document.querySelectorAll('.media-tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.tab === activeMediaTab);
  });
}

function renderProductsGrid() {
  productsGrid.innerHTML = COLORS.map(c => {
    const liked = wishlist.has(c.id);
    return `
      <article class="product-card" data-grid-card>
        <div class="product-img-box" data-select="${c.id}">
          <span class="card-badge">${c.en}</span>
          <span class="card-swatch-dot" style="background:${c.hex}" title="${c.ar}"></span>
          <img class="img-front" src="${c.cutout}" alt="شنطة G-LINE - ${c.ar}" loading="lazy" />
          <img class="img-back" src="${c.flatlay}" alt="فلات لاي شنطة G-LINE - ${c.ar}" loading="lazy" />
        </div>
        <div class="card-cat">شنطة كتف baguette</div>
        <h3 class="card-title">شنطة G-LINE — ${c.ar}</h3>
        <div class="card-price">${PRICE} ج.م</div>
        <div class="card-actions">
          <button type="button" class="card-add-btn" data-add="${c.id}">
            ${ICONS.bag}
            <span>إضافة للسلة</span>
          </button>
          <button type="button" class="card-wish-btn ${liked ? 'liked' : ''}" data-wish="${c.id}" aria-label="إضافة للمفضلة">
            ${liked ? ICONS.heartFilled : ICONS.heart}
          </button>
        </div>
      </article>
    `;
  }).join('');

  productsGrid.querySelectorAll('[data-select]').forEach(el => {
    el.onclick = () => {
      selectedColorId = el.dataset.select;
      activeMediaTab = 'cutout';
      renderMoodStrip();
      renderFeatured(true);
      document.getElementById('featuredSection').scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
  });

  productsGrid.querySelectorAll('[data-add]').forEach(btn => {
    btn.onclick = () => addToCart(btn.dataset.add);
  });

  productsGrid.querySelectorAll('[data-wish]').forEach(btn => {
    btn.onclick = () => toggleWish(btn.dataset.wish);
  });
}

function renderReviews() {
  const starSvg = '<svg class="icon icon-sm icon-filled" viewBox="0 0 24 24"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21 7 14.2 2 9.3l6.9-1Z"/></svg>';
  reviewsGrid.innerHTML = REVIEWS.map(r => `
    <article class="review-card" data-review-card>
      <div class="stars" aria-label="5 من 5 نجوم">${starSvg.repeat(5)}</div>
      <p>«${r.text}»</p>
      <div class="review-meta">
        <strong>${r.name}</strong>
        <span style="color:var(--text-muted);">${r.city} &bull; ${r.color}</span>
      </div>
    </article>
  `).join('');
}

function toggleWish(colorId) {
  if (wishlist.has(colorId)) {
    wishlist.delete(colorId);
    showToast('تمت الإزالة من المفضلة');
  } else {
    wishlist.add(colorId);
    showToast('تمت الإضافة للمفضلة');
  }
  wishCountEl.textContent = wishlist.size;
  pulseBadge(wishCountEl);
  renderFeatured();
  renderProductsGrid();
}

function addToCart(colorId) {
  const existing = cart.find(item => item.id === colorId);
  if (existing) existing.qty += 1;
  else cart.push({ id: colorId, qty: 1 });
  updateCartUI(true);
  const c = COLORS.find(x => x.id === colorId);
  showToast(`تمت إضافة «${c.ar}» للسلة`);
}

function changeQty(colorId, delta) {
  const item = cart.find(i => i.id === colorId);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cart = cart.filter(i => i.id !== colorId);
  updateCartUI();
}

function getSubtotal() {
  return cart.reduce((sum, item) => sum + item.qty * PRICE, 0);
}

function updateCartUI(animateBadge = false) {
  try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch {}
  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  cartCountEl.textContent = count;
  const mobBadge = document.getElementById('mobCartCount');
  if (mobBadge) mobBadge.textContent = count;
  if (animateBadge) pulseBadge(cartCountEl);
  cartSubtotalEl.textContent = `${getSubtotal()} ج.م`;

  if (cart.length === 0) {
    cartBody.innerHTML = `<p style="text-align:center;color:var(--text-muted);padding:44px 0;font-size:13.5px;">سلتك فاضية حالياً — اختاري لونك المفضل من شنطة G-LINE.</p>`;
    document.getElementById('goCheckoutBtn').disabled = true;
    document.getElementById('goCheckoutBtn').style.opacity = '0.5';
  } else {
    document.getElementById('goCheckoutBtn').disabled = false;
    document.getElementById('goCheckoutBtn').style.opacity = '1';
    cartBody.innerHTML = cart.map(item => {
      const c = COLORS.find(x => x.id === item.id);
      return `
        <div class="cart-item">
          <img src="${c.cutout}" alt="${c.ar}" />
          <div>
            <div style="font-size:13.5px;font-weight:700;">شنطة G-LINE — ${c.ar}</div>
            <div style="font-size:12.5px;color:var(--accent-text);font-weight:800;">${PRICE} ج.م</div>
            <div class="qty-controls">
              <button class="qty-btn" type="button" onclick="changeQty('${c.id}', -1)" aria-label="تقليل">${ICONS.minus}</button>
              <span style="font-size:13px;font-weight:800;min-width:18px;text-align:center;">${item.qty}</span>
              <button class="qty-btn" type="button" onclick="changeQty('${c.id}', 1)" aria-label="زيادة">${ICONS.plus}</button>
            </div>
          </div>
          <button type="button" onclick="changeQty('${c.id}', -99)" style="border:none;background:none;color:var(--text-muted);padding:6px;" aria-label="حذف">${ICONS.trash}</button>
        </div>
      `;
    }).join('');
  }
  updateCheckoutSummary();
}

function openCart() {
  cartDrawer.classList.add('open');
  overlay.classList.add('open');
}

function closeAll() {
  cartDrawer.classList.remove('open');
  checkoutModal.classList.remove('open');
  const om = document.getElementById('ordersModal');
  if (om) om.classList.remove('open');
  overlay.classList.remove('open');
}

function getOrders() {
  try { return JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]'); } catch { return []; }
}

function openOrdersModal() {
  const listEl = document.getElementById('ordersList');
  const orders = getOrders();
  if (orders.length === 0) {
    listEl.innerHTML = `<p style="text-align:center;color:var(--text-muted);padding:32px 0;font-size:13.5px;">مفيش طلبات مسجّلة على الجهاز ده حالياً.</p>`;
  } else {
    listEl.innerHTML = orders.map(o => `
      <div class="order-history-item">
        <div class="order-history-top">
          <span>طلب #${o.id}</span>
          <span class="order-status-pill">${o.status}</span>
        </div>
        <div style="color:var(--text-muted);font-size:12px;">${o.items} &bull; ${o.method}</div>
        <div style="font-weight:800;color:var(--accent-text);margin-top:4px;">الإجمالي: ${o.total} ج.م</div>
      </div>
    `).join('');
  }
  cartDrawer.classList.remove('open');
  checkoutModal.classList.remove('open');
  document.getElementById('ordersModal').classList.add('open');
  overlay.classList.add('open');
}

function updatePaymentUI() {
  const info = PAY_INFO[selectedPayment];
  document.getElementById('payHint').textContent = info.hint;
  document.getElementById('payDestVal').textContent = info.value;
}

function updateCheckoutSummary() {
  const shipping = Number(document.getElementById('govSelect').value || 60);
  const subtotal = getSubtotal();
  document.getElementById('coSubtotal').textContent = `${subtotal} ج.م`;
  document.getElementById('coShipping').textContent = `${shipping} ج.م`;
  document.getElementById('coTotal').textContent = `${subtotal + shipping} ج.م`;
}

// Theme Switcher (Light / Dark)
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  themeToggle.innerHTML = theme === 'dark' ? ICONS.sun : ICONS.moon;
  try { localStorage.setItem(THEME_KEY, theme); } catch {}
}

themeToggle.onclick = () => {
  const cur = document.documentElement.getAttribute('data-theme') || 'light';
  applyTheme(cur === 'dark' ? 'light' : 'dark');
};

// Event Wiring
document.querySelectorAll('.media-tab').forEach(tab => {
  tab.onclick = () => { activeMediaTab = tab.dataset.tab; renderFeatured(true); };
});
document.getElementById('featuredAddBtn').onclick = () => addToCart(selectedColorId);
featuredWishBtn.onclick = () => toggleWish(selectedColorId);
document.getElementById('openCartBtn').onclick = openCart;
document.getElementById('openOrdersBtn').onclick = openOrdersModal;
document.getElementById('closeCartBtn').onclick = closeAll;
document.getElementById('closeModalBtn').onclick = closeAll;
overlay.onclick = closeAll;

document.getElementById('goCheckoutBtn').onclick = () => {
  cartDrawer.classList.remove('open');
  document.getElementById('checkoutFormWrap').style.display = 'block';
  document.getElementById('orderSuccess').style.display = 'none';
  updateCheckoutSummary();
  updatePaymentUI();
  checkoutModal.classList.add('open');
};

document.getElementById('govSelect').onchange = updateCheckoutSummary;

document.querySelectorAll('.pay-option').forEach(opt => {
  opt.onclick = () => {
    selectedPayment = opt.dataset.pay;
    document.querySelectorAll('.pay-option').forEach(o => o.classList.toggle('active', o === opt));
    updatePaymentUI();
  };
});

document.getElementById('copyPayBtn').onclick = () => {
  const val = PAY_INFO[selectedPayment].value;
  if (navigator.clipboard) navigator.clipboard.writeText(val).catch(() => {});
  showToast(`تم نسخ ${val}`);
};

document.getElementById('receiptInput').onchange = e => {
  const file = e.target.files[0];
  const prev = document.getElementById('receiptPreview');
  if (file) { prev.src = URL.createObjectURL(file); prev.style.display = 'block'; }
};

document.getElementById('checkoutForm').onsubmit = e => {
  e.preventDefault();
  const orderId = 'GL-' + Math.floor(1000 + Math.random() * 9000);
  const govShipping = Number(document.getElementById('govSelect').value || 60);
  const total = getSubtotal() + govShipping;
  const itemsLabel = cart.map(i => {
    const c = COLORS.find(x => x.id === i.id);
    return `${c ? c.ar : i.id} (×${i.qty})`;
  }).join('، ');
  const orders = getOrders();
  orders.unshift({ id: orderId, total, items: itemsLabel, method: PAY_INFO[selectedPayment].label, status: 'تم الاستلام' });
  try { localStorage.setItem(ORDERS_KEY, JSON.stringify(orders)); } catch {}
  document.getElementById('confirmOrderId').textContent = orderId;
  document.getElementById('checkoutFormWrap').style.display = 'none';
  document.getElementById('orderSuccess').style.display = 'block';
  cart = [];
  updateCartUI();
};

// ============================================================
// CINEMATIC MOTION: GSAP + ScrollTrigger + Lenis
// Respects prefers-reduced-motion; cleans up on beforeunload.
// ============================================================
function initMotion() {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const preloader = document.getElementById('preloader');
  const preBar = document.getElementById('preloaderBar');

  window.addEventListener('scroll', () => {
    const top = window.scrollY;
    const h = document.documentElement.scrollHeight - window.innerHeight;
    scrollProgress.style.width = h > 0 ? `${(top / h) * 100}%` : '0%';
    headerEl.classList.toggle('scrolled', top > 20);
  }, { passive: true });

  if (reduceMotion || typeof window.gsap === 'undefined') {
    if (preloader) preloader.style.display = 'none';
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  // Smooth scroll transport via Lenis driven by GSAP ticker
  if (typeof window.Lenis !== 'undefined') {
    lenisInstance = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.92 });
    lenisInstance.on('scroll', ScrollTrigger.update);
    const rafFn = (time) => lenisInstance.raf(time * 1000);
    gsap.ticker.add(rafFn);
    gsap.ticker.lagSmoothing(0);
    window.addEventListener('beforeunload', () => {
      gsap.ticker.remove(rafFn);
      lenisInstance.destroy();
    });
  }

  // Opening Curtain Timeline
  const introTl = gsap.timeline({ onComplete: () => { if (preloader) preloader.style.display = 'none'; } });
  if (preloader && preBar) {
    introTl
      .to(preBar, { width: '100%', duration: 0.55, ease: 'power2.inOut' })
      .to(preloader, { yPercent: -100, duration: 0.65, ease: 'power4.inOut' }, '+=0.08');
  }
  introTl.from('.hero-frame', { y: 28, scale: 0.985, opacity: 0, duration: 0.85, ease: 'power3.out' }, '-=0.38');

  // Hero subtle parallax depth (keeps corners unclipped)
  gsap.to('.hero-frame img', {
    y: 24,
    ease: 'none',
    scrollTrigger: {
      trigger: '.hero-frame',
      start: 'top top',
      end: 'bottom top',
      scrub: 1,
    },
  });

  // USP Cards Stagger
  gsap.from('.usp-card', {
    y: 26,
    opacity: 0,
    duration: 0.72,
    stagger: 0.08,
    ease: 'power3.out',
    scrollTrigger: { trigger: '.usp-grid', start: 'top 86%', once: true },
  });

  // Section Headings Masked Line Reveal
  document.querySelectorAll('[data-heading-reveal]').forEach(el => {
    gsap.from(el, {
      yPercent: 110,
      opacity: 0,
      duration: 0.8,
      ease: 'power4.out',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    });
  });

  // Featured Box Reveal
  gsap.from('#featuredSection', {
    y: 34,
    opacity: 0,
    duration: 0.85,
    ease: 'power3.out',
    scrollTrigger: { trigger: '#featuredSection', start: 'top 84%', once: true },
  });

  // Codrops-Inspired Collection Grid Choreography
  gsap.from('[data-grid-card]', {
    y: 42,
    scale: 0.95,
    opacity: 0,
    duration: 0.8,
    stagger: 0.075,
    ease: 'power3.out',
    scrollTrigger: { trigger: '#productsGrid', start: 'top 84%', once: true },
  });

  // Editorial Story Image Scrub Parallax
  gsap.to('.story-media img', {
    yPercent: -10,
    ease: 'none',
    scrollTrigger: {
      trigger: '.story-panel',
      start: 'top bottom',
      end: 'bottom top',
      scrub: 1.1,
    },
  });

  // Reviews Stagger
  gsap.from('[data-review-card]', {
    y: 28,
    opacity: 0,
    duration: 0.75,
    stagger: 0.08,
    ease: 'power3.out',
    scrollTrigger: { trigger: '#reviewsGrid', start: 'top 86%', once: true },
  });

  // Steps Stagger
  gsap.from('.step-card', {
    y: 30,
    opacity: 0,
    duration: 0.75,
    stagger: 0.1,
    ease: 'power3.out',
    scrollTrigger: { trigger: '.steps-grid', start: 'top 86%', once: true },
  });

  // Footer gentle upward handoff
  gsap.from('.site-footer', {
    y: 36,
    opacity: 0,
    duration: 0.85,
    ease: 'power3.out',
    scrollTrigger: { trigger: '.site-footer', start: 'top 92%', once: true },
  });

  window.addEventListener('load', () => ScrollTrigger.refresh());
}

// Init
let savedTheme = 'light';
try { savedTheme = localStorage.getItem(THEME_KEY) || 'light'; } catch {}
applyTheme(savedTheme);
renderMoodStrip();
renderFeatured();
renderProductsGrid();
renderReviews();
updateCartUI();
updatePaymentUI();
initMotion();
