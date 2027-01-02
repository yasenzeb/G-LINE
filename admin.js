/* G-LINE admin panel — vanilla JS, talks to /api/* on the same origin */
(() => {
  'use strict';

  const TOKEN_KEY = 'gline_admin_token';
  const STATUS_LABELS = {
    pending: 'قيد المراجعة',
    confirmed: 'مؤكد',
    shipped: 'تم الشحن',
    delivered: 'تم التسليم',
    canceled: 'ملغي',
  };

  const state = {
    token: localStorage.getItem(TOKEN_KEY) || '',
    orders: [],
    products: [],
    settings: { shipping: [], pay: {}, site: {} },
    statusFilter: '',
    query: '',
  };

  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, html) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (html !== undefined) node.innerHTML = html;
    return node;
  };
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => `${Number(n || 0).toLocaleString('en-US')} ج.م`;
  const when = (iso) => {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleString('ar-EG', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    } catch { return String(iso); }
  };

  /* ───────────────────────── api ───────────────────────── */
  async function api(path, { method = 'GET', body } = {}) {
    const res = await fetch(`/api/${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(state.token ? { 'x-admin-token': state.token } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    let data = null;
    try { data = await res.json(); } catch { data = null; }
    if (res.status === 401) { logout(); throw new Error('انتهت الجلسة — سجّل دخول تاني.'); }
    if (!res.ok || !data || data.success === false) {
      throw new Error((data && data.error) || `خطأ ${res.status}`);
    }
    return data;
  }

  /* ───────────────────────── auth ───────────────────────── */
  function showApp() {
    $('loginScreen').hidden = true;
    $('app').hidden = false;
    boot();
  }

  function logout() {
    state.token = '';
    localStorage.removeItem(TOKEN_KEY);
    $('app').hidden = true;
    $('loginScreen').hidden = false;
    $('loginPw').value = '';
  }

  $('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('loginBtn');
    const errBox = $('loginError');
    errBox.textContent = '';
    btn.disabled = true;
    btn.textContent = 'بيتم الدخول…';
    try {
      const data = await api('admin-auth', { method: 'POST', body: { password: $('loginPw').value } });
      state.token = data.token;
      localStorage.setItem(TOKEN_KEY, data.token);
      showApp();
    } catch (err) {
      errBox.textContent = err.message;
    } finally {
      btn.disabled = false;
      btn.textContent = 'دخول';
    }
  });

  $('logoutBtn').addEventListener('click', logout);
  $('refreshBtn').addEventListener('click', () => { refreshAll(); });

  /* ───────────────────────── tabs ───────────────────────── */
  function setTab(name) {
    document.querySelectorAll('.pane').forEach(p => p.classList.toggle('is-on', p.id === `pane-${name}`));
    document.querySelectorAll('.tab, .tabbar-btn').forEach(b => b.classList.toggle('is-on', b.dataset.tab === name));
    if (name === 'orders') loadOrders();
    if (name === 'products') loadProducts();
    if (name === 'settings') loadSettings();
  }
  document.querySelectorAll('.tab, .tabbar-btn').forEach(btn => {
    btn.addEventListener('click', () => setTab(btn.dataset.tab));
  });

  /* ───────────────────────── stats ───────────────────────── */
  async function loadStats() {
    try {
      const { stats } = await api('stats');
      $('statsBox').innerHTML = `
        <div class="stat is-brand"><b>${stats.today_orders}</b><span>طلبات النهاردة</span></div>
        <div class="stat"><b>${stats.pending}</b><span>مستنية مراجعة</span></div>
        <div class="stat"><b>${money(stats.today_revenue)}</b><span>إيراد النهاردة</span></div>
        <div class="stat"><b>${money(stats.week_revenue)}</b><span>إيراد آخر 7 أيام</span></div>`;
      const badge = $('pendingBadge');
      badge.hidden = !stats.pending;
      badge.textContent = stats.pending;
    } catch (err) {
      $('statsBox').innerHTML = `<div class="stat"><b>—</b><span>${esc(err.message)}</span></div>`;
    }
  }

  /* ───────────────────────── orders ───────────────────────── */
  async function loadOrders() {
    const list = $('ordersList');
    list.innerHTML = `<div class="empty-state">بيتم التحميل…</div>`;
    try {
      const params = new URLSearchParams();
      if (state.statusFilter) params.set('status', state.statusFilter);
      if (state.query) params.set('q', state.query);
      const { orders } = await api(`orders?${params.toString()}`);
      state.orders = orders || [];
      renderOrders();
    } catch (err) {
      list.innerHTML = `<div class="empty-state">${esc(err.message)}</div>`;
    }
  }

  function renderOrders() {
    const list = $('ordersList');
    if (!state.orders.length) {
      list.innerHTML = `<div class="empty-state">مفيش طلبات هنا لسه.</div>`;
      return;
    }
    list.innerHTML = '';
    for (const order of state.orders) {
      const card = el('article', 'order-card');
      card.innerHTML = `
        <div class="order-top">
          <div>
            <div class="order-code">${esc(order.code)}</div>
            <div class="order-meta">${esc(order.customer_name)} · <bdi dir="ltr">${esc(order.phone)}</bdi></div>
            <div class="order-meta">${esc(order.governorate || '—')} · ${esc(when(order.created_at))}${order.receipt_path ? ' · 🧾 إيصال' : ' · مفيش إيصال'}</div>
          </div>
          <div class="order-total">${money(order.total)}</div>
        </div>
        <div class="order-foot">
          <select class="status-select" data-order="${esc(order.id)}">
            ${Object.entries(STATUS_LABELS).map(([value, label]) =>
              `<option value="${value}" ${value === order.status ? 'selected' : ''}>${label}</option>`).join('')}
          </select>
          <button type="button" class="btn btn-ghost btn-sm" data-open="${esc(order.id)}">التفاصيل</button>
        </div>`;
      card.querySelector('.status-select').addEventListener('change', async (e) => {
        const select = e.target;
        select.disabled = true;
        try {
          await api(`orders/${order.id}`, { method: 'PUT', body: { status: select.value } });
          order.status = select.value;
          loadStats();
        } catch (err) {
          alert(err.message);
          select.value = order.status;
        } finally {
          select.disabled = false;
        }
      });
      card.querySelector('[data-open]').addEventListener('click', () => openOrder(order.id));
      list.appendChild(card);
    }
  }

  function openOrder(id) {
    const order = state.orders.find(o => o.id === id);
    if (!order) return;
    const items = Array.isArray(order.items) ? order.items : [];
    $('orderModalTitle').textContent = `طلب ${order.code}`;
    $('orderModalBody').innerHTML = `
      <div class="detail-row"><span>الحالة</span><span class="pill ${esc(order.status)}">${esc(STATUS_LABELS[order.status] || order.status)}</span></div>
      <div class="detail-row"><span>العميلة</span><span>${esc(order.customer_name)}</span></div>
      <div class="detail-row"><span>الموبايل</span><span><bdi dir="ltr">${esc(order.phone)}</bdi></span></div>
      <div class="detail-row"><span>المحافظة</span><span>${esc(order.governorate || '—')}</span></div>
      <div class="detail-row"><span>العنوان</span><span>${esc(order.address || '—')}</span></div>
      <div class="detail-row"><span>الدفع</span><span>${esc(order.payment_method || '—')}</span></div>
      ${order.notes ? `<div class="detail-row"><span>ملاحظات</span><span>${esc(order.notes)}</span></div>` : ''}
      <div class="detail-row"><span>التاريخ</span><span>${esc(when(order.created_at))}</span></div>

      <div class="items-box">
        ${items.map(i => `<div class="line"><span>${esc(i.name)} ×${esc(i.qty)}</span><strong>${money(i.price * i.qty)}</strong></div>`).join('')}
        <div class="line"><span>الشحن</span><strong>${money(order.shipping)}</strong></div>
        <div class="line" style="border-top:1px solid var(--line);margin-top:6px;padding-top:8px"><strong>الإجمالي</strong><strong style="color:var(--brand)">${money(order.total)}</strong></div>
      </div>

      <label class="fld" style="margin-top:14px">
        <span>ملاحظة داخلية (اختياري)</span>
        <textarea id="orderNote" rows="2">${esc(order.admin_note || '')}</textarea>
      </label>

      ${order.receipt_url
        ? `<a class="btn btn-ghost btn-sm" style="margin-top:10px" href="${esc(order.receipt_url)}" target="_blank" rel="noopener">فتح الإيصال في تاب جديد</a>
           <img class="receipt-img" src="${esc(order.receipt_url)}" alt="إيصال الطلب" />`
        : `<p class="muted small" style="margin-top:12px">مفيش إيصال مرفوع مع الطلب ده.</p>`}

      <div class="modal-actions">
        <button type="button" class="btn btn-primary btn-sm" id="saveOrderNote">حفظ الملاحظة</button>
        <a class="btn btn-ghost btn-sm" href="https://wa.me/2${esc(String(order.phone).replace(/\D/g, ''))}" target="_blank" rel="noopener">واتساب العميلة</a>
        <button type="button" class="btn btn-danger btn-sm" id="deleteOrder">حذف الطلب</button>
      </div>
      <p id="orderMsg" class="ok"></p>`;
    openModal('orderModal');

    $('saveOrderNote').addEventListener('click', async () => {
      const msg = $('orderMsg');
      try {
        await api(`orders/${order.id}`, { method: 'PUT', body: { admin_note: $('orderNote').value } });
        order.admin_note = $('orderNote').value;
        msg.textContent = 'اتحفظت الملاحظة.';
      } catch (err) { msg.textContent = err.message; }
    });

    $('deleteOrder').addEventListener('click', async () => {
      if (!confirm(`متأكد إنك عايز تحذف الطلب ${order.code}؟ مش هيرجع تاني.`)) return;
      try {
        await api(`orders/${order.id}`, { method: 'DELETE' });
        closeModal('orderModal');
        loadOrders();
        loadStats();
      } catch (err) { $('orderMsg').textContent = err.message; }
    });
  }

  $('statusChips').addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    state.statusFilter = chip.dataset.status;
    document.querySelectorAll('#statusChips .chip').forEach(c => c.classList.toggle('is-on', c === chip));
    loadOrders();
  });

  let searchTimer = 0;
  $('orderSearch').addEventListener('input', (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { state.query = e.target.value.trim(); loadOrders(); }, 350);
  });

  $('exportBtn').addEventListener('click', () => {
    if (!state.orders.length) return;
    const head = ['الكود', 'الاسم', 'الموبايل', 'المحافظة', 'العنوان', 'المنتجات', 'الشحن', 'الإجمالي', 'الدفع', 'الحالة', 'التاريخ'];
    const rows = state.orders.map(o => [
      o.code, o.customer_name, o.phone, o.governorate || '', (o.address || '').replace(/\n/g, ' '),
      (o.items || []).map(i => `${i.name}×${i.qty}`).join(' | '),
      o.shipping, o.total, o.payment_method || '', STATUS_LABELS[o.status] || o.status,
      new Date(o.created_at).toISOString(),
    ]);
    const csv = [head, ...rows].map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `gline-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });

  /* ───────────────────────── products ───────────────────────── */
  async function loadProducts() {
    const list = $('productsList');
    list.innerHTML = `<div class="empty-state">بيتم التحميل…</div>`;
    try {
      const { products } = await api('products');
      state.products = products || [];
      renderProducts();
    } catch (err) {
      list.innerHTML = `<div class="empty-state">${esc(err.message)}</div>`;
    }
  }

  function renderProducts() {
    const list = $('productsList');
    if (!state.products.length) {
      list.innerHTML = `<div class="empty-state">مفيش منتجات — ابدأ بإضافة لون.</div>`;
      return;
    }
    list.innerHTML = '';
    for (const product of state.products) {
      const card = el('article', `pcard${product.is_active ? '' : ' is-off'}`);
      const img = product.main_image || product.studio_image || './gl-logo.webp';
      card.innerHTML = `
        <img src="${esc(img)}" alt="${esc(product.name_ar)}" loading="lazy" />
        <div class="pcard-body">
          <b>${esc(product.name_ar)}</b>
          <span class="muted small">${esc(product.name_en || '')}</span>
          <span class="p-price">${money(product.price)}</span>
          <span class="muted small">${esc(product.stock_label || `${product.stock_qty} قطعة`)}${product.is_active ? '' : ' · مخفي'}</span>
          <div class="pcard-actions">
            <button type="button" class="btn btn-ghost" data-edit="${esc(product.id)}">تعديل</button>
            <button type="button" class="btn btn-ghost" data-toggle="${esc(product.id)}">${product.is_active ? 'إخفاء' : 'إظهار'}</button>
          </div>
        </div>`;
      card.querySelector('[data-edit]').addEventListener('click', () => openProduct(product.id));
      card.querySelector('[data-toggle]').addEventListener('click', async (e) => {
        e.target.disabled = true;
        try {
          await api(`products/${product.id}`, { method: 'PUT', body: { is_active: !product.is_active } });
          loadProducts();
        } catch (err) { alert(err.message); e.target.disabled = false; }
      });
      list.appendChild(card);
    }
  }

  function openProduct(id) {
    const product = id ? state.products.find(p => p.id === id) : null;
    $('productModalTitle').textContent = product ? `تعديل: ${product.name_ar}` : 'منتج جديد';
    $('productError').textContent = '';
    $('pId').value = product ? product.id : '';
    $('pSlug').value = product ? product.slug : '';
    $('pNameAr').value = product ? product.name_ar : '';
    $('pNameEn').value = product ? (product.name_en || '') : '';
    $('pHex').value = product ? (product.hex || '') : '';
    $('pPrice').value = product ? product.price : 700;
    $('pCost').value = product ? (product.cost_price || 0) : 0;
    $('pStock').value = product ? (product.stock_qty || 0) : 0;
    $('pStockLabel').value = product ? (product.stock_label || '') : '';
    $('pDesc').value = product ? (product.description || '') : '';
    $('pImg').value = product ? (product.main_image || '') : '';
    $('pStudio').value = product ? (product.studio_image || '') : '';
    $('pAlt').value = product ? (product.alt_image || '') : '';
    $('pSort').value = product ? (product.sort_order || 0) : state.products.length + 1;
    $('pActive').checked = product ? Boolean(product.is_active) : true;
    $('pUpload').value = '';
    openModal('productModal');
  }

  $('addProductBtn').addEventListener('click', () => openProduct(null));

  $('pUpload').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const errBox = $('productError');
    errBox.textContent = 'بيتم رفع الصورة…';
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('مقدرناش نقرا الصورة.'));
        reader.readAsDataURL(file);
      });
      const { url } = await api('upload', { method: 'POST', body: { dataUrl, folder: 'products' } });
      $('pImg').value = url;
      errBox.textContent = '';
    } catch (err) {
      errBox.textContent = err.message;
    }
  });

  $('productForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = $('productError');
    const btn = $('saveProductBtn');
    errBox.textContent = '';
    btn.disabled = true;
    btn.textContent = 'بيتم الحفظ…';
    const id = $('pId').value;
    const payload = {
      slug: $('pSlug').value.trim().toLowerCase(),
      name_ar: $('pNameAr').value.trim(),
      name_en: $('pNameEn').value.trim(),
      hex: $('pHex').value.trim(),
      price: Number($('pPrice').value),
      cost_price: Number($('pCost').value || 0),
      stock_qty: Number($('pStock').value || 0),
      stock_label: $('pStockLabel').value.trim(),
      description: $('pDesc').value.trim(),
      main_image: $('pImg').value.trim(),
      studio_image: $('pStudio').value.trim(),
      alt_image: $('pAlt').value.trim(),
      sort_order: Number($('pSort').value || 0),
      is_active: $('pActive').checked,
    };
    try {
      if (id) await api(`products/${id}`, { method: 'PUT', body: payload });
      else await api('products', { method: 'POST', body: payload });
      closeModal('productModal');
      loadProducts();
    } catch (err) {
      errBox.textContent = err.message;
    } finally {
      btn.disabled = false;
      btn.textContent = 'حفظ';
    }
  });

  /* ───────────────────────── settings ───────────────────────── */
  async function loadSettings() {
    try {
      const { settings } = await api('settings');
      state.settings = settings || { shipping: [], pay: {}, site: {} };
      renderShipping();
      $('setInstapay').value = state.settings.pay?.instapay?.value || '';
      $('setVfcash').value = state.settings.pay?.vfcash?.value || '';
      $('setWhatsapp').value = state.settings.site?.whatsapp || '';
      $('setEmail').value = state.settings.site?.email || '';
      $('settingsMsg').textContent = '';
    } catch (err) {
      $('settingsMsg').textContent = err.message;
    }
  }

  function renderShipping() {
    const box = $('shippingRows');
    const rows = Array.isArray(state.settings.shipping) ? state.settings.shipping : [];
    box.innerHTML = '';
    rows.forEach((gov, index) => {
      const row = el('div', 'gov-row');
      row.innerHTML = `
        <input type="text" data-k="name" data-i="${index}" value="${esc(gov.name)}" placeholder="المحافظة" />
        <input type="number" min="0" data-k="fee" data-i="${index}" value="${esc(gov.fee)}" placeholder="60" />
        <input type="text" data-k="eta" data-i="${index}" value="${esc(gov.eta || '')}" placeholder="1–2 يوم عمل" />
        <button type="button" class="del" data-del="${index}" title="حذف">✕</button>`;
      row.querySelectorAll('input').forEach(inp => {
        inp.addEventListener('input', () => {
          const target = state.settings.shipping[Number(inp.dataset.i)];
          if (!target) return;
          target[inp.dataset.k] = inp.dataset.k === 'fee' ? Number(inp.value || 0) : inp.value;
        });
      });
      row.querySelector('[data-del]').addEventListener('click', () => {
        state.settings.shipping.splice(index, 1);
        renderShipping();
      });
      box.appendChild(row);
    });
  }

  $('addGovBtn').addEventListener('click', () => {
    if (!Array.isArray(state.settings.shipping)) state.settings.shipping = [];
    state.settings.shipping.push({ id: `gov${state.settings.shipping.length + 1}`, name: '', fee: 60, eta: '2–3 أيام عمل' });
    renderShipping();
  });

  $('saveSettingsBtn').addEventListener('click', async () => {
    const btn = $('saveSettingsBtn');
    const msg = $('settingsMsg');
    btn.disabled = true;
    msg.textContent = 'بيتم الحفظ…';
    try {
      const shipping = (state.settings.shipping || []).map((g, i) => ({
        id: String(g.id || `gov${i + 1}`).toLowerCase().replace(/[^a-z0-9-]/g, '') || `gov${i + 1}`,
        name: String(g.name || '').trim(),
        fee: Number(g.fee || 0),
        eta: String(g.eta || '').trim(),
      })).filter(g => g.name);
      await api('settings', {
        method: 'PUT',
        body: {
          shipping,
          pay: {
            instapay: { ...(state.settings.pay?.instapay || { label: 'إنستاباي', hint: 'حوّلي الإجمالي على عنوان إنستاباي ده وارفعي صورة الإيصال:' }), value: $('setInstapay').value.trim() },
            vfcash: { ...(state.settings.pay?.vfcash || { label: 'فودافون كاش', hint: 'حوّلي الإجمالي على محفظة فودافون كاش وارفعي صورة الإيصال:' }), value: $('setVfcash').value.trim() },
          },
          site: { ...(state.settings.site || {}), whatsapp: $('setWhatsapp').value.trim(), email: $('setEmail').value.trim() },
        },
      });
      msg.textContent = 'اتحفظت الإعدادات.';
      await loadSettings();
      msg.textContent = 'اتحفظت الإعدادات.';
    } catch (err) {
      msg.textContent = err.message;
    } finally {
      btn.disabled = false;
    }
  });

  /* ───────────────────────── modals ───────────────────────── */
  function openModal(id) { $(id).hidden = false; document.body.style.overflow = 'hidden'; }
  function closeModal(id) { $(id).hidden = true; document.body.style.overflow = ''; }
  document.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
  });
  document.querySelectorAll('.modal').forEach(modal => {
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(modal.id); });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') document.querySelectorAll('.modal:not([hidden])').forEach(m => closeModal(m.id));
  });

  /* ───────────────────────── boot ───────────────────────── */
  function refreshAll() {
    loadStats();
    loadOrders();
    if (document.querySelector('.tab[data-tab="products"].is-on')) loadProducts();
  }

  function boot() {
    setTab('orders');
    loadStats();
  }

  if (state.token) {
    showApp();
  } else {
    $('loginScreen').hidden = false;
  }
})();
