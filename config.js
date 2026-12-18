/**
 * =====================================================================
 * KONFIGURASI TERPUSAT — LOBB JEJAK PEMBARIS (Road to Antasena)
 * Paket 1 | Dipakai bersama oleh index.html, rekap.html, dan timer.html
 * =====================================================================
 */
(function (global) {
  'use strict';

  const LOGO_EVENT_ID = '1gJYjiajT7HfCd-tpUunW-qMmEl8Ud0fV';
  const LOGO_BRAND_ID = '1UHSI3CLB0YCZ7uQ3O0sVIGMrVeK7qrK0';

  const APP_CONFIG = {
    // Akan diisi URL deployment Web App Apps Script pada Paket 4
    API_URL: '',

    EVENT: {
      name: 'LOBB JEJAK PEMBARIS',
      subtitle: 'Road to Antasena',
      tag: 'Mini Competition',
      poweredBy: 'Rekap Andalan',
      footerText: 'IG: rekapandalan | cosmoatribut'
    },

    // Drive thumbnail jauh lebih stabil di GitHub Pages / Vercel; fallback ke uc?export=view
    LOGOS: {
      event: {
        primary: `https://drive.google.com/thumbnail?id=${LOGO_EVENT_ID}&sz=w600`,
        fallback: `https://drive.google.com/uc?export=view&id=${LOGO_EVENT_ID}`,
        alt: 'Logo LOBB Jejak Pembaris'
      },
      brand: {
        primary: `https://drive.google.com/thumbnail?id=${LOGO_BRAND_ID}&sz=w600`,
        fallback: `https://drive.google.com/uc?export=view&id=${LOGO_BRAND_ID}`,
        alt: 'Logo Rekap Andalan'
      }
    },

    SESSION_KEY: 'lobb_jejak_pembaris_session_v1',
    LAST_ROLE_KEY: 'lobb_jejak_pembaris_last_role_v1',

    // Fallback daftar role sebelum/saat API belum merespons (sesuai tab LOGIN)
    DEFAULT_ROLES: [
      { role: 'Rekap Ganjil', mode: 'ganjil', target: 'rekap.html?mode=ganjil', theme: 'ganjil' },
      { role: 'Rekap Genap',  mode: 'genap',  target: 'rekap.html?mode=genap',  theme: 'genap'  },
      { role: 'Timer',        mode: 'timer',  target: 'timer.html',             theme: 'timer'  }
    ],

    // Konfigurasi Spreadsheet (00. REKAP + 6 File Input)
    SPREADSHEETS: {
      rekapId: '1HrUEbm8ttasUUslWlsr-GPmoFYPTfjyXkJ7M8OQu18Y',
      loginSheet: 'LOGIN',
      participantsSheet: 'DAFTAR PESERTA',
      inputs: {
        SD: {
          ganjil: '1GO7AaEZIobhDL0GrOW6qiu1rdZlpa3-RP3cthBy0f-k',
          genap:  '1th-RHUi0aEQFe8hev_9k4WPLTBq7alewvIWBMw4C5lQ'
        },
        SMP: {
          ganjil: '1_dz_viHnxVx0Woi48rEgAPNayYFwQ9sDunw0Qm1EHDE',
          genap:  '1AHEBqq4mekSfUOdD_FOKaw8mzrIh1CyR7BT7lsmD1Vw'
        },
        SMA: {
          ganjil: '1f3rvjU3PI5KIgaPA8g_nuoN0Vs-z6awGH8qXULEVshU',
          genap:  '181H2yGrlxXBq35KYoCCmkKXy2rRmIpPn29F5TlhRca4'
        }
      }
    },

    // Aturan Waktu Tampil & Timer (Terkunci setelah disimpan)
    TIMER: {
      maxSeconds: 360,         // 6:00
      penaltyPerSecond: 5,     // -5 poin/detik overtime
      lockAfterSave: true,     // Operator timer tidak boleh klik ulang jika sudah tersimpan
      allowOvertimeRun: true   // Stopwatch bebas lewat dari 6:00
    },

    // Aturan Cetak PDF dari Sheet Isian Peserta
    PDF: {
      size: 'F4',
      orientation: 'portrait',
      widthMm: 210,
      heightMm: 330,
      zeroPadDigits: 2         // Format: 01_SDN 1 KARTOHARJO.pdf
    },

    // Skema Warna Kategori Nilai (sesuai gambar referensi: C = oranye/peach)
    SCORE_META: {
      split: [2, 3, 3, 1],     // K: 2 opsi, C: 3 opsi, B: 3 opsi, SB: 1 opsi
      allowZero: true,
      categories: ['K', 'C', 'B', 'SB'],
      colors: {
        empty: { bg: '#ffffff', text: '#0f172a', border: '#cbd5e1', label: '-'  },
        '0':   { bg: '#e2e8f0', text: '#334155', border: '#94a3b8', label: '0'  },
        K:     { bg: '#ea9999', text: '#7f1d1d', border: '#dc8080', label: 'K'  },
        C:     { bg: '#f9cb9c', text: '#7c2d12', border: '#e5b27d', label: 'C'  },
        B:     { bg: '#b6d7a8', text: '#14532d', border: '#97c186', label: 'B'  },
        SB:    { bg: '#a4c2f4', text: '#1e3a8a', border: '#82a7e5', label: 'SB' }
      }
    },

    // Tema warna tegas agar operator Ganjil & Genap tidak pernah tertukar
    THEMES: {
      default: {
        label: 'Portal Resmi',
        badge: 'LOBB JEJAK PEMBARIS',
        hint: 'Pilih role untuk menyesuaikan identitas panel kerja.',
        primary: '#0f4c81',
        primaryDark: '#0a355c',
        primaryLight: '#1b78d6',
        surface: '#f0f6fc',
        border: '#bfdbfe',
        textOnPrimary: '#ffffff'
      },
      ganjil: {
        label: 'REKAP GANJIL',
        badge: 'GANJIL • Nomor Tampil 1, 3, 5, 7, ...',
        hint: 'Panel Merah khusus operator peserta bernomor URUT GANJIL (SD / SMP / SMA).',
        primary: '#b91c1c',
        primaryDark: '#7f1d1d',
        primaryLight: '#dc2626',
        surface: '#fef2f2',
        border: '#fecaca',
        textOnPrimary: '#ffffff'
      },
      genap: {
        label: 'REKAP GENAP',
        badge: 'GENAP • Nomor Tampil 2, 4, 6, 8, ...',
        hint: 'Panel Biru khusus operator peserta bernomor URUT GENAP (SD / SMP / SMA).',
        primary: '#1d4ed8',
        primaryDark: '#1e3a8a',
        primaryLight: '#2563eb',
        surface: '#eff6ff',
        border: '#bfdbfe',
        textOnPrimary: '#ffffff'
      },
      timer: {
        label: 'OPERATOR TIMER',
        badge: 'TIMER • Stopwatch & Sinkron Waktu',
        hint: 'Panel Gelap untuk pencatatan waktu tampil (sekali simpan terkunci).',
        primary: '#059669',
        primaryDark: '#0f172a',
        primaryLight: '#10b981',
        surface: '#ecfdf5',
        border: '#a7f3d0',
        textOnPrimary: '#ffffff'
      }
    },

    // 10 Item Pengurangan Poin (identik dengan PDF cetak)
    PENALTIES: [
      { no: 1,  label: 'Berkas administrasi tidak lengkap',       type: 'fixed',      rate: 25,  unit: '',      display: '-25',            autoFromTimer: false },
      { no: 2,  label: 'Tidak mengumpulkan trashbag',             type: 'fixed',      rate: 10,  unit: '',      display: '-10',            autoFromTimer: false },
      { no: 3,  label: 'Merusak fasilitas',                       type: 'fixed',      rate: 100, unit: '',      display: '-100',           autoFromTimer: false },
      { no: 4,  label: 'Terlambat registrasi / check in',         type: 'multiplier', rate: 10,  unit: 'menit', display: '-10/menit',      autoFromTimer: false },
      { no: 5,  label: 'Tidak mengikuti apel',                    type: 'fixed',      rate: 50,  unit: '',      display: '-50',            autoFromTimer: false },
      { no: 6,  label: 'Tidak di DP 1 setelah 3x pemanggilan',    type: 'fixed',      rate: 100, unit: '',      display: '-100',           autoFromTimer: false },
      { no: 7,  label: 'Melebihi waktu tampil',                   type: 'timer',      rate: 5,   unit: 'detik', display: '-5/detik',       autoFromTimer: true  },
      { no: 8,  label: 'Pasukan tidak lengkap saat tampil',       type: 'multiplier', rate: 50,  unit: 'orang', display: '-50 / orang',    autoFromTimer: false },
      { no: 9,  label: 'Menginjak / melewati garis batas arena',  type: 'multiplier', rate: 10,  unit: 'orang', display: '-10/orang',      autoFromTimer: false },
      { no: 10, label: 'Pemalsuan anggota pasukan',               type: 'dq',         rate: 0,   unit: '',      display: 'diskualifikasi', autoFromTimer: false }
    ],

    // 3 Tingkat Peserta (2 Juri, hanya PBB & Danton)
    // Catatan: baris dengan scores: null akan dilengkapi setelah sisa baris FORM dikirim
    DIVISIONS: {
      SD: {
        key: 'SD',
        label: 'SD/MI',
        fullLabel: 'TINGKAT SD/MI',
        judges: ['JURI 1', 'JURI 2'],
        dantonJudgeNames: ['Bang Ega', 'Bang Iman'],
        pbbExpectedCount: 20,
        dantonExpectedCount: 5,
        pbb: [
          { no: 1,  label: 'Berkumpul (Bersaf)',                        scores: [21, 26, 31, 36, 41, 46, 51, 56, 61] },
          { no: 2,  label: 'Hormat',                                    scores: [9, 11, 14, 16, 18, 21, 23, 25, 28] },
          { no: 3,  label: 'Hitung',                                    scores: [9, 11, 14, 16, 18, 21, 23, 25, 28] },
          { no: 4,  label: 'Lencang kanan',                             scores: [19, 21, 24, 26, 28, 31, 33, 35, 38] },
          { no: 5,  label: 'Parade Periksa Kerapian (Istirahat Biasa)', scores: [17, 22, 28, 33, 38, 44, 49, 54, 60] },
          { no: 6,  label: 'Jalan Di Tempat',                           scores: [8, 11, 15, 18, 21, 25, 28, 31, 35] },
          { no: 7,  label: '3 Langkah ke kanan',                        scores: [9, 12, 16, 19, 22, 26, 29, 32, 36] },
          { no: 8,  label: '3 Langkah ke kiri',                         scores: [9, 12, 16, 19, 22, 26, 29, 32, 36] },
          { no: 9,  label: '3 Langkah ke Depan',                        scores: [11, 14, 18, 21, 24, 28, 31, 34, 38] },
          { no: 10, label: '3 Langkah Ke Belakang',                     scores: [12, 15, 19, 22, 25, 29, 32, 35, 39] },
          { no: 11, label: 'Hadap kanan',                               scores: [7, 10, 14, 17, 20, 24, 27, 30, 34] },
          { no: 12, label: 'Buka Tutup Barisan',                        scores: [12, 15, 19, 22, 25, 29, 32, 35, 39] },
          { no: 13, label: 'Lencang Depan',                             scores: [8, 11, 15, 18, 21, 25, 28, 31, 35] },
          { no: 14, label: 'Langkah Biasa',                             scores: [6, 9, 13, 16, 19, 23, 26, 29, 33] },
          { no: 15, label: 'Tiap-tiap banjar 2x belok kanan',           scores: [19, 23, 28, 32, 36, 41, 45, 49, 54] },
          { no: 16, label: 'Langkah Tegap',                             scores: null },
          { no: 17, label: 'Hormat Kanan',                              scores: null },
          { no: 18, label: 'Tiap-tiap banjar 2x belok kiri',            scores: null },
          { no: 19, label: 'Hadap Kiri Henti',                          scores: null },
          { no: 20, label: 'Bubar',                                     scores: null }
        ],
        danton: [
          { no: 1, label: 'Sikap',                             scores: null },
          { no: 2, label: 'Kelantangan/Kejelasan Suara',       scores: null },
          { no: 3, label: 'Artikulasi & Intonasi',             scores: null },
          { no: 4, label: 'Penguasaan Materi',                 scores: null },
          { no: 5, label: 'Penguasaan Lapangan dan Pasukan',   scores: null }
        ]
      },

      SMP: {
        key: 'SMP',
        label: 'SMP/MTs',
        fullLabel: 'TINGKAT SMP/MTs',
        judges: ['JURI 1', 'JURI 2'],
        dantonJudgeNames: ['JURI 1', 'JURI 2'],
        pbbExpectedCount: 29,
        dantonExpectedCount: 5,
        pbb: [
          { no: 1,  label: 'Berkumpul (Bersaf)',                        scores: [21, 26, 31, 36, 41, 46, 51, 56, 61] },
          { no: 2,  label: 'Sikap sempurna',                            scores: [5, 7, 10, 12, 14, 17, 19, 21, 24] },
          { no: 3,  label: 'Hormat',                                    scores: [9, 11, 14, 16, 18, 21, 23, 25, 28] },
          { no: 4,  label: 'Hitung',                                    scores: [7, 9, 12, 14, 16, 19, 21, 23, 26] },
          { no: 5,  label: 'Parade periksa kerapian (Istirahat biasa)', scores: [17, 22, 28, 33, 38, 44, 49, 54, 60] },
          { no: 6,  label: 'Setengah lengan lencang kanan',             scores: [11, 14, 18, 21, 24, 28, 31, 34, 38] },
          { no: 7,  label: 'Lencang kanan',                             scores: [11, 14, 18, 21, 24, 28, 31, 34, 38] },
          { no: 8,  label: '3 Langkah ke kanan',                        scores: [9, 12, 16, 19, 22, 26, 29, 32, 36] },
          { no: 9,  label: '3 Langkah ke belakang',                     scores: [12, 15, 19, 22, 25, 29, 32, 35, 39] },
          { no: 10, label: '3 Langkah ke kiri',                         scores: [9, 12, 16, 19, 22, 26, 29, 32, 36] },
          { no: 11, label: '3 Langkah ke depan',                        scores: [11, 14, 18, 21, 24, 28, 31, 34, 38] },
          { no: 12, label: 'Balik kanan',                               scores: [13, 15, 18, 20, 22, 25, 27, 29, 32] },
          { no: 13, label: 'Jalan di tempat',                           scores: [8, 11, 15, 18, 21, 25, 28, 31, 35] },
          { no: 14, label: 'Hadap kiri henti',                          scores: [6, 9, 13, 16, 19, 23, 26, 29, 33] },
          { no: 15, label: 'Lencang depan',                             scores: [9, 11, 14, 16, 18, 21, 23, 25, 28] }
          // Baris 16–29 dilengkapi setelah data PBB DANTON SMP/SMA dikirim
        ],
        danton: [
          { no: 1, label: 'Sikap',                             scores: null },
          { no: 2, label: 'Kelantangan/Kejelasan Suara',       scores: null },
          { no: 3, label: 'Artikulasi & Intonasi',             scores: null },
          { no: 4, label: 'Penguasaan Materi',                 scores: null },
          { no: 5, label: 'Penguasaan Lapangan dan Pasukan',   scores: null }
        ]
      }
    }
  };

  // SMA/SMK/MA memakai rubrik & jumlah juri yang sama persis dengan SMP/MTs
  APP_CONFIG.DIVISIONS.SMA = {
    key: 'SMA',
    label: 'SMA/SMK/MA',
    fullLabel: 'TINGKAT SMA/SMK/MA',
    judges: APP_CONFIG.DIVISIONS.SMP.judges.slice(),
    dantonJudgeNames: APP_CONFIG.DIVISIONS.SMP.dantonJudgeNames.slice(),
    pbbExpectedCount: APP_CONFIG.DIVISIONS.SMP.pbbExpectedCount,
    dantonExpectedCount: APP_CONFIG.DIVISIONS.SMP.dantonExpectedCount,
    pbb: APP_CONFIG.DIVISIONS.SMP.pbb,
    danton: APP_CONFIG.DIVISIONS.SMP.danton
  };

  // =====================================================================
  // HELPER BERSAMA (Login, Rekap, Timer)
  // =====================================================================
  const APP_UTILS = {
    resolveRoleMeta(roleName) {
      const normalized = String(roleName || '').trim().toLowerCase();
      if (normalized.includes('ganjil')) {
        return { role: roleName, mode: 'ganjil', theme: 'ganjil', target: 'rekap.html?mode=ganjil' };
      }
      if (normalized.includes('genap')) {
        return { role: roleName, mode: 'genap', theme: 'genap', target: 'rekap.html?mode=genap' };
      }
      if (normalized.includes('timer')) {
        return { role: roleName, mode: 'timer', theme: 'timer', target: 'timer.html' };
      }
      return { role: roleName, mode: 'default', theme: 'default', target: 'index.html' };
    },

    formatTwoDigit(num) {
      const n = Math.max(0, parseInt(num, 10) || 0);
      return String(n).padStart(APP_CONFIG.PDF.zeroPadDigits, '0');
    },

    sanitizeFilePart(text) {
      return String(text || '')
        .trim()
        .replace(/[\\/:*?"<>|]+/g, '')
        .replace(/\s+/g, ' ');
    },

    buildPdfFilename(noUrut, schoolName) {
      return `${this.formatTwoDigit(noUrut)}_${this.sanitizeFilePart(schoolName)}.pdf`;
    },

    formatDuration(totalSeconds) {
      const sec = Math.max(0, Math.floor(Number(totalSeconds) || 0));
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return `${m}:${String(s).padStart(2, '0')}`;
    },

    parseTimeToSeconds(raw) {
      const str = String(raw || '').trim();
      if (!str) return null;
      const match = str.match(/^(\d{1,2})\s*[:.]\s*(\d{1,2})$/);
      if (!match) return null;
      const m = parseInt(match[1], 10);
      const s = parseInt(match[2], 10);
      if (isNaN(m) || isNaN(s) || s < 0 || s >= 60) return null;
      return m * 60 + s;
    },

    calcOvertimePenalty(totalSeconds) {
      const sec = Math.max(0, Math.floor(Number(totalSeconds) || 0));
      const overtime = Math.max(0, sec - APP_CONFIG.TIMER.maxSeconds);
      return {
        seconds: sec,
        overtimeSeconds: overtime,
        penalty: overtime * APP_CONFIG.TIMER.penaltyPerSecond,
        isOvertime: overtime > 0
      };
    },

    getScoreCategory(value, scoreArray) {
      if (value === '' || value === null || typeof value === 'undefined') return 'empty';
      const num = Number(value);
      if (num === 0) return '0';
      if (!Array.isArray(scoreArray) || !scoreArray.length) return 'empty';
      const idx = scoreArray.indexOf(num);
      if (idx === -1) return 'empty';
      const [cK, cC, cB] = APP_CONFIG.SCORE_META.split; // [2, 3, 3, 1]
      if (idx < cK) return 'K';
      if (idx < cK + cC) return 'C';
      if (idx < cK + cC + cB) return 'B';
      return 'SB';
    },

    saveSession(session) {
      const payload = JSON.stringify({
        role: session.role,
        mode: session.mode,
        theme: session.theme,
        token: session.token || '',
        loginAt: session.loginAt || Date.now()
      });
      sessionStorage.setItem(APP_CONFIG.SESSION_KEY, payload);
      localStorage.setItem(APP_CONFIG.SESSION_KEY, payload);
      if (session.role) {
        localStorage.setItem(APP_CONFIG.LAST_ROLE_KEY, session.role);
      }
    },

    getSession() {
      try {
        const raw = sessionStorage.getItem(APP_CONFIG.SESSION_KEY) || localStorage.getItem(APP_CONFIG.SESSION_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        return null;
      }
    },

    clearSession() {
      sessionStorage.removeItem(APP_CONFIG.SESSION_KEY);
      localStorage.removeItem(APP_CONFIG.SESSION_KEY);
    },

    requireRole(allowedModes) {
      const sess = this.getSession();
      if (!sess || !sess.mode || (Array.isArray(allowedModes) && !allowedModes.includes(sess.mode))) {
        this.clearSession();
        window.location.replace('index.html?reason=auth');
        return null;
      }
      return sess;
    },

    async apiGet(action, params) {
      if (!APP_CONFIG.API_URL) {
        throw new Error('URL API Apps Script belum diisi pada config.js.');
      }
      const qs = new URLSearchParams(Object.assign({ action }, params || {}));
      const res = await fetch(`${APP_CONFIG.API_URL}?${qs.toString()}`, {
        method: 'GET',
        redirect: 'follow'
      });
      if (!res.ok) throw new Error(`Server merespons HTTP ${res.status}`);
      return res.json();
    },

    // Memakai text/plain agar Google Apps Script tidak memicu CORS preflight OPTIONS
    async apiPost(payload) {
      if (!APP_CONFIG.API_URL) {
        throw new Error('URL API Apps Script belum diisi pada config.js.');
      }
      const res = await fetch(APP_CONFIG.API_URL, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(`Server merespons HTTP ${res.status}`);
      return res.json();
    }
  };

  global.APP_CONFIG = APP_CONFIG;
  global.APP_UTILS = APP_UTILS;
})(window);
