/* product — moved out of the HTML so the CSP can drop 'unsafe-inline' */
GLINE.initShell('product');
  GLINE.loadData();

  const params = new URLSearchParams(location.search);
  const requestedColor = params.get('color');
  let currentColorId = GLINE.getColor(requestedColor || 'merlot').id;
  let currentTab = 'studio';
  let qty = 1;

  const defaultViews = c => ([
    { key: 'studio', label: 'ستوديو', src: c.studio, mode: 'cover' },
    { key: 'img', label: 'الشنطة', src: c.img, mode: 'contain' },
    { key: 'side', label: 'من الجنب', src: c.alt, mode: 'cover' },
  ]);
  const viewsOf = c => c.views || defaultViews(c);

  function setQty(d) {
    qty = Math.max(1, Math.min(9, qty + d));
    document.getElementById('qtyVal').textContent = qty;
  }

  function render() {
    const c = GLINE.getColor(currentColorId);
    document.getElementById('crumbColor').textContent = `شنطة G-LINE — ${c.ar}`;
    document.getElementById('stockBadge').textContent = c.stock;
    document.getElementById('prodTitle').textContent = `شنطة G-LINE — ${c.ar}`;
    document.getElementById('prodMeta').textContent = `${c.en} · Pantone ${c.pantone}`;
    document.getElementById('prodDesc').textContent = c.desc;
    document.title = `شنطة G-LINE ${c.ar} | التفاصيل`;

    const price = GLINE.priceOf(c.id) || GLINE.PRICE;
    applyStockState(c);
    renderMarketingBadge(c);

    /* per-colour metadata + structured data (title, description, og, canonical, Product/Offer) */
    if (window.GLINESEO) {
      const abs = p => GLINESEO.domain + '/' + String(p || '').replace(/^\.?\//, '');
      const url = GLINESEO.domain + '/product.html?color=' + encodeURIComponent(c.id);
      const stockText = /خلص|نفد|غير متاح/.test(String(c.stock || '')) ? 'مش متوفر دلوقتي' : 'متوفر';
      GLINESEO.setMeta({
        title: `شنطة G-LINE ${c.ar} — ${price} ج.م | ${c.en}`,
        description: `شنطة G-LINE بلون ${c.ar} (${c.en}) — ${price} ج.م. موديل baguette بجلد صناعي مات وأزرار ذهبية، ${stockText}، وشحن لكل محافظات مصر.`,
        canonical: url,
        type: 'product',
        image: abs(c.studio || c.img),
      });
      GLINESEO.breadcrumbs([
        { name: 'الرئيسية', url: '/' },
        { name: 'الشنطة', url: 'product.html' },
        { name: `شنطة G-LINE — ${c.ar}`, url },
      ]);
      GLINESEO.product({
        id: c.id,
        sku: 'GL-' + String(c.id).toUpperCase(),
        name: c.ar,
        nameEn: c.en,
        description: c.desc,
        image: abs(c.img || c.studio),
        imageAlt: abs(c.studio || c.alt),
        color: c.en,
        stock: c.stock,
        price,
        url,
      });
    }
    const prodPrice = document.getElementById('prodPrice');
    if (prodPrice) prodPrice.innerHTML = `${price} <span>ج.م</span>`;
    const stickyPrice = document.getElementById('stickyPrice');
    if (stickyPrice) stickyPrice.textContent = `${price} ج.م`;

    const box = document.getElementById('mainBox');
    const img = document.getElementById('mainImg');
    const views = viewsOf(c);
    const tab = views.find(t => t.key === currentTab) || views[0];
    currentTab = tab.key;
    box.classList.remove('contain', 'zoom', 'is-angle');
    if (tab.mode === 'contain') box.classList.add('contain');
    img.src = tab.src;
    img.alt = `شنطة G-LINE — ${c.ar} · ${tab.label}`;
    const altImg = document.getElementById('altImg');
    if (altImg) {
      altImg.src = c.alt;
      box.classList.toggle('is-angle', tab.key === 'angle' || tab.key === 'side');
    }

    const row = document.getElementById('thumbRow');
    row.classList.toggle('four', views.length === 4);
    row.innerHTML = views.map(t => `
      <button type="button" class="thumb" aria-pressed="${currentTab === t.key}" data-ev="click" data-fn="pickTab" data-args='[${JSON.stringify(GLINE.esc(t.key))}]' aria-label="${GLINE.esc(t.label)}">
        <img src="${GLINE.esc(t.src)}" alt="${GLINE.esc(t.label)}" loading="lazy" />
      </button>`).join('');

    const wrap = document.getElementById('swatchWrap');
    wrap.innerHTML = GLINE.swatchHTML(currentColorId);
    wrap.querySelectorAll('.swatch').forEach(b => b.onclick = () => pickColor(b.dataset.color));

    document.getElementById('otherGrid').innerHTML = GLINE.COLORS.filter(x => x.id !== c.id).slice(0, 3).map((x, i) => `
      <article class="pcard">
        <a class="pcard-media" href="product.html?color=${encodeURIComponent(x.id)}" aria-label="شنطة G-LINE — ${GLINE.esc(x.ar)}">
          <span class="pcard-num">0${i + 1}</span>
          <img class="cut" src="${GLINE.esc(x.img)}" width="700" height="700" alt="شنطة G-LINE — ${GLINE.esc(x.ar)}" loading="lazy" />
          <img class="alt" src="${GLINE.esc(x.alt)}" width="1200" height="1200" alt="" aria-hidden="true" loading="lazy" />
          <span class="pcard-dot" style="background:${GLINE.esc(x.hex)}" aria-hidden="true"></span>
        </a>
        <span class="pcard-en">${GLINE.esc(x.en)}</span>
        <h3><a href="product.html?color=${encodeURIComponent(x.id)}">شنطة G-LINE — ${GLINE.esc(x.ar)}</a></h3>
        <div class="pcard-price">${GLINE.priceOf(x.id)} <span>ج.م</span></div>
      </article>`).join('');
  }

  /* a sold-out colour cannot be added to the cart — the server refuses it too */
  function applyStockState(c) {
    const out = !!c.outOfStock;
    const addBtn = document.getElementById('addBtn');
    const buyBtn = document.getElementById('buyNowBtn');
    const sticky = document.getElementById('stickyAdd');
    const badge = document.getElementById('stockBadge');
    [addBtn, buyBtn, sticky].forEach(b => {
      if (!b) return;
      b.disabled = out;
      b.style.opacity = out ? '.55' : '';
      b.style.cursor = out ? 'not-allowed' : '';
    });
    if (addBtn) addBtn.innerHTML = out ? '<i class="fas fa-ban"></i> نفد المخزون' : (addBtn.dataset.label || addBtn.innerHTML);
    if (buyBtn) buyBtn.textContent = out ? 'نفد المخزون' : (buyBtn.dataset.label || buyBtn.textContent);
    if (badge) {
      badge.textContent = out ? 'نفد المخزون' : c.stock;
      badge.style.background = out ? '#FDE7EA' : '';
      badge.style.color = out ? '#B3243B' : '';
    }
  }

  /* the marketing label sits beside the stock line, never instead of it */
  function renderMarketingBadge(c) {
    const host = document.getElementById('stockBadge');
    if (!host) return;
    let chip = document.getElementById('marketingBadge');
    if (!c.badge) { if (chip) chip.remove(); return; }
    if (!chip) {
      chip = document.createElement('span');
      chip.id = 'marketingBadge';
      chip.className = 'badge-oos';
      chip.style.marginInlineStart = '8px';
      chip.style.background = 'var(--brand-soft, #FBE7EE)';
      chip.style.color = 'var(--brand-deep, #8C1B44)';
      chip.style.borderColor = 'var(--brand-line, #F3C6CE)';
      host.parentNode.insertBefore(chip, host.nextSibling);
    }
    chip.textContent = c.badge;
  }

  function pickTab(tab) { currentTab = tab; render(); }
  function pickColor(id) {
    currentColorId = id;
    history.replaceState(null, '', `product.html?color=${id}`);
    render();
  }

  document.getElementById('addBtn').onclick = () => GLINE.addToCart(currentColorId, qty);
  document.getElementById('buyNowBtn').onclick = () => {
    GLINE.addToCart(currentColorId, qty);
    location.href = 'checkout.html';
  };

  const stickyAdd = document.getElementById('stickyAdd');
  if (stickyAdd) stickyAdd.onclick = () => GLINE.addToCart(currentColorId, qty);

  const specData = [
    { ic: 'ruler',  k: 'المقاس',    v: GLINE.SPECS[0].v },
    { ic: 'swatch', k: 'الخامة',    v: GLINE.SPECS[1].v },
    { ic: 'truck',  k: 'الشحن',     v: 'حسب المحافظة — من 1 لـ 6 أيام عمل' },
    { ic: 'box',    k: 'مصاريف الشحن', v: '80 ج.م · 120 ج.م للصعيد والحدودية' },
  ];
  document.getElementById('specGrid').innerHTML = specData.map(sp => `
    <div class="spec">
      <span class="spec-ic">${GLINE.ic[sp.ic]}</span>
      <span class="spec-copy"><b>${sp.k}</b><span>${sp.v}</span></span>
    </div>`).join('');

  render();
  GLINE.refreshReveals();

  /* the admin panel may own the catalogue — re-render when live data lands */
  GLINE.onData(() => {
    /* the built-in catalogue is shorter than the live one, so a deep link to a
       colour the admin added later must be re-resolved once the data lands */
    if (requestedColor && GLINE.COLORS.some(c => c.id === requestedColor)) currentColorId = requestedColor;
    if (!GLINE.COLORS.some(c => c.id === currentColorId)) currentColorId = GLINE.COLORS[0].id;
    render();
    GLINE.refreshReveals();
  });
