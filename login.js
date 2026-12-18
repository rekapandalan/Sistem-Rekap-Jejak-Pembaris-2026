/**
 * login.js — Logika Halaman Login Operator (Rekap Ganjil, Rekap Genap, Timer)
 * LOBB JEJAK PEMBARIS (1 Folder Flat)
 */

(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    const CFG = window.APP_CONFIG;
    const API = window.API;
    const UI = window.UI;

    if (!CFG || !API || !UI) {
      alert('File config.js atau api.js belum termuat dengan benar.');
      return;
    }

    const els = {
      eventLogo: document.getElementById('eventLogo'),
      eventLogoFallback: document.getElementById('eventLogoFallback'),
      eventTitle: document.getElementById('eventTitle'),
      eventSubtitle: document.getElementById('eventSubtitle'),
      appFooter: document.getElementById('appFooter'),
      apiStatusBadge: document.getElementById('apiStatusBadge'),
      apiStatusText: document.getElementById('apiStatusText'),
      sessionBanner: document.getElementById('sessionBanner'),
      sessionBannerTitle: document.getElementById('sessionBannerTitle'),
      sessionBannerMeta: document.getElementById('sessionBannerMeta'),
      btnContinueSession: document.getElementById('btnContinueSession'),
      btnClearSession: document.getElementById('btnClearSession'),
      loginAlert: document.getElementById('loginAlert'),
      loginForm: document.getElementById('loginForm'),
      roleGrid: document.getElementById('roleGrid'),
      selectedRoleKey: document.getElementById('selectedRoleKey'),
      passwordInput: document.getElementById('passwordInput'),
      togglePassword: document.getElementById('togglePassword'),
      eyeIcon: document.getElementById('eyeIcon'),
      btnLogin: document.getElementById('btnLogin')
    };

    let roles = (CFG.DEFAULT_ROLES || []).slice();
    let selectedRole = null;
    let isSubmitting = false;

    function initBranding() {
      if (CFG.EVENT) {
        els.eventTitle.textContent = CFG.EVENT.name || 'LOBB JEJAK PEMBARIS';
        els.eventSubtitle.textContent = CFG.EVENT.subtitle || 'Sistem Input Nilai & Timer Digital';
        els.appFooter.textContent = CFG.EVENT.footerText || '';
        document.title = 'Login — ' + (CFG.EVENT.name || 'LOBB JEJAK PEMBARIS');
      }
      UI.applyBrandLogo(els.eventLogo, els.eventLogoFallback);
    }

    function setApiStatus(state, text) {
      els.apiStatusBadge.className = 'badge';
      if (state === 'ok') els.apiStatusBadge.classList.add('badge-success');
      else if (state === 'warn') els.apiStatusBadge.classList.add('badge-warning');
      else if (state === 'error') els.apiStatusBadge.classList.add('badge-danger');
      else els.apiStatusBadge.classList.add('badge-neutral');
      els.apiStatusText.textContent = text;
    }

    function showAlert(message, kind) {
      if (!message) {
        els.loginAlert.classList.add('hidden');
        els.loginAlert.textContent = '';
        return;
      }
      els.loginAlert.className = 'alert alert-' + (kind || 'error');
      els.loginAlert.textContent = message;
      els.loginAlert.classList.remove('hidden');
    }

    function setThemeByRole(roleObj) {
      const theme = (roleObj && roleObj.theme) ? roleObj.theme : 'theme-ganjil';
      document.body.classList.remove('theme-ganjil', 'theme-genap', 'theme-timer');
      document.body.classList.add(theme);
    }

    function selectRole(roleKey) {
      const found = roles.find(function (r) { return r.key === roleKey; }) || roles[0];
      if (!found) return;
      selectedRole = found;
      els.selectedRoleKey.value = found.key;
      setThemeByRole(found);
      API.saveLastRole(found.key);

      els.roleGrid.querySelectorAll('.role-btn').forEach(function (btn) {
        const active = btn.dataset.roleKey === found.key;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-checked', active ? 'true' : 'false');
      });
      showAlert('');
    }

    function renderRoles() {
      els.roleGrid.innerHTML = roles.map(function (r) {
        const theme = r.theme || (r.key === 'timer' ? 'theme-timer' : (r.key === 'rekap_genap' ? 'theme-genap' : 'theme-ganjil'));
        return (
          '<button type="button" class="role-btn" role="radio" aria-checked="false"' +
          ' data-role-key="' + UI.escapeHtml(r.key) + '"' +
          ' data-theme="' + UI.escapeHtml(theme) + '">' +
            '<span class="role-btn-dot" aria-hidden="true"></span>' +
            '<span>' + UI.escapeHtml(r.label) + '</span>' +
          '</button>'
        );
      }).join('');

      els.roleGrid.querySelectorAll('.role-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          selectRole(btn.dataset.roleKey);
          els.passwordInput.focus();
        });
      });

      const preferred = (selectedRole && selectedRole.key) || API.getLastRole() || (roles[0] && roles[0].key);
      selectRole(preferred);
    }

    function checkExistingSession() {
      const session = API.getSession();
      if (!session) {
        els.sessionBanner.classList.add('hidden');
        return;
      }
      const when = UI.formatDateTimeId(session.loginAt);
      const target = session.targetPage || 'rekap.html';
      els.sessionBannerTitle.textContent = 'Sudah masuk sebagai ' + (session.roleLabel || session.roleKey);
      els.sessionBannerMeta.textContent = (when ? 'Login: ' + when + ' · ' : '') + 'Halaman: ' + target;
      els.sessionBanner.classList.remove('hidden');

      els.btnContinueSession.onclick = function () {
        window.location.href = target;
      };
      els.btnClearSession.onclick = function () {
        API.clearSession();
        els.sessionBanner.classList.add('hidden');
        UI.showToast('Sesi sebelumnya dihapus. Silakan login ulang.', 'info');
        els.passwordInput.focus();
      };
    }

    function mergeRolesFromServer(serverRoles) {
      if (!Array.isArray(serverRoles) || serverRoles.length === 0) return;
      const merged = serverRoles.map(function (sr) {
        const preset = API.getRolePreset(sr.key);
        if (preset) {
          return Object.assign({}, preset, {
            key: sr.key,
            sheetRole: sr.label,
            label: sr.label
          });
        }
        const isTimer = String(sr.key || '').indexOf('timer') >= 0;
        const isGenap = String(sr.key || '').indexOf('genap') >= 0;
        return {
          key: sr.key,
          sheetRole: sr.label,
          label: sr.label,
          parity: isTimer ? 'all' : (isGenap ? 'genap' : 'ganjil'),
          targetPage: isTimer ? 'timer.html' : 'rekap.html',
          theme: isTimer ? 'theme-timer' : (isGenap ? 'theme-genap' : 'theme-ganjil')
        };
      });
      roles = merged;
      renderRoles();
    }

    async function checkApiConnection() {
      if (!API.isConfigured()) {
        setApiStatus('warn', 'API_URL di config.js belum diisi');
        return;
      }
      setApiStatus('loading', 'Menghubungkan ke server...');
      try {
        await API.ping();
        setApiStatus('ok', 'Server API Terhubung');
        // Muat daftar role terbaru dari tab LOGIN (tanpa menghalangi interaksi)
        try {
          const metaRes = await API.getMeta();
          if (metaRes && metaRes.data && Array.isArray(metaRes.data.roles)) {
            mergeRolesFromServer(metaRes.data.roles);
          }
        } catch (_) {
          // Jika getMeta gagal, tetap pakai DEFAULT_ROLES
        }
      } catch (err) {
        setApiStatus('error', 'Server belum terhubung');
        showAlert(err.message || 'Tidak dapat terhubung ke Google Apps Script.', 'warning');
      }
    }

    function setSubmitting(loading) {
      isSubmitting = loading;
      els.btnLogin.disabled = loading;
      if (loading) {
        els.btnLogin.innerHTML = '<span class="spinner" aria-hidden="true"></span> Memverifikasi...';
      } else {
        els.btnLogin.textContent = 'Masuk';
      }
    }

    function setupPasswordToggle() {
      const eyeOpen =
        '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>' +
        '<circle cx="12" cy="12" r="3"></circle>';
      const eyeOff =
        '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"></path>' +
        '<path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"></path>' +
        '<line x1="1" y1="1" x2="23" y2="23"></line>' +
        '<path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"></path>';

      els.togglePassword.addEventListener('click', function () {
        const show = els.passwordInput.type === 'password';
        els.passwordInput.type = show ? 'text' : 'password';
        els.eyeIcon.innerHTML = show ? eyeOff : eyeOpen;
        els.togglePassword.setAttribute('aria-label', show ? 'Sembunyikan password' : 'Tampilkan password');
        els.passwordInput.focus();
      });
    }

    async function handleLoginSubmit(e) {
      e.preventDefault();
      if (isSubmitting) return;

      showAlert('');

      if (!selectedRole) {
        showAlert('Pilih role operator terlebih dahulu.', 'error');
        return;
      }

      const password = els.passwordInput.value.trim();
      if (!password) {
        showAlert('Password wajib diisi.', 'error');
        els.passwordInput.focus();
        return;
      }

      if (!API.isConfigured()) {
        showAlert('API_URL di config.js masih placeholder. Deploy WebApp.gs terlebih dahulu lalu tempel URL /exec ke config.js.', 'error');
        return;
      }

      setSubmitting(true);
      try {
        const res = await API.login(selectedRole.sheetRole || selectedRole.label, password);
        const sessionData = Object.assign({}, res.data, {
          theme: selectedRole.theme || (res.data.roleKey === 'timer' ? 'theme-timer' : (res.data.roleKey === 'rekap_genap' ? 'theme-genap' : 'theme-ganjil'))
        });
        const saved = API.saveSession(sessionData);
        API.saveLastRole(saved.roleKey);

        UI.showToast('Login berhasil sebagai ' + saved.roleLabel, 'success', 2000);
        setTimeout(function () {
          window.location.href = saved.targetPage || 'rekap.html';
        }, 250);
      } catch (err) {
        showAlert(err.message || 'Login gagal. Periksa role dan password.', 'error');
        els.passwordInput.select();
        setSubmitting(false);
      }
    }

    // Inisialisasi
    initBranding();
    renderRoles();
    checkExistingSession();
    setupPasswordToggle();
    els.loginForm.addEventListener('submit', handleLoginSubmit);
    checkApiConnection();
  });
})();
