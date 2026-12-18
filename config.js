/**
 * Konfigurasi Global — LOBB JEJAK PEMBARIS 2026
 */
window.APP_CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbwc6NsyPiPCyBvC-visjzLd2_Z6blors1n92he2nUUfogYFs2NOr8MGHtBTNa3hE7pO/exec',

  EVENT_NAME: 'LOBB JEJAK PEMBARIS',
  EVENT_SUBTITLE: 'Road To Antasena',
  EVENT_TAGLINE: 'Mini Competition',
  TAHUN: 2026,

  LOGOS: {
    PRIMARY: 'logo jejak pembaris.jpeg',
    SECONDARY: 'LOGO REKAPANDALAN.png',
    FAVICON: 'LOGO REKAPANDALAN.png'
  },

  MAX_WAKTU_DETIK: 360,     // 6:00
  PENALTI_PER_DETIK: -5,    // -5 / detik

  SESSION_KEY: 'ljp2026_session',
  DRAFT_PREFIX: 'ljp2026_draft_',
  TEAMS_CACHE_PREFIX: 'ljp2026_teams_',
  TEAMS_CACHE_TTL_MS: 60000,
  REQUEST_TIMEOUT_MS: 25000,
  EXPORT_PDF_TIMEOUT_MS: 45000,

  TINGKAT: {
    SD: {
      key: 'SD',
      label: 'SD/MI',
      maxPbb: 20,
      maxDanton: 5,
      juriDefault: ['Bang Ega', 'Bang Iman']
    },
    SMP: {
      key: 'SMP',
      label: 'SMP/MTs',
      maxPbb: 29,
      maxDanton: 5,
      juriDefault: ['Bang Zaky', 'Bang Adi']
    },
    SMA: {
      key: 'SMA',
      label: 'SMA/SMK/MA',
      maxPbb: 29,
      maxDanton: 5,
      juriDefault: ['Bang Zaky', 'Bang Adi']
    }
  },

  TINGKAT_ORDER: ['SD', 'SMP', 'SMA'],

  TIER_ORDER: ['0', 'K', 'C', 'B', 'SB'],
  TIER_META: {
    '0': { label: '0',  title: 'Tidak Tampil / 0', className: 'tier-0' },
    K:   { label: 'K',  title: 'Kurang',           className: 'tier-k' },
    C:   { label: 'C',  title: 'Cukup',            className: 'tier-c' },
    B:   { label: 'B',  title: 'Baik',             className: 'tier-b' },
    SB:  { label: 'SB', title: 'Sangat Baik',      className: 'tier-sb' }
  },

  // 10 aturan pengurangan poin sesuai lembar penilaian
  PENGURANGAN_RULES: [
    { no: 1,  nama: 'Berkas administrasi tidak lengkap',      aturan: '-25',            type: 'flat',       poin: -25,  quickCounts: [0, 1] },
    { no: 2,  nama: 'Tidak mengumpulkan trashbag',            aturan: '-10',            type: 'flat',       poin: -10,  quickCounts: [0, 1] },
    { no: 3,  nama: 'Merusak fasilitas',                      aturan: '-100',           type: 'flat',       poin: -100, quickCounts: [0, 1] },
    { no: 4,  nama: 'Terlambat registrasi / check in',        aturan: '-10 / menit',    type: 'per_unit',   poin: -10,  unit: 'menit', quickCounts: [0, 1, 2, 3, 5] },
    { no: 5,  nama: 'Tidak mengikuti apel',                   aturan: '-50',            type: 'flat',       poin: -50,  quickCounts: [0, 1] },
    { no: 6,  nama: 'Tidak di DP 1 setelah 3x pemanggilan',   aturan: '-100',           type: 'flat',       poin: -100, quickCounts: [0, 1] },
    { no: 7,  nama: 'Melebihi waktu tampil',                  aturan: '-5 / detik',     type: 'auto_timer', poin: -5,   unit: 'detik' },
    { no: 8,  nama: 'Pasukan tidak lengkap saat tampil',      aturan: '-50 / orang',    type: 'per_unit',   poin: -50,  unit: 'orang', quickCounts: [0, 1, 2, 3, 5] },
    { no: 9,  nama: 'Menginjak / melewati garis batas arena', aturan: '-10 / orang',    type: 'per_unit',   poin: -10,  unit: 'orang', quickCounts: [0, 1, 2, 3, 5] },
    { no: 10, nama: 'Pemalsuan anggota pasukan',              aturan: 'diskualifikasi', type: 'dq',         poin: null }
  ]
};
