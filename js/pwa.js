/* pwa — install the admin on the phone (Android: native prompt, iOS: guided steps) */
(function () {
  const el = id => document.getElementById(id);
  let deferredPrompt = null;

  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const isSafari = /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent);

  function setLabel(text) {
    const b = el('pwa-install-btn');
    if (b) b.innerHTML = '<i class="fas fa-mobile-screen"></i> ' + text;
  }

  function showButton() {
    const b = el('pwa-install-btn');
    if (b) b.style.display = '';
  }

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPrompt = e;
    showButton();
    setLabel('ثبّت التطبيق');
  });

  window.addEventListener('appinstalled', () => {
    const b = el('pwa-install-btn');
    if (b) b.style.display = 'none';
    if (typeof toast === 'function') toast('✓ التطبيق اتثبّت على جهازك', 'success');
  });

  window.pwaInstall = async function () {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      deferredPrompt = null;
      if (choice && choice.outcome === 'accepted') {
        const b = el('pwa-install-btn');
        if (b) b.style.display = 'none';
      }
      return;
    }
    /* iOS has no install API: show the exact taps instead of a dead button */
    const sheet = el('pwa-ios-sheet');
    if (sheet) sheet.style.display = 'flex';
  };

  window.pwaCloseIos = function () {
    const sheet = el('pwa-ios-sheet');
    if (sheet) sheet.style.display = 'none';
  };

  function boot() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
    }
    const b = el('pwa-install-btn');
    if (!b) return;
    if (isStandalone()) { b.style.display = 'none'; return; }
    if (isIOS) {
      showButton();
      setLabel('ثبّت على الآيفون');
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
