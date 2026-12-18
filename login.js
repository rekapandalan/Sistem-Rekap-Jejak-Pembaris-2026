/**
 * Logika Halaman Login — LOBB JEJAK PEMBARIS 2026
 */
(function () {
  const CFG = window.APP_CONFIG;
  const API = window.API;

  const form = document.getElementById('loginForm');
  const roleSelect = document.getElementById('roleSelect');
  const passwordInput = document.getElementById('passwordInput');
  const togglePasswordBtn = document.getElementById('togglePasswordBtn');
  const eyeOpenIcon = document.getElementById('eyeOpenIcon');
  const eyeClosedIcon = document.getElementById('eyeClosedIcon');
  const errorBox = document.getElementById('loginError');
  const submitBtn = document.getElementById('loginSubmitBtn');
  const spinner = document.getElementById('loginSpinner');
  const btnText = document.getElementById('loginBtnText');

  let isSubmitting = false;
  let userInteracted = false;

  /* ============================================================
   * HELPERS UI
   * ============================================================ */
  function showError(message) {
    if (!errorBox) return;
    errorBox.textContent = String(message || 'Gagal masuk. Silakan coba lagi.');
    errorBox.classList.remove('hidden');
  }

  function clearError() {
    if (!errorBox) return;
    errorBox.textContent = '';
    errorBox.classList.add('hidden');
  }

  function setLoading(loading) {
    isSubmitting = Boolean(loading);
    if (submitBtn) submitBtn.disabled = isSubmitting;
    if (roleSelect) roleSelect.disabled = isSubmitting;
    if (passwordInput) passwordInput.disabled = isSubmitting;
    if (togglePasswordBtn) togglePasswordBtn.disabled = isSubmitting;
    if (spinner) spinner.classList.toggle('hidden', !isSubmitting);
    if (btnText) btnText.textContent = isSubmitting ? 'Memproses...' : 'Masuk';
  }

  function resolveTargetPage(session) {
    if (session && (session.page === 'timer.html' || session.page === 'rekap.html')) {
      return session.page;
    }
    const roleKey = String((session && session.roleKey) || '').toLowerCase();
    if (roleKey === 'timer') return 'timer.html';
    if (roleKey === 'rekap_ganjil' || roleKey === 'rekap_genap') return 'rekap.html';
    return 'index.html';
  }

  function sanitizeLoginError(err) {
    const msg = String((err && err.message) || '').trim();
    if (!msg) return 'Gagal masuk. Silakan coba lagi.';
    if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) {
      return 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.';
    }
    if (/JSON|SyntaxError|TypeError|ReferenceError/i.test(msg)) {
      return 'Layanan sedang mengalami gangguan. Silakan coba beberapa saat lagi.';
    }
    return msg;
  }

  /* ============================================================
   * CEK SESI AKTIF TANPA MEMICU TOAST / RELOAD
   * ============================================================ */
  async function checkExistingSession() {
    const existing = API.getSession();
    if (!existing || !existing.token) return;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(CFG.API_URL, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'verifySession', token: existing.token }),
        signal: controller.signal
      });
      if (!res.ok) return;

      const data = await res.json();
      if (userInteracted || isSubmitting) return;

      if (data && data.ok && data.session) {
        const target = resolveTargetPage(data.session);
        if (target !== 'index.html') {
          API.setSession(existing.token, data.session);
          window.location.replace(target);
        }
      } else {
        API.clearSession();
      }
    } catch (e) {
      // Abaikan diam-diam agar pengguna tetap bisa login manual
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /* ============================================================
   * EVENT LISTENERS
   * ============================================================ */
  function markInteracted() {
    userInteracted = true;
    clearError();
  }

  if (roleSelect) {
    roleSelect.addEventListener('change', markInteracted);
    roleSelect.addEventListener('focus', () => { userInteracted = true; });
  }

  if (passwordInput) {
    passwordInput.addEventListener('input', markInteracted);
    passwordInput.addEventListener('focus', () => { userInteracted = true; });
  }

  if (togglePasswordBtn && passwordInput) {
    togglePasswordBtn.addEventListener('click', () => {
      const willShow = passwordInput.type === 'password';
      passwordInput.type = willShow ? 'text' : 'password';
      togglePasswordBtn.setAttribute('aria-pressed', String(willShow));
      togglePasswordBtn.setAttribute('aria-label', willShow ? 'Sembunyikan password' : 'Tampilkan password');
      if (eyeOpenIcon) eyeOpenIcon.classList.toggle('hidden', willShow);
      if (eyeClosedIcon) eyeClosedIcon.classList.toggle('hidden', !willShow);
      passwordInput.focus();
    });
  }

  if (form) {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (isSubmitting) return;

      userInteracted = true;
      clearError();

      const role = roleSelect ? String(roleSelect.value || '').trim() : '';
      const password = passwordInput ? String(passwordInput.value || '').trim() : '';

      if (!role) {
        showError('Silakan pilih role terlebih dahulu.');
        if (roleSelect) roleSelect.focus();
        return;
      }

      if (!password) {
        showError('Silakan masukkan password.');
        if (passwordInput) passwordInput.focus();
        return;
      }

      setLoading(true);
      try {
        const session = await API.login(role, password);
        const target = resolveTargetPage(session);
        if (target === 'index.html') {
          throw new Error('Role yang dipilih belum memiliki halaman tujuan.');
        }
        window.location.replace(target);
      } catch (err) {
        const message = sanitizeLoginError(err);
        showError(message);
        setLoading(false);
        if (passwordInput) {
          passwordInput.focus();
          if (/password/i.test(message)) {
            passwordInput.select();
          }
        }
      }
    });
  }

  /* ============================================================
   * INISIALISASI
   * ============================================================ */
  checkExistingSession();
})();
