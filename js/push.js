/* push — turn on Web Push for the installed admin app, from a button, never automatically.
   The card must tell the truth: permission alone is not a subscription, and a local
   subscription is not a registered device. Both are checked against the server. */
(function () {
  const el = id => document.getElementById(id);

  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

  function token() {
    try {
      const s = JSON.parse(localStorage.getItem('kadry_admin_auth') || 'null');
      if (!s || !s.token || !s.exp || s.exp <= Date.now()) return '';
      return s.token;
    } catch (e) { return ''; }
  }

  function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(base64);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  function say(text, kind) {
    const s = el('push-status');
    if (!s) return;
    s.textContent = text || '';
    s.style.color = kind === 'ok' ? '#4ade80' : kind === 'warn' ? '#fbbf24' : kind === 'bad' ? '#fca5a5' : 'var(--muted)';
  }

  function diag() {
    const d = el('push-diag');
    if (d) d.textContent = Array.prototype.slice.call(arguments).filter(Boolean).join(' · ');
  }

  function show(id, on) {
    const b = el(id);
    if (b) b.style.display = on ? 'inline-flex' : 'none';
  }

  async function api(body, method) {
    const t = token();
    if (!t) throw new Error('مش مسجل دخول — سجّلي وبعدين جرّبي تاني.');
    const res = await fetch('/api/admin/push', {
      method: method || (body ? 'POST' : 'GET'),
      headers: { 'x-admin-token': t, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    let data = {};
    try { data = await res.json(); } catch (e) { /* non-json */ }
    if (!res.ok || data.success === false) throw new Error(data.error || ('السيرفر رجّع ' + res.status));
    return data;
  }

  async function swReg() {
    if (!('serviceWorker' in navigator)) return null;
    let reg = await navigator.serviceWorker.getRegistration('/').catch(() => null);
    if (!reg) {
      try { reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' }); } catch (e) { return null; }
    }
    return reg;
  }

  /** Read the real state: permission, service worker, local subscription, server record. */
  async function state() {
    const permission = supported ? Notification.permission : 'unsupported';
    const reg = supported ? await swReg() : null;
    let sub = null;
    if (reg && reg.pushManager) sub = await reg.pushManager.getSubscription().catch(() => null);
    let server = { devices: 0, registered: false, publicKey: '', subs: [] };
    try {
      const info = await api(null, 'GET');
      server = { ...info, registered: false };
      if (sub) {
        const st = await api({ action: 'status', endpoint: sub.endpoint }, 'POST');
        server.registered = !!st.registered;
        server.devices = st.devices;
      }
    } catch (e) { /* keep local view */ }
    return { permission, reg, sub, server, standalone: isStandalone(), supported };
  }

  function render(s) {
    show('push-retry-btn', false);
    show('push-install-help', false);
    diag(
      'إذن: ' + (s.permission === 'unsupported' ? 'غير مدعوم' : s.permission),
      'SW: ' + (s.reg ? 'مسجل' : 'مش مسجل'),
      'اشتراك الجهاز: ' + (s.sub ? 'موجود' : 'مفيش'),
      'أجهزة على السيرفر: ' + (s.server ? s.server.devices : '؟'),
      s.standalone ? 'التطبيق المثبت' : 'متصفح عادي'
    );

    const btn = el('push-enable-btn');
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-bell"></i> فعّل الإشعارات'; }

    if (!s.supported) {
      if (btn) btn.disabled = true;
      show('push-install-help', true);
      say(isIOS
        ? 'الإشعارات على الآيفون بتشتغل من التطبيق المثبت بس. افتحي الموقع من الأيقونة على الشاشة الرئيسية.'
        : 'المتصفح ده مش بيدعم الإشعارات.', 'bad');
      return;
    }
    if (isIOS && !s.standalone) {
      show('push-install-help', true);
      say('انت فاتح الإدارة في سفاري. على الآيفون الإشعارات مش بتشتغل من المتصفح — لازم تفتحها من أيقونة التطبيق على الشاشة الرئيسية.', 'warn');
      return;
    }
    if (s.permission === 'denied') {
      say('الإشعارات مرفوضة من إعدادات الجهاز. فعّليها من: الإعدادات ← الإشعارات ← G-LINE.', 'bad');
      return;
    }
    if (s.sub && s.server && s.server.registered) {
      if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-circle-check"></i> الإشعارات شغالة'; }
      say('الإشعارات شغالة على الجهاز ده ✓ (' + s.server.devices + ' جهاز متسجل)', 'ok');
      return;
    }
    if (s.permission === 'granted' && !s.sub) {
      show('push-retry-btn', true);
      say('الإذن متمنح، بس الاشتراك مش متسجل على الجهاز. اضغطي «أعد المحاولة».', 'warn');
      return;
    }
    if (s.sub && s.server && !s.server.registered) {
      show('push-retry-btn', true);
      say('الاشتراك موجود على الجهاز بس مش متسجل على السيرفر. اضغطي «أعد المحاولة».', 'warn');
      return;
    }
    say('الإشعارات مقفولة على الجهاز ده — اضغطي «فعّل الإشعارات».', '');
  }

  let healed = false;
  window.pushRefresh = () => refresh();

  async function refresh() {
    if (!el('push-status')) return;
    if (!token()) { say('بعد تسجيل الدخول هتظهر هنا حالة الإشعارات على الجهاز ده.'); diag(''); return; }
    try {
      const s = await state();
      render(s);
      /* permission already granted but the device never got a subscription
         (or the server never stored it): finish the job without a second tap */
      if (!healed && s.supported && s.permission === 'granted' && (!s.sub || !s.server.registered) && (!isIOS || s.standalone)) {
        healed = true;
        if (!s.sub) await window.enablePush({ silent: true });
        else if (s.server && !s.server.registered) {
          try {
            const body = s.sub.toJSON ? s.sub.toJSON() : { endpoint: s.sub.endpoint, keys: {} };
            await api({ action: 'subscribe', subscription: body, ua: navigator.userAgent.slice(0, 180) }, 'POST');
            render(await state());
          } catch (e) { say((e && e.message) || 'مقدرناش نسجل الاشتراك.', 'bad'); show('push-retry-btn', true); }
        }
      }
    } catch (e) { say(e.message || 'مقدرناش نقرا حالة الإشعارات.', 'bad'); }
  }

  window.enablePush = async function (opts) {
    const silent = !!(opts && opts.silent);
    const btn = el('push-enable-btn');
    try {
      if (!token()) { say('سجّلي دخولك الأول.', 'bad'); return; }
      if (!supported) {
        show('push-install-help', true);
        say(isIOS
          ? 'الإشعارات على الآيفون بتشتغل من التطبيق المثبت بس — ثبّتي الموقع وافتحيه من الأيقونة.'
          : 'المتصفح ده مش بيدعم الإشعارات.', 'bad');
        return;
      }
      if (isIOS && !isStandalone()) {
        show('push-install-help', true);
        say('لازم تفتحي الإدارة من أيقونة التطبيق على الشاشة الرئيسية — الإشعارات مش بتشتغل من سفاري.', 'warn');
        return;
      }
      if (Notification.permission === 'denied') {
        say('الإشعارات مرفوضة من إعدادات الجهاز — فعّليها من الإعدادات ← الإشعارات ← G-LINE.', 'bad');
        return;
      }
      if (btn) btn.disabled = true;
      if (Notification.permission === 'default') {
        const permission = await Notification.requestPermission();
        if (permission !== 'granted') { say('من غير إذن الإشعارات مش هينفع.', 'bad'); if (btn) btn.disabled = false; return; }
      }
      if (!silent) say('جاري تسجيل الجهاز…');
      const info = await api(null, 'GET');
      if (!info.publicKey) throw new Error('مفتاح الإشعارات (VAPID) مش متظبط على السيرفر.');
      const reg = await swReg();
      if (!reg) throw new Error('الـservice worker مش متسجل — اعمل تحديث للصفحة وجرب تاني.');
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        try {
          sub = await Promise.race([
            reg.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: urlBase64ToUint8Array(info.publicKey),
            }),
            new Promise((_, rej) => setTimeout(() => rej(new Error('مافيش رد من خدمة الإشعارات بعد 15 ثانية')), 15000)),
          ]);
        } catch (e) {
          throw new Error('subscribe فشل: ' + (e && e.name ? e.name + ' — ' : '') + ((e && e.message) || 'unknown'));
        }
      }
      const body = sub.toJSON ? sub.toJSON() : { endpoint: sub.endpoint, keys: { p256dh: '', auth: '' } };
      await api({ action: 'subscribe', subscription: body, ua: navigator.userAgent.slice(0, 180) }, 'POST');
      const check = await api({ action: 'status', endpoint: sub.endpoint }, 'POST');
      if (!check.registered) throw new Error('السيرفر مرحبش بالاشتراك — جرّبي «أعد المحاولة».');
      if (btn) btn.innerHTML = '<i class="fas fa-circle-check"></i> الإشعارات شغالة';
      say('تمام — الإشعارات شغالة على الجهاز ده ✓ (' + check.devices + ' جهاز متسجل)', 'ok');
      refresh();
    } catch (err) {
      if (btn) btn.disabled = false;
      show('push-retry-btn', true);
      say((err && err.message) || 'مقدرناش نفعل الإشعارات.', 'bad');
      console.error('[push]', err);
    }
  };

  window.testPush = async function () {
    try {
      const data = await api({ action: 'test' }, 'POST');
      if (data.sent > 0) say(data.message || ('اتبعت إشعار تجريبي لـ' + data.sent + ' جهاز.'), 'ok');
      else say(data.message || 'الاختبار فشل.', 'bad');
    } catch (err) {
      say((err && err.message) || 'الاختبار فشل.', 'bad');
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refresh);
  else refresh();
  // the panel is shown/hidden by the admin shell: re-read the state when it opens
  document.addEventListener('click', e => {
    if (e.target.closest('[data-fn="switchPanel"], [data-fn="switchPanelById"]')) setTimeout(refresh, 400);
  });
})();
