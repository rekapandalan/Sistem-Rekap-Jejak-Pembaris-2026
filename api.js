/**
 * Client API & Helper Bersama — LOBB JEJAK PEMBARIS 2026
 * Menggunakan Content-Type: text/plain agar bebas CORS preflight.
 */
(function () {
  const CFG = window.APP_CONFIG;
  const TEAMS_PREFIX = CFG.TEAMS_CACHE_PREFIX || 'ljp2026_teams_';
  const TEAMS_TTL_MS = Number(CFG.TEAMS_CACHE_TTL_MS) || 60000;
  const RUBRIK_PREFIX = 'ljp2026_rubrik_';
  const RUBRIK_TTL_MS = 10 * 60 * 1000;
  const PDF_TIMEOUT_MS = Number(CFG.EXPORT_PDF_TIMEOUT_MS) || 45000;

  /* ============================================================
   * SESI & AUTENTIKASI
   * ============================================================ */
  function getSession() {
    try {
      const raw = localStorage.getItem(CFG.SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.token || !parsed.session) return null;
      if (parsed.session.exp && Date.now() > Number(parsed.session.exp)) {
        clearSession();
        return null;
      }
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function setSession(token, session) {
    localStorage.setItem(CFG.SESSION_KEY, JSON.stringify({ token, session }));
  }

  function clearSession() {
    localStorage.removeItem(CFG.SESSION_KEY);
  }

  function requireRole(allowedRoleKeys) {
    const auth = getSession();
    if (!auth) {
      window.location.replace('index.html');
      return null;
    }
    if (Array.isArray(allowedRoleKeys) && allowedRoleKeys.length > 0) {
      if (!allowedRoleKeys.includes(auth.session.roleKey)) {
        window.location.replace(auth.session.page || 'index.html');
        return null;
      }
    }
    return auth;
  }

  function logout() {
    clearTeamsCache();
    clearRubrikCache();
    clearSession();
    window.location.replace('index.html');
  }

  /* ============================================================
   * CACHE SESSIONSTORAGE (DAFTAR TIM & RUBRIK)
   * ============================================================ */
  function teamsCacheKey_(tingkat, roleKey) {
    return TEAMS_PREFIX + String(roleKey || 'guest') + '_' + String(tingkat || '').toUpperCase();
  }

  function readTeamsCache_(tingkat) {
    const auth = getSession();
    if (!auth) return null;
    try {
      const raw = sessionStorage.getItem(teamsCacheKey_(tingkat, auth.session.roleKey));
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.teams)) return null;
      if (Date.now() - Number(parsed.savedAt || 0) > TEAMS_TTL_MS) {
        sessionStorage.removeItem(teamsCacheKey_(tingkat, auth.session.roleKey));
        return null;
      }
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function writeTeamsCache_(tingkat, payload) {
    const auth = getSession();
    if (!auth || !payload || !Array.isArray(payload.teams)) return;
    try {
      sessionStorage.setItem(
        teamsCacheKey_(tingkat, auth.session.roleKey),
        JSON.stringify({
          savedAt: Date.now(),
          tingkat: payload.tingkat || tingkat,
          parity: payload.parity || auth.session.parity,
          teams: payload.teams
        })
      );
    } catch (e) {}
  }

  function patchCachedTeam(tingkat, no, patch) {
    const cached = readTeamsCache_(tingkat);
    if (!cached) return;
    const auth = getSession();
    if (!auth) return;
    const targetNo = Number(no);
    let updated = false;
    const nextTeams = cached.teams.map((team) => {
      if (Number(team.no) !== targetNo) return team;
      updated = true;
      return Object.assign({}, team, patch);
    });
    if (!updated) return;
    try {
      sessionStorage.setItem(
        teamsCacheKey_(tingkat, auth.session.roleKey),
        JSON.stringify(Object.assign({}, cached, { teams: nextTeams, savedAt: Date.now() }))
      );
    } catch (e) {}
  }

  function clearTeamsCache(tingkat) {
    try {
      const toRemove = [];
      for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i);
        if (!key || key.indexOf(TEAMS_PREFIX) !== 0) continue;
        if (!tingkat || key.endsWith('_' + String(tingkat).toUpperCase())) {
          toRemove.push(key);
        }
      }
      toRemove.forEach((k) => sessionStorage.removeItem(k));
    } catch (e) {}
  }

  function readRubrikCache_(tingkat) {
    try {
      const raw = sessionStorage.getItem(RUBRIK_PREFIX + String(tingkat || '').toUpperCase());
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.rubrik) return null;
      if (Date.now() - Number(parsed.savedAt || 0) > RUBRIK_TTL_MS) {
        sessionStorage.removeItem(RUBRIK_PREFIX + String(tingkat || '').toUpperCase());
        return null;
      }
      return parsed.rubrik;
    } catch (e) {
      return null;
    }
  }

  function writeRubrikCache_(tingkat, rubrik) {
    if (!rubrik) return;
    try {
      sessionStorage.setItem(
        RUBRIK_PREFIX + String(tingkat || '').toUpperCase(),
        JSON.stringify({ savedAt: Date.now(), rubrik })
      );
    } catch (e) {}
  }

  function clearRubrikCache() {
    try {
      const toRemove = [];
      for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i);
        if (key && key.indexOf(RUBRIK_PREFIX) === 0) toRemove.push(key);
      }
      toRemove.forEach((k) => sessionStorage.removeItem(k));
    } catch (e) {}
  }

  /* ============================================================
   * HTTP REQUEST & SANITASI ERROR
   * ============================================================ */
  async function rawFetch_(payload, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs || CFG.REQUEST_TIMEOUT_MS);
    try {
      const res = await fetch(CFG.API_URL, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      if (!res.ok) {
        if (res.status === 403) {
          throw new Error('Akses ditolak. Silakan hubungi panitia atau muat ulang halaman.');
        }
        if (res.status >= 500) {
          throw new Error('Server sedang sibuk. Silakan coba beberapa saat lagi.');
        }
        throw new Error('Koneksi ke server gagal. Silakan coba lagi.');
      }

      const text = await res.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (e) {
        throw new Error('Respons server tidak dapat diproses. Silakan coba beberapa saat lagi.');
      }

      if (!data.ok) {
        const msg = String(data.error || 'Terjadi gangguan saat memproses permintaan.');
        if (msg.indexOf('SESSION_INVALID') !== -1) {
          clearTeamsCache();
          clearRubrikCache();
          clearSession();
          toast('Sesi berakhir, silakan login ulang.', 'error');
          setTimeout(() => window.location.replace('index.html'), 900);
        }
        throw new Error(msg.replace('SESSION_INVALID:', '').trim());
      }
      return data;
    } catch (err) {
      if (err && err.name === 'AbortError') {
        throw new Error('Koneksi terlalu lama. Periksa jaringan lalu coba lagi.');
      }
      if (err && /Failed to fetch|NetworkError|Load failed/i.test(String(err.message || ''))) {
        throw new Error('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  async function request(action, data = {}, options = {}) {
    const auth = getSession();
    const payload = Object.assign({ action }, data);
    if (!options.public && auth && auth.token) {
      payload.token = auth.token;
    }

    const retries = options.retry ? 1 : 0;
    let lastErr = null;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await rawFetch_(payload, options.timeoutMs);
      } catch (err) {
        lastErr = err;
        const msg = String((err && err.message) || '');
        const nonRetryable = /Password|ditolak|sesi|tidak valid|terkunci|rubrik|sudah tercatat|harus lebih dari|terlalu lama/i.test(msg);
        if (attempt >= retries || nonRetryable) throw err;
        await new Promise((r) => setTimeout(r, 450));
      }
    }
    throw lastErr;
  }

  /* ============================================================
   * ENDPOINT WRAPPERS
   * ============================================================ */
  function ping() {
    return request('ping', {}, { public: true, retry: true, timeoutMs: 12000 });
  }

  async function login(role, password) {
    const res = await request('login', { role, password }, { public: true });
    clearTeamsCache();
    clearRubrikCache();
    setSession(res.token, res.session);
    return res.session;
  }

  function verifySession() {
    return request('verifySession', {}, { retry: true });
  }

  async function getRubrik(tingkat, force = false) {
    if (!force) {
      const cached = readRubrikCache_(tingkat);
      if (cached) return { ok: true, rubrik: cached, fromCache: true };
    }
    const res = await request('getRubrik', { tingkat, force }, { retry: true });
    writeRubrikCache_(tingkat, res.rubrik);
    return res;
  }

  async function getTeams(tingkat, force = false) {
    if (!force) {
      const cached = readTeamsCache_(tingkat);
      if (cached) {
        return {
          ok: true,
          tingkat: cached.tingkat,
          parity: cached.parity,
          teams: cached.teams,
          fromCache: true
        };
      }
    }
    const auth = getSession();
    const params = { tingkat, force };
    if (auth && auth.session && auth.session.roleKey === 'timer') {
      params.parity = 'all';
    }
    const res = await request('getTeams', params, { retry: true });
    writeTeamsCache_(tingkat, res);
    return res;
  }

  function getTeamDetail(tingkat, no) {
    return request('getTeamDetail', { tingkat, no }, { retry: true });
  }

  async function saveNilai(payload) {
    const res = await request('saveNilai', payload, { timeoutMs: 30000 });
    if (payload && payload.tingkat) {
      if (payload.no != null && res.totals) {
        patchCachedTeam(payload.tingkat, payload.no, {
          sudahNilai: Number(res.totals.totalNilai) > 0,
          totalNilai: Number(res.totals.totalNilai) || 0,
          waktu: (res.waktu && res.waktu.display) ? res.waktu.display : undefined,
          waktuDetik: (res.waktu && res.waktu.totalDetik != null) ? res.waktu.totalDetik : undefined,
          hasTimer: (res.waktu && res.waktu.totalDetik != null) ? res.waktu.totalDetik > 0 : undefined,
          statusWaktu: (res.waktu && res.waktu.status) ? res.waktu.status : undefined,
          penaltiWaktu: (res.waktu && res.waktu.penalti != null) ? res.waktu.penalti : undefined
        });
      }
      clearTeamsCache(payload.tingkat);
    }
    return res;
  }

  async function saveTimer(payload) {
    const res = await request('saveTimer', payload, { timeoutMs: 25000 });
    if (payload && payload.tingkat && payload.no != null && res.waktu) {
      patchCachedTeam(payload.tingkat, payload.no, {
        waktu: res.waktu.display,
        waktuDetik: res.waktu.totalDetik,
        hasTimer: res.waktu.totalDetik > 0,
        statusWaktu: res.waktu.status,
        penaltiWaktu: res.waktu.penalti
      });
    }
    return res;
  }

  async function unlockNilai(tingkat, no) {
    return request('unlockNilai', { tingkat, no }, { timeoutMs: 15000 });
  }

  async function deleteNilaiJuri(tingkat, no, juri = 'all') {
    const res = await request('deleteNilaiJuri', { tingkat, no, juri }, { timeoutMs: 25000 });
    clearTeamsCache(tingkat);
    return res;
  }

  function triggerPdfDownload_(base64, filename, mimeType) {
    const clean = String(base64 || '').replace(/\s+/g, '');
    if (!clean) {
      throw new Error('File PDF gagal disiapkan. Silakan coba lagi.');
    }
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mimeType || 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'REKAP_NILAI.pdf';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 2000);
  }

  async function exportPdf(tingkat, no, autoDownload = true) {
    const res = await request('exportPdf', { tingkat, no }, { timeoutMs: PDF_TIMEOUT_MS });
    if (!res || !res.base64) {
      throw new Error('File PDF gagal disiapkan. Silakan coba lagi.');
    }
    if (autoDownload) {
      triggerPdfDownload_(res.base64, res.filename, res.mimeType);
    }
    return {
      ok: true,
      filename: res.filename,
      mimeType: res.mimeType || 'application/pdf'
    };
  }

  async function clearCache() {
    clearTeamsCache();
    clearRubrikCache();
    return request('clearCache', {});
  }

  /* ============================================================
   * DRAFT AUTOSAVE (LOCALSTORAGE)
   * ============================================================ */
  function draftKey_(tingkat, no) {
    return CFG.DRAFT_PREFIX + tingkat + '_' + no;
  }

  function saveDraft(tingkat, no, data) {
    try {
      localStorage.setItem(draftKey_(tingkat, no), JSON.stringify({ savedAt: Date.now(), data }));
    } catch (e) {}
  }

  function loadDraft(tingkat, no) {
    try {
      const raw = localStorage.getItem(draftKey_(tingkat, no));
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function clearDraft(tingkat, no) {
    try {
      localStorage.removeItem(draftKey_(tingkat, no));
    } catch (e) {}
  }

  /* ============================================================
   * FORMAT & UI HELPERS
   * ============================================================ */
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatAngka(num) {
    const n = Number(num) || 0;
    return n.toLocaleString('id-ID');
  }

  function formatMMSS(totalDetik) {
    const s = Math.max(0, Math.floor(Number(totalDetik) || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return m + ':' + (r < 10 ? '0' + r : r);
  }

  function toast(message, type = 'info', durationMs = 3000) {
    let wrap = document.getElementById('toast-container');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'toast-container';
      wrap.className = 'toast-container';
      document.body.appendChild(wrap);
    }
    const el = document.createElement('div');
    el.className = 'toast toast-' + type;
    el.textContent = message;
    wrap.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 250);
    }, durationMs);
  }

  window.API = {
    getSession,
    setSession,
    clearSession,
    requireRole,
    logout,
    request,
    ping,
    login,
    verifySession,
    getRubrik,
    getTeams,
    patchCachedTeam,
    clearTeamsCache,
    getTeamDetail,
    saveNilai,
    saveTimer,
    unlockNilai,
    deleteNilaiJuri,
    exportPdf,
    clearCache,
    saveDraft,
    loadDraft,
    clearDraft,
    esc,
    formatAngka,
    formatMMSS,
    toast
  };
})();
