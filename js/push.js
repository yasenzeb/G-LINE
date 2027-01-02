/* push — turn on Web Push for the installed admin app, from a button, never automatically */
(function () {
  const el = id => document.getElementById(id);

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

  function say(text, ok) {
    const s = el('push-status');
    if (!s) return;
    s.textContent = text || '';
    s.style.color = ok ? '#4ade80' : '#fca5a5';
  }

  async function refresh() {
    const btn = el('push-enable-btn');
    if (!btn) return;
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      btn.disabled = true;
      say('المتصفح ده مش بيدعم الإشعارات. على الآيفون لازم تثبتي التطبيق على الشاشة الرئيسية الأول.', false);
      return;
    }
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        btn.textContent = 'الإشعارات مفعّلة على الجهاز ده ✓';
        btn.disabled = true;
        say('');
      }
    } catch (e) { /* not subscribed yet */ }
  }

  window.enablePush = async function () {
    const t = token();
    if (!t) { say('سجّلي دخولك الأول.', false); return; }
    const btn = el('push-enable-btn');
    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
        say('المتصفح مش بيدعم الإشعارات. على الآيفون: ثبّتي التطبيق على الشاشة الرئيسية وافتحيه من الأيقونة.', false);
        return;
      }
      if (Notification.permission === 'denied') {
        say('الإشعارات مرفوضة من إعدادات المتصفح — فعّليها من إعدادات الموقع.', false);
        return;
      }
      if (Notification.permission === 'default') {
        const permission = await Notification.requestPermission();
        if (permission !== 'granted') { say('من غير إذن الإشعارات مش هينفع.', false); return; }
      }
      if (btn) btn.disabled = true;
      const info = await (await fetch('/api/admin/push', { headers: { 'x-admin-token': t } })).json();
      if (!info.publicKey) throw new Error('مفتاح الإشعارات مش متظبط على السيرفر.');
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(info.publicKey),
      });
      const res = await fetch('/api/admin/push', {
        method: 'POST',
        headers: { 'x-admin-token': t, 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'subscribe', subscription: sub.toJSON() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'الاشتراك فشل.');
      if (btn) btn.textContent = 'الإشعارات مفعّلة على الجهاز ده ✓';
      say('تمام — هنبعتلك إشعار على الجهاز ده مع كل أوردر جديد.', true);
    } catch (err) {
      if (btn) btn.disabled = false;
      say(err.message || 'مقدرناش نفعل الإشعارات.', false);
    }
  };

  window.testPush = async function () {
    const t = token();
    try {
      const res = await fetch('/api/admin/push', {
        method: 'POST',
        headers: { 'x-admin-token': t, 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'test' }),
      });
      const data = await res.json();
      if (data.sent > 0) say('اتبعت إشعار تجريبي لـ' + data.sent + ' جهاز.', true);
      else say('مفيش أجهزة مشتركة (' + (data.reason || data.failed) + ').', false);
    } catch (err) { say('الاختبار فشل.', false); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refresh);
  else refresh();
})();
