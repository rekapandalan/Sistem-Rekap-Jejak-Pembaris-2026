/**
 * Logika Halaman Rekap — LOBB JEJAK PEMBARIS 2026
 * 4 Tab Spreadsheet: J1 | J2 | Pengurangan Poin | Rekap Nilai
 * Fitur: Kunci Nilai Otomatis, Buka Kunci / Edit, Hapus Nilai
 */
(function () {
  const CFG = window.APP_CONFIG;
  const API = window.API;

  const auth = API.requireRole(['rekap_ganjil', 'rekap_genap']);
  if (!auth) return;

  const parity = auth.session.parity === 'ganjil' ? 'ganjil' : 'genap';
  const MAX_DETIK = Number(CFG.MAX_WAKTU_DETIK) || 360;
  const PENALTI_PER_DETIK = Number(CFG.PENALTI_PER_DETIK) || -5;
  const TIER_ORDER = Array.isArray(CFG.TIER_ORDER) ? CFG.TIER_ORDER : ['0', 'K', 'C', 'B', 'SB'];
  const PENGURANGAN_RULES = Array.isArray(CFG.PENGURANGAN_RULES) ? CFG.PENGURANGAN_RULES : [];
  const ROW_TIER_CLASSES = TIER_ORDER.map((t) => 'row-tier-' + String(t).toLowerCase());

  document.body.setAttribute('data-parity', parity);

  // Header Terpadu
  const headerUrutNo = document.getElementById('headerUrutNo');
  const headerSchoolName = document.getElementById('headerSchoolName');
  const teamSaveStatus = document.getElementById('teamSaveStatus');
  const draftBadge = document.getElementById('draftBadge');

  const waktuBox = document.getElementById('waktuBox');
  const waktuInput = document.getElementById('waktuInput');
  const saveWaktuBtn = document.getElementById('saveWaktuBtn');

  const roleParityBadge = document.getElementById('roleParityBadge');
  const refreshBtn = document.getElementById('refreshBtn');
  const logoutBtn = document.getElementById('logoutBtn');

  const levelBtns = Array.from(document.querySelectorAll('.level-btn'));
  const prevTeamBtn = document.getElementById('prevTeamBtn');
  const nextTeamBtn = document.getElementById('nextTeamBtn');
  const teamSelect = document.getElementById('teamSelect');

  // Tabs
  const sheetTabs = Array.from(document.querySelectorAll('.sheet-tab'));
  const tabJ1Label = document.getElementById('tabJ1Label');
  const tabJ2Label = document.getElementById('tabJ2Label');
  const tabJ1Count = document.getElementById('tabJ1Count');
  const tabJ2Count = document.getElementById('tabJ2Count');
  const tabMinusCount = document.getElementById('tabMinusCount');
  const tabRekapTotal = document.getElementById('tabRekapTotal');

  // Panels
  const loadingPanel = document.getElementById('loadingPanel');
  const emptyPanel = document.getElementById('emptyPanel');
  const panelJ1 = document.getElementById('panelJ1');
  const panelJ2 = document.getElementById('panelJ2');
  const panelMinus = document.getElementById('panelMinus');
  const panelRekap = document.getElementById('panelRekap');

  // J1 / J2
  const headingJ1 = document.getElementById('headingJ1');
  const subHeadingJ1 = document.getElementById('subHeadingJ1');
  const j1ProgressBadge = document.getElementById('j1ProgressBadge');
  const resetJ1Btn = document.getElementById('resetJ1Btn');
  const matrixJ1Wrap = document.getElementById('matrixJ1Wrap');
  const j1SubtotalText = document.getElementById('j1SubtotalText');

  const headingJ2 = document.getElementById('headingJ2');
  const subHeadingJ2 = document.getElementById('subHeadingJ2');
  const j2ProgressBadge = document.getElementById('j2ProgressBadge');
  const resetJ2Btn = document.getElementById('resetJ2Btn');
  const matrixJ2Wrap = document.getElementById('matrixJ2Wrap');
  const j2SubtotalText = document.getElementById('j2SubtotalText');

  // Pengurangan
  const penaltyListContainer = document.getElementById('penaltyListContainer');
  const penaltyTotalDisplay = document.getElementById('penaltyTotalDisplay');

  // Rekap
  const grandTotalCard = document.getElementById('grandTotalCard');
  const grandTotalValue = document.getElementById('grandTotalValue');
  const grandTotalTeamName = document.getElementById('grandTotalTeamName');
  const grandTotalTimeInfo = document.getElementById('grandTotalTimeInfo');
  const rekapProgressFill = document.getElementById('rekapProgressFill');
  const rekapProgressLabel = document.getElementById('rekapProgressLabel');
  const rekapJ1Badge = document.getElementById('rekapJ1Badge');
  const rekapJ2Badge = document.getElementById('rekapJ2Badge');
  const exportPdfBtn = document.getElementById('exportPdfBtn');
  const pdfSpinner = document.getElementById('pdfSpinner');
  const pdfBtnText = document.getElementById('pdfBtnText');
  const saveAllBtn = document.getElementById('saveAllBtn');
  const saveAllSpinner = document.getElementById('saveAllSpinner');
  const saveAllBtnText = document.getElementById('saveAllBtnText');

  const recapJ1Name = document.getElementById('recapJ1Name');
  const recapJ1Pbb = document.getElementById('recapJ1Pbb');
  const recapJ1Danton = document.getElementById('recapJ1Danton');
  const recapJ1Sum = document.getElementById('recapJ1Sum');
  const recapJ2Name = document.getElementById('recapJ2Name');
  const recapJ2Pbb = document.getElementById('recapJ2Pbb');
  const recapJ2Danton = document.getElementById('recapJ2Danton');
  const recapJ2Sum = document.getElementById('recapJ2Sum');
  const recapTotalPbb = document.getElementById('recapTotalPbb');
  const recapTotalDanton = document.getElementById('recapTotalDanton');
  const recapTotalMinus = document.getElementById('recapTotalMinus');
  const recapGrandTotalRow = document.getElementById('recapGrandTotalRow');

  // State
  let currentLevel = 'SD';
  let currentTab = 'j1';
  let teams = [];
  let teamDetail = null;
  let serverSnapshot = null;
  let isDirty = false;
  let isSaving = false;
  let isSavingWaktu = false;
  let isExportingPdf = false;
  let isLoadingDetail = false;
  let isLocked = false;
  let draftTimer = null;

  let teamsReqSeq = 0;
  let detailReqSeq = 0;

  if (roleParityBadge) {
    roleParityBadge.textContent = auth.session.roleLabel || ('REKAP ' + parity.toUpperCase());
  }

  /* ============================================================
   * HELPERS
   * ============================================================ */
  function pad2(n) {
    const x = Math.max(0, Math.floor(Number(n) || 0));
    return x < 10 ? '0' + x : String(x);
  }

  function hasValue(val) {
    return val !== '' && val !== null && val !== undefined && !isNaN(Number(val));
  }

  function normalizeScore(val) {
    if (!hasValue(val)) return '';
    return String(Number(val));
  }

  function normalizePenalty(val) {
    const raw = String(val == null ? '' : val).trim().toUpperCase();
    if (!raw) return '';
    if (raw === 'DQ' || raw === 'DISKUALIFIKASI') return 'DQ';
    const num = Number(raw);
    if (isNaN(num) || num === 0) return '';
    return String(num > 0 ? -Math.abs(num) : num);
  }

  function formatTimeMMSS(totalDetik) {
    const total = Math.max(0, Math.floor(Number(totalDetik) || 0));
    return Math.floor(total / 60) + ':' + pad2(total % 60);
  }

  function parseWaktuText(rawText) {
    const clean = String(rawText == null ? '' : rawText).trim();
    const match = clean.match(/^(\d{1,2}):([0-5]\d)$/);
    if (!match) {
      return { valid: false, message: 'Format waktu harus M:SS atau MM:SS (contoh: 4:23, detik 00–59).' };
    }
    const menit = parseInt(match[1], 10);
    const detik = parseInt(match[2], 10);
    if (menit > 59) {
      return { valid: false, message: 'Menit harus antara 0 sampai 59.' };
    }
    return {
      valid: true,
      menit: menit,
      detik: detik,
      totalDetik: (menit * 60) + detik
    };
  }

  function captureSnapshot(detail) {
    if (!detail) return null;
    return {
      pbb: (detail.pbb || []).map((x) => ({ no: Number(x.no), j1: normalizeScore(x.j1), j2: normalizeScore(x.j2) })),
      danton: (detail.danton || []).map((x) => ({ no: Number(x.no), j1: normalizeScore(x.j1), j2: normalizeScore(x.j2) })),
      pengurangan: (detail.pengurangan || []).map((x) => ({
        no: Number(x.no),
        poin: normalizePenalty(x.poin),
        isWaktuOtomatis: Boolean(x.isWaktuOtomatis),
        isFormula: Boolean(x.isFormula)
      }))
    };
  }

  function hasTabChanges(juriKey) {
    if (!teamDetail || !serverSnapshot) return false;
    const compareSection = (curArr, snapArr) => {
      const snapMap = {};
      (snapArr || []).forEach((it) => { snapMap[Number(it.no)] = it; });
      return (curArr || []).some((it) => {
        const snap = snapMap[Number(it.no)];
        const snapVal = snap ? snap[juriKey] : '';
        return normalizeScore(it[juriKey]) !== normalizeScore(snapVal);
      });
    };
    return compareSection(teamDetail.pbb, serverSnapshot.pbb) ||
      compareSection(teamDetail.danton, serverSnapshot.danton);
  }

  function hasPenaltyChanges() {
    if (!teamDetail || !serverSnapshot) return false;
    const snapMap = {};
    (serverSnapshot.pengurangan || []).forEach((it) => { snapMap[Number(it.no)] = it; });
    return (teamDetail.pengurangan || []).some((it) => {
      const rule = getRuleMeta(it.no);
      if (it.isWaktuOtomatis || it.isFormula || (rule && rule.type === 'auto_timer')) return false;
      const snap = snapMap[Number(it.no)];
      return normalizePenalty(it.poin) !== normalizePenalty(snap ? snap.poin : '');
    });
  }

  function hasAnyChanges() {
    return hasTabChanges('j1') || hasTabChanges('j2') || hasPenaltyChanges();
  }

  function countSavedFormsFromSnapshot() {
    if (!serverSnapshot) return 0;
    const j1Saved = serverSnapshot.pbb.some((x) => x.j1 !== '') || serverSnapshot.danton.some((x) => x.j1 !== '');
    const j2Saved = serverSnapshot.pbb.some((x) => x.j2 !== '') || serverSnapshot.danton.some((x) => x.j2 !== '');
    return (j1Saved ? 1 : 0) + (j2Saved ? 1 : 0);
  }

  function updateHeaderTeamUI(no, nama) {
    if (headerUrutNo) {
      headerUrutNo.textContent = (no !== null && no !== undefined && no !== '') ? pad2(no) : '--';
    }
    if (headerSchoolName) {
      headerSchoolName.textContent = nama || '-';
    }
  }

  function updateSavedStatusUI() {
    if (!teamSaveStatus) return;
    if (!teamDetail || !serverSnapshot) {
      teamSaveStatus.textContent = '0 / 2 Form Tersimpan';
      teamSaveStatus.style.color = '#fbbf24';
      return;
    }
    const savedForms = countSavedFormsFromSnapshot();
    teamSaveStatus.textContent = savedForms + ' / 2 Form Tersimpan';
    if (savedForms >= 2) {
      teamSaveStatus.style.color = '#86efac';
    } else if (savedForms === 1) {
      teamSaveStatus.style.color = '#fde68a';
    } else {
      teamSaveStatus.style.color = '#fbbf24';
    }
  }

  function updateResetButtonsUI() {
    const busy = isLocked || isSaving || isLoadingDetail || !teamDetail || !serverSnapshot;
    if (resetJ1Btn) resetJ1Btn.disabled = busy || !hasTabChanges('j1');
    if (resetJ2Btn) resetJ2Btn.disabled = busy || !hasTabChanges('j2');
  }

  function applyLockUI() {
    document.querySelectorAll('.score-btn, .penalty-qbtn, .penalty-manual-input, [data-action="save-all"]')
      .forEach((el) => {
        el.disabled = isLocked || isSaving || isLoadingDetail;
      });

    updateResetButtonsUI();

    let lockBar = document.getElementById('lockActionBar');
    if (!lockBar && grandTotalCard && grandTotalCard.parentNode) {
      lockBar = document.createElement('div');
      lockBar.id = 'lockActionBar';
      lockBar.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:10px 0;';
      grandTotalCard.parentNode.insertBefore(lockBar, grandTotalCard);
    }
    if (lockBar) {
      if (!teamDetail) {
        lockBar.innerHTML = '';
      } else if (isLocked) {
        lockBar.innerHTML =
          '<span style="background:#7f1d1d;color:#fecaca;padding:6px 12px;border-radius:8px;font-weight:700;font-size:13px;">🔒 Nilai Terkunci</span>' +
          '<button type="button" id="unlockBtn" style="background:#f59e0b;color:#111827;border:none;padding:6px 12px;border-radius:8px;font-weight:700;cursor:pointer;">🔓 Buka Kunci / Edit</button>' +
          '<button type="button" id="deleteNilaiBtn" style="background:#dc2626;color:#fff;border:none;padding:6px 12px;border-radius:8px;font-weight:700;cursor:pointer;">🗑 Hapus Nilai</button>';
      } else {
        lockBar.innerHTML =
          '<span style="background:#14532d;color:#bbf7d0;padding:6px 12px;border-radius:8px;font-weight:700;font-size:13px;">✏️ Mode Edit Terbuka</span>' +
          '<button type="button" id="deleteNilaiBtn" style="background:#dc2626;color:#fff;border:none;padding:6px 12px;border-radius:8px;font-weight:700;cursor:pointer;">🗑 Hapus Nilai</button>';
      }
    }
  }

  function showMainPanel(mode) {
    loadingPanel.classList.toggle('hidden', mode !== 'loading');
    emptyPanel.classList.toggle('hidden', mode !== 'empty');
    panelJ1.classList.toggle('hidden', mode !== 'ready' || currentTab !== 'j1');
    panelJ2.classList.toggle('hidden', mode !== 'ready' || currentTab !== 'j2');
    panelMinus.classList.toggle('hidden', mode !== 'ready' || currentTab !== 'minus');
    panelRekap.classList.toggle('hidden', mode !== 'ready' || currentTab !== 'rekap');
  }

  function switchTab(tabKey) {
    currentTab = tabKey;
    sheetTabs.forEach((btn) => {
      const active = btn.dataset.tab === tabKey;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    if (teamDetail && !isLoadingDetail) {
      showMainPanel('ready');
    }
  }

  function saveDraftNow() {
    if (!teamDetail) return;
    API.saveDraft(currentLevel, teamDetail.no, {
      pbb: teamDetail.pbb.map((x) => ({ no: x.no, j1: x.j1, j2: x.j2 })),
      danton: teamDetail.danton.map((x) => ({ no: x.no, j1: x.j1, j2: x.j2 })),
      pengurangan: teamDetail.pengurangan.map((x) => ({ no: x.no, poin: x.poin }))
    });
  }

  function markDirty(flag, scheduleDraft = true) {
    isDirty = Boolean(flag);
    if (draftBadge) draftBadge.classList.toggle('hidden', !isDirty);
    clearTimeout(draftTimer);
    if (isDirty && scheduleDraft && teamDetail) {
      draftTimer = setTimeout(saveDraftNow, 300);
    }
    updateResetButtonsUI();
  }

  function syncDirtyState(scheduleDraft = true) {
    if (!teamDetail || !serverSnapshot) {
      markDirty(false, false);
      return;
    }
    const dirty = hasAnyChanges();
    if (!dirty) {
      clearTimeout(draftTimer);
      API.clearDraft(currentLevel, teamDetail.no);
      markDirty(false, false);
    } else {
      markDirty(true, scheduleDraft);
    }
  }

  function setWaktuControlsEnabled(enabled) {
    if (waktuInput) waktuInput.disabled = !enabled;
    if (saveWaktuBtn) saveWaktuBtn.disabled = !enabled;
  }

  function applyWaktuBoxState(totalDetik) {
    if (!waktuBox) return;
    const total = Math.max(0, Number(totalDetik) || 0);
    const isOver = total > MAX_DETIK;
    waktuBox.classList.toggle('is-over', isOver);
    waktuBox.classList.toggle('is-safe', !isOver && total > 0);
    waktuBox.classList.toggle('is-idle', total === 0);
  }

  function updateWaktuHeaderUI() {
    if (!teamDetail || !teamDetail.waktu) {
      setWaktuControlsEnabled(false);
      if (waktuInput) waktuInput.value = '0:00';
      applyWaktuBoxState(0);
      return;
    }
    const total = Number(teamDetail.waktu.totalDetik) || 0;
    if (waktuInput) waktuInput.value = formatTimeMMSS(total);
    applyWaktuBoxState(total);
    setWaktuControlsEnabled(!isLoadingDetail && !isSavingWaktu);
  }

  function getRuleMeta(no) {
    return PENGURANGAN_RULES.find((r) => Number(r.no) === Number(no)) || null;
  }

  function getRubrikItem(section, no) {
    if (!teamDetail || !teamDetail.rubrik) return null;
    const arr = section === 'danton' ? teamDetail.rubrik.danton : teamDetail.rubrik.pbb;
    return (arr || []).find((x) => Number(x.no) === Number(no)) || null;
  }

  function groupScoresByTier(rubrikItem) {
    const groups = { '0': [0], K: [], C: [], B: [], SB: [] };
    if (!rubrikItem || !Array.isArray(rubrikItem.scores)) return groups;
    const tierLabels = (teamDetail && teamDetail.rubrik && Array.isArray(teamDetail.rubrik.tierLabels))
      ? teamDetail.rubrik.tierLabels
      : ['K', 'K', 'C', 'C', 'C', 'B', 'B', 'B', 'SB'];

    rubrikItem.scores.forEach((score, idx) => {
      const lbl = String(tierLabels[idx] || 'B').toUpperCase();
      if (groups[lbl]) groups[lbl].push(Number(score));
      else groups.B.push(Number(score));
    });
    return groups;
  }

  function findTierForScore(groups, currentVal) {
    if (!hasValue(currentVal)) return null;
    const target = Number(currentVal);
    for (let i = 0; i < TIER_ORDER.length; i++) {
      const tierKey = TIER_ORDER[i];
      const scores = groups[tierKey] || [];
      if (scores.some((sc) => Number(sc) === target)) {
        return tierKey;
      }
    }
    return null;
  }

  function computeLocalTotals() {
    if (!teamDetail) {
      return {
        j1Pbb: 0, j1Danton: 0, j2Pbb: 0, j2Danton: 0,
        totalPbb: 0, totalDanton: 0, totalMinus: 0, grandTotal: 0,
        j1Filled: 0, j2Filled: 0, totalItems: 0, minusCount: 0, isDq: false
      };
    }

    let j1Pbb = 0, j2Pbb = 0, j1Dan = 0, j2Dan = 0;
    let j1Filled = 0, j2Filled = 0;

    teamDetail.pbb.forEach((item) => {
      if (hasValue(item.j1)) { j1Pbb += Number(item.j1) || 0; j1Filled++; }
      if (hasValue(item.j2)) { j2Pbb += Number(item.j2) || 0; j2Filled++; }
    });

    teamDetail.danton.forEach((item) => {
      if (hasValue(item.j1)) { j1Dan += Number(item.j1) || 0; j1Filled++; }
      if (hasValue(item.j2)) { j2Dan += Number(item.j2) || 0; j2Filled++; }
    });

    let totalMinus = 0;
    let minusCount = 0;
    let isDq = false;

    teamDetail.pengurangan.forEach((pItem) => {
      const rule = getRuleMeta(pItem.no);
      const isAuto = Boolean(pItem.isWaktuOtomatis || (rule && rule.type === 'auto_timer'));
      const isDqRule = Boolean(pItem.isDiskualifikasi || (rule && rule.type === 'dq'));

      if (isAuto) {
        const totalDetik = Number(teamDetail.waktu && teamDetail.waktu.totalDetik) || 0;
        if (totalDetik > MAX_DETIK) {
          totalMinus += (totalDetik - MAX_DETIK) * PENALTI_PER_DETIK;
          minusCount++;
        }
        return;
      }

      const rawStr = String(pItem.poin == null ? '' : pItem.poin).trim().toUpperCase();
      if (isDqRule) {
        if (rawStr === 'DQ' || rawStr === 'DISKUALIFIKASI') {
          isDq = true;
          minusCount++;
        }
        return;
      }

      const val = Number(pItem.poin);
      if (!isNaN(val) && val !== 0) {
        totalMinus += val > 0 ? -Math.abs(val) : val;
        minusCount++;
      }
    });

    const totalPbb = j1Pbb + j2Pbb;
    const totalDanton = j1Dan + j2Dan;
    const grandTotal = totalPbb + totalDanton + totalMinus;
    const totalItems = teamDetail.pbb.length + teamDetail.danton.length;

    return {
      j1Pbb, j1Danton: j1Dan, j2Pbb, j2Danton: j2Dan,
      totalPbb, totalDanton, totalMinus, grandTotal,
      j1Filled, j2Filled, totalItems, minusCount, isDq
    };
  }

  /* ============================================================
   * LOAD DAFTAR TIM & DETAIL TIM
   * ============================================================ */
  async function loadTeams(level, force = false, keepNo = null) {
    const reqId = ++teamsReqSeq;
    detailReqSeq++;
    isLoadingDetail = false;

    currentLevel = level;
    levelBtns.forEach((btn) => {
      const active = btn.dataset.level === level;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    teamDetail = null;
    serverSnapshot = null;
    isLocked = false;
    markDirty(false, false);
    updateWaktuHeaderUI();
    updateSavedStatusUI();
    updateHeaderTeamUI(null, 'Memuat tim...');
    applyLockUI();

    teamSelect.innerHTML = '<option value="">Memuat daftar tim...</option>';
    teamSelect.disabled = true;
    prevTeamBtn.disabled = true;
    nextTeamBtn.disabled = true;
    showMainPanel('loading');

    try {
      const res = await API.getTeams(level, force);
      if (reqId !== teamsReqSeq) return;

      teams = Array.isArray(res.teams) ? res.teams : [];
      populateTeamSelect(keepNo);

      if (teams.length === 0) {
        updateHeaderTeamUI(null, 'Tidak ada tim');
        updateWaktuHeaderUI();
        updateSavedStatusUI();
        showMainPanel('empty');
        return;
      }

      const targetNo = (keepNo && teams.some((t) => Number(t.no) === Number(keepNo)))
        ? Number(keepNo)
        : Number(teams[0].no);
      teamSelect.value = String(targetNo);
      updateNavButtons();
      await loadTeamDetail(level, targetNo);
    } catch (err) {
      if (reqId !== teamsReqSeq) return;
      teams = [];
      teamDetail = null;
      serverSnapshot = null;
      isLocked = false;
      teamSelect.innerHTML = '<option value="">Gagal memuat tim</option>';
      updateHeaderTeamUI(null, 'Gagal memuat tim');
      updateWaktuHeaderUI();
      updateSavedStatusUI();
      applyLockUI();
      showMainPanel('empty');
      API.toast((err && err.message) || 'Gagal memuat daftar tim.', 'error', 3600);
    }
  }

  function populateTeamSelect(selectedNo) {
    teamSelect.innerHTML = '';
    teams.forEach((t) => {
      const opt = document.createElement('option');
      opt.value = String(t.no);
      const mark = t.sudahNilai ? ' ✓' : '';
      opt.textContent = 'No. Urut ' + pad2(t.no) + ' – ' + t.nama + mark;
      teamSelect.appendChild(opt);
    });
    teamSelect.disabled = teams.length === 0;
    if (selectedNo != null) {
      teamSelect.value = String(selectedNo);
    }
  }

  function updateNavButtons() {
    const idx = teams.findIndex((t) => String(t.no) === String(teamSelect.value));
    prevTeamBtn.disabled = idx <= 0;
    nextTeamBtn.disabled = idx === -1 || idx >= teams.length - 1;
  }

  async function loadTeamDetail(level, no) {
    const reqId = ++detailReqSeq;
    isLoadingDetail = true;
    showMainPanel('loading');
    markDirty(false, false);
    setWaktuControlsEnabled(false);

    const previewTeam = teams.find((t) => Number(t.no) === Number(no));
    if (previewTeam) {
      updateHeaderTeamUI(previewTeam.no, previewTeam.nama);
    }

    try {
      const res = await API.getTeamDetail(level, no);
      if (reqId !== detailReqSeq) return;

      teamDetail = res;
      isLocked = Boolean(res.isLocked);
      serverSnapshot = captureSnapshot(res);

      const draft = API.loadDraft(level, no);
      if (!isLocked && draft && draft.data) {
        const applyMap = (targetArr, srcArr, fields) => {
          const map = {};
          (srcArr || []).forEach((it) => { map[Number(it.no)] = it; });
          targetArr.forEach((it) => {
            const d = map[Number(it.no)];
            if (!d) return;
            fields.forEach((f) => {
              if (Object.prototype.hasOwnProperty.call(d, f)) it[f] = d[f];
            });
          });
        };
        applyMap(teamDetail.pbb, draft.data.pbb, ['j1', 'j2']);
        applyMap(teamDetail.danton, draft.data.danton, ['j1', 'j2']);
        teamDetail.pengurangan.forEach((pItem) => {
          if (pItem.isWaktuOtomatis || pItem.isFormula) return;
          const found = (draft.data.pengurangan || []).find((x) => Number(x.no) === Number(pItem.no));
          if (found) pItem.poin = found.poin;
        });
      }

      isLoadingDetail = false;

      const j1Name = teamDetail.juri1Name || 'Juri 1';
      const j2Name = teamDetail.juri2Name || 'Juri 2';
      tabJ1Label.textContent = 'PBB & Danton • J1';
      tabJ2Label.textContent = 'PBB & Danton • J2';
      headingJ1.textContent = 'PBB & Danton • ' + j1Name;
      headingJ2.textContent = 'PBB & Danton • ' + j2Name;
      subHeadingJ1.textContent = 'No. Urut ' + pad2(teamDetail.no) + ' — ' + teamDetail.nama;
      subHeadingJ2.textContent = 'No. Urut ' + pad2(teamDetail.no) + ' — ' + teamDetail.nama;
      recapJ1Name.textContent = j1Name;
      recapJ2Name.textContent = j2Name;

      updateHeaderTeamUI(teamDetail.no, teamDetail.nama);
      updateSavedStatusUI();
      updateWaktuHeaderUI();
      renderMatrix('j1', matrixJ1Wrap);
      renderMatrix('j2', matrixJ2Wrap);
      renderPenalties();
      syncDirtyState(false);
      updateAllSummaries();
      applyLockUI();
      showMainPanel('ready');
    } catch (err) {
      if (reqId !== detailReqSeq) return;
      isLoadingDetail = false;
      teamDetail = null;
      serverSnapshot = null;
      isLocked = false;
      updateWaktuHeaderUI();
      updateSavedStatusUI();
      applyLockUI();
      showMainPanel('empty');
      API.toast((err && err.message) || 'Gagal memuat lembar penilaian.', 'error', 3600);
    }
  }

  /* ============================================================
   * RENDER MATRIKS J1 & J2
   * ============================================================ */
  function buildMatrixRowsHtml(juriKey, section, items) {
    let html = '';
    items.forEach((item) => {
      const rubrikItem = getRubrikItem(section, item.no);
      const groups = groupScoresByTier(rubrikItem);
      const currentVal = item[juriKey];
      const activeTier = findTierForScore(groups, currentVal);
      const rowTierCls = activeTier ? (' row-tier-' + activeTier.toLowerCase()) : '';

      html += '<tr class="score-row' + rowTierCls + '" data-juri="' + juriKey + '" data-section="' + section + '" data-no="' + item.no + '">';
      html += '<td class="cell-no">' + item.no + '</td>';
      html += '<td class="cell-aba">' + API.esc(item.nama) + '</td>';

      TIER_ORDER.forEach((tierKey) => {
        const tierLower = String(tierKey).toLowerCase();
        const meta = (CFG.TIER_META && CFG.TIER_META[tierKey]) || { className: 'tier-' + tierLower };
        const scores = groups[tierKey] || [];
        html += '<td class="cell-tier cell-tier-' + tierLower + '"><div class="score-btn-group">';
        scores.forEach((sc) => {
          const isActive = hasValue(currentVal) && Number(currentVal) === Number(sc);
          html += '<button type="button" class="score-btn ' + meta.className + (isActive ? ' active' : '') + '" ' +
            'data-juri="' + juriKey + '" ' +
            'data-section="' + section + '" ' +
            'data-no="' + item.no + '" ' +
            'data-tier="' + tierKey + '" ' +
            'data-score="' + sc + '" ' +
            'aria-pressed="' + String(isActive) + '">' + sc + '</button>';
        });
        html += '</div></td>';
      });
      html += '</tr>';
    });
    return html;
  }

  function renderMatrix(juriKey, container) {
    if (!teamDetail || !container) return;
    let html = '<table class="matrix-table"><thead><tr>' +
      '<th>NO</th>' +
      '<th class="col-aba">ABA-ABA / MATERI PENILAIAN</th>' +
      '<th class="th-tier-0">0</th>' +
      '<th class="th-tier-k">K (KURANG)</th>' +
      '<th class="th-tier-c">C (CUKUP)</th>' +
      '<th class="th-tier-b">B (BAIK)</th>' +
      '<th class="th-tier-sb">SB</th>' +
      '</tr></thead><tbody>';

    html += '<tr class="matrix-section-row"><td colspan="7">A. PBB (' + teamDetail.pbb.length + ' Gerakan)</td></tr>';
    html += buildMatrixRowsHtml(juriKey, 'pbb', teamDetail.pbb);

    html += '<tr class="matrix-section-row"><td colspan="7">B. DANTON (' + teamDetail.danton.length + ' Aspek)</td></tr>';
    html += buildMatrixRowsHtml(juriKey, 'danton', teamDetail.danton);

    html += '</tbody></table>';
    container.innerHTML = html;
  }

  function setScoreValue(juriKey, section, no, scoreVal, chosenTier) {
    if (!teamDetail || isLoadingDetail || isLocked) return;
    const arr = section === 'danton' ? teamDetail.danton : teamDetail.pbb;
    const item = arr.find((x) => Number(x.no) === Number(no));
    if (!item) return;

    item[juriKey] = Number(scoreVal);

    const wrap = juriKey === 'j1' ? matrixJ1Wrap : matrixJ2Wrap;
    const row = wrap.querySelector('tr.score-row[data-section="' + section + '"][data-no="' + no + '"]');
    if (row) {
      let activeTier = chosenTier || null;
      row.querySelectorAll('.score-btn').forEach((btn) => {
        const active = Number(btn.dataset.score) === Number(scoreVal);
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
        if (active && btn.dataset.tier) activeTier = btn.dataset.tier;
      });
      ROW_TIER_CLASSES.forEach((cls) => row.classList.remove(cls));
      if (activeTier) {
        row.classList.add('row-tier-' + String(activeTier).toLowerCase());
      }
    }

    syncDirtyState(true);
    updateAllSummaries();
  }

  function handleResetTab(juriKey) {
    if (!teamDetail || !serverSnapshot || isSaving || isLoadingDetail || isLocked) return;
    const key = juriKey === 'j2' ? 'j2' : 'j1';
    const label = key === 'j1' ? 'Juri 1' : 'Juri 2';

    if (!hasTabChanges(key)) {
      API.toast('Tidak ada perubahan sementara pada ' + label + '.', 'warn', 2400);
      return;
    }

    if (!window.confirm('Batalkan semua perubahan sementara pada ' + label + ' dan kembalikan ke nilai tersimpan terakhir?')) {
      return;
    }

    const restoreSection = (curArr, snapArr) => {
      const snapMap = {};
      (snapArr || []).forEach((it) => { snapMap[Number(it.no)] = it; });
      (curArr || []).forEach((it) => {
        const snap = snapMap[Number(it.no)];
        const val = snap ? snap[key] : '';
        it[key] = val === '' ? '' : Number(val);
      });
    };

    restoreSection(teamDetail.pbb, serverSnapshot.pbb);
    restoreSection(teamDetail.danton, serverSnapshot.danton);

    renderMatrix(key, key === 'j1' ? matrixJ1Wrap : matrixJ2Wrap);
    updateAllSummaries();
    applyLockUI();

    if (hasAnyChanges()) {
      markDirty(true, false);
      saveDraftNow();
    } else {
      clearTimeout(draftTimer);
      API.clearDraft(currentLevel, teamDetail.no);
      markDirty(false, false);
    }

    API.toast('Perubahan sementara ' + label + ' dibatalkan.', 'ok', 2400);
  }

  /* ============================================================
   * RENDER PENGURANGAN POIN
   * ============================================================ */
  function renderPenalties() {
    if (!teamDetail || !penaltyListContainer) return;

    const html = teamDetail.pengurangan.map((pItem) => {
      const rule = getRuleMeta(pItem.no) || {
        no: pItem.no,
        nama: pItem.nama,
        aturan: pItem.aturan,
        type: pItem.isWaktuOtomatis ? 'auto_timer' : (pItem.isDiskualifikasi ? 'dq' : 'flat'),
        poin: -10,
        quickCounts: [0, 1]
      };

      const isAuto = Boolean(pItem.isWaktuOtomatis || rule.type === 'auto_timer');
      const isDq = Boolean(pItem.isDiskualifikasi || rule.type === 'dq');

      let controlsHtml = '';
      let pointDisplay = '0';
      let isActive = false;

      if (isAuto) {
        const totalDetik = Number(teamDetail.waktu && teamDetail.waktu.totalDetik) || 0;
        const overDetik = Math.max(0, totalDetik - MAX_DETIK);
        const penalti = overDetik * PENALTI_PER_DETIK;
        isActive = overDetik > 0;
        pointDisplay = isActive ? String(penalti) : '0';
        controlsHtml = '<span class="badge ' + (isActive ? 'badge-danger' : 'badge-ok') + ' tabular">' +
          (isActive ? ('+' + overDetik + ' detik dari timer') : 'Otomatis dari timer') +
          '</span>';
      } else if (isDq) {
        const dqOn = String(pItem.poin || '').toUpperCase() === 'DQ';
        isActive = dqOn;
        pointDisplay = dqOn ? 'DQ' : '0';
        controlsHtml =
          '<button type="button" class="penalty-qbtn ' + (!dqOn ? 'active-zero' : '') + '" data-pno="' + pItem.no + '" data-ptype="dq" data-val="">Normal</button>' +
          '<button type="button" class="penalty-qbtn is-dq-btn ' + (dqOn ? 'active' : '') + '" data-pno="' + pItem.no + '" data-ptype="dq" data-val="DQ">DQ</button>';
      } else {
        const unitPoin = Math.abs(Number(rule.poin) || 10);
        const currentTotal = Number(pItem.poin) || 0;
        const currentCount = currentTotal !== 0 ? Math.round(Math.abs(currentTotal) / unitPoin) : 0;
        isActive = currentTotal !== 0;
        pointDisplay = isActive ? String(-Math.abs(currentTotal)) : '0';

        const quickCounts = Array.isArray(rule.quickCounts) ? rule.quickCounts : (rule.type === 'per_unit' ? [0, 1, 2, 3, 5] : [0, 1]);
        controlsHtml = quickCounts.map((cnt) => {
          const isBtnActive = currentCount === cnt;
          const cls = isBtnActive ? (cnt === 0 ? 'active-zero' : 'active') : '';
          return '<button type="button" class="penalty-qbtn ' + cls + '" ' +
            'data-pno="' + pItem.no + '" data-ptype="count" data-unit="' + unitPoin + '" data-count="' + cnt + '">' + cnt + '</button>';
        }).join('');

        if (rule.type === 'per_unit') {
          controlsHtml += '<input type="number" min="0" max="99" class="penalty-manual-input" ' +
            'data-pno="' + pItem.no + '" data-unit="' + unitPoin + '" value="' + currentCount + '" ' +
            'aria-label="Jumlah ' + API.esc(rule.unit || 'kali') + '">';
        }
      }

      return (
        '<div class="penalty-row ' + (isAuto ? 'is-auto ' : '') + (isActive ? 'is-active' : '') + '" data-pno="' + pItem.no + '">' +
          '<div class="penalty-no">' + pItem.no + '</div>' +
          '<div class="penalty-info">' +
            '<div class="penalty-name">' + API.esc(pItem.nama || rule.nama) + '</div>' +
            '<div class="penalty-rule">' + API.esc(pItem.aturan || rule.aturan) + '</div>' +
          '</div>' +
          '<div class="penalty-controls">' + controlsHtml + '</div>' +
          '<div class="penalty-point">' + API.esc(pointDisplay) + '</div>' +
        '</div>'
      );
    }).join('');

    penaltyListContainer.innerHTML = html;
  }

  /* ============================================================
   * UPDATE SEMUA RINGKASAN & TAB BADGE
   * ============================================================ */
  function updateAllSummaries() {
    const t = computeLocalTotals();

    tabJ1Count.textContent = t.j1Filled + '/' + t.totalItems;
    tabJ1Count.classList.toggle('is-complete', t.totalItems > 0 && t.j1Filled >= t.totalItems);
    j1ProgressBadge.textContent = t.j1Filled + '/' + t.totalItems + ' Terisi';
    j1SubtotalText.textContent = 'Subtotal J1: PBB ' + API.formatAngka(t.j1Pbb) + ' • Danton ' + API.formatAngka(t.j1Danton);

    tabJ2Count.textContent = t.j2Filled + '/' + t.totalItems;
    tabJ2Count.classList.toggle('is-complete', t.totalItems > 0 && t.j2Filled >= t.totalItems);
    j2ProgressBadge.textContent = t.j2Filled + '/' + t.totalItems + ' Terisi';
    j2SubtotalText.textContent = 'Subtotal J2: PBB ' + API.formatAngka(t.j2Pbb) + ' • Danton ' + API.formatAngka(t.j2Danton);

    tabMinusCount.textContent = t.isDq ? 'DQ' : String(t.minusCount);
    tabMinusCount.classList.toggle('is-alert', t.minusCount > 0 || t.isDq);
    penaltyTotalDisplay.textContent = t.isDq ? 'DISKUALIFIKASI' : API.formatAngka(t.totalMinus);
    penaltyTotalDisplay.classList.toggle('has-penalty', t.totalMinus < 0 || t.isDq);

    tabRekapTotal.textContent = t.isDq ? 'DQ' : API.formatAngka(t.grandTotal);
    grandTotalCard.classList.toggle('is-dq', t.isDq);
    grandTotalValue.textContent = t.isDq ? 'DQ' : API.formatAngka(t.grandTotal);
    grandTotalTeamName.textContent = teamDetail ? ('No. Urut ' + pad2(teamDetail.no) + ' — ' + teamDetail.nama) : '-';

    const waktuText = (teamDetail && teamDetail.waktu)
      ? (teamDetail.waktu.display || formatTimeMMSS(teamDetail.waktu.totalDetik))
      : '0:00';
    grandTotalTimeInfo.textContent = 'Waktu: ' + waktuText;

    const totalAllSlots = t.totalItems * 2;
    const filledAllSlots = t.j1Filled + t.j2Filled;
    const pct = totalAllSlots > 0 ? Math.round((filledAllSlots / totalAllSlots) * 100) : 0;
    rekapProgressFill.style.width = pct + '%';
    rekapProgressLabel.textContent = filledAllSlots + '/' + totalAllSlots + ' Item Terisi (' + pct + '%)';
    rekapJ1Badge.textContent = 'J1: ' + t.j1Filled + '/' + t.totalItems;
    rekapJ2Badge.textContent = 'J2: ' + t.j2Filled + '/' + t.totalItems;

    recapJ1Pbb.textContent = API.formatAngka(t.j1Pbb);
    recapJ1Danton.textContent = API.formatAngka(t.j1Danton);
    recapJ1Sum.textContent = API.formatAngka(t.j1Pbb + t.j1Danton);

    recapJ2Pbb.textContent = API.formatAngka(t.j2Pbb);
    recapJ2Danton.textContent = API.formatAngka(t.j2Danton);
    recapJ2Sum.textContent = API.formatAngka(t.j2Pbb + t.j2Danton);

    recapTotalPbb.textContent = API.formatAngka(t.totalPbb);
    recapTotalDanton.textContent = API.formatAngka(t.totalDanton);
    recapTotalMinus.textContent = t.isDq ? 'DQ' : API.formatAngka(t.totalMinus);
    recapGrandTotalRow.textContent = t.isDq ? 'DISKUALIFIKASI' : API.formatAngka(t.grandTotal);

    updateResetButtonsUI();
  }

  /* ============================================================
   * AKSI SIMPAN NILAI, WAKTU & EXPORT PDF
   * ============================================================ */
  async function handleSaveAll() {
    if (!teamDetail || isSaving || isLoadingDetail || isLocked) return;

    const targetLevel = currentLevel;
    const targetNo = teamDetail.no;

    isSaving = true;
    applyLockUI();
    if (saveAllSpinner) saveAllSpinner.classList.remove('hidden');
    if (saveAllBtnText) saveAllBtnText.textContent = 'Menyimpan...';

    try {
      const payload = {
        tingkat: targetLevel,
        no: targetNo,
        mode: 'simpan',
        pbb: teamDetail.pbb.map((x) => ({ no: x.no, j1: x.j1, j2: x.j2 })),
        danton: teamDetail.danton.map((x) => ({ no: x.no, j1: x.j1, j2: x.j2 })),
        pengurangan: teamDetail.pengurangan
          .filter((x) => !x.isFormula && !x.isWaktuOtomatis)
          .map((x) => ({ no: x.no, poin: x.poin }))
      };

      const res = await API.saveNilai(payload);
      API.clearDraft(targetLevel, targetNo);

      if (currentLevel !== targetLevel) {
        API.toast(res.message || 'Nilai berhasil disimpan.', 'ok', 2800);
        return;
      }

      teams = teams.map((tm) => {
        if (Number(tm.no) !== Number(targetNo)) return tm;
        return Object.assign({}, tm, {
          sudahNilai: true,
          totalNilai: (res.totals && res.totals.totalNilai) || tm.totalNilai
        });
      });

      const activeSameTeam = teamDetail && Number(teamDetail.no) === Number(targetNo);
      populateTeamSelect(activeSameTeam ? teamDetail.no : teamSelect.value);
      updateNavButtons();

      if (activeSameTeam) {
        if (res.totals) teamDetail.totals = res.totals;
        if (res.waktu) teamDetail.waktu = res.waktu;
        isLocked = true;
        serverSnapshot = captureSnapshot(teamDetail);
        markDirty(false, false);
        updateSavedStatusUI();
        updateWaktuHeaderUI();
        renderPenalties();
        updateAllSummaries();
        applyLockUI();
      }

      API.toast(res.message || 'Nilai berhasil disimpan & terkunci.', 'ok', 2800);
    } catch (err) {
      API.toast((err && err.message) || 'Gagal menyimpan nilai.', 'error', 3600);
    } finally {
      isSaving = false;
      if (saveAllSpinner) saveAllSpinner.classList.add('hidden');
      if (saveAllBtnText) saveAllBtnText.textContent = 'Simpan Semua Form';
      applyLockUI();
    }
  }

  async function handleSaveWaktu() {
    if (!teamDetail || isSavingWaktu || isLoadingDetail) return;

    const parsed = parseWaktuText(waktuInput ? waktuInput.value : '');
    if (!parsed.valid) {
      API.toast(parsed.message, 'error', 3400);
      if (waktuInput) waktuInput.focus();
      return;
    }

    const targetLevel = currentLevel;
    const targetNo = teamDetail.no;

    isSavingWaktu = true;
    setWaktuControlsEnabled(false);
    if (saveWaktuBtn) saveWaktuBtn.textContent = 'Menyimpan...';

    try {
      const res = await API.saveTimer({
        tingkat: targetLevel,
        no: targetNo,
        menit: parsed.menit,
        detik: parsed.detik
      });

      const formatted = parsed.menit + ':' + pad2(parsed.detik);
      if (teamDetail && currentLevel === targetLevel && Number(teamDetail.no) === Number(targetNo)) {
        if (res.waktu) {
          teamDetail.waktu = res.waktu;
        } else {
          teamDetail.waktu = {
            totalDetik: parsed.totalDetik,
            menit: parsed.menit,
            detik: parsed.detik,
            display: formatted
          };
        }
        if (res.totals) teamDetail.totals = res.totals;
        updateWaktuHeaderUI();
        renderPenalties();
        updateAllSummaries();
        applyLockUI();
      }

      API.toast(res.message || ('Waktu diperbarui: ' + formatted), 'ok', 2600);
    } catch (err) {
      API.toast((err && err.message) || 'Gagal menyimpan waktu.', 'error', 3400);
    } finally {
      isSavingWaktu = false;
      if (saveWaktuBtn) saveWaktuBtn.textContent = 'Simpan Waktu';
      setWaktuControlsEnabled(Boolean(teamDetail && !isLoadingDetail));
    }
  }

  async function handleExportPdf() {
    if (!teamDetail || isExportingPdf || isLoadingDetail) return;
    isExportingPdf = true;
    exportPdfBtn.disabled = true;
    pdfSpinner.classList.remove('hidden');
    pdfBtnText.textContent = 'Membuat PDF...';

    try {
      const res = await API.exportPdf(currentLevel, teamDetail.no, true);
      API.toast('PDF siap: ' + (res.filename || 'REKAP.pdf'), 'ok', 2800);
    } catch (err) {
      API.toast((err && err.message) || 'Gagal mengunduh PDF.', 'error', 3600);
    } finally {
      isExportingPdf = false;
      exportPdfBtn.disabled = false;
      pdfSpinner.classList.add('hidden');
      pdfBtnText.textContent = 'Cetak PDF F4';
    }
  }

  /* ============================================================
   * NAVIGASI KEYBOARD
   * ============================================================ */
  function focusMatrixButton(btn) {
    if (!btn) return;
    document.querySelectorAll('.matrix-table .row-focused').forEach((el) => el.classList.remove('row-focused'));
    document.querySelectorAll('.matrix-table .btn-focused').forEach((el) => el.classList.remove('btn-focused'));
    const row = btn.closest('tr.score-row');
    if (row) row.classList.add('row-focused');
    btn.classList.add('btn-focused');
    btn.focus({ preventScroll: false });
  }

  document.addEventListener('keydown', (e) => {
    if (currentTab !== 'j1' && currentTab !== 'j2') return;
    const active = document.activeElement;
    if (active && (active.tagName === 'INPUT' || active.tagName === 'SELECT' || active.tagName === 'TEXTAREA')) return;

    const wrap = currentTab === 'j1' ? matrixJ1Wrap : matrixJ2Wrap;
    if (!wrap) return;

    const focusedBtn = (active && active.classList && active.classList.contains('score-btn') && wrap.contains(active))
      ? active
      : null;
    if (!focusedBtn) return;

    const row = focusedBtn.closest('tr.score-row');
    if (!row) return;
    const allRows = Array.from(wrap.querySelectorAll('tr.score-row'));
    const rowIdx = allRows.indexOf(row);
    const rowBtns = Array.from(row.querySelectorAll('.score-btn'));
    const colIdx = rowBtns.indexOf(focusedBtn);

    if (e.key === 'ArrowRight' && colIdx < rowBtns.length - 1) {
      e.preventDefault();
      focusMatrixButton(rowBtns[colIdx + 1]);
    } else if (e.key === 'ArrowLeft' && colIdx > 0) {
      e.preventDefault();
      focusMatrixButton(rowBtns[colIdx - 1]);
    } else if (e.key === 'ArrowDown' && rowIdx < allRows.length - 1) {
      e.preventDefault();
      const nextBtns = Array.from(allRows[rowIdx + 1].querySelectorAll('.score-btn'));
      focusMatrixButton(nextBtns[Math.min(colIdx, nextBtns.length - 1)]);
    } else if (e.key === 'ArrowUp' && rowIdx > 0) {
      e.preventDefault();
      const prevBtns = Array.from(allRows[rowIdx - 1].querySelectorAll('.score-btn'));
      focusMatrixButton(prevBtns[Math.min(colIdx, prevBtns.length - 1)]);
    } else if (e.key === 'Enter' && !isLocked) {
      e.preventDefault();
      setScoreValue(focusedBtn.dataset.juri, focusedBtn.dataset.section, focusedBtn.dataset.no, focusedBtn.dataset.score, focusedBtn.dataset.tier);
      if (rowIdx < allRows.length - 1) {
        const nextBtns = Array.from(allRows[rowIdx + 1].querySelectorAll('.score-btn'));
        focusMatrixButton(nextBtns[Math.min(colIdx, nextBtns.length - 1)]);
      }
    } else if (!isLocked) {
      const k = e.key.toUpperCase();
      let targetTier = null;
      if (k === '0') targetTier = '0';
      else if (k === 'K') targetTier = 'K';
      else if (k === 'C') targetTier = 'C';
      else if (k === 'B') targetTier = 'B';
      else if (k === 'S') targetTier = 'SB';

      if (targetTier) {
        e.preventDefault();
        const tierBtn = row.querySelector('.score-btn[data-tier="' + targetTier + '"]');
        if (tierBtn) {
          setScoreValue(tierBtn.dataset.juri, tierBtn.dataset.section, tierBtn.dataset.no, tierBtn.dataset.score, tierBtn.dataset.tier);
          focusMatrixButton(tierBtn);
        }
      }
    }
  });

  /* ============================================================
   * EVENT LISTENERS
   * ============================================================ */
  levelBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextLvl = btn.dataset.level;
      if (nextLvl && nextLvl !== currentLevel) {
        if (isDirty && !window.confirm('Ada perubahan belum disimpan. Pindah tingkat sekarang?')) return;
        loadTeams(nextLvl, false);
      }
    });
  });

  teamSelect.addEventListener('change', () => {
    const no = Number(teamSelect.value);
    if (!no) return;
    if (isDirty && !window.confirm('Ada perubahan belum disimpan. Pindah tim sekarang?')) {
      if (teamDetail) teamSelect.value = String(teamDetail.no);
      return;
    }
    updateNavButtons();
    loadTeamDetail(currentLevel, no);
  });

  prevTeamBtn.addEventListener('click', () => {
    const idx = teams.findIndex((t) => String(t.no) === String(teamSelect.value));
    if (idx > 0) {
      teamSelect.value = String(teams[idx - 1].no);
      teamSelect.dispatchEvent(new Event('change'));
    }
  });

  nextTeamBtn.addEventListener('click', () => {
    const idx = teams.findIndex((t) => String(t.no) === String(teamSelect.value));
    if (idx >= 0 && idx < teams.length - 1) {
      teamSelect.value = String(teams[idx + 1].no);
      teamSelect.dispatchEvent(new Event('change'));
    }
  });

  sheetTabs.forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.addEventListener('click', (e) => {
    const unlockBtn = e.target.closest('#unlockBtn');
    if (unlockBtn && teamDetail && !isLoadingDetail) {
      if (!window.confirm('Buka kunci nilai tim No. ' + pad2(teamDetail.no) + ' agar bisa diedit?')) return;
      unlockBtn.disabled = true;
      API.unlockNilai(currentLevel, teamDetail.no)
        .then((res) => {
          isLocked = false;
          applyLockUI();
          API.toast(res.message || 'Kunci nilai dibuka.', 'ok', 2600);
        })
        .catch((err) => {
          unlockBtn.disabled = false;
          API.toast((err && err.message) || 'Gagal membuka kunci.', 'error', 3400);
        });
      return;
    }

    const deleteBtn = e.target.closest('#deleteNilaiBtn');
    if (deleteBtn && teamDetail && !isLoadingDetail) {
      if (!window.confirm('Yakin HAPUS semua nilai tim No. ' + pad2(teamDetail.no) + ' (' + teamDetail.nama + ')?')) return;
      deleteBtn.disabled = true;
      API.deleteNilaiJuri(currentLevel, teamDetail.no, 'all')
        .then((res) => {
          isLocked = false;
          API.clearDraft(currentLevel, teamDetail.no);
          API.toast(res.message || 'Nilai berhasil dihapus.', 'ok', 2800);
          loadTeamDetail(currentLevel, teamDetail.no);
        })
        .catch((err) => {
          deleteBtn.disabled = false;
          API.toast((err && err.message) || 'Gagal menghapus nilai.', 'error', 3400);
        });
      return;
    }

    const scoreBtn = e.target.closest('.score-btn');
    if (scoreBtn) {
      if (isLocked) return;
      setScoreValue(scoreBtn.dataset.juri, scoreBtn.dataset.section, scoreBtn.dataset.no, scoreBtn.dataset.score, scoreBtn.dataset.tier);
      focusMatrixButton(scoreBtn);
      return;
    }

    const resetBtn = e.target.closest('[data-action="reset-tab"]');
    if (resetBtn) {
      handleResetTab(resetBtn.dataset.juri);
      return;
    }

    const gotoBtn = e.target.closest('[data-goto-tab]');
    if (gotoBtn) {
      switchTab(gotoBtn.dataset.gotoTab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const saveTrigger = e.target.closest('[data-action="save-all"]');
    if (saveTrigger) {
      handleSaveAll();
      return;
    }

    const pqBtn = e.target.closest('.penalty-qbtn');
    if (pqBtn && teamDetail && !isLoadingDetail && !isLocked) {
      const pno = Number(pqBtn.dataset.pno);
      const pItem = teamDetail.pengurangan.find((x) => Number(x.no) === pno);
      if (!pItem) return;

      if (pqBtn.dataset.ptype === 'dq') {
        pItem.poin = pqBtn.dataset.val === 'DQ' ? 'DQ' : '';
      } else {
        const unit = Math.abs(Number(pqBtn.dataset.unit) || 10);
        const count = Math.max(0, parseInt(pqBtn.dataset.count, 10) || 0);
        pItem.poin = count === 0 ? '' : -(count * unit);
      }
      syncDirtyState(true);
      renderPenalties();
      updateAllSummaries();
      applyLockUI();
    }
  });

  penaltyListContainer.addEventListener('input', (e) => {
    if (isLocked) return;
    const inp = e.target.closest('.penalty-manual-input');
    if (!inp || !teamDetail || isLoadingDetail) return;
    const pno = Number(inp.dataset.pno);
    const unit = Math.abs(Number(inp.dataset.unit) || 10);
    const count = Math.max(0, Math.min(99, parseInt(inp.value, 10) || 0));
    const pItem = teamDetail.pengurangan.find((x) => Number(x.no) === pno);
    if (!pItem) return;
    pItem.poin = count === 0 ? '' : -(count * unit);
    syncDirtyState(true);
    updateAllSummaries();
    const row = inp.closest('.penalty-row');
    if (row) {
      row.classList.toggle('is-active', count > 0);
      const ptEl = row.querySelector('.penalty-point');
      if (ptEl) ptEl.textContent = count > 0 ? String(-(count * unit)) : '0';
      row.querySelectorAll('.penalty-qbtn').forEach((b) => {
        const bc = Number(b.dataset.count);
        b.classList.toggle('active', bc === count && count > 0);
        b.classList.toggle('active-zero', bc === 0 && count === 0);
      });
    }
  });

  if (waktuInput) {
    waktuInput.addEventListener('input', () => {
      const parsed = parseWaktuText(waktuInput.value);
      if (parsed.valid) applyWaktuBoxState(parsed.totalDetik);
    });
    waktuInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSaveWaktu();
      }
    });
  }

  if (saveWaktuBtn) saveWaktuBtn.addEventListener('click', handleSaveWaktu);
  if (exportPdfBtn) exportPdfBtn.addEventListener('click', handleExportPdf);
  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      if (isDirty && !window.confirm('Ada perubahan belum disimpan. Muat ulang data dari server?')) return;
      loadTeams(currentLevel, true, teamDetail ? teamDetail.no : null);
    });
  }
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      if (isDirty && !window.confirm('Ada perubahan belum disimpan. Keluar sekarang?')) return;
      API.logout();
    });
  }

  window.addEventListener('beforeunload', (e) => {
    if (isDirty) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  /* ============================================================
   * INISIALISASI
   * ============================================================ */
  loadTeams('SD', false);
})();
