/* ============================================================
   G-LINE Admin Settings Client
   Talks strictly to REST endpoints (no direct Supabase access):
     GET  /api/admin/settings  -> { settings: {...} }
     PUT  /api/admin/settings  -> saves colours + text fields
     POST /api/admin/logo      -> multipart upload, returns { logo_url }
   ============================================================ */

(() => {
  const DEFAULTS = {
    colors: {
      primary: '#C42D5C',
      accent: '#D64471',
      background: '#FBF6F3',
      text: '#1F1816',
    },
    logo_url: './gl-logo.webp',
    copy: {
      hero_title: 'G-LINE — شنطة واحدة، سبعة أمزجة. سعر موحّد 700 ج.م',
      hero_subtitle: 'سبع ألوان من نفس الموديل. كل لون بيغيّر المزاج، والسعر ثابت.',
      price_label: '700 ج.م مش ألف',
      footer_line: 'شنطة واحدة، سبعة أمزجة، وسعر واحد. بنصنع قطعة تنفع كل يوم وكل لبس.',
    },
  };

  const ALLOWED_LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
  const MAX_LOGO_BYTES = 5 * 1024 * 1024;
  const HEX_RE = /^#[0-9A-Fa-f]{6}$/;

  const el = id => document.getElementById(id);

  /* the panel's session is the signed token admin.js keeps in localStorage */
  const SESSION_KEY = 'kadry_admin_auth';
  function adminToken() {
    try {
      const s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
      if (!s || !s.token || !s.exp || s.exp <= Date.now()) return '';
      return s.token;
    } catch (e) {
      return '';
    }
  }
  function authHeaders(extra) {
    const token = adminToken();
    return token ? { ...(extra || {}), 'x-admin-token': token } : { ...(extra || {}) };
  }

  const colorPairs = [
    { key: 'primary', picker: el('colorPrimary'), hex: el('hexPrimary') },
    { key: 'accent', picker: el('colorAccent'), hex: el('hexAccent') },
    { key: 'background', picker: el('colorBg'), hex: el('hexBg') },
    { key: 'text', picker: el('colorText'), hex: el('hexText') },
  ];

  const copyFields = {
    hero_title: el('heroTitle'),
    hero_subtitle: el('heroSubtitle'),
    price_label: el('priceLabel'),
    footer_line: el('footerLine'),
  };

  const state = {
    logo_url: DEFAULTS.logo_url,
    pendingLogoFile: null,
    dirty: false,
    busy: false,
  };

  function showAlert(kind, message) {
    const box = el('statusAlert');
    box.className = `alert alert-${kind} rounded-4 mb-4`;
    box.textContent = message;
  }

  function clearAlert() {
    el('statusAlert').className = 'alert d-none rounded-4 mb-4';
    el('statusAlert').textContent = '';
  }

  function setBusy(busy, label) {
    state.busy = busy;
    el('saveBtn').disabled = busy;
    el('topSaveBtn').disabled = busy;
    el('uploadLogoBtn').disabled = busy || !state.pendingLogoFile;
    el('saveSpinner').classList.toggle('d-none', !busy);
    if (label) el('saveBtnText').textContent = label;
    else el('saveBtnText').textContent = 'حفظ التغييرات';
  }

  function setLoadBadge(text, variant) {
    const b = el('loadBadge');
    b.textContent = text;
    b.className = `badge rounded-pill align-self-start align-self-md-center px-3 py-2 text-bg-${variant}`;
  }

  /* WCAG relative luminance helper for quick contrast feedback */
  function relLum(hex) {
    if (!HEX_RE.test(hex)) return null;
    const rgb = [1, 3, 5].map(i => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  }

  function contrastRatio(a, b) {
    const la = relLum(a);
    const lb = relLum(b);
    if (la === null || lb === null) return 21;
    const hi = Math.max(la, lb);
    const lo = Math.min(la, lb);
    return (hi + 0.05) / (lo + 0.05);
  }

  function updatePreview() {
    const pv = el('livePreview');
    const cPrimary = el('colorPrimary').value;
    const cAccent = el('colorAccent').value;
    const cBg = el('colorBg').value;
    const cText = el('colorText').value;

    pv.style.setProperty('--pv-primary', cPrimary);
    pv.style.setProperty('--pv-accent', cAccent);
    pv.style.setProperty('--pv-bg', cBg);
    pv.style.setProperty('--pv-text', cText);

    el('previewTitle').textContent = copyFields.hero_title.value.trim() || DEFAULTS.copy.hero_title;
    el('previewSubtitle').textContent = copyFields.hero_subtitle.value.trim() || DEFAULTS.copy.hero_subtitle;
    el('previewPriceChip').textContent = copyFields.price_label.value.trim() || DEFAULTS.copy.price_label;
    el('previewFooter').textContent = copyFields.footer_line.value.trim() || DEFAULTS.copy.footer_line;

    const ratio = contrastRatio(cBg, cText);
    el('contrastWarning').classList.toggle('d-none', ratio >= 4.5);
  }

  function setLogoPreview(url) {
    if (!url) return;
    el('logoPreview').src = url;
    el('previewLogo').src = url;
  }

  /* Accepts either nested { colors, copy, logo_url } or flat keys */
  function normalizeSettings(raw) {
    const s = raw && typeof raw === 'object' ? raw : {};
    const col = s.colors || {};
    const cp = s.copy || {};
    return {
      colors: {
        primary: HEX_RE.test(col.primary || s.primary_color || '') ? (col.primary || s.primary_color) : DEFAULTS.colors.primary,
        accent: HEX_RE.test(col.accent || s.accent_color || '') ? (col.accent || s.accent_color) : DEFAULTS.colors.accent,
        background: HEX_RE.test(col.background || s.bg_color || '') ? (col.background || s.bg_color) : DEFAULTS.colors.background,
        text: HEX_RE.test(col.text || s.text_color || '') ? (col.text || s.text_color) : DEFAULTS.colors.text,
      },
      logo_url: typeof s.logo_url === 'string' && s.logo_url.trim() ? s.logo_url.trim() : DEFAULTS.logo_url,
      copy: {
        hero_title: cp.hero_title ?? s.hero_title ?? DEFAULTS.copy.hero_title,
        hero_subtitle: cp.hero_subtitle ?? s.hero_subtitle ?? DEFAULTS.copy.hero_subtitle,
        price_label: cp.price_label ?? s.price_label ?? DEFAULTS.copy.price_label,
        footer_line: cp.footer_line ?? s.footer_line ?? DEFAULTS.copy.footer_line,
      },
    };
  }

  function applySettingsToForm(settings) {
    colorPairs.forEach(({ key, picker, hex }) => {
      const val = settings.colors[key].toUpperCase();
      picker.value = val;
      hex.value = val;
      hex.classList.remove('is-invalid');
    });
    Object.entries(copyFields).forEach(([key, input]) => {
      input.value = settings.copy[key];
      input.classList.remove('is-invalid');
    });
    state.logo_url = settings.logo_url;
    setLogoPreview(settings.logo_url);
    state.dirty = false;
    updatePreview();
  }

  async function loadSettings() {
    if (!adminToken()) {
      setLoadBadge('يتطلب تسجيل دخول', 'warning');
      showAlert('warning', 'سجّلي دخولك في لوحة الإدارة الأول، وبعدها ارجعي للصفحة دي.');
      el('saveBtn').disabled = true;
      el('topSaveBtn').disabled = true;
      return;
    }
    clearAlert();
    setLoadBadge('جاري تحميل الإعدادات...', 'light');
    el('saveBtn').disabled = true;
    el('topSaveBtn').disabled = true;
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'GET',
        credentials: 'same-origin',
        headers: authHeaders({ Accept: 'application/json' }),
      });
      if (res.status === 401 || res.status === 403) {
        setLoadBadge('يتطلب تسجيل دخول', 'warning');
        showAlert('warning', 'لازم تسجّلي دخول الإدارة الأول عشان تقدري تشوفي أو تعدّلي إعدادات المتجر.');
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const settings = normalizeSettings(data.settings || data);
      applySettingsToForm(settings);
      setLoadBadge('متصل بالسيرفر', 'success');
      el('saveBtn').disabled = false;
      el('topSaveBtn').disabled = false;
    } catch (err) {
      applySettingsToForm(DEFAULTS);
      setLoadBadge('وضع المعاينة (الـ API غير متصل)', 'secondary');
      showAlert('info', 'تعذّر الوصول إلى GET /api/admin/settings حالياً — تم عرض القيم الافتراضية للمعاينة.');
      el('saveBtn').disabled = false;
      el('topSaveBtn').disabled = false;
    }
  }

  async function uploadLogo() {
    const file = state.pendingLogoFile;
    if (!file) return state.logo_url;
    const status = el('logoStatus');
    status.textContent = 'جاري رفع اللوجو...';
    status.className = 'small text-secondary';

    const fd = new FormData();
    fd.append('logo', file);

    const res = await fetch('/api/admin/logo', {
      method: 'POST',
      credentials: 'same-origin',
      headers: authHeaders(),
      body: fd,
    });
    if (!res.ok) {
      let msg = `فشل رفع اللوجو (HTTP ${res.status})`;
      try {
        const j = await res.json();
        if (j && j.error) msg = j.error;
      } catch {}
      throw new Error(msg);
    }
    const data = await res.json();
    if (!data || typeof data.logo_url !== 'string' || !data.logo_url.trim()) {
      throw new Error('استجابة غير متوقعة من /api/admin/logo (logo_url مفقود).');
    }
    state.logo_url = data.logo_url.trim();
    state.pendingLogoFile = null;
    el('logoInput').value = '';
    el('uploadLogoBtn').disabled = true;
    setLogoPreview(state.logo_url);
    status.textContent = 'تم رفع اللوجو بنجاح.';
    status.className = 'small text-success fw-semibold';
    return state.logo_url;
  }

  function validateForm() {
    let ok = true;
    colorPairs.forEach(({ hex }) => {
      const valid = HEX_RE.test(hex.value.trim());
      hex.classList.toggle('is-invalid', !valid);
      if (!valid) ok = false;
    });
    Object.values(copyFields).forEach(input => {
      const valid = input.value.trim().length > 0;
      input.classList.toggle('is-invalid', !valid);
      if (!valid) ok = false;
    });
    return ok;
  }

  async function saveSettings(e) {
    if (e) e.preventDefault();
    clearAlert();
    if (!validateForm()) {
      showAlert('danger', 'من فضلك راجعي القيم: كل الألوان بصيغة #RRGGBB وكل النصوص مطلوبة.');
      return;
    }

    setBusy(true, 'جاري الحفظ...');
    try {
      if (state.pendingLogoFile) {
        await uploadLogo();
      }

      const payload = {
        colors: {
          primary: el('hexPrimary').value.trim().toUpperCase(),
          accent: el('hexAccent').value.trim().toUpperCase(),
          background: el('hexBg').value.trim().toUpperCase(),
          text: el('hexText').value.trim().toUpperCase(),
        },
        copy: {
          hero_title: copyFields.hero_title.value.trim(),
          hero_subtitle: copyFields.hero_subtitle.value.trim(),
          price_label: copyFields.price_label.value.trim(),
          footer_line: copyFields.footer_line.value.trim(),
        },
        logo_url: state.logo_url,
      };

      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: authHeaders({ 'Content-Type': 'application/json', Accept: 'application/json' }),
        body: JSON.stringify(payload),
      });

      if (res.status === 401 || res.status === 403) {
        throw new Error('انتهت جلسة الإدارة — سجّلي دخولك مرة أخرى.');
      }
      if (!res.ok) {
        let msg = `تعذّر حفظ الإعدادات (HTTP ${res.status})`;
        try {
          const j = await res.json();
          if (j && j.error) msg = j.error;
        } catch {}
        throw new Error(msg);
      }

      state.dirty = false;
      showAlert('success', 'تم حفظ إعدادات المتجر بنجاح! هتظهر على الواجهة الرئيسية فوراً.');
    } catch (err) {
      showAlert('danger', err.message || 'حصل خطأ أثناء الحفظ. جرّبي تاني.');
    } finally {
      setBusy(false);
    }
  }

  /* Bind color pickers <-> hex text inputs */
  colorPairs.forEach(({ picker, hex }) => {
    picker.addEventListener('input', () => {
      hex.value = picker.value.toUpperCase();
      hex.classList.remove('is-invalid');
      state.dirty = true;
      updatePreview();
    });
    hex.addEventListener('input', () => {
      const v = hex.value.trim();
      if (HEX_RE.test(v)) {
        picker.value = v;
        hex.classList.remove('is-invalid');
        updatePreview();
      } else {
        hex.classList.add('is-invalid');
      }
      state.dirty = true;
    });
  });

  Object.values(copyFields).forEach(input => {
    input.addEventListener('input', () => {
      input.classList.remove('is-invalid');
      state.dirty = true;
      updatePreview();
    });
  });

  el('resetColorsBtn').addEventListener('click', () => {
    colorPairs.forEach(({ key, picker, hex }) => {
      const v = DEFAULTS.colors[key].toUpperCase();
      picker.value = v;
      hex.value = v;
      hex.classList.remove('is-invalid');
    });
    state.dirty = true;
    updatePreview();
  });

  el('logoInput').addEventListener('change', e => {
    const f = e.target.files && e.target.files[0];
    const status = el('logoStatus');
    if (!f) {
      state.pendingLogoFile = null;
      el('uploadLogoBtn').disabled = true;
      status.textContent = '';
      return;
    }
    if (!ALLOWED_LOGO_TYPES.includes(f.type)) {
      state.pendingLogoFile = null;
      e.target.value = '';
      el('uploadLogoBtn').disabled = true;
      status.textContent = 'الصيغ المسموحة: PNG أو JPG أو WebP فقط.';
      status.className = 'small text-danger fw-semibold';
      return;
    }
    if (f.size > MAX_LOGO_BYTES) {
      state.pendingLogoFile = null;
      e.target.value = '';
      el('uploadLogoBtn').disabled = true;
      status.textContent = 'الحجم الأقصى للصورة 5 ميجابايت.';
      status.className = 'small text-danger fw-semibold';
      return;
    }
    state.pendingLogoFile = f;
    el('uploadLogoBtn').disabled = false;
    status.textContent = `جاهزة للرفع: ${f.name}`;
    status.className = 'small text-secondary';

    const reader = new FileReader();
    reader.onload = () => setLogoPreview(reader.result);
    reader.readAsDataURL(f);
  });

  el('uploadLogoBtn').addEventListener('click', async () => {
    clearAlert();
    setBusy(true, 'جاري الرفع...');
    try {
      await uploadLogo();
      showAlert('success', 'تم رفع اللوجو الجديد بنجاح! اضغطي "حفظ التغييرات" لتأكيد ربطه بالإعدادات.');
    } catch (err) {
      el('logoStatus').textContent = err.message || 'فشل الرفع.';
      el('logoStatus').className = 'small text-danger fw-semibold';
      showAlert('danger', err.message || 'فشل رفع اللوجو.');
    } finally {
      setBusy(false);
    }
  });

  el('settingsForm').addEventListener('submit', saveSettings);
  el('topSaveBtn').addEventListener('click', saveSettings);
  el('reloadBtn').addEventListener('click', loadSettings);

  loadSettings();
})();
