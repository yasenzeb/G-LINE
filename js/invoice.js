/* invoice — moved out of the HTML so the CSP can drop 'unsafe-inline' */
GLINE.initShell('orders');
  GLINE.loadData().then(buildInvoice);

  function fmtDate(iso) {
    if (!iso) return '';
    try { return new Date(iso).toLocaleDateString('ar-EG', { day: '2-digit', month: 'long', year: 'numeric' }); }
    catch { return String(iso); }
  }

  async function buildInvoice() {
    const qs = new URLSearchParams(location.search);
    const id = qs.get('id');
    /* the customer's own phone unlocks the full name/address; without it the API masks them */
    let knownPhone = qs.get('phone') || '';
    if (!knownPhone) {
      try {
        const last = JSON.parse(sessionStorage.getItem('gline_last_order') || 'null');
        if (last && last.code === id && last.phone) knownPhone = last.phone;
      } catch (e) {}
    }
    if (!knownPhone) {
      const local = GLINE.getOrders().find(o => o.id === id);
      if (local && local.phone) knownPhone = local.phone;
    }
    const wrap = document.getElementById('invoiceWrap');

    let order = null;
    if (GLINE.API && id) {
      const remote = await GLINE.fetchOrder(id, knownPhone);
      if (remote) {
        order = {
          id: remote.code,
          date: fmtDate(remote.created_at),
          eta: remote.eta || '',
          status: remote.status_label || remote.status,
          name: remote.customer_name,
          phone: remote.phone,
          governorate: remote.governorate,
          method: remote.payment_method,
          items: remote.items || [],
          shipping: remote.shipping,
          total: remote.total,
        };
      }
    }
    if (!order) order = GLINE.getOrders().find(o => o.id === id);

    if (!order) {
      wrap.innerHTML = `
        <div class="panel empty">
          <h2>مفيش فاتورة بالرقم ده</h2>
          <p>اتأكدي من رقم الطلب، أو ارجعي لصفحة طلباتي.</p>
          <a href="track.html" class="btn btn-primary">طلباتي</a>
        </div>`;
      return;
    }

    const e = GLINE.esc;
    const money = v => (Number(v) || 0).toLocaleString('en-US');
    const items = Array.isArray(order.items) ? order.items : [];

    wrap.innerHTML = `
      <div class="panel">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;border-bottom:1px solid var(--hair);padding-bottom:var(--s4);margin-bottom:var(--s5)">
          <div style="display:flex;align-items:center;gap:12px">
            <img src="./gl-logo.webp" width="52" height="52" alt="G-LINE" style="border-radius:14px" />
            <div>
              <h1 style="font-size:var(--t-xl)">وصلنا طلبك <bdi>${e(order.id)}</bdi></h1>
              <div style="font-size:var(--t-xs);color:var(--muted-2)">${e(order.date)} · ${e(order.eta)}</div>
            </div>
          </div>
          <span class="status-pill">${e(order.status)}</span>
        </div>

        <div class="grid-2" style="font-size:var(--t-sm);margin-bottom:var(--s5)">
          <div><span style="color:var(--muted-2)">العميلة:</span> <strong>${e(order.name) || '—'}</strong></div>
          <div><span style="color:var(--muted-2)">الموبايل:</span> <strong><bdi dir="ltr">${e(order.phone) || '—'}</bdi></strong></div>
          <div><span style="color:var(--muted-2)">المحافظة:</span> <strong>${e(order.governorate) || '—'}</strong></div>
          <div><span style="color:var(--muted-2)">الدفع:</span> <strong>${e(order.method) || '—'}</strong></div>
        </div>

        <div style="border-top:1px solid var(--hair);padding-top:var(--s4)">
          ${items.map(i => `
            <div class="sum-line"><span>شنطة G-LINE — ${e(i.name)} (×${Number(i.qty) || 1})</span><strong>${money((Number(i.qty) || 1) * (Number(i.price) || 0))} ج.م</strong></div>`).join('')}
          <div class="sum-line"><span>الشحن</span><strong>${money(order.shipping)} ج.م</strong></div>
          <div class="sum-total"><span>الإجمالي</span><span style="color:var(--brand)">${money(order.total)} ج.م</span></div>
        </div>

        <p class="hint" style="margin-top:var(--s4)">طلبك بيتأكد بعد ما نراجع الإيصال، وهنتواصل معاكي على الموبايل.</p>

        <div class="no-print" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:var(--s5)">
          <button type="button" class="btn btn-primary" data-ev="click" data-fn="window.print">طباعة الفاتورة</button>
          <a href="track.html" class="btn btn-ghost">متابعة طلباتي</a>
          <a href="index.html" class="btn btn-ghost">العودة للمتجر</a>
        </div>
      </div>`;
  }
