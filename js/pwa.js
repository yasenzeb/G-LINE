/* pwa — install the admin on the phone (Android: native prompt, iOS: guided steps) */
(function () {
  const el = id => document.getElementById(id);
  let deferredPrompt = null;

  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const isSafari = /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent);

  const BUTTONS = ['pwa-install-btn', 'pwa-install-login'];

  function setLabel(text) {
    BUTTONS.forEach(id => {
      const b = el(id);
      if (b) b.innerHTML = '<i class="fas fa-mobile-screen"></i> ' + text;
    });
  }

  function showButton() {
    BUTTONS.forEach(id => {
      const b = el(id);
      if (b) b.style.display = 'flex';
    });
  }

  function hideButtons() {
    BUTTONS.forEach(id => {
      const b = el(id);
      if (b) b.style.display = 'none';
    });
  }

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPrompt = e;
    showButton();
    setLabel('ثبّت التطبيق');
  });

  window.addEventListener('appinstalled', () => {
    hideButtons();
    if (typeof toast === 'function') toast('✓ التطبيق اتثبّت على جهازك', 'success');
  });

  window.pwaInstall = async function () {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      deferredPrompt = null;
      if (choice && choice.outcome === 'accepted') hideButtons();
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
    if (isStandalone()) { hideButtons(); return; }
    if (isIOS) {
      showButton();
      setLabel('ثبّت على الآيفون');
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
