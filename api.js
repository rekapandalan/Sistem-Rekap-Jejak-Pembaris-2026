/**
 * api.js — Helper Komunikasi Apps Script, Sesi Login & Utilitas UI
 * LOBB JEJAK PEMBARIS (1 Folder Flat)
 */

(function (global) {
  'use strict';

  const LAST_ROLE_STORAGE_KEY = 'rekap_jejak_pembaris_last_role_v1';
  const GET_TIMEOUT_MS = 25000;
  const POST_TIMEOUT_MS = 35000;

  function getConfig() {
    if (!global.APP_CONFIG) {
      throw new Error('config.js belum dimuat. Pastikan tag script config.js berada sebelum api.js.');
    }
    return global.APP_CONFIG;
  }

  function isConfigured() {
    const cfg = getConfig();
    const url = String(cfg.API_URL || '').trim();
    return Boolean(url) && /^https?:\/\//i.test(url) && url.indexOf('GANTI_URL_') !== 0;
  }

  function getApiUrl() {
    const cfg = getConfig();
    if (!isConfigured()) {
      throw new Error('API_URL di config.js belum diisi dengan URL Deploy Web App Apps Script (/exec).');
    }
    return String(cfg.API_URL).trim();
  }

  async function parseAppsScriptResponse(response) {
    const text = await response.text();
    let json = null;

    try {
      json = JSON.parse(text);
    } catch (_) {
      const lower = text.toLowerCase();
      if (lower.indexOf('accounts.google.com') >= 0 || lower.indexOf('sign in') >= 0 || lower.indexOf('<html') >= 0) {
        throw new Error(
          'Server mengembalikan halaman HTML, bukan JSON. Pastikan akses deploy Web App di Apps Script disetel ke "Siapa saja" (Anyone) dan URL di config.js berakhiran /exec.'
        );
      }
      throw new Error('Respons server tidak valid (HTTP ' + response.status + ').');
    }

    if (!response.ok) {
      throw new Error(json && json.message ? json.message : 'Gagal menghubungi server (HTTP ' + response.status + ').');
    }
    if (!json || json.ok !== true) {
      throw new Error(json && json.message ? json.message : 'Permintaan gagal diproses server.');
    }
    return json;
  }

  async function requestGet(action, params) {
    const baseUrl = getApiUrl();
    const qs = new URLSearchParams();
    qs.set('action', action);
    if (params && typeof params === 'object') {
      Object.keys(params).forEach(function (k) {
        if (params[k] !== undefined && params[k] !== null && params[k] !== '') {
          qs.set(k, String(params[k]));
        }
      });
    }
    // Cache-buster agar data spreadsheet selalu segar
    qs.set('_ts', String(Date.now()));

    const sep = baseUrl.indexOf('?') >= 0 ? '&' : '?';
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, GET_TIMEOUT_MS);

    try {
      const res = await fetch(baseUrl + sep + qs.toString(), {
        method: 'GET',
        redirect: 'follow',
        cache: 'no-store',
        signal: controller.signal
      });
      return await parseAppsScriptResponse(res);
    } catch (err) {
      if (err && err.name === 'AbortError') {
        throw new Error('Waktu tunggu server habis. Periksa koneksi internet lalu coba lagi.');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  async function requestPost(action, payload) {
    const baseUrl = getApiUrl();
    const body = Object.assign({ action: action }, payload || {});
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, POST_TIMEOUT_MS);

    try {
      // Pakai text/plain agar Google Apps Script tidak terkena preflight CORS OPTIONS
      const res = await fetch(baseUrl, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(body),
        signal: controller.signal
      });
      return await parseAppsScriptResponse(res);
    } catch (err) {
      if (err && err.name === 'AbortError') {
        throw new Error('Penyimpanan terlalu lama merespons. Cek spreadsheet sebelum menekan Simpan ulang.');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  /* =========================================================
   * MANAJEMEN SESI (localStorage)
   * ========================================================= */

  function getRolePreset(roleKey) {
    const cfg = getConfig();
    const list = Array.isArray(cfg.DEFAULT_ROLES) ? cfg.DEFAULT_ROLES : [];
    const target = String(roleKey || '').toLowerCase().trim();
    return list.find(function (r) {
      return String(r.key || '').toLowerCase() === target ||
             String(r.sheetRole || '').toLowerCase() === target ||
             String(r.label || '').toLowerCase() === target;
    }) || null;
  }

  function saveSession(sessionData) {
    const cfg = getConfig();
    const preset = getRolePreset(sessionData.roleKey);
    const enriched = {
      roleKey: sessionData.roleKey,
      roleLabel: sessionData.roleLabel || (preset ? preset.label : sessionData.roleKey),
      parity: sessionData.parity || (preset ? preset.parity : 'all'),
      targetPage: sessionData.targetPage || (preset ? preset.targetPage : 'rekap.html'),
      theme: sessionData.theme || (preset ? preset.theme : 'theme-ganjil'),
      loginAt: sessionData.loginAt || new Date().toISOString()
    };
    localStorage.setItem(cfg.STORAGE_KEY, JSON.stringify(enriched));
    return enriched;
  }

  function getSession() {
    try {
      const cfg = getConfig();
      const raw = localStorage.getItem(cfg.STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.roleKey) return null;
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function clearSession() {
    try {
      const cfg = getConfig();
      localStorage.removeItem(cfg.STORAGE_KEY);
    } catch (_) {
      // Abaikan jika localStorage diblokir
    }
  }

  function requireSession(allowedRoleKeys) {
    const session = getSession();
    if (!session) {
      global.location.replace('index.html');
      return null;
    }
    if (Array.isArray(allowedRoleKeys) && allowedRoleKeys.length > 0) {
      if (allowedRoleKeys.indexOf(session.roleKey) === -1) {
        global.location.replace(session.targetPage || 'index.html');
        return null;
      }
    }
    return session;
  }

  function logout(redirectUrl) {
    clearSession();
    global.location.href = redirectUrl || 'index.html';
  }

  function saveLastRole(roleKey) {
    try {
      localStorage.setItem(LAST_ROLE_STORAGE_KEY, String(roleKey || ''));
    } catch (_) {}
  }

  function getLastRole() {
    try {
      return localStorage.getItem(LAST_ROLE_STORAGE_KEY) || '';
    } catch (_) {
      return '';
    }
  }

  /* =========================================================
   * UTILITAS UI BERSAMA
   * ========================================================= */

  function ensureToastContainer() {
    let container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    return container;
  }

  function showToast(message, type, durationMs) {
    const container = ensureToastContainer();
    const el = document.createElement('div');
    const kind = type || 'info';
    el.className = 'toast toast-' + kind;
    el.setAttribute('role', 'status');
    el.textContent = String(message || '');
    container.appendChild(el);

    const ttl = Number(durationMs) > 0 ? Number(durationMs) : 3200;
    setTimeout(function () {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.2s ease';
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 220);
    }, ttl);
  }

  function escapeHtml(str) {
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDateTimeId(isoStr) {
    try {
      const d = new Date(isoStr);
      if (Number.isNaN(d.getTime())) return '';
      return d.toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (_) {
      return '';
    }
  }

  function applyBrandLogo(imgEl, fallbackEl) {
    const cfg = getConfig();
    const path = cfg.EVENT && cfg.EVENT.logoPath ? cfg.EVENT.logoPath : '';
    if (!imgEl || !fallbackEl) return;

    if (!path) {
      imgEl.classList.add('hidden');
      fallbackEl.classList.remove('hidden');
      return;
    }

    imgEl.onload = function () {
      imgEl.classList.remove('hidden');
      fallbackEl.classList.add('hidden');
    };
    imgEl.onerror = function () {
      imgEl.classList.add('hidden');
      fallbackEl.classList.remove('hidden');
    };
    imgEl.src = path;
  }

  /* Ekspor ke window.API & window.UI */
  global.API = {
    isConfigured: isConfigured,
    get: requestGet,
    post: requestPost,

    ping: function () {
      return requestGet('ping');
    },
    getMeta: function () {
      return requestGet('getMeta');
    },
    login: function (role, password) {
      return requestPost('login', { role: role, password: password });
    },
    getTeams: function (level, parity) {
      return requestGet('getTeams', { level: level, parity: parity });
    },
    getTeamData: function (level, no) {
      return requestGet('getTeamData', { level: level, no: no });
    },
    saveTimer: function (level, no, seconds) {
      return requestPost('saveTimer', { level: level, no: Number(no), seconds: Math.max(0, Math.floor(Number(seconds) || 0)) });
    },
    saveScores: function (payload) {
      return requestPost('saveScores', payload);
    },

    getRolePreset: getRolePreset,
    saveSession: saveSession,
    getSession: getSession,
    clearSession: clearSession,
    requireSession: requireSession,
    logout: logout,
    saveLastRole: saveLastRole,
    getLastRole: getLastRole
  };

  global.UI = {
    showToast: showToast,
    escapeHtml: escapeHtml,
    formatDateTimeId: formatDateTimeId,
    applyBrandLogo: applyBrandLogo
  };
})(window);
