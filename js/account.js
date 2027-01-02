/* account — optional customer account on the tracking page.
   Hidden completely unless the owner turns accounts on in the settings.
   Tracking with a code keeps working with or without an account. */
(function () {
  const el = id => document.getElementById(id);
  const KEY = 'gline_customer';
  let enabled = false;
  let me = null;

  function saved() {
    try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
  }
  function save(v) {
    try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch (e) {}
  }
  function token() { const s = saved(); return s && s.token ? s.token : ''; }

  async function api(path, opts) {
    const res = await fetch(path, {
      ...opts,
      headers: {
        ...(opts && opts.body ? { 'Content-Type': 'application/json' } : {}),
        ...(token() ? { 'x-customer-token': token() } : {}),
      },
    });
    let data = {};
    try { data = await res.json(); } catch (e) {}
    if (!res.ok || data.success === false) throw new Error(data.error || ('السيرفر رجّع ' + res.status));
    return data;
  }

  function money(n) { return `${Number(n || 0)} ج.م`; }

  function card(html) {
    const slot = el('accountSlot');
    if (!slot) return null;
    slot.innerHTML = `<div class="panel" style="margin-bottom:var(--s4)">${html}</div>`;
    return slot;
  }

  function renderLoggedOut() {
    card(`
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
        <b style="font-size:15px">حسابي (اختياري)</b>
        <span class="status-pill" style="font-size:11px">اختياري</span>
      </div>
      <p class="hint" style="margin:0 0 12px">لو عملتي حساب، طلباتك بتتجمع في مكان واحد وتشوفيها من غير ما تفتكري الكود. التتبع بالكود شغال عادي من غير حساب.</p>
      <div style="display:flex;gap:8px;margin-bottom:12px">
        <button type="button" class="btn btn-ghost btn-sm" id="accTabLogin" aria-pressed="true">تسجيل الدخول</button>
        <button type="button" class="btn btn-ghost btn-sm" id="accTabRegister" aria-pressed="false">حساب جديد</button>
      </div>
      <div class="field"><label for="accPhone">رقم الموبايل</label><input id="accPhone" type="tel" inputmode="numeric" placeholder="01xxxxxxxxx" autocomplete="tel" /></div>
      <div class="field" id="accNameWrap" hidden><label for="accName">الاسم</label><input id="accName" type="text" placeholder="اسمك" autocomplete="name" /></div>
      <div class="field"><label for="accPass">كلمة السر</label><input id="accPass" type="password" placeholder="6 حروف أو أرقام على الأقل" autocomplete="current-password" /></div>
      <button type="button" class="btn btn-primary btn-block" id="accSubmit">دخول</button>
      <p class="hint" id="accMsg" style="margin-top:10px"></p>
    `);
    let mode = 'login';
    const setMode = m => {
      mode = m;
      el('accTabLogin').setAttribute('aria-pressed', String(m === 'login'));
      el('accTabRegister').setAttribute('aria-pressed', String(m === 'register'));
      el('accNameWrap').hidden = m !== 'register';
      el('accSubmit').textContent = m === 'login' ? 'دخول' : 'إنشاء الحساب';
    };
    el('accTabLogin').onclick = () => setMode('login');
    el('accTabRegister').onclick = () => setMode('register');
    el('accSubmit').onclick = async () => {
      const msg = el('accMsg');
      const phone = el('accPhone').value.replace(/[\s-]/g, '');
      const password = el('accPass').value;
      const name = el('accName').value.trim();
      msg.textContent = '';
      try {
        el('accSubmit').disabled = true;
        const data = await api('/api/customer-auth', {
          method: 'POST',
          body: JSON.stringify({ action: mode, phone, password, name }),
        });
        save({ token: data.token, phone: data.customer.phone, name: data.customer.name });
        me = data.customer;
        await renderLoggedIn();
      } catch (e) {
        msg.textContent = e.message;
      } finally {
        const b = el('accSubmit');
        if (b) b.disabled = false;
      }
    };
  }

  async function renderLoggedIn() {
    const s = saved() || {};
    let orders = [];
    try { orders = (await api('/api/customer-orders')).orders || []; } catch (e) { orders = []; }
    const rows = orders.length
      ? orders.map(o => `
        <a href="track.html?code=${encodeURIComponent(o.code)}" style="display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px dashed var(--hair);text-decoration:none;color:inherit">
          <span><b style="font-family:monospace">${o.code}</b><br><span class="hint" style="margin:0">${o.status_label || o.status} · ${new Date(o.created_at).toLocaleDateString('ar-EG')}</span></span>
          <b style="color:var(--brand)">${money(o.total)}</b>
        </a>`).join('')
      : '<p class="hint">لسه مفيش طلبات على الرقم ده.</p>';
    card(`
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px">
        <div><b style="font-size:15px">أهلاً ${s.name || ''}</b><br><span class="hint" style="margin:0">${s.phone || ''}</span></div>
        <button type="button" class="btn btn-ghost btn-sm" id="accLogout">خروج</button>
      </div>
      <b style="font-size:14px;display:block;margin-bottom:6px">طلباتي</b>
      ${rows}
    `);
    el('accLogout').onclick = async () => {
      try { await api('/api/customer-auth', { method: 'POST', body: JSON.stringify({ action: 'logout' }) }); } catch (e) {}
      save(null);
      me = null;
      renderLoggedOut();
    };
  }

  async function init() {
    try {
      const data = await api('/api/customer-auth');
      enabled = !!data.enabled;
      me = data.customer || null;
    } catch (e) { enabled = false; }
    if (!enabled) { const slot = el('accountSlot'); if (slot) slot.innerHTML = ''; return; }
    if (me) await renderLoggedIn(); else renderLoggedOut();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
