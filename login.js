/**
 * =====================================================================
 * LOGIN CONTROLLER — LOBB JEJAK PEMBARIS
 * Paket 1 | Terhubung dengan config.js & WebApp.gs (action: getRoles/login)
 * =====================================================================
 */
(function () {
  'use strict';

  const cfg = window.APP_CONFIG;
  const util = window.APP_UTILS;

  const els = {
    body: document.body,
    metaTheme: document.getElementById('metaThemeColor'),
    logoEventSlot: document.getElementById('logoEventSlot'),
    logoEventImg: document.getElementById('logoEventImg'),
    logoBrandSlot: document.getElementById('logoBrandSlot'),
    logoBrandImg: document.getElementById('logoBrandImg'),
    eventName: document.getElementById('eventName'),
    eventSub: document.getElementById('eventSub'),
    eventTag: document.getElementById('eventTag'),
    welcomeHint: document.getElementById('welcomeHint'),
    roleBannerText: document.getElementById('roleBannerText'),
    alertBox: document.getElementById('alertBox'),
    loginForm: document.getElementById('loginForm'),
    roleSelect: document.getElementById('roleSelect'),
    passwordInput: document.getElementById('passwordInput'),
    togglePasswordBtn: document.getElementById('togglePasswordBtn'),
    rememberRole: document.getElementById('rememberRole'),
    submitBtn: document.getElementById('submitBtn'),
    submitBtnText: document.getElementById('submitBtnText'),
    formMeta: document.getElementById('formMeta')
  };

  let isSubmitting = false;

  // Muat logo Drive dengan fallback berlapis (thumbnail -> uc?export=view -> monogram teks)
  function bindLogo(imgEl, slotEl, logoCfg, fallbackText) {
    if (!imgEl || !slotEl || !logoCfg) return;
    let triedFallback = false;

    imgEl.alt = logoCfg.alt || fallbackText;
    imgEl.referrerPolicy = 'no-referrer';

    imgEl.addEventListener('error', function () {
      if (!triedFallback && logoCfg.fallback) {
        triedFallback = true;
        imgEl.src = logoCfg.fallback;
      } else {
        imgEl.remove();
        const badge = document.createElement('div');
        badge.className = 'logo-fallback';
        badge.textContent = fallbackText;
        slotEl.appendChild(badge);
      }
    });

    imgEl.src = logoCfg.primary;
  }

  function showAlert(message, type) {
    if (!message) {
      els.alertBox.textContent = '';
      els.alertBox.className = 'alert-box';
      return;
    }
    els.alertBox.textContent = message;
    els.alertBox.className = `alert-box show${type === 'info' ? ' info' : ''}`;
  }

  function applyRoleTheme(roleName) {
    const meta = util.resolveRoleMeta(roleName);
    const theme = cfg.THEMES[meta.theme] || cfg.THEMES.default;

    els.body.setAttribute('data-theme', meta.theme);
    if (els.metaTheme) els.metaTheme.setAttribute('content', theme.primary);
    els.roleBannerText.textContent = theme.badge;
    els.welcomeHint.textContent = theme.hint;

    if (roleName) {
      els.submitBtnText.textContent = `Masuk sebagai ${roleName}`;
    } else {
      els.submitBtnText.textContent = 'Sign in';
    }
  }

  function populateRoles(roleList, preferredRole) {
    const currentVal = els.roleSelect.value;
    const seen = new Set();

    // Bersihkan opsi selain placeholder
    while (els.roleSelect.options.length > 1) {
      els.roleSelect.remove(1);
    }

    roleList.forEach(function (item) {
      const name = typeof item === 'string' ? item.trim() : String(item && item.role || '').trim();
      if (!name || seen.has(name.toLowerCase())) return;
      seen.add(name.toLowerCase());

      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      els.roleSelect.appendChild(opt);
    });

    const targetValue = currentVal || preferredRole || '';
    if (targetValue) {
      const match = Array.from(els.roleSelect.options).find(
        (opt) => opt.value.toLowerCase() === targetValue.toLowerCase()
      );
      if (match) els.roleSelect.value = match.value;
    }

    applyRoleTheme(els.roleSelect.value);
  }

  async function loadRolesFromServer(preferredRole) {
    if (!cfg.API_URL) return;
    try {
      const res = await util.apiGet('getRoles');
      if (res && res.ok && Array.isArray(res.roles) && res.roles.length > 0) {
        populateRoles(res.roles, preferredRole);
      }
    } catch (err) {
      // Tetap gunakan fallback DEFAULT_ROLES tanpa mengganggu alur login
      console.warn('Gagal menyinkronkan daftar role:', err);
    }
  }

  function setLoading(loading) {
    isSubmitting = loading;
    els.submitBtn.disabled = loading;
    els.roleSelect.disabled = loading;
    els.passwordInput.disabled = loading;
    els.submitBtn.classList.toggle('loading', loading);
    if (loading) {
      els.submitBtnText.textContent = 'Memverifikasi...';
    } else {
      applyRoleTheme(els.roleSelect.value);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    const role = els.roleSelect.value.trim();
    const password = els.passwordInput.value;

    if (!role) {
      showAlert('Silakan pilih role operator terlebih dahulu.', 'error');
      els.roleSelect.focus();
      return;
    }
    if (!password) {
      showAlert('Silakan masukkan password.', 'error');
      els.passwordInput.focus();
      return;
    }

    if (!cfg.API_URL) {
      showAlert('URL Web App Apps Script belum diisi di config.js (akan dipasang pada Paket 4).', 'info');
      return;
    }

    showAlert('', '');
    setLoading(true);

    try {
      const res = await util.apiPost({
        action: 'login',
        role: role,
        password: password
      });

      if (!res || !res.ok) {
        showAlert((res && res.message) || 'Role atau password tidak sesuai.', 'error');
        els.passwordInput.select();
        return;
      }

      const resolvedRole = res.role || role;
      const meta = util.resolveRoleMeta(resolvedRole);

      if (els.rememberRole.checked) {
        localStorage.setItem(cfg.LAST_ROLE_KEY, resolvedRole);
      } else {
        localStorage.removeItem(cfg.LAST_ROLE_KEY);
      }

      util.saveSession({
        role: resolvedRole,
        mode: meta.mode,
        theme: meta.theme,
        token: res.token || '',
        loginAt: Date.now()
      });

      window.location.href = meta.target;
    } catch (err) {
      showAlert(
        'Gagal terhubung ke server spreadsheet. Periksa koneksi internet dan pastikan Web App Apps Script sudah di-deploy untuk "Anyone".',
        'error'
      );
      console.error('Login error:', err);
    } finally {
      setLoading(false);
    }
  }

  function init() {
    // Sinkronkan teks identitas dari config.js
    els.eventName.textContent = cfg.EVENT.name;
    els.eventSub.textContent = cfg.EVENT.subtitle;
    els.eventTag.textContent = cfg.EVENT.tag;
    els.formMeta.textContent = `${cfg.EVENT.poweredBy} • ${cfg.EVENT.footerText}`;

    // Pasang kedua logo
    bindLogo(els.logoEventImg, els.logoEventSlot, cfg.LOGOS.event, 'JP');
    bindLogo(els.logoBrandImg, els.logoBrandSlot, cfg.LOGOS.brand, 'RA');

    // Tangani query string logout / redirect auth
    const params = new URLSearchParams(window.location.search);
    if (params.get('logout') === '1') {
      util.clearSession();
      showAlert('Anda telah keluar dari sesi.', 'info');
      history.replaceState(null, '', window.location.pathname);
    } else if (params.get('reason') === 'auth') {
      showAlert('Silakan login terlebih dahulu sesuai role tugas Anda.', 'info');
    }

    // Jika sesi masih aktif, arahkan langsung ke halaman kerja
    const existing = util.getSession();
    if (existing && existing.mode && params.get('logout') !== '1' && params.get('reason') !== 'auth') {
      const meta = util.resolveRoleMeta(existing.role);
      if (meta.target && meta.target !== 'index.html') {
        window.location.replace(meta.target);
        return;
      }
    }

    // Isi role awal dari config, lalu sinkronkan dari sheet LOGIN bila API sudah aktif
    const savedRole = localStorage.getItem(cfg.LAST_ROLE_KEY) || '';
    populateRoles(cfg.DEFAULT_ROLES, savedRole);
    loadRolesFromServer(savedRole);

    // Event listener
    els.roleSelect.addEventListener('change', function () {
      showAlert('', '');
      applyRoleTheme(els.roleSelect.value);
    });

    els.togglePasswordBtn.addEventListener('click', function () {
      const showing = els.passwordInput.type === 'text';
      els.passwordInput.type = showing ? 'password' : 'text';
      els.togglePasswordBtn.textContent = showing ? 'SHOW' : 'HIDE';
      els.togglePasswordBtn.setAttribute('aria-pressed', String(!showing));
      els.togglePasswordBtn.setAttribute('aria-label', showing ? 'Tampilkan password' : 'Sembunyikan password');
      els.passwordInput.focus();
    });

    els.loginForm.addEventListener('submit', handleSubmit);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
