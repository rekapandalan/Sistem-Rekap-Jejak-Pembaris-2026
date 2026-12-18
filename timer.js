/**
 * timer.js — Logika Operator Timer (Stopwatch Melingkar, Overtime -5/dtk,
 *            Input Manual Menit:Detik, Bunyi Peringatan & Sinkronisasi Spreadsheet)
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

    // Wajib login sebagai role "Timer"
    const session = API.requireSession(['timer']);
    if (!session) return;

    const MAX_SECONDS = Number((CFG.TIMER && CFG.TIMER.maxSeconds) || 360);
    const MAX_LABEL = (CFG.TIMER && CFG.TIMER.maxLabel) || CFG.formatSeconds(MAX_SECONDS);
    const PENALTY_PER_SEC = Number((CFG.TIMER && CFG.TIMER.overtimePenaltyPerSec) || 5);
    const PENALTY_SIGN = Number((CFG.TIMER && CFG.TIMER.penaltySign) || -1);
    const RING_RADIUS = 112;
    const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

    const els = {
      eventLogo: document.getElementById('eventLogo'),
      eventLogoFallback: document.getElementById('eventLogoFallback'),
      eventName: document.getElementById('eventName'),
      appFooter: document.getElementById('appFooter'),
      roleBadge: document.getElementById('roleBadge'),
      levelTabs: document.getElementById('levelTabs'),
      teamSelect: document.getElementById('teamSelect'),
      btnToggleSound: document.getElementById('btnToggleSound'),
      btnRefresh: document.getElementById('btnRefresh'),
      btnLogout: document.getElementById('btnLogout'),
      pageAlert: document.getElementById('pageAlert'),

      teamBanner: document.getElementById('teamBanner'),
      activeTeamNo: document.getElementById('activeTeamNo'),
      activeTeamName: document.getElementById('activeTeamName'),
      activeLevelBadge: document.getElementById('activeLevelBadge'),
      activeParityBadge: document.getElementById('activeParityBadge'),
      activeRecordBadge: document.getElementById('activeRecordBadge'),
      dirtyBadge: document.getElementById('dirtyBadge'),
      btnPrevTeam: document.getElementById('btnPrevTeam'),
      btnNextTeam: document.getElementById('btnNextTeam'),

      maxTimeHeaderBadge: document.getElementById('maxTimeHeaderBadge'),
      lockBanner: document.getElementById('lockBanner'),
      btnUnlockTop: document.getElementById('btnUnlockTop'),
      ringWrap: document.getElementById('ringWrap'),
      ringProgress: document.getElementById('ringProgress'),
      ringLabel: document.getElementById('ringLabel'),
      timerDisplay: document.getElementById('timerDisplay'),
      timerSubDisplay: document.getElementById('timerSubDisplay'),
      timerLiveStatus: document.getElementById('timerLiveStatus'),
      timerMaxHint: document.getElementById('timerMaxHint'),
      btnStartPause: document.getElementById('btnStartPause'),
      btnReset: document.getElementById('btnReset'),
      btnMinus1: document.getElementById('btnMinus1'),
      btnPlus1: document.getElementById('btnPlus1'),
      btnMinus5: document.getElementById('btnMinus5'),
      btnPlus5: document.getElementById('btnPlus5'),

      statTimeValue: document.getElementById('statTimeValue'),
      statMaxValue: document.getElementById('statMaxValue'),
      statStatusTile: document.getElementById('statStatusTile'),
      statOvertimeLabel: document.getElementById('statOvertimeLabel'),
      statPenaltyTile: document.getElementById('statPenaltyTile'),
      statPenaltyValue: document.getElementById('statPenaltyValue'),
      snapTime: document.getElementById('snapTime'),
      snapStatus: document.getElementById('snapStatus'),
      snapPenalty: document.getElementById('snapPenalty'),
      btnSaveTimer: document.getElementById('btnSaveTimer'),
      btnUnlockEdit: document.getElementById('btnUnlockEdit'),

      manualError: document.getElementById('manualError'),
      manualMin: document.getElementById('manualMin'),
      manualSec: document.getElementById('manualSec'),
      btnApplyManual: document.getElementById('btnApplyManual'),

      progressBadge: document.getElementById('progressBadge'),
      teamChipsLoading: document.getElementById('teamChipsLoading'),
      teamChipsGrid: document.getElementById('teamChipsGrid'),
      teamChipsEmpty: document.getElementById('teamChipsEmpty'),

      confirmModal: document.getElementById('confirmModal'),
      confirmTitle: document.getElementById('confirmTitle'),
      confirmMessage: document.getElementById('confirmMessage'),
      confirmCloseX: document.getElementById('confirmCloseX'),
      confirmCancelBtn: document.getElementById('confirmCancelBtn'),
      confirmOkBtn: document.getElementById('confirmOkBtn')
    };

    // State aplikasi
    const state = {
      level: 'SD',
      teams: [],
      filter: 'all',
      activeNo: null,
      activeTeam: null,
      isLoadingList: false,
      isLoadingTeam: false,
      isSaving: false,

      // Snapshot data tersimpan dari spreadsheet
      savedSeconds: 0,
      savedDisplay: '-',
      savedStatus: '-',
      savedPenalty: '-',
      isRecorded: false,
      isLocked: false,

      // State stopwatch anti-drift (berbasis Date.now)
      running: false,
      startedAtMs: 0,
      accumulatedMs: 0,
      tickTimerId: null,
      isDirty: false,

      // Suara beep peringatan (Web Audio API)
      soundEnabled: true,
      audioCtx: null,
      beeped500: false,
      beeped530: false,
      beepedMax: false
    };

    // Cache daftar tim per tingkat selama sesi agar switch tab tetap cepat
    const teamCache = {};
    let modalResolve = null;

    /* =========================================================
     * INISIALISASI BRANDING, TEMA & RING
     * ========================================================= */

    function initPage() {
      document.body.classList.remove('theme-ganjil', 'theme-genap', 'theme-timer');
      document.body.classList.add('theme-timer');

      if (CFG.EVENT) {
        els.eventName.textContent = CFG.EVENT.name || 'LOBB JEJAK PEMBARIS';
        els.appFooter.textContent = CFG.EVENT.footerText || '';
        document.title = 'Timer Tampil — ' + (CFG.EVENT.name || 'LOBB JEJAK PEMBARIS');
      }
      UI.applyBrandLogo(els.eventLogo, els.eventLogoFallback);
      els.roleBadge.textContent = (session.roleLabel || 'TIMER').toUpperCase();

      els.maxTimeHeaderBadge.textContent = 'Maks ' + MAX_LABEL + ' · Penalti ' + (PENALTY_SIGN * PENALTY_PER_SEC) + ' / dtk';
      els.timerMaxHint.textContent = 'Batas maksimal ' + MAX_LABEL;
      els.statMaxValue.textContent = MAX_LABEL;

      // Setup stroke dash ring SVG
      els.ringProgress.style.strokeDasharray = String(RING_CIRCUMFERENCE);
      els.ringProgress.style.strokeDashoffset = String(RING_CIRCUMFERENCE);

      // Ambil preferensi suara
      try {
        const storedSound = localStorage.getItem('rekap_jp_timer_sound');
        if (storedSound === '0') state.soundEnabled = false;
      } catch (_) {}
      updateSoundButton();

      // Pulihkan tingkat terakhir jika ada
      try {
        const lastLv = localStorage.getItem('rekap_jp_timer_level');
        if (lastLv && CFG.LEVELS && CFG.LEVELS[lastLv]) {
          state.level = lastLv;
        }
      } catch (_) {}
      syncLevelTabsUI();
    }

    function showPageAlert(message, kind) {
      if (!message) {
        els.pageAlert.classList.add('hidden');
        els.pageAlert.textContent = '';
        return;
      }
      els.pageAlert.className = 'alert alert-' + (kind || 'error');
      els.pageAlert.textContent = message;
      els.pageAlert.classList.remove('hidden');
    }

    function showManualError(message) {
      if (!message) {
        els.manualError.classList.add('hidden');
        els.manualError.textContent = '';
        return;
      }
      els.manualError.textContent = message;
      els.manualError.classList.remove('hidden');
    }

    /* =========================================================
     * MODAL KONFIRMASI
     * ========================================================= */

    function askConfirm(title, message, okLabel, okClass) {
      if (modalResolve) {
        modalResolve(false);
        modalResolve = null;
      }
      els.confirmTitle.textContent = title || 'Konfirmasi';
      els.confirmMessage.textContent = message || 'Apakah kamu yakin?';
      els.confirmOkBtn.textContent = okLabel || 'Ya, Lanjutkan';
      els.confirmOkBtn.className = 'btn ' + (okClass || 'btn-primary');
      els.confirmModal.classList.remove('hidden');

      return new Promise(function (resolve) {
        modalResolve = resolve;
      });
    }

    function closeConfirm(result) {
      els.confirmModal.classList.add('hidden');
      if (modalResolve) {
        const fn = modalResolve;
        modalResolve = null;
        fn(Boolean(result));
      }
    }

    /* =========================================================
     * WEB AUDIO API (BEEP 5:00, 5:30, 6:00 TANPA FILE EKSTERNAL)
     * ========================================================= */

    function ensureAudioContext() {
      if (!state.soundEnabled) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!state.audioCtx) {
        state.audioCtx = new AudioCtx();
      }
      if (state.audioCtx.state === 'suspended') {
        state.audioCtx.resume().catch(function () {});
      }
      return state.audioCtx;
    }

    function playBeep(freq, durationMs, count, gapMs) {
      const ctx = ensureAudioContext();
      if (!ctx) return;
      const repeats = count || 1;
      const gap = (gapMs || 140) / 1000;
      const dur = (durationMs || 180) / 1000;
      const now = ctx.currentTime;

      for (let i = 0; i < repeats; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq || 880;
        const startAt = now + i * (dur + gap);
        gain.gain.setValueAtTime(0.001, startAt);
        gain.gain.exponentialRampToValueAtTime(0.22, startAt + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, startAt + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startAt);
        osc.stop(startAt + dur + 0.02);
      }
    }

    function updateSoundButton() {
      els.btnToggleSound.textContent = state.soundEnabled ? 'Suara: Aktif' : 'Suara: Mati';
      els.btnToggleSound.classList.toggle('btn-primary', state.soundEnabled);
    }

    function syncBeepFlags(currentSeconds) {
      state.beeped500 = currentSeconds >= (MAX_SECONDS - 60);
      state.beeped530 = currentSeconds >= (MAX_SECONDS - 30);
      state.beepedMax = currentSeconds >= MAX_SECONDS;
    }

    function checkMilestoneBeeps(currentSeconds) {
      if (!state.soundEnabled || !state.running) return;
      if (!state.beeped500 && currentSeconds >= (MAX_SECONDS - 60) && currentSeconds < (MAX_SECONDS - 30)) {
        state.beeped500 = true;
        playBeep(660, 180, 1);
      }
      if (!state.beeped530 && currentSeconds >= (MAX_SECONDS - 30) && currentSeconds < MAX_SECONDS) {
        state.beeped530 = true;
        playBeep(780, 160, 1);
      }
      if (!state.beepedMax && currentSeconds >= MAX_SECONDS) {
        state.beepedMax = true;
        playBeep(980, 260, 2, 130);
      }
    }

    /* =========================================================
     * HELPER WAKTU & STATUS
     * ========================================================= */

    function parseTimeText(text) {
      const s = String(text || '').trim();
      const hms = s.match(/^(\d+):(\d{1,2}):(\d{1,2})$/);
      if (hms) {
        return parseInt(hms[1], 10) * 3600 + parseInt(hms[2], 10) * 60 + parseInt(hms[3], 10);
      }
      const ms = s.match(/^(\d+):(\d{1,2})$/);
      if (ms) {
        return parseInt(ms[1], 10) * 60 + parseInt(ms[2], 10);
      }
      return 0;
    }

    function getElapsedMs() {
      if (state.running) {
        return state.accumulatedMs + Math.max(0, Date.now() - state.startedAtMs);
      }
      return state.accumulatedMs;
    }

    function getElapsedSeconds() {
      return Math.max(0, Math.floor(getElapsedMs() / 1000));
    }

    function computePenaltyInfo(seconds) {
      const ov = Math.max(0, seconds - MAX_SECONDS);
      const penalty = ov > 0 ? PENALTY_SIGN * ov * PENALTY_PER_SEC : 0;
      const label = CFG.formatOvertimeLabel(ov);
      return { overtimeSeconds: ov, penalty: penalty, label: label };
    }

    function getTeamListStatus(team) {
      const sec = parseTimeText(team.timer);
      if (sec <= 0) return 'pending';
      return sec > MAX_SECONDS ? 'overtime' : 'ok';
    }

    /* =========================================================
     * RENDER UI STOPWATCH, RINGKASAN & TIM
     * ========================================================= */

    function renderClock() {
      const ms = getElapsedMs();
      const sec = Math.max(0, Math.floor(ms / 1000));
      const tenths = Math.floor((ms % 1000) / 100);
      const formatted = CFG.formatSeconds(sec);
      const info = computePenaltyInfo(sec);

      els.timerDisplay.textContent = formatted;
      els.timerSubDisplay.textContent = '.' + tenths;

      // Update SVG Ring (maks penuh di 6:00)
      const progress = Math.min(1, (ms / 1000) / MAX_SECONDS);
      const offset = RING_CIRCUMFERENCE * (1 - progress);
      els.ringProgress.style.strokeDashoffset = String(offset);

      // Warna & label status ring
      els.ringWrap.classList.remove('state-warning', 'state-overtime');
      if (sec > MAX_SECONDS) {
        els.ringWrap.classList.add('state-overtime');
        els.timerLiveStatus.textContent = 'OVERTIME ' + info.label;
      } else if (sec >= MAX_SECONDS - 60 && sec > 0) {
        els.ringWrap.classList.add('state-warning');
        els.timerLiveStatus.textContent = sec === MAX_SECONDS ? 'Batas Waktu Tepat!' : 'Sisa ' + (MAX_SECONDS - sec) + ' detik';
      } else {
        els.timerLiveStatus.textContent = sec > 0 ? 'Aman' : 'Tepat Waktu';
      }

      if (state.running) {
        els.ringLabel.textContent = sec > MAX_SECONDS ? 'OVERTIME' : 'BERJALAN';
      } else if (state.isLocked) {
        els.ringLabel.textContent = 'TERSIMPAN';
      } else if (sec > 0) {
        els.ringLabel.textContent = 'DIJEDA';
      } else {
        els.ringLabel.textContent = 'SIAP';
      }

      // Panel ringkasan kanan
      els.statTimeValue.textContent = formatted;
      els.statOvertimeLabel.textContent = info.label;
      els.statPenaltyValue.textContent = String(info.penalty);

      els.statStatusTile.classList.remove('stat-success', 'stat-warning', 'stat-danger');
      els.statPenaltyTile.classList.remove('stat-success', 'stat-warning', 'stat-danger');
      if (info.overtimeSeconds > 0) {
        els.statStatusTile.classList.add('stat-danger');
        els.statPenaltyTile.classList.add('stat-danger');
      } else if (sec >= MAX_SECONDS - 60 && sec > 0) {
        els.statStatusTile.classList.add('stat-warning');
        els.statPenaltyTile.classList.add('stat-success');
      } else {
        els.statStatusTile.classList.add('stat-success');
        els.statPenaltyTile.classList.add('stat-success');
      }

      if (state.running) {
        checkMilestoneBeeps(sec);
      }
    }

    function syncManualInputsFromClock() {
      const sec = getElapsedSeconds();
      els.manualMin.value = String(Math.floor(sec / 60));
      els.manualSec.value = String(sec % 60).padStart(2, '0');
    }

    function renderSnapshotBox() {
      els.snapTime.textContent = state.isRecorded ? state.savedDisplay : 'Belum tercatat';
      els.snapStatus.textContent = state.savedStatus !== '' ? String(state.savedStatus) : '-';
      els.snapPenalty.textContent = state.savedPenalty !== '' ? String(state.savedPenalty) : '-';
    }

    function renderControlsState() {
      const hasTeam = state.activeNo !== null && !state.isLoadingTeam;
      const editable = hasTeam && !state.isLocked && !state.isSaving;

      // Badge & banner terkunci
      els.lockBanner.classList.toggle('hidden', !(hasTeam && state.isLocked));
      els.btnUnlockEdit.classList.toggle('hidden', !(hasTeam && state.isLocked));
      els.dirtyBadge.classList.toggle('hidden', !state.isDirty || state.isLocked);

      // Tombol Start / Pause
      els.btnStartPause.disabled = !editable;
      els.btnStartPause.classList.toggle('btn-timer-stop', state.running);
      els.btnStartPause.classList.toggle('btn-primary', !state.running);
      if (state.running) {
        els.btnStartPause.textContent = 'Hentikan Timer';
      } else if (getElapsedMs() > 0) {
        els.btnStartPause.textContent = 'Lanjutkan Timer';
      } else {
        els.btnStartPause.textContent = 'Mulai Timer';
      }

      // Reset & nudge +/-
      const canAdjust = editable && !state.running;
      els.btnReset.disabled = !editable || (getElapsedMs() === 0 && !state.running);
      els.btnMinus1.disabled = !canAdjust || getElapsedSeconds() <= 0;
      els.btnPlus1.disabled = !canAdjust;
      els.btnMinus5.disabled = !canAdjust || getElapsedSeconds() <= 0;
      els.btnPlus5.disabled = !canAdjust;

      // Input manual
      els.manualMin.disabled = !canAdjust;
      els.manualSec.disabled = !canAdjust;
      els.btnApplyManual.disabled = !canAdjust;

      // Tombol simpan
      if (state.isSaving) {
        els.btnSaveTimer.disabled = true;
        els.btnSaveTimer.innerHTML = '<span class="spinner" aria-hidden="true"></span> Menyimpan...';
      } else if (!hasTeam) {
        els.btnSaveTimer.disabled = true;
        els.btnSaveTimer.textContent = 'Simpan Waktu ke Spreadsheet';
      } else if (state.isLocked) {
        els.btnSaveTimer.disabled = true;
        els.btnSaveTimer.textContent = 'Tersimpan di Spreadsheet';
      } else if (state.running) {
        els.btnSaveTimer.disabled = true;
        els.btnSaveTimer.textContent = 'Hentikan Timer Dulu untuk Simpan';
      } else {
        els.btnSaveTimer.disabled = false;
        els.btnSaveTimer.textContent = state.isRecorded ? 'Simpan Perubahan Waktu' : 'Simpan Waktu ke Spreadsheet';
      }

      // Navigasi prev/next
      const idx = state.teams.findIndex(function (t) { return t.no === state.activeNo; });
      els.btnPrevTeam.disabled = !hasTeam || idx <= 0;
      els.btnNextTeam.disabled = !hasTeam || idx === -1 || idx >= state.teams.length - 1;
    }

    function renderTeamBanner() {
      const lvCfg = CFG.LEVELS && CFG.LEVELS[state.level];
      els.activeLevelBadge.textContent = lvCfg ? lvCfg.label : state.level;

      els.teamBanner.classList.remove('parity-ganjil', 'parity-genap');
      if (!state.activeTeam) {
        els.activeTeamNo.textContent = '--';
        els.activeTeamName.textContent = state.isLoadingTeam ? 'Memuat data tim...' : 'Pilih nomor tampil';
        els.activeParityBadge.classList.add('hidden');
        els.activeRecordBadge.className = 'badge badge-neutral';
        els.activeRecordBadge.textContent = state.isLoadingTeam ? 'Memuat...' : 'Belum Dipilih';
        return;
      }

      const parity = (state.activeTeam.no % 2 === 1) ? 'ganjil' : 'genap';
      els.teamBanner.classList.add('parity-' + parity);
      els.activeTeamNo.textContent = String(state.activeTeam.no);
      els.activeTeamName.textContent = state.activeTeam.name || ('TIM #' + state.activeTeam.no);

      els.activeParityBadge.className = 'badge ' + (parity === 'ganjil' ? 'badge-ganjil-soft' : 'badge-genap-soft');
      els.activeParityBadge.textContent = parity === 'ganjil' ? 'GANJIL' : 'GENAP';
      els.activeParityBadge.classList.remove('hidden');

      if (state.isRecorded) {
        const isOv = state.savedSeconds > MAX_SECONDS;
        els.activeRecordBadge.className = 'badge ' + (isOv ? 'badge-danger' : 'badge-success');
        els.activeRecordBadge.textContent = (isOv ? 'Overtime: ' : 'Tercatat: ') + state.savedDisplay;
      } else {
        els.activeRecordBadge.className = 'badge badge-neutral';
        els.activeRecordBadge.textContent = 'Belum Tercatat';
      }
    }

    function syncLevelTabsUI() {
      els.levelTabs.querySelectorAll('.level-tab').forEach(function (tab) {
        const active = tab.dataset.level === state.level;
        tab.classList.toggle('active', active);
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    }

    function renderTeamSelectAndChips() {
      const total = state.teams.length;
      const recordedCount = state.teams.filter(function (t) {
        return getTeamListStatus(t) !== 'pending';
      }).length;
      els.progressBadge.textContent = recordedCount + ' / ' + total + ' tercatat';

      // Dropdown topbar
      if (total === 0) {
        els.teamSelect.innerHTML = '<option value="">Tidak ada tim</option>';
      } else {
        els.teamSelect.innerHTML = state.teams.map(function (t) {
          const st = getTeamListStatus(t);
          const tag = st === 'pending' ? '' : ' [' + t.timer + ']';
          const selected = t.no === state.activeNo ? ' selected' : '';
          return '<option value="' + t.no + '"' + selected + '>#' + t.no + ' — ' + UI.escapeHtml(t.name) + UI.escapeHtml(tag) + '</option>';
        }).join('');
      }

      // Filter chips
      const filtered = state.teams.filter(function (t) {
        const st = getTeamListStatus(t);
        if (state.filter === 'pending') return st === 'pending';
        if (state.filter === 'done') return st !== 'pending';
        return true;
      });

      els.teamChipsLoading.classList.add('hidden');
      if (filtered.length === 0) {
        els.teamChipsGrid.classList.add('hidden');
        els.teamChipsEmpty.classList.remove('hidden');
        return;
      }

      els.teamChipsEmpty.classList.add('hidden');
      els.teamChipsGrid.classList.remove('hidden');
      els.teamChipsGrid.innerHTML = filtered.map(function (t) {
        const st = getTeamListStatus(t);
        const cls = ['team-chip'];
        if (t.no === state.activeNo) cls.push('active');
        if (st === 'ok') cls.push('status-ok');
        if (st === 'overtime') cls.push('status-overtime');

        const timeLabel = st === 'pending' ? 'Belum' : t.timer;
        return (
          '<button type="button" class="' + cls.join(' ') + '" data-no="' + t.no + '" title="' + UI.escapeHtml('#' + t.no + ' ' + t.name) + '">' +
            '<div class="team-chip-top">' +
              '<span class="team-chip-no tabular">#' + t.no + '</span>' +
              '<span class="team-chip-time tabular">' + UI.escapeHtml(timeLabel) + '</span>' +
            '</div>' +
            '<span class="team-chip-name">' + UI.escapeHtml(t.name) + '</span>' +
          '</button>'
        );
      }).join('');

      els.teamChipsGrid.querySelectorAll('.team-chip').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const no = Number(btn.dataset.no);
          if (no && no !== state.activeNo) {
            attemptSwitchTeam(no);
          }
        });
      });
    }

    /* =========================================================
     * KONTROL STOPWATCH
     * ========================================================= */

    function startTicker() {
      stopTicker();
      state.tickTimerId = setInterval(function () {
        renderClock();
      }, 100);
    }

    function stopTicker() {
      if (state.tickTimerId !== null) {
        clearInterval(state.tickTimerId);
        state.tickTimerId = null;
      }
    }

    function startStopwatch() {
      if (state.isLocked || state.activeNo === null || state.isSaving) return;
      if (state.running) return;
      ensureAudioContext();
      showManualError('');

      syncBeepFlags(getElapsedSeconds());
      state.running = true;
      state.startedAtMs = Date.now();
      state.isDirty = true;
      startTicker();
      renderClock();
      renderControlsState();
    }

    function pauseStopwatch() {
      if (!state.running) return;
      state.accumulatedMs += Math.max(0, Date.now() - state.startedAtMs);
      state.running = false;
      state.startedAtMs = 0;
      stopTicker();
      renderClock();
      syncManualInputsFromClock();
      renderControlsState();
    }

    function toggleStartPause() {
      if (state.running) pauseStopwatch();
      else startStopwatch();
    }

    async function handleReset() {
      if (state.isLocked || state.activeNo === null || state.isSaving) return;
      const wasRunning = state.running;
      if (wasRunning) pauseStopwatch();

      if (getElapsedMs() > 0) {
        const ok = await askConfirm(
          'Reset Stopwatch?',
          'Waktu saat ini (' + CFG.formatSeconds(getElapsedSeconds()) + ') akan dikembalikan ke 0:00.',
          'Ya, Reset',
          'btn-danger'
        );
        if (!ok) return;
      }

      state.accumulatedMs = 0;
      state.startedAtMs = 0;
      state.running = false;
      stopTicker();
      syncBeepFlags(0);
      showManualError('');
      state.isDirty = state.isRecorded; // dirty jika sebelumnya sudah ada data tersimpan
      renderClock();
      syncManualInputsFromClock();
      renderControlsState();
    }

    function nudgeSeconds(delta) {
      if (state.isLocked || state.running || state.activeNo === null || state.isSaving) return;
      const currentSec = getElapsedSeconds();
      const nextSec = Math.max(0, currentSec + delta);
      state.accumulatedMs = nextSec * 1000;
      state.isDirty = (nextSec !== state.savedSeconds) || !state.isRecorded;
      syncBeepFlags(nextSec);
      showManualError('');
      renderClock();
      syncManualInputsFromClock();
      renderControlsState();
    }

    function applyManualTime() {
      if (state.isLocked || state.running || state.activeNo === null || state.isSaving) return;
      showManualError('');

      const minRaw = String(els.manualMin.value || '').trim();
      const secRaw = String(els.manualSec.value || '').trim();

      const mins = minRaw === '' ? 0 : Number(minRaw);
      const secs = secRaw === '' ? 0 : Number(secRaw);

      if (!Number.isInteger(mins) || mins < 0 || mins > 59) {
        showManualError('Menit harus berupa angka bulat antara 0 sampai 59.');
        els.manualMin.focus();
        return;
      }
      if (!Number.isInteger(secs) || secs < 0 || secs > 59) {
        showManualError('Detik harus berupa angka bulat antara 0 sampai 59 (contoh: 6 menit 15 detik, bukan 5 menit 75 detik).');
        els.manualSec.focus();
        return;
      }

      const totalSec = mins * 60 + secs;
      state.accumulatedMs = totalSec * 1000;
      state.isDirty = (totalSec !== state.savedSeconds) || !state.isRecorded;
      syncBeepFlags(totalSec);
      renderClock();
      syncManualInputsFromClock();
      renderControlsState();
      UI.showToast('Waktu diatur ke ' + CFG.formatSeconds(totalSec) + '. Klik Simpan untuk mengirim ke spreadsheet.', 'info');
    }

    async function unlockForEdit() {
      if (!state.isLocked || state.activeNo === null || state.isSaving) return;
      const ok = await askConfirm(
        'Ubah Waktu Tim #' + state.activeNo + '?',
        'Tim ini sudah tercatat (' + state.savedDisplay + '). Buka kunci untuk mengoreksi atau mengulang stopwatch?',
        'Ya, Buka Kunci',
        'btn-warning'
      );
      if (!ok) return;
      state.isLocked = false;
      renderControlsState();
      renderClock();
      UI.showToast('Kunci dibuka. Silakan ubah atau ulangi waktu lalu simpan kembali.', 'info');
    }

    /* =========================================================
     * KOMUNIKASI SERVER: MUAT LIST, DETAIL & SIMPAN
     * ========================================================= */

    function stopAndClearClockState() {
      state.running = false;
      state.startedAtMs = 0;
      state.accumulatedMs = 0;
      state.isDirty = false;
      stopTicker();
      syncBeepFlags(0);
    }

    async function guardLeaveCurrentTeam() {
      if (state.running) {
        const ok = await askConfirm(
          'Stopwatch Masih Berjalan!',
          'Timer untuk tim #' + state.activeNo + ' masih aktif berjalan. Hentikan dan tinggalkan tanpa menyimpan?',
          'Ya, Tinggalkan',
          'btn-danger'
        );
        return ok;
      }
      if (state.isDirty && !state.isLocked && state.activeNo !== null) {
        const ok = await askConfirm(
          'Ada Waktu Belum Disimpan',
          'Perubahan waktu untuk tim #' + state.activeNo + ' belum disimpan ke spreadsheet. Yakin pindah?',
          'Ya, Pindah',
          'btn-warning'
        );
        return ok;
      }
      return true;
    }

    async function loadTeamList(level, forceRefresh, preferredNo) {
      state.level = level;
      try { localStorage.setItem('rekap_jp_timer_level', level); } catch (_) {}
      syncLevelTabsUI();
      showPageAlert('');

      if (!forceRefresh && Array.isArray(teamCache[level])) {
        state.teams = teamCache[level];
        renderTeamSelectAndChips();
        const targetNo = resolveInitialTeamNo(preferredNo);
        if (targetNo !== null) await loadTeamDetail(targetNo);
        else resetEmptyActiveTeam();
        return;
      }

      state.isLoadingList = true;
      els.teamChipsLoading.classList.remove('hidden');
      els.teamChipsGrid.classList.add('hidden');
      els.teamChipsEmpty.classList.add('hidden');
      els.teamSelect.innerHTML = '<option value="">Memuat daftar tim...</option>';

      try {
        const res = await API.getTeams(level, 'all');
        const list = (res && res.data && Array.isArray(res.data.teams)) ? res.data.teams : [];
        teamCache[level] = list;
        state.teams = list;
        renderTeamSelectAndChips();

        const targetNo = resolveInitialTeamNo(preferredNo);
        if (targetNo !== null) {
          await loadTeamDetail(targetNo);
        } else {
          resetEmptyActiveTeam();
        }
      } catch (err) {
        els.teamChipsLoading.classList.add('hidden');
        els.teamChipsEmpty.classList.remove('hidden');
        els.teamChipsEmpty.textContent = 'Gagal memuat daftar tim.';
        showPageAlert(err.message || 'Tidak dapat memuat daftar tim dari spreadsheet.', 'error');
        resetEmptyActiveTeam();
      } finally {
        state.isLoadingList = false;
      }
    }

    function resolveInitialTeamNo(preferredNo) {
      if (state.teams.length === 0) return null;
      if (preferredNo && state.teams.some(function (t) { return t.no === Number(preferredNo); })) {
        return Number(preferredNo);
      }
      // Pilih tim pertama yang belum punya waktu tercatat, jika semua sudah maka tim pertama
      const pending = state.teams.find(function (t) { return getTeamListStatus(t) === 'pending'; });
      return pending ? pending.no : state.teams[0].no;
    }

    function resetEmptyActiveTeam() {
      stopAndClearClockState();
      state.activeNo = null;
      state.activeTeam = null;
      state.savedSeconds = 0;
      state.savedDisplay = '-';
      state.savedStatus = '-';
      state.savedPenalty = '-';
      state.isRecorded = false;
      state.isLocked = false;
      renderTeamBanner();
      renderSnapshotBox();
      renderClock();
      syncManualInputsFromClock();
      renderControlsState();
    }

    async function loadTeamDetail(no) {
      stopAndClearClockState();
      showManualError('');
      showPageAlert('');

      state.isLoadingTeam = true;
      state.activeNo = Number(no);
      const fromList = state.teams.find(function (t) { return t.no === Number(no); }) || { no: Number(no), name: 'TIM #' + no };
      state.activeTeam = fromList;
      renderTeamBanner();
      renderTeamSelectAndChips();
      renderControlsState();

      try {
        const res = await API.getTeamData(state.level, no);
        const d = res.data;
        const sec = Number((d.timer && d.timer.seconds) || 0);
        const disp = (d.timer && d.timer.formatted) || CFG.formatSeconds(sec);
        const statusStr = (d.timer && d.timer.status) || '';
        const penaltyVal = (d.timer && d.timer.overtimePenalty !== undefined && d.timer.overtimePenalty !== '')
          ? d.timer.overtimePenalty
          : (sec > 0 ? computePenaltyInfo(sec).penalty : '-');

        state.activeTeam = {
          no: Number(d.no),
          name: d.name || fromList.name,
          parity: d.parity
        };
        state.savedSeconds = sec;
        state.savedDisplay = disp;
        state.savedStatus = statusStr || (sec > 0 ? (sec > MAX_SECONDS ? '✖' : '✔') : '-');
        state.savedPenalty = penaltyVal;
        state.isRecorded = sec > 0;
        state.isLocked = sec > 0; // Otomatis terkunci bila sudah ada waktu tercatat

        state.accumulatedMs = sec * 1000;
        state.isDirty = false;
        syncBeepFlags(sec);

        // Sinkronkan nama & waktu di cache list
        const idx = state.teams.findIndex(function (t) { return t.no === Number(d.no); });
        if (idx >= 0) {
          state.teams[idx].name = state.activeTeam.name;
          state.teams[idx].timer = disp;
          state.teams[idx].timerStatus = statusStr;
          state.teams[idx].overtime = String(penaltyVal);
        }
      } catch (err) {
        showPageAlert(err.message || 'Gagal mengambil data tim #' + no + '.', 'error');
        state.isRecorded = false;
        state.isLocked = false;
        state.savedSeconds = 0;
        state.savedDisplay = '-';
        state.savedStatus = '-';
        state.savedPenalty = '-';
      } finally {
        state.isLoadingTeam = false;
        renderTeamBanner();
        renderSnapshotBox();
        renderClock();
        syncManualInputsFromClock();
        renderTeamSelectAndChips();
        renderControlsState();
      }
    }

    async function attemptSwitchTeam(targetNo) {
      if (Number(targetNo) === state.activeNo) return;
      const canLeave = await guardLeaveCurrentTeam();
      if (!canLeave) {
        // Kembalikan dropdown ke tim aktif
        if (state.activeNo !== null) els.teamSelect.value = String(state.activeNo);
        return;
      }
      await loadTeamDetail(Number(targetNo));
    }

    async function attemptSwitchLevel(targetLevel) {
      if (targetLevel === state.level) return;
      const canLeave = await guardLeaveCurrentTeam();
      if (!canLeave) return;
      await loadTeamList(targetLevel, false, null);
    }

    async function saveCurrentTimer() {
      if (state.isSaving || state.isLocked || state.running || state.activeNo === null) return;
      showPageAlert('');
      showManualError('');

      const seconds = getElapsedSeconds();
      const formatted = CFG.formatSeconds(seconds);
      const info = computePenaltyInfo(seconds);

      if (seconds === 0) {
        const okZero = await askConfirm(
          'Simpan Waktu 0:00?',
          'Waktu tampil untuk tim #' + state.activeNo + ' masih 0:00. Yakin ingin menyimpan 0:00 ke spreadsheet?',
          'Ya, Simpan 0:00',
          'btn-danger'
        );
        if (!okZero) return;
      } else if (info.overtimeSeconds > 0) {
        const okOv = await askConfirm(
          'Konfirmasi Simpan Overtime',
          'Tim #' + state.activeNo + ' tercatat ' + formatted + ' (' + info.label + ', penalti ' + info.penalty + '). Simpan ke spreadsheet?',
          'Ya, Simpan Overtime',
          'btn-primary'
        );
        if (!okOv) return;
      }

      state.isSaving = true;
      renderControlsState();

      try {
        const res = await API.saveTimer(state.level, state.activeNo, seconds);
        const d = res.data || {};
        const savedSec = d.seconds !== undefined ? Number(d.seconds) : seconds;
        const savedFmt = d.formatted || CFG.formatSeconds(savedSec);
        const savedStatus = d.timerStatus !== undefined ? d.timerStatus : (savedSec > MAX_SECONDS ? '✖' : '✔');
        const savedPen = d.overtimePenalty !== undefined ? d.overtimePenalty : info.penalty;

        state.savedSeconds = savedSec;
        state.savedDisplay = savedFmt;
        state.savedStatus = savedStatus;
        state.savedPenalty = savedPen;
        state.isRecorded = savedSec > 0;
        state.isLocked = true;
        state.isDirty = false;
        state.accumulatedMs = savedSec * 1000;

        // Perbarui cache daftar tim
        const idx = state.teams.findIndex(function (t) { return t.no === state.activeNo; });
        if (idx >= 0) {
          state.teams[idx].timer = savedFmt;
          state.teams[idx].timerStatus = String(savedStatus);
          state.teams[idx].overtime = String(savedPen);
        }

        UI.showToast(
          'Waktu tim #' + state.activeNo + ' (' + savedFmt + ') berhasil disimpan ke spreadsheet.',
          'success',
          3500
        );
      } catch (err) {
        showPageAlert(err.message || 'Gagal menyimpan waktu ke spreadsheet.', 'error');
        UI.showToast('Gagal menyimpan waktu.', 'error');
      } finally {
        state.isSaving = false;
        renderTeamBanner();
        renderSnapshotBox();
        renderClock();
        syncManualInputsFromClock();
        renderTeamSelectAndChips();
        renderControlsState();
      }
    }

    /* =========================================================
     * EVENT LISTENERS & PINTASAN KEYBOARD
     * ========================================================= */

    function bindEvents() {
      // Tab tingkat
      els.levelTabs.querySelectorAll('.level-tab').forEach(function (tab) {
        tab.addEventListener('click', function () {
          attemptSwitchLevel(tab.dataset.level);
        });
      });

      // Dropdown nomor tampil
      els.teamSelect.addEventListener('change', function () {
        const val = Number(els.teamSelect.value);
        if (val) attemptSwitchTeam(val);
      });

      // Prev / Next
      els.btnPrevTeam.addEventListener('click', function () {
        const idx = state.teams.findIndex(function (t) { return t.no === state.activeNo; });
        if (idx > 0) attemptSwitchTeam(state.teams[idx - 1].no);
      });
      els.btnNextTeam.addEventListener('click', function () {
        const idx = state.teams.findIndex(function (t) { return t.no === state.activeNo; });
        if (idx >= 0 && idx < state.teams.length - 1) attemptSwitchTeam(state.teams[idx + 1].no);
      });

      // Filter chips
      document.querySelectorAll('.pill-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.filter = btn.dataset.filter || 'all';
          document.querySelectorAll('.pill-btn').forEach(function (b) {
            b.classList.toggle('active', b === btn);
          });
          renderTeamSelectAndChips();
        });
      });

      // Topbar buttons
      els.btnToggleSound.addEventListener('click', function () {
        state.soundEnabled = !state.soundEnabled;
        try { localStorage.setItem('rekap_jp_timer_sound', state.soundEnabled ? '1' : '0'); } catch (_) {}
        updateSoundButton();
        if (state.soundEnabled) playBeep(720, 120, 1);
      });

      els.btnRefresh.addEventListener('click', async function () {
        const canLeave = await guardLeaveCurrentTeam();
        if (!canLeave) return;
        await loadTeamList(state.level, true, state.activeNo);
        UI.showToast('Data timer disegarkan dari spreadsheet.', 'info');
      });

      els.btnLogout.addEventListener('click', async function () {
        const canLeave = await guardLeaveCurrentTeam();
        if (!canLeave) return;
        API.logout('index.html');
      });

      // Stopwatch & nudge
      els.btnStartPause.addEventListener('click', toggleStartPause);
      els.btnReset.addEventListener('click', handleReset);
      els.btnMinus1.addEventListener('click', function () { nudgeSeconds(-1); });
      els.btnPlus1.addEventListener('click', function () { nudgeSeconds(1); });
      els.btnMinus5.addEventListener('click', function () { nudgeSeconds(-5); });
      els.btnPlus5.addEventListener('click', function () { nudgeSeconds(5); });

      // Simpan & buka kunci
      els.btnSaveTimer.addEventListener('click', saveCurrentTimer);
      els.btnUnlockEdit.addEventListener('click', unlockForEdit);
      els.btnUnlockTop.addEventListener('click', unlockForEdit);

      // Manual input
      els.btnApplyManual.addEventListener('click', applyManualTime);
      [els.manualMin, els.manualSec].forEach(function (inp) {
        inp.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') {
            e.preventDefault();
            applyManualTime();
          }
        });
      });

      // Modal konfirmasi
      els.confirmOkBtn.addEventListener('click', function () { closeConfirm(true); });
      els.confirmCancelBtn.addEventListener('click', function () { closeConfirm(false); });
      els.confirmCloseX.addEventListener('click', function () { closeConfirm(false); });
      els.confirmModal.addEventListener('click', function (e) {
        if (e.target === els.confirmModal) closeConfirm(false);
      });

      // Shortcut keyboard (Spasi: Mulai/Jeda, Ctrl+S: Simpan)
      document.addEventListener('keydown', function (e) {
        // Modal terbuka: Escape menutup modal
        if (!els.confirmModal.classList.contains('hidden')) {
          if (e.key === 'Escape') {
            e.preventDefault();
            closeConfirm(false);
          }
          return;
        }

        const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
        const isFormField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
          e.preventDefault();
          if (!state.isLocked && !state.running && !state.isSaving && state.activeNo !== null) {
            saveCurrentTimer();
          }
          return;
        }

        if (e.code === 'Space' && !isFormField && tag !== 'BUTTON') {
          e.preventDefault();
          if (!state.isLocked && !state.isSaving && state.activeNo !== null) {
            toggleStartPause();
          }
        }
      });

      // Sinkronisasi langsung saat tab / layar HP kembali aktif
      document.addEventListener('visibilitychange', function () {
        if (!document.hidden && state.running) {
          renderClock();
        }
      });

      // Peringatan keluar tab jika timer aktif / ada perubahan belum disimpan
      window.addEventListener('beforeunload', function (e) {
        if (state.running || (state.isDirty && !state.isLocked)) {
          e.preventDefault();
          e.returnValue = '';
        }
      });
    }

    // Start
    initPage();
    bindEvents();
    loadTeamList(state.level, true, null);
  });
})();
