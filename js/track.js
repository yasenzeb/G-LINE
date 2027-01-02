/* track — moved out of the HTML so the CSP can drop 'unsafe-inline' */
GLINE.initShell('orders');
  buildTrack();
  GLINE.loadData();

  const STEPS = [
    { key: 'pending',   icon: '🧾', label: 'تم الطلب' },
    { key: 'confirmed', icon: '📦', label: 'قيد التجهيز' },
    { key: 'shipped',   icon: '🚚', label: 'في الطريق' },
    { key: 'delivered', icon: '🏠', label: 'تم التسليم' },
  ];
  const STATUS_TEXT = {
    pending: 'وصلنا طلبك وهو مستني مراجعة الإيصال والتأكيد.',
    confirmed: 'طلبك اتأكد وبننجهزه للشحن.',
    shipped: 'شنطتك خرجت مع شركة الشحن وهي في الطريق ليكي.',
    delivered: 'تم تسليم الطلب. نتمنى تكون عجبتك.',
    canceled: 'الطلب اتلغى. لو ده مش صح كلمينا.',
  };
  const STATUS_LABEL = {
    pending: 'قيد المراجعة', confirmed: 'مؤكد', shipped: 'تم الشحن',
    delivered: 'تم التسليم', canceled: 'ملغي',
  };

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
  }

  /* phone photos are 3–8MB: shrink to max 1600px JPEG 0.8 before uploading */
  async function shrinkImage(file, maxDim = 1600, quality = 0.8) {
    if (!file || !/^image\//.test(file.type)) throw new Error('الإيصال لازم يكون صورة (JPG أو PNG).');
    if (file.size > 15 * 1024 * 1024) throw new Error('الصورة كبيرة جدًا — اختاري صورة أقل من 15 ميجا.');
    const dataUrl = await new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result);
      r.onerror = rej;
      r.readAsDataURL(file);
    });
    const img = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = dataUrl;
    });
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const cw = Math.max(1, Math.round(img.width * scale));
    const ch = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, 0, 0, cw, ch);
    return canvas.toDataURL('image/jpeg', quality);
  }

  function stepIndex(status) {
    const i = STEPS.findIndex(s => s.key === status);
    return i === -1 ? 0 : i;
  }

  function money(n) { return `${Number(n || 0)} ج.م`; }

  function renderOrder(order) {
    const idx = stepIndex(order.status);
    const pay = (GLINE.PAY_INFO || {});
    const vf = (pay.vfcash && pay.vfcash.value) || '';
    const insta = (pay.instapay && pay.instapay.value) || '';
    const items = Array.isArray(order.items) ? order.items : [];
    const isFull = order.payment_method === 'full';
    /* the COD fee is the part of the total that is neither products nor shipping */
    const codFee = Math.max(0, Number(order.total || 0) - Math.max(0, Number(order.subtotal || 0) - Number(order.discount || 0)) - Number(order.shipping || 0));
    const due = isFull ? Number(order.total || 0) : Number(order.shipping || 0);

    return `
      <div class="panel" style="margin-bottom:var(--s5)">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;border-bottom:1px solid var(--hair);padding-bottom:12px">
          <div>
            <strong style="font-size:var(--t-lg)">طلب <bdi>${esc(order.code)}</bdi></strong>
            <div style="font-size:var(--t-xs);color:var(--muted-2)">${order.date || ''}</div>
          </div>
          <span class="status-pill">${esc(STATUS_LABEL[order.status] || order.status)}</span>
        </div>

        ${order.status === 'canceled' ? '' : `<div class="ship-notice" style="margin-top:var(--s4);margin-bottom:0">
          <svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.3 3.9 2.4 18a1.8 1.8 0 0 0 1.6 2.7h16a1.8 1.8 0 0 0 1.6-2.7L13.7 3.9a1.8 1.8 0 0 0-3.4 0Z"/></svg>
          <div>
            <strong>طلبك وصلنا وهنبدأ نجهزه — عشان يتشحن لازم تحوّل مصاريف الشحن.</strong>
            حوّلي ${money(due)} على فودافون كاش أو إنستاباي <bdi dir="ltr" style="font-weight:800">${vf || '01022106043'}</bdi> وارفعي صورة الإيصال تحت.
          </div>
        </div>`}

        ${order.receipt_state === 'rejected' ? `
        <div class="receipt-rejected" style="margin-top:var(--s4);padding:14px 16px;border:1px solid #dc2626;border-radius:12px;background:#fef2f2;color:#991b1b">
          <b>إيصال التحويل مرفوض.</b>
          <div style="margin-top:6px;font-size:14px">السبب: ${esc(order.receipt_reason || 'مش واضح')}</div>
          <div style="margin-top:6px;font-size:13px">ارفعي صورة واضحة تانية من قسم الدفع تحت، أو كلّمينا على واتساب برقم الطلب.</div>
        </div>` : ''}

        ${order.status === 'canceled' ? `
        <div class="warn-note" style="margin-top:var(--s4);background:#FDECEC;border-color:#F0B4B4;color:#8A1F1F">
          <strong>الطلب ده ملغي.</strong> لو ده مش صح كلّمينا على واتساب برقم الطلب.
        </div>` : `<div class="steps">
          <div class="steps-fill" style="width:${(idx / (STEPS.length - 1)) * 84}%"></div>
          ${STEPS.map((s, i) => `
            <div class="step ${i < idx ? 'is-done' : ''} ${i === idx ? 'is-now' : ''}">
              <div class="step-dot">${s.icon}</div>
              <span>${s.label}</span>
            </div>`).join('')}
        </div>`}
        <div class="status-note">${esc(STATUS_TEXT[order.status] || '')}</div>

        <h2 style="font-size:var(--t-md);margin:var(--s5) 0 var(--s3)">المنتجات</h2>
        ${items.map(i => `
          <div class="item-row">
            ${i.image ? `<img src="${esc(i.image)}" alt="${esc(i.name)}" />` : ''}
            <div style="flex:1">
              <strong>شنطة G-LINE — ${esc(i.name)}</strong>
              <div style="font-size:var(--t-xs);color:var(--muted-2)">الكمية: ${i.qty} × ${money(i.price)}</div>
            </div>
            <strong>${money(i.price * i.qty)}</strong>
          </div>`).join('')}

        <div class="grid-2" style="font-size:var(--t-sm);margin-top:var(--s4)">
          <div><span style="color:var(--muted-2)">الاسم:</span> <strong>${esc(order.name || order.customer_name || '—')}</strong></div>
          <div><span style="color:var(--muted-2)">الموبايل:</span> <strong><bdi dir="ltr">${esc(order.phone || '—')}</bdi></strong></div>
          <div><span style="color:var(--muted-2)">المحافظة:</span> <strong>${esc(order.governorate || '—')}</strong></div>
          <div><span style="color:var(--muted-2)">العنوان:</span> <strong>${esc(order.address || '—')}</strong></div>
          <div><span style="color:var(--muted-2)">طريقة الدفع:</span> <strong>${isFull ? 'دفع المبلغ كامل' : 'دفع عند الاستلام'}</strong></div>
        </div>

        <div style="border-top:1px solid var(--hair);margin-top:var(--s4);padding-top:var(--s3)">
          <div class="sum-line"><span>قيمة المنتجات</span><strong>${money(order.subtotal)}</strong></div>
          ${order.discount ? `<div class="sum-line"><span>الخصم</span><strong style="color:var(--brand)">− ${money(order.discount)}</strong></div>` : ''}
          <div class="sum-line"><span>مصاريف الشحن</span><strong>${Number(order.shipping) === 0 ? 'مجانًا' : money(order.shipping)}</strong></div>
          ${codFee > 0 ? `<div class="sum-line"><span>رسوم الدفع عند الاستلام</span><strong>${money(codFee)}</strong></div>` : ''}
          <div class="sum-line"><span>مدة التوصيل المتوقعة</span><strong><bdi dir="ltr">${esc(order.eta || '—')}</bdi></strong></div>
          <div class="sum-total"><span>الإجمالي</span><span style="color:var(--brand)">${money(order.total)}</span></div>
        </div>

        ${order.status === 'canceled' ? '' : `<div class="pay-box">
          <h3>${isFull ? 'تحويل إجمالي الطلب' : 'تحويل مصاريف الشحن (الديبوزيت)'}</h3>
          <p style="font-size:13px;color:var(--ink-2);margin:0">
            ${isFull
              ? 'المطلوب دلوقتي تحويل <strong>إجمالي الطلب كله</strong> — المنتجات + الشحن — قبل ما نجهّز الشحنة.'
              : 'المطلوب دلوقتي تحويل <strong>مصاريف الشحن بس</strong> — مش تمن المنتج. تمن المنتج بيتدفع للمندوب عند الاستلام.'}
          </p>
          <div class="pay-amount">${money(due)}</div>
          <p style="font-size:14px;margin:0 0 6px">
            على فودافون كاش أو إنستاباي: <span class="pay-num">${vf || '01022106043'}</span>
            ${insta ? `<br /><span style="font-size:12px;color:var(--muted-2)">إنستاباي: <bdi dir="ltr">${insta}</bdi></span>` : ''}
          </p>
          <div class="warn-note">
            ${isFull
              ? 'بنأكد الطلب بعد مراجعة إيصال التحويل.'
              : 'شركة الشحن بتشترط إن مصاريف الشحن تتورد مقدماً قبل ما الشحنة تخرج، عشان كده محتاجين إيصال التحويل.'}
          </div>

          ${order.receipt_state === 'rejected'
            ? `<div class="receipt-rejected" style="margin-top:12px;padding:14px 16px;border:1px solid #dc2626;border-radius:12px;background:#fef2f2;color:#991b1b">
                 <b>الإيصال مرفوض.</b>
                 <div style="margin-top:6px;font-size:14px">السبب: ${esc(order.receipt_reason || 'مش واضح')}</div>
                 <div style="margin-top:6px;font-size:13px">تقدر ترفع إيصال تاني من تحت، أو تتواصل معانا.</div>
               </div>`
            : order.receipt_state === 'approved'
              ? `<div class="receipt-done">✓ تم تأكيد الإيصال — طلبك مؤكد.</div>`
              : order.receipt_uploaded
            ? `<div class="receipt-done">✓ الإيصال مرفوع — بنراجعه دلوقتي.</div>`
            : order.unlocked
              ? `<div style="margin-top:12px">
                 <div style="position:relative">
                   <label for="shipReceipt" class="btn btn-primary btn-block" style="display:block;text-align:center;cursor:pointer">${isFull ? 'ارفعي إيصال تحويل الإجمالي' : 'ارفعي إيصال تحويل الشحن'}</label>
                   <input id="shipReceipt" type="file" accept="image/*" aria-label="إيصال التحويل" style="position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;border:0;padding:0" />
                 </div>
                 <p class="hint" id="shipMsg">صورة واضحة للإيصال بتسرّع تأكيد الطلب.</p>
               </div>`
              : `<div style="margin-top:12px">
                 <p class="hint" style="margin-bottom:8px">اكتبي رقم الموبايل اللي طلبتي بيه عشان تفتحي بيانات الطلب وترفعي الإيصال.</p>
                 <form id="unlockForm" style="display:flex;gap:8px;flex-wrap:wrap">
                   <input id="unlockPhone" type="tel" inputmode="tel" placeholder="01xxxxxxxxx" aria-label="رقم الموبايل" style="flex:1;min-width:160px;padding:12px 14px;border:1px solid var(--hair);border-radius:12px;font-family:inherit;font-size:15px" />
                   <button type="submit" class="btn btn-primary">افتحي الطلب</button>
                 </form>
                 <p class="hint" id="unlockMsg"></p>
               </div>`}
        </div>`}
      </div>`;
  }

  function bindReceipt(order) {
    const orderCode = order.code;
    const phone = order.phone || '';
    const input = document.getElementById('shipReceipt');
    if (!input) return;
    input.onchange = async e => {
      const file = e.target.files[0];
      if (!file) return;
      const msg = document.getElementById('shipMsg');
      msg.textContent = 'بيتم تجهيز الصورة…';
      try {
        const dataUrl = await shrinkImage(file);
        msg.textContent = 'بيتم رفع الإيصال…';
        const res = await fetch(`${GLINE.API || ''}/api/order-receipt`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: orderCode, phone, dataUrl }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.error || 'الرفع فشل.');
        msg.textContent = 'تم رفع الإيصال ✓';
        loadByCode(orderCode);
      } catch (err) {
        msg.textContent = err.message || 'مقدرناش نرفع الإيصال.';
      }
    };
  }

  function savedPhoneFor(code) {
    try {
      const j = JSON.parse(sessionStorage.getItem('gline_last_order') || 'null');
      if (j && String(j.code).toUpperCase() === String(code).toUpperCase()) return j.phone || '';
    } catch (e) {}
    return '';
  }

  async function loadByCode(code) {
    const root = document.getElementById('trackRoot');
    root.innerHTML = '<div class="panel empty"><p>بندور على الطلب…</p></div>';
    const order = await GLINE.fetchOrder(code, savedPhoneFor(code));
    if (!order) {
      root.innerHTML = `<div class="panel empty"><h2>مفيش طلب بالكود ده</h2><p>اتأكدي من الكود أو ابحثي برقم الموبايل.</p></div>`;
      return;
    }
    root.innerHTML = renderOrder(order);
    bindReceipt(order);
    bindUnlock(order);
  }

  function bindUnlock(order) {
    const form = document.getElementById('unlockForm');
    if (!form) return;
    form.onsubmit = async e => {
      e.preventDefault();
      const msg = document.getElementById('unlockMsg');
      const v = document.getElementById('unlockPhone').value.replace(/[\s-]/g, '');
      if (!/^01[0125][0-9]{8}$/.test(v)) { msg.textContent = 'اكتبي رقم موبايل مصري صحيح.'; return; }
      msg.textContent = 'بنراجع الرقم…';
      const fresh = await GLINE.fetchOrder(order.code, v);
      if (!fresh || !fresh.unlocked) { msg.textContent = 'الرقم ده مش مطابق للطلب.'; return; }
      try { sessionStorage.setItem('gline_last_order', JSON.stringify({ code: fresh.code, phone: v })); } catch (e) {}
      loadByCode(fresh.code);
    };
  }

  async function loadByPhone(phone) {
    const root = document.getElementById('trackRoot');
    root.innerHTML = '<div class="panel empty"><p>بندور على طلباتك…</p></div>';
    const orders = await GLINE.fetchOrdersByPhone(phone);
    if (!orders || !orders.length) {
      root.innerHTML = `<div class="panel empty"><h2>مفيش طلبات بالرقم ده</h2><p>اتأكدي من رقم الموبايل اللي طلبتي بيه.</p></div>`;
      return;
    }
    if (orders.length === 1) return loadByCode(orders[0].code);
    root.innerHTML = orders.map(o => `
      <article class="panel" style="margin-bottom:var(--s3)">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <div>
            <strong style="font-size:var(--t-md)">طلب <bdi>${esc(o.code)}</bdi></strong>
            <div style="font-size:var(--t-xs);color:var(--muted-2)">${esc((o.items || []).map(i => `${i.name} ×${i.qty}`).join('، '))}</div>
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="status-pill">${esc(o.status_label || o.status)}</span>
            <button type="button" class="btn btn-ghost btn-sm" data-ev="click" data-fn="loadByCode" data-args='[${JSON.stringify(esc(o.code))}]'>تتبع</button>
          </div>
        </div>
      </article>`).join('');
  }

  function buildTrack() {
    const input = document.getElementById('trackQuery');
    const form = document.getElementById('trackForm');
    form.onsubmit = e => {
      e.preventDefault();
      const q = input.value.trim();
      if (!q) return;
      if (/^GL-/i.test(q)) loadByCode(q.toUpperCase());
      else loadByPhone(q.replace(/[\s-]/g, ''));
    };

    const code = new URLSearchParams(location.search).get('code');
    if (code) { input.value = code; loadByCode(code.toUpperCase()); return; }
    // never pre-fill a stored phone number on a shared device
    localStorage.removeItem(GLINE.PHONE_KEY);
    const root = document.getElementById('trackRoot');
    root.innerHTML = `
      <div class="panel empty">
        <h2>اكتبي كود الطلب أو رقم الموبايل</h2>
        <p>هتلاقي الكود في صفحة تأكيد الطلب (زي GL-1234)، أو اكتبي رقم الموبايل اللي طلبتي بيه.</p>
      </div>`;
  }
