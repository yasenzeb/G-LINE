/* cms — "شكل المتجر والنصوص" panel, inside the admin shell (no inline JS) */
(function () {
  const el = id => document.getElementById(id);
  const HEX_RE = /^#[0-9A-Fa-f]{6}$/;
  const DEFAULTS = {
    colors: { primary: '#C42D5C', accent: '#D64471', background: '#FBF6F3', text: '#17100F' },
    logo_url: './gl-logo.webp',
    copy: {
      hero_title: 'G-LINE — شنطة واحدة، سبعة أمزجة. سعر موحّد 700 ج.م',
      hero_subtitle: 'سبع ألوان من نفس الموديل. كل لون بيغيّر المزاج، والسعر ثابت.',
      price_label: '700 ج.م مش ألف',
      footer_line: 'شنطة واحدة، سبعة أمزجة، وسعر واحد. بنصنع قطعة تنفع كل يوم وكل لبس.',
    },
  };

  const colorPairs = [
    { key: 'primary', picker: 'cms-primary', hex: 'cms-primary-hex' },
    { key: 'accent', picker: 'cms-accent', hex: 'cms-accent-hex' },
    { key: 'background', picker: 'cms-background', hex: 'cms-background-hex' },
    { key: 'text', picker: 'cms-text', hex: 'cms-text-hex' },
  ];
  const copyFields = {
    hero_title: 'cms-hero-title',
    hero_subtitle: 'cms-hero-subtitle',
    price_label: 'cms-price-label',
    footer_line: 'cms-footer-line',
  };

  let logoUrl = DEFAULTS.logo_url;
  let hasPrevious = false;

  function say(message, bad) {
    const box = el('cms-status');
    if (!box) return;
    box.textContent = message || '';
    box.style.color = bad ? '#f87171' : '#4ade80';
  }

  function token() {
    try {
      const s = JSON.parse(localStorage.getItem('kadry_admin_auth') || 'null');
      if (!s || !s.token || !s.exp || s.exp <= Date.now()) return '';
      return s.token;
    } catch (e) {
      return '';
    }
  }

  function fill(settings) {
    colorPairs.forEach(({ key, picker, hex }) => {
      const value = (settings.colors && settings.colors[key]) || DEFAULTS.colors[key];
      el(picker).value = value;
      el(hex).value = value.toUpperCase();
    });
    Object.entries(copyFields).forEach(([key, id]) => {
      el(id).value = (settings.copy && settings.copy[key]) || DEFAULTS.copy[key];
    });
    logoUrl = settings.logo_url || DEFAULTS.logo_url;
    el('cms-logo-preview').src = logoUrl;
    const restoreBtn = el('cms-restore-btn');
    if (restoreBtn) restoreBtn.disabled = !hasPrevious;
  }

  window.loadCmsPanel = async function () {
    say('');
    const t = token();
    if (!t) {
      say('سجّلي دخولك الأول.', true);
      return;
    }
    try {
      const res = await fetch('/api/admin/settings', { headers: { 'x-admin-token': t, Accept: 'application/json' } });
      if (res.status === 401) {
        say('انتهت الجلسة — سجّلي دخولك من جديد.', true);
        return;
      }
      const data = await res.json();
      hasPrevious = !!(data && data.has_previous);
      fill((data && data.settings) || DEFAULTS);
    } catch (err) {
      fill(DEFAULTS);
      say('مقدرناش نجيب الإعدادات — ظهرت القيم الافتراضية.', true);
    }
  };

  window.cmsUploadLogo = async function () {
    const input = el('cms-logo-file');
    const status = el('cms-logo-status');
    const file = input && input.files && input.files[0];
    if (!file) {
      status.textContent = 'اختاري صورة الأول.';
      status.style.color = '#f87171';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      status.textContent = 'اللوجو أكبر من 5 ميجا.';
      status.style.color = '#f87171';
      return;
    }
    status.textContent = 'بنرفع اللوجو…';
    status.style.color = 'var(--muted)';
    const t = token();
    const body = new FormData();
    body.append('logo', file);
    try {
      const res = await fetch('/api/admin/logo', { method: 'POST', headers: { 'x-admin-token': t }, body });
      const data = await res.json();
      if (!res.ok || !data.logo_url) throw new Error(data.error || 'الرفع فشل.');
      logoUrl = data.logo_url;
      el('cms-logo-preview').src = logoUrl;
      input.value = '';
      status.textContent = 'اللوجو اترفع — دوسي «حفظ التغييرات» عشان يظهر على المتجر.';
      status.style.color = '#4ade80';
    } catch (err) {
      status.textContent = err.message || 'الرفع فشل.';
      status.style.color = '#f87171';
    }
  };

  window.cmsSave = async function () {
    const t = token();
    if (!t) {
      say('سجّلي دخولك الأول.', true);
      return;
    }
    const colors = {};
    for (const { key, hex } of colorPairs) {
      const value = el(hex).value.trim();
      if (!HEX_RE.test(value)) {
        say('كل لون لازم يكون بصيغة #RRGGBB.', true);
        return;
      }
      colors[key] = value.toUpperCase();
    }
    const copy = {};
    for (const [key, id] of Object.entries(copyFields)) {
      const value = el(id).value.trim();
      if (!value) {
        say('النصوص مينفعش تكون فاضية.', true);
        return;
      }
      copy[key] = value;
    }
    const btn = el('cms-save-btn');
    if (btn) btn.disabled = true;
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'x-admin-token': t, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ colors, copy, logo_url: logoUrl }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'الحفظ فشل.');
      say('اتحفظ ✓ ظاهر على المتجر دلوقتي.');
    } catch (err) {
      say(err.message || 'الحفظ فشل.', true);
    } finally {
      if (btn) btn.disabled = false;
    }
  };

  /* keep the colour picker and the hex box in step */
  colorPairs.forEach(({ picker, hex }) => {
    const p = el(picker);
    const h = el(hex);
    if (!p || !h) return;
    p.addEventListener('input', () => { h.value = p.value.toUpperCase(); });
    h.addEventListener('input', () => { if (HEX_RE.test(h.value.trim())) p.value = h.value.trim(); });
  });
  window.cmsRestore = async function () {
    const t = token();
    if (!t) { say('سجّلي دخولك الأول.', true); return; }
    if (!confirm('ترجعي لآخر نسخة محفوظة قبل الحالية؟')) return;
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'x-admin-token': t, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ restore: true }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'الاستعادة فشلت.');
      hasPrevious = !!data.has_previous;
      fill(data.settings);
      say('اترجعت النسخة السابقة ✓');
    } catch (err) {
      say(err.message || 'الاستعادة فشلت.', true);
    }
  };

})();


