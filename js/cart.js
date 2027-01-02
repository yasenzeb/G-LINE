/* cart — moved out of the HTML so the CSP can drop 'unsafe-inline' */
GLINE.initShell('cart');
  GLINE.loadData();

  function changeQty(id, delta) {
    let cart = GLINE.getCart();
    const item = cart.find(i => i.id === id);
    if (!item) return;
    const color = GLINE.getColor(id);
    if (delta > 0 && color) {
      if (color.outOfStock) { GLINE.toast('اللون ده خلص من المخزون'); return; }
      const max = color.stockQty;
      if (typeof max === 'number' && max > 0 && item.qty + delta > max) {
        GLINE.toast(`المتاح من اللون ده ${max} قطعة بس`);
        return;
      }
    }
    item.qty += delta;
    if (item.qty <= 0) cart = cart.filter(i => i.id !== id);
    GLINE.saveCart(cart);
    renderCartPage();
  }

  function renderCartPage() {
    const wrap = document.getElementById('cartView');
    const cart = GLINE.getCart();

    if (!cart.length) {
      wrap.innerHTML = `
        <div class="panel empty">
          <h2>الحقيبة فاضية</h2>
          <p>لسه ماختارتيش لونك من شنطة G-LINE.</p>
          <a href="index.html#collection" class="btn btn-primary">شوفي السبع ألوان</a>
        </div>`;
      return;
    }

    const sub = GLINE.getCartSubtotal();
    const count = GLINE.getCartCount();

    wrap.innerHTML = `
      <div class="two-col">
        <div class="panel">
          ${cart.map(item => {
            const c = GLINE.getColor(item.id);
            return `
              <div class="cart-row">
                <a href="product.html?color=${encodeURIComponent(c.id)}"><img src="${GLINE.esc(c.studio)}" width="1200" height="1200" alt="شنطة G-LINE — ${GLINE.esc(c.ar)}" /></a>
                <div>
                  <h3><a href="product.html?color=${encodeURIComponent(c.id)}">شنطة G-LINE — ${GLINE.esc(c.ar)}</a></h3>
                  <div class="sub">${GLINE.esc(c.en)}${item.qty > 1 ? ` · ${GLINE.priceOf(c.id)} ج.م للقطعة` : ''}</div>
                  ${c.outOfStock ? '<div class="badge-oos" style="margin-top:6px">نفد المخزون — شيله من الحقيبة عشان تكمّل</div>' : ''}
                  <div class="qty" style="margin-top:8px">
                    <button type="button" data-ev="click" data-fn="changeQty" data-args='[${JSON.stringify(c.id)},-1]' aria-label="تقليل">−</button>
                    <output>${item.qty}</output>
                    <button type="button" data-ev="click" data-fn="changeQty" data-args='[${JSON.stringify(c.id)},1]' aria-label="زيادة" ${c.outOfStock ? 'disabled style="opacity:.45;cursor:not-allowed"' : ''}>+</button>
                  </div>
                </div>
                <div>
                  <div class="cart-line-total">${item.qty * GLINE.priceOf(c.id)} ج.م</div>
                  <button type="button" class="remove-btn" data-ev="click" data-fn="changeQty" data-args='[${JSON.stringify(c.id)},-99]'>حذف</button>
                </div>
              </div>`;
          }).join('')}
        </div>

        <aside class="panel sticky-side">
          <h2 style="font-size:var(--t-lg);margin-bottom:var(--s4)">ملخص الحقيبة</h2>
          <div class="sum-line"><span>عدد القطع</span><strong>${count}</strong></div>
          <div class="sum-line"><span>المجموع الفرعي</span><strong>${sub} ج.م</strong></div>
          <div class="sum-line"><span>الشحن</span><span>بيتحسب حسب المحافظة</span></div>
          <div class="sum-total"><span>الإجمالي المبدئي</span><span style="color:var(--brand)">${sub} ج.م</span></div>
          <a href="checkout.html" class="btn btn-primary btn-block" style="margin-top:var(--s4)">كمّلي بيانات التوصيل</a>
          <a href="index.html#collection" class="btn btn-ghost btn-block" style="margin-top:var(--s2)">أضيفي لون تاني</a>
        </aside>
      </div>`;
  }

  renderCartPage();
  GLINE.onData(renderCartPage);
