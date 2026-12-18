/**
 * config.js — Konfigurasi Lengkap Sistem Penilaian & Rekap
 * LOBB JEJAK PEMBARIS (SD/MI, SMP/MTs, SMA/SMK/MA)
 *
 * Cara pakai:
 * 1. Deploy WebApp.gs di file "00. REKAP LOBB JEJAK PEMBARIS".
 * 2. Tempel URL Web App (/exec) ke API_URL di bawah.
 * 3. Isi ID masing-masing spreadsheet di SPREADSHEETS (opsional di frontend,
 *    wajib diisi di APP_CONFIG.SPREADSHEETS dalam WebApp.gs).
 */

(function (global) {
  'use strict';

  // Rubrik 5 aspek DANTON (sama untuk SD/MI, SMP/MTs, SMA/SMK/MA — maks 140/juri)
  const DANTON_RUBRIC = [
    { no: 1, name: 'Sikap', values: [6, 8, 11, 13, 15, 18, 20, 22, 25] },
    { no: 2, name: 'Kelantangan/Kejelasan Suara', values: [6, 8, 11, 13, 15, 18, 20, 22, 25] },
    { no: 3, name: 'Artikulasi & Intonasi', values: [10, 12, 15, 17, 19, 22, 24, 26, 29] },
    { no: 4, name: 'Penguasaan Materi', values: [12, 14, 17, 19, 21, 24, 26, 28, 31] },
    { no: 5, name: 'Penguasaan Lapangan dan Pasukan', values: [11, 13, 16, 18, 20, 23, 25, 27, 30] }
  ];

  // Rubrik 29 gerakan PBB untuk SMP/MTs & SMA/SMK/MA (maks 1260/juri)
  const PBB_SMP_SMA_RUBRIC = [
    { no: 1, name: 'Berkumpul (Bersaf)', values: [21, 26, 31, 36, 41, 46, 51, 56, 61] },
    { no: 2, name: 'Sikap sempurna', values: [5, 7, 10, 12, 14, 17, 19, 21, 24] },
    { no: 3, name: 'Hormat', values: [9, 11, 14, 16, 18, 21, 23, 25, 28] },
    { no: 4, name: 'Hitung', values: [7, 9, 12, 14, 16, 19, 21, 23, 26] },
    { no: 5, name: 'Parade periksa kerapian (Istirahat biasa)', values: [17, 22, 28, 33, 38, 44, 49, 54, 60] },
    { no: 6, name: 'Setengah lengan lencang kanan', values: [11, 14, 18, 21, 24, 28, 31, 34, 38] },
    { no: 7, name: 'Lencang kanan', values: [11, 14, 18, 21, 24, 28, 31, 34, 38] },
    { no: 8, name: '3 Langkah ke kanan', values: [9, 12, 16, 19, 22, 26, 29, 32, 36] },
    { no: 9, name: '3 Langkah ke belakang', values: [12, 15, 19, 22, 25, 29, 32, 35, 39] },
    { no: 10, name: '3 Langkah ke kiri', values: [9, 12, 16, 19, 22, 26, 29, 32, 36] },
    { no: 11, name: '3 Langkah ke depan', values: [11, 14, 18, 21, 24, 28, 31, 34, 38] },
    { no: 12, name: 'Balik kanan', values: [13, 15, 18, 20, 22, 25, 27, 29, 32] },
    { no: 13, name: 'Jalan di tempat', values: [8, 11, 15, 18, 21, 25, 28, 31, 35] },
    { no: 14, name: 'Hadap kiri henti', values: [6, 9, 13, 16, 19, 23, 26, 29, 33] },
    { no: 15, name: 'Lencang depan', values: [9, 11, 14, 16, 18, 21, 23, 25, 28] },
    { no: 16, name: 'Langkah biasa', values: [15, 18, 22, 25, 28, 32, 35, 38, 42] },
    { no: 17, name: 'Ganti langkah', values: [12, 16, 21, 25, 29, 34, 38, 42, 47] },
    { no: 18, name: 'Belok kanan', values: [15, 19, 24, 28, 32, 37, 41, 45, 50] },
    { no: 19, name: 'Tiap-tiap banjar 2x belok kanan', values: [19, 23, 28, 32, 36, 41, 45, 49, 54] },
    { no: 20, name: 'Belok kiri', values: [15, 19, 24, 28, 32, 37, 41, 45, 50] },
    { no: 21, name: 'Langkah tegap', values: [15, 18, 22, 25, 28, 32, 35, 38, 42] },
    { no: 22, name: 'Hormat kanan', values: [21, 25, 30, 34, 38, 43, 47, 51, 56] },
    { no: 23, name: '2x Belok kiri (Langkah biasa)', values: [20, 24, 29, 33, 37, 42, 46, 50, 55] },
    { no: 24, name: 'Langkah perlahan', values: [14, 18, 23, 27, 31, 36, 40, 44, 49] },
    { no: 25, name: 'Tiap-tiap banjar 2x belok kiri', values: [19, 23, 28, 32, 36, 41, 45, 49, 54] },
    { no: 26, name: 'Langkah lari', values: [23, 27, 32, 36, 40, 45, 49, 53, 58] },
    { no: 27, name: '2x Belok kanan (Langkah biasa)', values: [20, 24, 29, 33, 37, 42, 46, 50, 55] },
    { no: 28, name: 'Hadap kiri henti', values: [6, 9, 13, 16, 19, 23, 26, 29, 33] },
    { no: 29, name: 'Bubar', values: [23, 28, 33, 38, 43, 48, 53, 58, 63] }
  ];

  // Rubrik 20 gerakan PBB untuk SD/MI (maks 841/juri)
  const PBB_SD_RUBRIC = [
    { no: 1, name: 'Berkumpul (Bersaf)', values: [21, 26, 31, 36, 41, 46, 51, 56, 61] },
    { no: 2, name: 'Hormat', values: [9, 11, 14, 16, 18, 21, 23, 25, 28] },
    { no: 3, name: 'Hitung', values: [9, 11, 14, 16, 18, 21, 23, 25, 28] },
    { no: 4, name: 'Lencang kanan', values: [19, 21, 24, 26, 28, 31, 33, 35, 38] },
    { no: 5, name: 'Parade Periksa Kerapian (Istirahat Biasa)', values: [17, 22, 28, 33, 38, 44, 49, 54, 60] },
    { no: 6, name: 'Jalan Di Tempat', values: [8, 11, 15, 18, 21, 25, 28, 31, 35] },
    { no: 7, name: '3 Langkah ke kanan', values: [9, 12, 16, 19, 22, 26, 29, 32, 36] },
    { no: 8, name: '3 Langkah ke kiri', values: [9, 12, 16, 19, 22, 26, 29, 32, 36] },
    { no: 9, name: '3 Langkah ke Depan', values: [11, 14, 18, 21, 24, 28, 31, 34, 38] },
    { no: 10, name: '3 Langkah Ke Belakang', values: [12, 15, 19, 22, 25, 29, 32, 35, 39] },
    { no: 11, name: 'Hadap kanan', values: [7, 10, 14, 17, 20, 24, 27, 30, 34] },
    { no: 12, name: 'Buka Tutup Barisan', values: [12, 15, 19, 22, 25, 29, 32, 35, 39] },
    { no: 13, name: 'Lencang Depan', values: [8, 11, 15, 18, 21, 25, 28, 31, 35] },
    { no: 14, name: 'Langkah Biasa', values: [6, 9, 13, 16, 19, 23, 26, 29, 33] },
    { no: 15, name: 'Tiap-tiap banjar 2x belok kanan', values: [19, 23, 28, 32, 36, 41, 45, 49, 54] },
    { no: 16, name: 'Langkah Tegap', values: [7, 11, 16, 20, 24, 29, 33, 37, 42] },
    { no: 17, name: 'Hormat Kanan', values: [21, 25, 30, 34, 38, 43, 47, 51, 56] },
    { no: 18, name: 'Tiap-tiap banjar 2x belok kiri', values: [19, 23, 28, 32, 36, 41, 45, 49, 54] },
    { no: 19, name: 'Hadap Kiri Henti', values: [7, 10, 14, 17, 20, 24, 27, 30, 34] },
    { no: 20, name: 'Bubar', values: [21, 26, 31, 36, 41, 46, 51, 56, 61] }
  ];

  // 10 item pengurangan poin (berdasarkan sheet input SD/SMP/SMA)
  const DEDUCTIONS = [
    { no: 1, name: 'Berkas administrasi tidak lengkap', penalty: -25, unit: 'flat', label: '-25' },
    { no: 2, name: 'Tidak mengumpulkan trashbag', penalty: -10, unit: 'flat', label: '-10' },
    { no: 3, name: 'Merusak fasilitas', penalty: -100, unit: 'flat', label: '-100' },
    { no: 4, name: 'Terlambat registrasi / check in', penalty: -10, unit: 'menit', label: '-10 / menit' },
    { no: 5, name: 'Tidak mengikuti apel', penalty: -50, unit: 'flat', label: '-50' },
    { no: 6, name: 'Tidak di DP 1 setelah 3x pemanggilan', penalty: -100, unit: 'flat', label: '-100' },
    { no: 7, name: 'Melebihi waktu tampil', penalty: -5, unit: 'detik', label: '-5 / detik', autoTimer: true },
    { no: 8, name: 'Pasukan tidak lengkap saat tampil', penalty: -50, unit: 'orang', label: '-50 / orang' },
    { no: 9, name: 'Menginjak / melewati garis batas arena', penalty: -10, unit: 'orang', label: '-10 / orang' },
    { no: 10, name: 'Pemalsuan anggota pasukan', penalty: 0, unit: 'dq', label: 'DISKUALIFIKASI' }
  ];

  global.APP_CONFIG = {
    // WAJIB DIGANTI dengan URL Deploy Web App dari 00. REKAP LOBB JEJAK PEMBARIS
    API_URL: 'https://script.google.com/macros/s/AKfycbwc6NsyPiPCyBvC-visjzLd2_Z6blors1n92he2nUUfogYFs2NOr8MGHtBTNa3hE7pO/exec',

    // Identitas lomba & branding
    EVENT: {
      name: 'LOBB JEJAK PEMBARIS',
      subtitle: 'Sistem Input Nilai & Timer Digital',
      footerText: 'REKAP ANDALAN  |  IG : rekapandalan  |  cosmoatribut',
      logoPath: 'logo jejak pembaris.jpeg'
    },

    // Kunci session di localStorage
    STORAGE_KEY: 'rekap_jejak_pembaris_session_v1',

    // Referensi pemetaan spreadsheet (logika utama ada di WebApp.gs)
    SPREADSHEETS: {
      REKAP: '1HrUEbm8ttasUUslWlsr-GPmoFYPTfjyXkJ7M8OQu18Y',
      GANJIL_SD: '1GO7AaEZIobhDL0GrOW6qiu1rdZlpa3-RP3cthBy0f-k',
      GENAP_SD: '1th-RHUi0aEQFe8hev_9k4WPLTBq7alewvIWBMw4C5lQ',
      GANJIL_SMP: '1_dz_viHnxVx0Woi48rEgAPNayYFwQ9sDunw0Qm1EHDE',
      GENAP_SMP: '1AHEBqq4mekSfUOdD_FOKaw8mzrIh1CyR7BT7lsmD1Vw',
      GANJIL_SMA: '1f3rvjU3PI5KIgaPA8g_nuoN0Vs-z6awGH8qXULEVshU',
      GENAP_SMA: '181H2yGrlxXBq35KYoCCmkKXy2rRmIpPn29F5TlhRca4'
    },

    // Role login default (sinkron dengan tab LOGIN di 00. REKAP LOBB JEJAK PEMBARIS)
    DEFAULT_ROLES: [
      { key: 'rekap_ganjil', sheetRole: 'Rekap Ganjil', label: 'Rekap Ganjil', parity: 'ganjil', targetPage: 'rekap.html', theme: 'theme-ganjil' },
      { key: 'rekap_genap', sheetRole: 'Rekap Genap', label: 'Rekap Genap', parity: 'genap', targetPage: 'rekap.html', theme: 'theme-genap' },
      { key: 'timer', sheetRole: 'Timer', label: 'Timer', parity: 'all', targetPage: 'timer.html', theme: 'theme-timer' }
    ],

    // Aturan timer tampil
    TIMER: {
      maxSeconds: 360,          // Maksimal 6:00 (360 detik)
      maxLabel: '6:00',
      overtimePenaltyPerSec: 5, // -5 poin per detik lewat 6:00
      penaltySign: -1           // Disimpan sebagai angka negatif (-5, -10, dst.)
    },

    // Konfigurasi cetak PDF rekap tim
    PDF: {
      defaultPaper: 'F4',       // Pilihan: 'F4' atau 'A4'
      papers: {
        F4: { widthMm: 215, heightMm: 330, label: 'F4 / Folio (215 × 330 mm)' },
        A4: { widthMm: 210, heightMm: 297, label: 'A4 (210 × 297 mm)' }
      }
    },

    // Definisi warna tombol skor (0, K, C, B, SB)
    // Urutan slot nilai 0..8 cocok dengan 9 kolom rubrik K(2), C(3), B(3), SB(1)
    SCORE_GRADES: {
      ZERO: { code: '0', label: '0', bg: '#e2e8f0', text: '#334155', border: '#94a3b8' },
      K: { code: 'K', label: 'Kurang', bg: '#fecaca', text: '#991b1b', border: '#f87171', indices: [0, 1] },
      C: { code: 'C', label: 'Cukup', bg: '#fef08a', text: '#854d0e', border: '#facc15', indices: [2, 3, 4] },
      B: { code: 'B', label: 'Baik', bg: '#bfdbfe', text: '#1e40af', border: '#60a5fa', indices: [5, 6, 7] },
      SB: { code: 'SB', label: 'Sangat Baik', bg: '#bbf7d0', text: '#166534', border: '#4ade80', indices: [8] }
    },

    // Data per tingkat (juri, batas maks, & rubrik)
    LEVELS: {
      SD: {
        key: 'SD',
        label: 'SD/MI',
        title: 'TINGKAT SD/MI',
        judges: [
          { key: 'j1', label: 'JURI 1', name: 'Bang Ega' },
          { key: 'j2', label: 'JURI 2', name: 'Bang Iman' }
        ],
        maxPbbPerJudge: 841,
        maxDantonPerJudge: 140,
        pbb: PBB_SD_RUBRIC,
        danton: DANTON_RUBRIC
      },
      SMP: {
        key: 'SMP',
        label: 'SMP/MTs',
        title: 'TINGKAT SMP/MTs',
        judges: [
          { key: 'j1', label: 'JURI 1', name: 'Bang Zaky' },
          { key: 'j2', label: 'JURI 2', name: 'Bang Adi' }
        ],
        maxPbbPerJudge: 1260,
        maxDantonPerJudge: 140,
        pbb: PBB_SMP_SMA_RUBRIC,
        danton: DANTON_RUBRIC
      },
      SMA: {
        key: 'SMA',
        label: 'SMA/SMK/MA',
        title: 'TINGKAT SMA/SMK/MA',
        judges: [
          { key: 'j1', label: 'JURI 1', name: 'Bang Zaky' },
          { key: 'j2', label: 'JURI 2', name: 'Bang Adi' }
        ],
        maxPbbPerJudge: 1260,
        maxDantonPerJudge: 140,
        pbb: PBB_SMP_SMA_RUBRIC,
        danton: DANTON_RUBRIC
      }
    },

    DEDUCTIONS: DEDUCTIONS,

    // Helper global: cari grade dari suatu nilai pada item rubrik
    getScoreGrade: function (value, rubricItem) {
      if (value === '' || value === null || typeof value === 'undefined') {
        return { code: '', bg: '#ffffff', text: '#0f172a', border: '#cbd5e1' };
      }
      const num = Number(value);
      if (Number.isNaN(num)) {
        return { code: '', bg: '#ffffff', text: '#0f172a', border: '#cbd5e1' };
      }
      if (num === 0) return this.SCORE_GRADES.ZERO;
      if (rubricItem && Array.isArray(rubricItem.values)) {
        const idx = rubricItem.values.indexOf(num);
        if (idx === 0 || idx === 1) return this.SCORE_GRADES.K;
        if (idx >= 2 && idx <= 4) return this.SCORE_GRADES.C;
        if (idx >= 5 && idx <= 7) return this.SCORE_GRADES.B;
        if (idx === 8) return this.SCORE_GRADES.SB;
      }
      return { code: '', bg: '#f8fafc', text: '#0f172a', border: '#cbd5e1' };
    },

    // Helper global: format detik ke m:ss
    formatSeconds: function (totalSeconds) {
      const s = Math.max(0, Math.floor(Number(totalSeconds) || 0));
      const m = Math.floor(s / 60);
      const sec = s % 60;
      return m + ':' + String(sec).padStart(2, '0');
    },

    // Helper global: format selisih overtime ke label manusia
    formatOvertimeLabel: function (overtimeSeconds) {
      const ov = Math.max(0, Math.floor(Number(overtimeSeconds) || 0));
      if (ov === 0) return 'Tepat Waktu';
      if (ov < 60) return '+' + ov + ' detik';
      const m = Math.floor(ov / 60);
      const s = ov % 60;
      return s > 0 ? '+ ' + m + ' menit ' + s + ' detik' : '+ ' + m + ' menit';
    }
  };
})(window);
