/* checkout — moved out of the HTML so the CSP can drop 'unsafe-inline' */
GLINE.initShell('cart');
  buildCheckout();
  GLINE.loadData().then(() => { if (window.__coRefresh) window.__coRefresh(); });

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
    canvas.width = cw; canvas.height = ch;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, 0, 0, cw, ch);
    return canvas.toDataURL('image/jpeg', quality);
  }

  function buildCheckout() {
    let selectedPay = 'instapay';
    let selectedMethod = 'cod';
    let receiptDataUrl = '';
    let appliedPromo = null;
    let appliedDiscount = 0;
    const root = document.getElementById('checkoutRoot');
    const cart = GLINE.getCart();

    if (!cart.length) {
      root.innerHTML = `
        <div class="panel empty" style="margin-bottom:var(--s8)">
          <h2>حقيبتك فاضية</h2>
          <p>اختاري شنطتك الأول عشان تقدري تكمّلي بيانات الشحن.</p>
          <a href="index.html#collection" class="btn btn-primary">شوفي المجموعة</a>
        </div>`;
      return;
    }

    let govs = GLINE.GOVERNORATES;
    const pays = GLINE.PAY_INFO;

    root.innerHTML = `
      <form id="coForm" class="two-col" novalidate>
        <div>
          <div class="panel">
            <div class="panel-head"><span class="step-n">1</span><h2>بيانات التواصل</h2></div>
            <div class="grid-2">
              <div class="field"><label for="coName">الاسم بالكامل</label><input id="coName" type="text" required placeholder="سلمى أحمد" autocomplete="name" /></div>
              <div class="field"><label for="coPhone">رقم الموبايل</label><input id="coPhone" type="tel" required inputmode="tel" placeholder="01xxxxxxxxx" autocomplete="tel" /></div>
            </div>
          </div>

          <div class="panel">
            <div class="panel-head"><span class="step-n">2</span><h2>عنوان التوصيل</h2></div>
            <div class="field">
              <label for="coGov">المحافظة</label>
              <select id="coGov" required>
                ${govs.map(g => `<option value="${g.id}">${g.name} — شحن ${g.fee} ج.م (<bdi dir="ltr">${g.eta}</bdi>)</option>`).join('')}
              </select>
            </div>
            <div class="field"><label for="coAddr">العنوان بالتفصيل</label><input id="coAddr" type="text" required placeholder="المنطقة، الشارع، رقم العمارة والشقة" autocomplete="street-address" /></div>
            <div class="field"><label for="coNotes">ملاحظات للمندوب (اختياري)</label><input id="coNotes" type="text" placeholder="مثال: الاتصال قبل الوصول بنص ساعة" /></div>
          </div>

          <div class="panel">
            <div class="panel-head"><span class="step-n">3</span><h2>طريقة الدفع والتحويل</h2></div>
            <div id="payMethods" style="display:grid;gap:10px;margin-bottom:var(--s4)">
              <button type="button" class="pay-method" data-method="cod" aria-pressed="true" style="padding:14px 16px;border-radius:14px;background:#fff;cursor:pointer;font-family:inherit;font-size:15px;font-weight:800;text-align:right;border:2px solid var(--brand)">
                دفع عند الاستلام
                <span style="display:block;font-size:12px;font-weight:600;color:var(--muted-2);margin-top:4px">بتدفعي مصاريف الشحن بس دلوقتي (ديبوزيت)، والباقي للمندوب عند الاستلام.</span>
              </button>
              <button type="button" class="pay-method" data-method="full" aria-pressed="false" style="padding:14px 16px;border-radius:14px;background:#fff;cursor:pointer;font-family:inherit;font-size:15px;font-weight:800;text-align:right;border:2px solid var(--line-strong)">
                دفع المبلغ كامل
                <span style="display:block;font-size:12px;font-weight:600;color:var(--muted-2);margin-top:4px">بتحوّلي إجمالي الطلب كله (المنتجات + الشحن) دلوقتي قبل الشحن.</span>
              </button>
            </div>
            <div style="border:2px solid var(--brand);border-radius:14px;padding:12px 14px;margin-bottom:var(--s4)">
              <div style="font-size:13px;color:var(--muted-2)">المطلوب تحويله دلوقتي</div>
              <div id="dueAmount" style="font-size:26px;font-weight:900;color:var(--brand);line-height:1.3">—</div>
              <div id="dueNote" style="font-size:12px;color:var(--ink-2)"></div>
            </div>
            <div class="pay-opts">
              <button type="button" class="pay-opt" data-pay="instapay" aria-pressed="true"><img class="pay-logo" src="./gl-pay-instapay.webp" alt="" width="928" height="120" loading="lazy" /><span>${pays.instapay ? pays.instapay.label : 'إنستاباي'}</span></button>
              <button type="button" class="pay-opt" data-pay="vfcash" aria-pressed="false"><img class="pay-logo" src="./gl-pay-vodafone.svg" alt="" width="500" height="357" loading="lazy" /><span>${pays.vfcash ? pays.vfcash.label : 'فودافون كاش'}</span></button>
            </div>
            <p class="hint" id="payHint"></p>
            <div class="copy-row">
              <bdi id="payDest"></bdi>
              <button type="button" class="btn btn-ghost btn-sm" id="copyBtn">نسخ</button>
            </div>
            <div class="field" style="margin-top:var(--s4)">
              <label for="receiptFile">صورة إيصال التحويل</label>
              <div class="upload" id="uploadZone">
                <input id="receiptFile" type="file" accept="image/*" aria-describedby="uploadHint" />
                <span class="upload-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4m0 0 4 4m-4-4L8 8"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg></span>
                <span class="upload-title">ارفعي صورة الإيصال</span>
                <span class="upload-sub">دوسي هنا أو اسحبي الصورة — JPG أو PNG</span>
                <img id="receiptPrev" class="upload-preview" style="display:none" alt="معاينة الإيصال" />
              </div>
              <p class="hint" id="uploadHint">لسه مفيش صورة مرفوعة — صورة واضحة بتسرّع المراجعة.</p>
            </div>
          </div>
        </div>

        <aside class="panel sticky-side">
          <h2 style="font-size:var(--t-lg);margin-bottom:var(--s4)">ملخص الطلب</h2>
          ${cart.map(i => {
            const c = GLINE.getColor(i.id);
            return `<div class="sum-line"><span>شنطة G-LINE — ${GLINE.esc(c.ar)} (×${i.qty})</span><strong>${i.qty * GLINE.priceOf(i.id)} ج.م</strong></div>`;
          }).join('')}
          <div class="sum-line"><span>المجموع الفرعي</span><strong id="sumSub"></strong></div>
          <div class="sum-line"><span>مصاريف الشحن</span><strong id="sumShip"></strong></div>
          <div class="sum-line"><span>مدة التوصيل المتوقعة</span><strong id="sumEta"></strong></div>
          <div class="sum-line" id="codLine" hidden><span>رسوم الدفع عند الاستلام</span><strong id="sumCod"></strong></div>
          <div class="sum-line" id="discountLine" hidden><span>الخصم</span><strong id="sumDiscount" style="color:var(--brand)"></strong></div>
          <div class="sum-total"><span>الإجمالي</span><span id="sumTotal" style="color:var(--brand)"></span></div>
          <p class="hint" id="freeShipHint" hidden></p>
          <div class="field" style="margin-top:var(--s3)">
            <label for="coPromo">كود خصم (اختياري)</label>
            <div style="display:flex;gap:8px">
              <input id="coPromo" type="text" placeholder="GLINE10" style="flex:1" />
              <button type="button" class="btn btn-ghost btn-sm" id="applyPromo">تطبيق</button>
            </div>
            <p class="hint" id="promoMsg"></p>
          </div>
          <div aria-hidden="true" class="hp-field">
            <label for="coWebsite">Website</label>
            <input id="coWebsite" name="co_website" type="text" tabindex="-1" autocomplete="off" style="width:1px;height:1px;padding:0;border:0;font-size:1px" />
          </div>
          <button type="submit" class="btn btn-primary btn-block" id="coSubmit" style="margin-top:var(--s4)">إرسال الطلب للمراجعة</button>
          <p class="hint" id="coMsg">هنراجع الإيصال ونتواصل معاكي على الموبايل لتأكيد الطلب.</p>
        </aside>
      </form>`;

    const govSel = document.getElementById('coGov');
    /* a wrong field must point at itself: red border, message right under it, scroll */
    function clearFieldErrors() {
      document.querySelectorAll('.field-error').forEach(e => e.remove());
      document.querySelectorAll('.field-bad').forEach(e => e.classList.remove('field-bad'));
    }
    function fieldError(id, text) {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.add('field-bad');
      let e = document.getElementById(id + '-err');
      if (!e) {
        e = document.createElement('div');
        e.id = id + '-err';
        e.className = 'field-error';
        (el.closest('.field') || el.parentNode).appendChild(e);
      }
      e.textContent = text;
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      try { el.focus({ preventScroll: true }); } catch (err) { el.focus(); }
    }

    const refreshTotals = () => {
      const g = govs.find(x => x.id === govSel.value) || govs[0];
      const sub = GLINE.getCartSubtotal();
      const cfg = GLINE.PAY_INFO || {};
      const afterDisc = Math.max(0, sub - appliedDiscount);
      const freeMin = Math.max(0, Math.round(Number(cfg.free_ship_min) || 0));
      const freeGovs = Array.isArray(cfg.free_ship_govs) ? cfg.free_ship_govs.map(String) : [];
      const govOk = !freeGovs.length || freeGovs.includes(String(g.id));
      const freeShip = freeMin > 0 && govOk && afterDisc >= freeMin;
      const shipFee = freeShip ? 0 : Number(g.fee);
      const codFee = selectedMethod === 'cod' ? Math.max(0, Math.round(Number(cfg.cod_fee) || 0)) : 0;
      document.getElementById('sumSub').textContent = `${sub} ج.م`;
      document.getElementById('sumShip').textContent = freeShip ? 'مجانًا' : `${shipFee} ج.م`;
      const codLine = document.getElementById('codLine');
      if (codLine) {
        codLine.hidden = !(codFee > 0);
        const codVal = document.getElementById('sumCod');
        if (codVal) codVal.textContent = `${codFee} ج.م`;
      }
      const fsHint = document.getElementById('freeShipHint');
      if (fsHint) {
        if (freeMin > 0 && govOk) {
          fsHint.hidden = false;
          fsHint.textContent = freeShip
            ? 'الشحن مجاني على الطلب ده ✓'
            : `الشحن بيبقى مجاني لو الطلب وصل ${freeMin} ج.م — ناقص ${Math.max(0, freeMin - afterDisc)} ج.م.`;
        } else if (freeMin > 0 && !govOk) {
          fsHint.hidden = false;
          fsHint.textContent = 'الشحن المجاني مش متاح على المحافظة دي.';
        } else {
          fsHint.hidden = true;
        }
      }
      const sumEta = document.getElementById('sumEta');
      sumEta.textContent = g.eta;
      sumEta.setAttribute('dir', 'ltr');
      const discountLine = document.getElementById('discountLine');
      if (appliedDiscount > 0) {
        discountLine.hidden = false;
        document.getElementById('sumDiscount').textContent = `− ${appliedDiscount} ج.م`;
      } else {
        discountLine.hidden = true;
      }
      document.getElementById('sumTotal').textContent = `${afterDisc + shipFee + codFee} ج.م`;
      refreshDue();
    };

    const refreshPay = () => {
      const info = pays[selectedPay] || {};
      document.getElementById('payHint').textContent = selectedMethod === 'full'
        ? 'حوّلي إجمالي الطلب على الرقم ده وارفعي صورة الإيصال:'
        : 'حوّلي مصاريف الشحن (الديبوزيت) على الرقم ده وارفعي صورة الإيصال:';
      document.getElementById('payDest').textContent = info.value || '';
      refreshDue();
    };

    function refreshDue() {
      const g = govs.find(x => x.id === govSel.value) || govs[0];
      const sub = GLINE.getCartSubtotal();
      const total = Math.max(0, sub - appliedDiscount) + Number(g.fee);
      const due = selectedMethod === 'full' ? total : Number(g.fee);
      const amtEl = document.getElementById('dueAmount');
      const noteEl = document.getElementById('dueNote');
      if (amtEl) amtEl.textContent = `${due} ج.م`;
      if (noteEl) noteEl.textContent = selectedMethod === 'full'
        ? 'تحويل إجمالي الطلب كامل (منتجات + شحن) ورفع صورة الإيصال.'
        : 'الديبوزيت = مصاريف الشحن بس، وتمن المنتج بيتدفع للمندوب عند الاستلام.';
    }

    document.querySelectorAll('.pay-method').forEach(b => {
      b.onclick = () => {
        selectedMethod = b.dataset.method;
        document.querySelectorAll('.pay-method').forEach(o => {
          const on = o === b;
          o.setAttribute('aria-pressed', String(on));
          o.style.border = on ? '2px solid var(--brand)' : '2px solid var(--line-strong)';
        });
        refreshPay();
        refreshTotals();  /* the COD fee only applies to cash on delivery */
      };
    });

    govSel.onchange = refreshTotals;

    window.__coRefresh = () => {
      govs = GLINE.GOVERNORATES;
      const cur = govSel.value;
      govSel.innerHTML = govs.map(g => `<option value="${g.id}">${g.name} — شحن ${g.fee} ج.م (<bdi dir="ltr">${g.eta}</bdi>)</option>`).join('');
      if ([...govSel.options].some(o => o.value === cur)) govSel.value = cur;
      const np = document.getElementById('noticePay');
      if (np) np.textContent = ((GLINE.PAY_INFO.vfcash || {}).value || (GLINE.PAY_INFO.instapay || {}).value || '01022106043');
      refreshTotals();
    };
    document.querySelectorAll('.pay-opt').forEach(b => {
      b.onclick = () => {
        selectedPay = b.dataset.pay;
        document.querySelectorAll('.pay-opt').forEach(o => o.setAttribute('aria-pressed', String(o === b)));
        refreshPay();
      };
    });

    document.getElementById('copyBtn').onclick = () => {
      const v = (pays[selectedPay] || {}).value || '';
      if (navigator.clipboard) navigator.clipboard.writeText(v).catch(() => {});
      GLINE.toast(`تم نسخ ${v}`);
    };

    document.getElementById('receiptFile').onchange = async e => {
      const f = e.target.files[0];
      if (!f) return;
      const hint = document.getElementById('uploadHint');
      try {
        if (hint) hint.textContent = 'بيتم تجهيز الصورة…';
        receiptDataUrl = await shrinkImage(f);
        const prev = document.getElementById('receiptPrev');
        prev.src = receiptDataUrl;
        prev.style.display = 'block';
        if (hint) hint.textContent = 'تم تجهيز الصورة — هتترفع مع الطلب.';
      } catch (err) {
        receiptDataUrl = '';
        if (hint) hint.textContent = err.message || 'مقدرناش نقرا الصورة.';
      }
    };

    const upZone = document.getElementById('uploadZone');
    const upHint = document.getElementById('uploadHint');
    if (upZone) document.getElementById('receiptFile').addEventListener('change', e => {
      const f = e.target.files[0];
      if (!f) return;
      upZone.classList.add('has-file');
      if (upHint) upHint.textContent = `اترفعت: ${f.name} — تقدر تغيّرها في أي وقت.`;
    });

    document.getElementById('coForm').onsubmit = async e => {
      e.preventDefault();
      const btn = document.getElementById('coSubmit');
      const msg = document.getElementById('coMsg');
      const g = govs.find(x => x.id === govSel.value) || govs[0];
      const name = document.getElementById('coName').value.trim();
      const phone = document.getElementById('coPhone').value.trim();
      const address = document.getElementById('coAddr').value.trim();
      const notes = document.getElementById('coNotes').value.trim();
      const method = selectedMethod;

      clearFieldErrors();
      msg.textContent = '';
      const soldOut = cart.filter(i => { const c = GLINE.getColor(i.id); return c && c.outOfStock; });
      if (soldOut.length) {
        msg.textContent = 'في لون في الحقيبة خلص من المخزون — ارجعي للحقيبة وشيله الأول.';
        return;
      }
      if (name.length < 3) { fieldError('coName', 'اكتبي الاسم بالكامل (3 حروف على الأقل).'); return; }
      if (!/^01[0125][0-9]{8}$/.test(phone.replace(/[\s-]/g, ''))) { fieldError('coPhone', 'رقم الموبايل لازم يكون رقم مصري صحيح (01xxxxxxxxx).'); return; }
      if (!document.getElementById('coGov').value) { fieldError('coGov', 'اختاري المحافظة.'); return; }
      if (address.length < 8) { fieldError('coAddr', 'اكتبي العنوان بالتفصيل (الشارع والمنطقة).'); return; }
      /* the receipt is optional here: the tracking page asks for the transfer + receipt right after */

      btn.disabled = true;
      btn.textContent = 'بيتم إرسال الطلب…';
      msg.textContent = '';

      const sub = GLINE.getCartSubtotal();
      const localId = 'GL-' + Math.floor(1000 + Math.random() * 9000);
      const fallbackOrder = {
        id: localId,
        date: new Date().toLocaleDateString('ar-EG'),
        name, phone,
        governorate: g.name,
        address, notes, method,
        items: cart.map(i => ({ id: i.id, name: GLINE.getColor(i.id).ar, qty: i.qty, price: GLINE.priceOf(i.id) })),
        subtotal: sub,
        shipping: Number(g.fee),
        total: Math.max(0, sub - appliedDiscount) + Number(g.fee),
        cod_fee: 0,
        discount: appliedDiscount,
        promo_code: appliedPromo,
        eta: g.eta,
        status: 'وصلنا طلبك والإيصال قيد المراجعة',
      };

      try {
        const saved = await GLINE.postCheckout({
          name,
          phone: phone.replace(/[\s-]/g, ''),
          governorateId: g.id,
          address,
          notes,
          paymentMethod: method,
          items: cart.map(i => ({ id: i.id, qty: i.qty })),
          promoCode: appliedPromo || '',
          coWebsite: (document.getElementById('coWebsite') || {}).value || '',
          receiptDataUrl,
        });
        GLINE.saveOrder({ ...fallbackOrder, id: saved.code, subtotal: saved.subtotal, shipping: saved.shipping, total: saved.total, eta: saved.eta || g.eta });
        GLINE.saveCart([]);
        try { sessionStorage.setItem('gline_last_order', JSON.stringify({ code: saved.code, phone: phone.replace(/[\s-]/g, '') })); } catch (e) {}
        location.href = `track.html?code=${encodeURIComponent(saved.code)}`;
        return;
      } catch (err) {
        if (GLINE.API) {
          btn.disabled = false;
          btn.textContent = 'إرسال الطلب للمراجعة';
          msg.textContent = err.message || 'مقدرناش نسجل الطلب — جرّبي تاني.';
          return;
        }
      }

      /* GitHub Pages fallback: no backend there, keep the local copy */
      GLINE.saveOrder(fallbackOrder);
      GLINE.saveCart([]);
      location.href = `track.html?code=${encodeURIComponent(localId)}`;
    };

    const promoBtn = document.getElementById('applyPromo');
    if (promoBtn) promoBtn.onclick = async () => {
      const input = document.getElementById('coPromo');
      const msg = document.getElementById('promoMsg');
      const code = input.value.trim().toUpperCase();
      if (!code) { appliedPromo = null; appliedDiscount = 0; msg.textContent = ''; refreshTotals(); return; }
      promoBtn.disabled = true;
      msg.textContent = 'بنتأكد من الكود…';
      const result = await GLINE.checkPromo(code, GLINE.getCartSubtotal());
      promoBtn.disabled = false;
      if (result && result.valid) {
        appliedPromo = result.code;
        appliedDiscount = Number(result.discount) || 0;
        msg.textContent = `تم تطبيق ${result.code} — خصم ${appliedDiscount} ج.م`;
        msg.style.color = 'var(--brand)';
      } else {
        appliedPromo = null;
        appliedDiscount = 0;
        msg.textContent = (result && result.reason) || 'مقدرناش نتأكد من الكود.';
        msg.style.color = '';
      }
      refreshTotals();
    };

    refreshTotals();
    refreshPay();
  }
