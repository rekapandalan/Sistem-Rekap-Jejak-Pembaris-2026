/**
 * Logika Halaman Timer — LOBB JEJAK PEMBARIS 2026
 * Alur: Daftar Sekolah (1 daftar gabungan) -> MULAI -> STOP -> SIMPAN / Ulang
 */
(function () {
  const CFG = window.APP_CONFIG;
  const API = window.API;

  const auth = API.requireRole(['timer']);
  if (!auth) return;

  const MAX_DETIK = Number(CFG.MAX_WAKTU_DETIK) || 360; // 6:00
  const RING_RADIUS = 96;
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

  // Elemen Layar 1 (Daftar Sekolah)
  const listScreen = document.getElementById('listScreen');
  const levelBtns = Array.from(document.querySelectorAll('.timer-level-btn'));
  const refreshTeamsBtn = document.getElementById('refreshTeamsBtn');
  const logoutBtn = document.getElementById('logoutBtn');
  const searchTeamInput = document.getElementById('searchTeamInput');
  const teamCountPill = document.getElementById('teamCountPill');
  const teamListContainer = document.getElementById('teamListContainer');

  // Elemen Layar 2 (Stopwatch)
  const timerStage = document.getElementById('timerStage');
  const backToListBtn = document.getElementById('backToListBtn');
  const stageSchoolNo = document.getElementById('stageSchoolNo');
  const stageSchoolName = document.getElementById('stageSchoolName');
  const ringProgress = document.getElementById('ringProgress');
  const centerActionBtn = document.getElementById('centerActionBtn');
  const centerStartLabel = document.getElementById('centerStartLabel');
  const centerTimeDisplay = document.getElementById('centerTimeDisplay');
  const stopBtn = document.getElementById('stopBtn');
  const saveBtn = document.getElementById('saveBtn');
  const saveSpinner = document.getElementById('saveSpinner');
  const saveBtnText = document.getElementById('saveBtnText');
  const resetBtn = document.getElementById('resetBtn');

  // State
  let currentLevel = 'SD';
  let allTeams = [];
  let selectedTeam = null;
  let timerState = 'idle'; // 'idle' | 'running' | 'stopped'
  let startTs = 0;
  let elapsedMs = 0;
  let rafId = null;
  let isSaving = false;

  // Inisialisasi cincin SVG
  if (ringProgress) {
    ringProgress.style.strokeDasharray = String(RING_CIRCUMFERENCE);
    ringProgress.style.strokeDashoffset = String(RING_CIRCUMFERENCE);
  }

  /* ============================================================
   * HELPERS FORMAT
   * ============================================================ */
  function pad2(n) {
    const x = Math.max(0, Math.floor(Number(n) || 0));
    return x < 10 ? '0' + x : String(x);
  }

  function formatMMSSPadded(totalDetik) {
    const s = Math.max(0, Math.floor(Number(totalDetik) || 0));
    return pad2(Math.floor(s / 60)) + ':' + pad2(s % 60);
  }

  function lockIconSvg() {
    return (
      '<svg class="timer-lock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>' +
        '<path d="M7 11V7a5 5 0 0 1 10 0v4"/>' +
      '</svg>'
    );
  }

  /* ============================================================
   * LAYAR 1: DAFTAR SEKOLAH
   * ============================================================ */
  async function loadTeams(level, force = false) {
    currentLevel = level;
    levelBtns.forEach((btn) => {
      const active = btn.dataset.level === level;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    if (refreshTeamsBtn) refreshTeamsBtn.disabled = true;
    teamListContainer.innerHTML = '<div class="timer-list-empty">Memuat daftar peserta...</div>';

    try {
      const res = await API.getTeams(level, force);
      allTeams = Array.isArray(res.teams) ? res.teams.slice() : [];
      allTeams.sort((a, b) => Number(a.no) - Number(b.no));
      renderTeamList();
    } catch (err) {
      allTeams = [];
      teamCountPill.textContent = '0 Tim';
      teamListContainer.innerHTML =
        '<div class="timer-list-empty">' + API.esc((err && err.message) || 'Gagal memuat daftar peserta.') + '</div>';
    } finally {
      if (refreshTeamsBtn) refreshTeamsBtn.disabled = false;
    }
  }

  function renderTeamList() {
    const q = String((searchTeamInput && searchTeamInput.value) || '').trim().toLowerCase();
    const filtered = allTeams.filter((team) => {
      if (!q) return true;
      return String(team.no).includes(q) || String(team.nama || '').toLowerCase().includes(q);
    });

    const lockedCount = allTeams.filter((t) => Number(t.waktuDetik) > 0 || t.hasTimer).length;
    teamCountPill.textContent = lockedCount + '/' + allTeams.length + ' Selesai';

    if (filtered.length === 0) {
      teamListContainer.innerHTML = '<div class="timer-list-empty">Tidak ada peserta yang cocok.</div>';
      return;
    }

    const html = filtered.map((team) => {
      const waktuDetik = Number(team.waktuDetik) || 0;
      const isLocked = Boolean(team.hasTimer) || waktuDetik > 0;
      const isOver = waktuDetik > MAX_DETIK;
      const noPad = pad2(team.no);

      let pillHtml = '<span class="timer-time-pill is-empty">Belum tampil</span>';
      if (isLocked) {
        const displayStr = team.waktu && team.waktu !== '0:00' ? team.waktu : API.formatMMSS(waktuDetik);
        pillHtml =
          '<span class="timer-time-pill ' + (isOver ? 'is-over' : '') + '">' + API.esc(displayStr) + '</span>' +
          lockIconSvg();
      }

      return (
        '<button type="button" class="timer-item ' + (isLocked ? 'is-locked' : '') + '" ' +
          'data-no="' + API.esc(team.no) + '" ' +
          (isLocked ? 'disabled aria-disabled="true"' : '') + '>' +
          '<span class="timer-item-no">' + API.esc(noPad) + '</span>' +
          '<span class="timer-item-info">' +
            '<span class="timer-item-name">' + API.esc(team.nama) + '</span>' +
          '</span>' +
          '<span class="timer-item-meta">' + pillHtml + '</span>' +
        '</button>'
      );
    }).join('');

    teamListContainer.innerHTML = html;
  }

  /* ============================================================
   * LAYAR 2: STOPWATCH & CINCIN PROGRES
   * ============================================================ */
  function openStage(team) {
    if (!team || Number(team.waktuDetik) > 0 || team.hasTimer) return;
    selectedTeam = team;
    stageSchoolNo.textContent = '#' + pad2(team.no);
    stageSchoolName.textContent = team.nama || ('Tim #' + team.no);

    resetStopwatchUI();
    listScreen.classList.add('hidden');
    timerStage.classList.remove('hidden');
    window.scrollTo(0, 0);
  }

  function closeStage(forceReload = false) {
    if (timerState === 'running' && !window.confirm('Timer sedang berjalan. Kembali ke daftar sekolah?')) {
      return;
    }
    stopTickLoop();
    timerState = 'idle';
    elapsedMs = 0;
    selectedTeam = null;

    timerStage.classList.add('hidden');
    listScreen.classList.remove('hidden');

    if (forceReload) {
      loadTeams(currentLevel, false);
    } else {
      renderTeamList();
    }
  }

  function updateRingAndDisplay(ms) {
    const totalSecFloat = Math.max(0, ms / 1000);
    const totalSecFloor = Math.floor(totalSecFloat);
    const isOver = totalSecFloor > MAX_DETIK;

    const progress = Math.min(totalSecFloat / MAX_DETIK, 1);
    const offset = RING_CIRCUMFERENCE * (1 - progress);

    if (ringProgress) {
      ringProgress.style.strokeDashoffset = String(offset);
      ringProgress.classList.toggle('is-over', isOver);
    }
    if (centerActionBtn) {
      centerActionBtn.classList.toggle('is-over', isOver);
    }
    if (centerTimeDisplay) {
      centerTimeDisplay.textContent = formatMMSSPadded(totalSecFloor);
    }
  }

  function resetStopwatchUI() {
    stopTickLoop();
    timerState = 'idle';
    elapsedMs = 0;
    isSaving = false;

    if (ringProgress) {
      ringProgress.style.strokeDashoffset = String(RING_CIRCUMFERENCE);
      ringProgress.classList.remove('is-over');
    }
    centerActionBtn.disabled = false;
    centerActionBtn.classList.remove('is-running', 'is-stopped', 'is-over');
    centerActionBtn.classList.add('is-idle');
    centerActionBtn.setAttribute('aria-label', 'Mulai timer');

    centerStartLabel.classList.remove('hidden');
    centerTimeDisplay.classList.add('hidden');
    centerTimeDisplay.textContent = '00:00';

    stopBtn.classList.add('hidden');
    saveBtn.classList.add('hidden');
    resetBtn.classList.add('hidden');
    saveBtn.disabled = false;
    resetBtn.disabled = false;
    backToListBtn.disabled = false;
    saveSpinner.classList.add('hidden');
    saveBtnText.textContent = 'SIMPAN';
  }

  function stopTickLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function tick() {
    if (timerState !== 'running') return;
    elapsedMs = performance.now() - startTs;
    updateRingAndDisplay(elapsedMs);
    rafId = requestAnimationFrame(tick);
  }

  function startTimer() {
    if (timerState !== 'idle' || !selectedTeam) return;
    timerState = 'running';
    elapsedMs = 0;
    startTs = performance.now();

    centerActionBtn.disabled = true;
    centerActionBtn.classList.remove('is-idle', 'is-stopped');
    centerActionBtn.classList.add('is-running');
    centerActionBtn.setAttribute('aria-label', 'Timer berjalan');

    centerStartLabel.classList.add('hidden');
    centerTimeDisplay.classList.remove('hidden');
    updateRingAndDisplay(0);

    stopBtn.classList.remove('hidden');
    saveBtn.classList.add('hidden');
    resetBtn.classList.add('hidden');

    rafId = requestAnimationFrame(tick);
  }

  function stopTimer() {
    if (timerState !== 'running') return;
    stopTickLoop();
    elapsedMs = Math.max(0, performance.now() - startTs);
    timerState = 'stopped';

    // Pastikan minimal 1 detik jika berhenti sangat cepat agar valid disimpan
    const totalSec = Math.max(1, Math.round(elapsedMs / 1000));
    elapsedMs = totalSec * 1000;
    updateRingAndDisplay(elapsedMs);

    centerActionBtn.classList.remove('is-running');
    centerActionBtn.classList.add('is-stopped');

    stopBtn.classList.add('hidden');
    saveBtn.classList.remove('hidden');
    resetBtn.classList.remove('hidden');
  }

  async function saveCurrentTimer() {
    if (timerState !== 'stopped' || !selectedTeam || isSaving) return;

    const totalSec = Math.max(1, Math.floor(elapsedMs / 1000));
    const menit = Math.floor(totalSec / 60);
    const detik = totalSec % 60;

    isSaving = true;
    saveBtn.disabled = true;
    resetBtn.disabled = true;
    backToListBtn.disabled = true;
    saveSpinner.classList.remove('hidden');
    saveBtnText.textContent = 'Menyimpan...';

    try {
      const res = await API.saveTimer({
        tingkat: currentLevel,
        no: selectedTeam.no,
        menit: menit,
        detik: detik
      });

      const savedNo = Number(selectedTeam.no);
      const savedDisplay = (res.waktu && res.waktu.display) ? res.waktu.display : API.formatMMSS(totalSec);
      const savedDetik = (res.waktu && res.waktu.totalDetik != null) ? Number(res.waktu.totalDetik) : totalSec;

      // Update state lokal segera agar langsung terkunci saat kembali ke daftar
      allTeams = allTeams.map((t) => {
        if (Number(t.no) !== savedNo) return t;
        return Object.assign({}, t, {
          waktu: savedDisplay,
          waktuDetik: savedDetik,
          hasTimer: true,
          statusWaktu: (res.waktu && res.waktu.status) || t.statusWaktu,
          penaltiWaktu: (res.waktu && res.waktu.penalti != null) ? res.waktu.penalti : t.penaltiWaktu
        });
      });

      API.toast(res.message || ('Waktu tersimpan: ' + savedDisplay), 'ok', 2800);
      timerState = 'idle';
      closeStage(false);
    } catch (err) {
      API.toast((err && err.message) || 'Gagal menyimpan waktu.', 'error', 3600);
      isSaving = false;
      saveBtn.disabled = false;
      resetBtn.disabled = false;
      backToListBtn.disabled = false;
      saveSpinner.classList.add('hidden');
      saveBtnText.textContent = 'SIMPAN';
    }
  }

  /* ============================================================
   * EVENT LISTENERS
   * ============================================================ */
  levelBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextLvl = btn.dataset.level;
      if (nextLvl && nextLvl !== currentLevel) {
        loadTeams(nextLvl, false);
      }
    });
  });

  if (refreshTeamsBtn) {
    refreshTeamsBtn.addEventListener('click', () => loadTeams(currentLevel, true));
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => API.logout());
  }

  if (searchTeamInput) {
    searchTeamInput.addEventListener('input', renderTeamList);
  }

  if (teamListContainer) {
    teamListContainer.addEventListener('click', (e) => {
      const btn = e.target.closest('.timer-item');
      if (!btn || btn.disabled || btn.classList.contains('is-locked')) return;
      const no = Number(btn.dataset.no);
      const found = allTeams.find((t) => Number(t.no) === no);
      if (found) openStage(found);
    });
  }

  if (backToListBtn) {
    backToListBtn.addEventListener('click', () => closeStage(false));
  }

  if (centerActionBtn) {
    centerActionBtn.addEventListener('click', () => {
      if (timerState === 'idle') startTimer();
    });
  }

  if (stopBtn) {
    stopBtn.addEventListener('click', stopTimer);
  }

  if (saveBtn) {
    saveBtn.addEventListener('click', saveCurrentTimer);
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (timerState === 'stopped' && !isSaving) {
        resetStopwatchUI();
      }
    });
  }

  window.addEventListener('beforeunload', (e) => {
    if (timerState === 'running' || (timerState === 'stopped' && !isSaving)) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  /* ============================================================
   * INISIALISASI
   * ============================================================ */
  loadTeams('SD', false);
})();
