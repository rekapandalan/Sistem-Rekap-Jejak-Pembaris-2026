/**
 * Logika Halaman Rekap — LOBB JEJAK PEMBARIS 2026
 * 4 Tab Spreadsheet: J1 | J2 | Pengurangan Poin | Rekap Nilai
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

  document.body.setAttribute('data-parity', parity);

  // Header & Toolbar
  const roleParityBadge = document.getElementById('roleParityBadge');
  const waktuMenitInput = document.getElementById('waktuMenitInput');
  const waktuDetikInput = document.getElementById('waktuDetikInput');
  const saveWaktuBtn = document.getElementById('saveWaktuBtn');
  const waktuStatusPill = document.getElementById('waktuStatusPill');
  const refreshBtn = document.getElementById('refreshBtn');
  const logoutBtn = document.getElementById('logoutBtn');

  const levelBtns = Array.from(document.querySelectorAll('.level-btn'));
  const prevTeamBtn = document.getElementById('prevTeamBtn');
  const nextTeamBtn = document.getElementById('nextTeamBtn');
  const teamSelect = document.getElementById('teamSelect');
  const teamSaveStatus = document.getElementById('teamSaveStatus');
  const draftBadge = document.getElementById('draftBadge');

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
  const matrixJ1Wrap = document.getElementById('matrixJ1Wrap');
  const j1SubtotalText = document.getElementById('j1SubtotalText');

  const headingJ2 = document.getElementById('headingJ2');
  const subHeadingJ2 = document.getElementById('subHeadingJ2');
  const j2ProgressBadge = document.getElementById('j2ProgressBadge');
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
  let isDirty = false;
  let isSaving = false;
  let isSavingWaktu = false;
  let isExportingPdf = false;
  let draftTimer = null;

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
    if (teamDetail) {
      showMainPanel('ready');
    }
  }

  function markDirty(flag) {
    isDirty = Boolean(flag);
    if (draftBadge) draftBadge.classList.toggle('hidden', !isDirty);
    if (isDirty && teamDetail) {
      clearTimeout(draftTimer);
      draftTimer = setTimeout(() => {
        API.saveDraft(currentLevel, teamDetail.no, {
          pbb: teamDetail.pbb.map((x) => ({ no: x.no, j1: x.j1, j2: x.j2 })),
          danton: teamDetail.danton.map((x) => ({ no: x.no, j1: x.j1, j2: x.j2 })),
          pengurangan: teamDetail.pengurangan.map((x) => ({ no: x.no, poin: x.poin }))
        });
      }, 300);
    }
  }

  function setWaktuControlsEnabled(enabled) {
    waktuMenitInput.disabled = !enabled;
    waktuDetikInput.disabled = !enabled;
    saveWaktuBtn.disabled = !enabled;
  }

  function updateWaktuHeaderUI() {
    if (!teamDetail || !teamDetail.waktu) {
      setWaktuControlsEnabled(false);
      waktuMenitInput.value = '0';
      waktuDetikInput.value = '00';
      waktuStatusPill.textContent = '0:00';
      waktuStatusPill.classList.remove('is-over');
      return;
    }
    const w = teamDetail.waktu;
    const total = Number(w.totalDetik) || 0;
    const mm = Math.floor(total / 60);
    const ss = total % 60;
    waktuMenitInput.value = String(mm);
    waktuDetikInput.value = pad2(ss);

    const isOver = total > MAX_DETIK;
    const penalti = isOver ? (total - MAX_DETIK) * PENALTI_PER_DETIK : 0;
    waktuStatusPill.textContent = isOver
      ? (mm + ':' + pad2(ss) + ' (' + penalti + ')')
      : (total > 0 ? mm + ':' + pad2(ss) : 'Belum');
    waktuStatusPill.classList.toggle('is-over', isOver);
    setWaktuControlsEnabled(true);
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
      if (item.j1 !== '' && item.j1 !== null && item.j1 !== undefined) {
        j1Pbb += Number(item.j1) || 0;
        j1Filled++;
      }
      if (item.j2 !== '' && item.j2 !== null && item.j2 !== undefined) {
        j2Pbb += Number(item.j2) || 0;
        j2Filled++;
      }
    });

    teamDetail.danton.forEach((item) => {
      if (item.j1 !== '' && item.j1 !== null && item.j1 !== undefined) {
        j1Dan += Number(item.j1) || 0;
        j1Filled++;
      }
      if (item.j2 !== '' && item.j2 !== null && item.j2 !== undefined) {
        j2Dan += Number(item.j2) || 0;
        j2Filled++;
      }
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
    currentLevel = level;
    levelBtns.forEach((btn) => {
      const active = btn.dataset.level === level;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    teamSelect.innerHTML = '<option value="">Memuat daftar tim...</option>';
    teamSelect.disabled = true;
    prevTeamBtn.disabled = true;
    nextTeamBtn.disabled = true;
    showMainPanel('loading');

    try {
      const res = await API.getTeams(level, force);
      teams = Array.isArray(res.teams) ? res.teams : [];
      populateTeamSelect(keepNo);

      if (teams.length === 0) {
        teamDetail = null;
        teamSaveStatus.className = 'badge badge-neutral';
        teamSaveStatus.textContent = 'Tidak ada tim';
        updateWaktuHeaderUI();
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
      teamDetail = null;
      teamSelect.innerHTML = '<option value="">Gagal memuat tim</option>';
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
      opt.textContent = '#' + pad2(t.no) + ' — ' + t.nama + mark;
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
    showMainPanel('loading');
    markDirty(false);

    try {
      const res = await API.getTeamDetail(level, no);
      teamDetail = res;

      // Terapkan draft lokal jika ada perubahan belum tersimpan
      const draft = API.loadDraft(level, no);
      if (draft && draft.data) {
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
        markDirty(true);
      }

      const j1Name = teamDetail.juri1Name || 'Juri 1';
      const j2Name = teamDetail.juri2Name || 'Juri 2';
      tabJ1Label.textContent = 'PBB & Danton • J1';
      tabJ2Label.textContent = 'PBB & Danton • J2';
      headingJ1.textContent = 'PBB & Danton • ' + j1Name;
      headingJ2.textContent = 'PBB & Danton • ' + j2Name;
      subHeadingJ1.textContent = '#' + pad2(teamDetail.no) + ' — ' + teamDetail.nama;
      subHeadingJ2.textContent = '#' + pad2(teamDetail.no) + ' — ' + teamDetail.nama;
      recapJ1Name.textContent = j1Name;
      recapJ2Name.textContent = j2Name;

      const sudahAdaNilai = (teamDetail.totals && Number(teamDetail.totals.totalNilai) > 0);
      teamSaveStatus.className = sudahAdaNilai ? 'badge badge-ok' : 'badge badge-neutral';
      teamSaveStatus.textContent = sudahAdaNilai ? 'Tersimpan' : 'Belum disimpan';

      updateWaktuHeaderUI();
      renderMatrix('j1', matrixJ1Wrap);
      renderMatrix('j2', matrixJ2Wrap);
      renderPenalties();
      updateAllSummaries();
      showMainPanel('ready');
    } catch (err) {
      teamDetail = null;
      showMainPanel('empty');
      API.toast((err && err.message) || 'Gagal memuat lembar penilaian.', 'error', 3600);
    }
  }

  /* ============================================================
   * RENDER MATRIKS J1 & J2 (NO | ABA-ABA | 0 | K | C | B | SB)
   * ============================================================ */
  function buildMatrixRowsHtml(juriKey, section, items) {
    let html = '';
    items.forEach((item) => {
      const rubrikItem = getRubrikItem(section, item.no);
      const groups = groupScoresByTier(rubrikItem);
      const currentVal = item[juriKey];

      html += '<tr class="score-row" data-juri="' + juriKey + '" data-section="' + section + '" data-no="' + item.no + '">';
      html += '<td class="cell-no">' + item.no + '</td>';
      html += '<td class="cell-aba">' + API.esc(item.nama) + '</td>';

      TIER_ORDER.forEach((tierKey) => {
        const meta = CFG.TIER_META[tierKey] || { className: 'tier-0' };
        const scores = groups[tierKey] || [];
        html += '<td class="cell-tier"><div class="score-btn-group">';
        scores.forEach((sc) => {
          const isActive = currentVal !== '' && currentVal !== null && currentVal !== undefined && Number(currentVal) === Number(sc);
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
      '<th class="col-aba">ABA-ABA</th>' +
      '<th class="th-tier-0">0</th>' +
      '<th class="th-tier-k">K</th>' +
      '<th class="th-tier-c">C</th>' +
      '<th class="th-tier-b">B</th>' +
      '<th class="th-tier-sb">SB</th>' +
      '</tr></thead><tbody>';

    html += '<tr class="matrix-section-row"><td colspan="7">A. PBB (' + teamDetail.pbb.length + ' Gerakan)</td></tr>';
    html += buildMatrixRowsHtml(juriKey, 'pbb', teamDetail.pbb);

    html += '<tr class="matrix-section-row"><td colspan="7">B. DANTON (' + teamDetail.danton.length + ' Aspek)</td></tr>';
    html += buildMatrixRowsHtml(juriKey, 'danton', teamDetail.danton);

    html += '</tbody></table>';
    container.innerHTML = html;
  }

  function setScoreValue(juriKey, section, no, scoreVal) {
    if (!teamDetail) return;
    const arr = section === 'danton' ? teamDetail.danton : teamDetail.pbb;
    const item = arr.find((x) => Number(x.no) === Number(no));
    if (!item) return;

    item[juriKey] = Number(scoreVal);

    const wrap = juriKey === 'j1' ? matrixJ1Wrap : matrixJ2Wrap;
    const row = wrap.querySelector('tr.score-row[data-section="' + section + '"][data-no="' + no + '"]');
    if (row) {
      row.querySelectorAll('.score-btn').forEach((btn) => {
        const active = Number(btn.dataset.score) === Number(scoreVal);
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    }

    markDirty(true);
    updateAllSummaries();
  }

  /* ============================================================
   * RENDER PENGURANGAN POIN (1 KOLOM PENUH URUT 1-10)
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
    grandTotalTeamName.textContent = teamDetail ? ('#' + pad2(teamDetail.no) + ' — ' + teamDetail.nama) : '-';
    grandTotalTimeInfo.textContent = 'Waktu: ' + ((teamDetail && teamDetail.waktu && teamDetail.waktu.display) || '0:00');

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
  }

  /* ============================================================
   * AKSI SIMPAN NILAI, SIMPAN/REVISI WAKTU & EXPORT PDF F4
   * ============================================================ */
  async function handleSaveAll() {
    if (!teamDetail || isSaving) return;
    isSaving = true;
    const saveBtns = Array.from(document.querySelectorAll('[data-action="save-all"]'));
    saveBtns.forEach((b) => { b.disabled = true; });
    if (saveAllSpinner) saveAllSpinner.classList.remove('hidden');
    if (saveAllBtnText) saveAllBtnText.textContent = 'Menyimpan...';

    try {
      const payload = {
        tingkat: currentLevel,
        no: teamDetail.no,
        mode: 'simpan',
        pbb: teamDetail.pbb.map((x) => ({ no: x.no, j1: x.j1, j2: x.j2 })),
        danton: teamDetail.danton.map((x) => ({ no: x.no, j1: x.j1, j2: x.j2 })),
        pengurangan: teamDetail.pengurangan
          .filter((x) => !x.isFormula && !x.isWaktuOtomatis)
          .map((x) => ({ no: x.no, poin: x.poin }))
      };

      const res = await API.saveNilai(payload);
      API.clearDraft(currentLevel, teamDetail.no);
      markDirty(false);

      if (res.totals) teamDetail.totals = res.totals;
      if (res.waktu) teamDetail.waktu = res.waktu;

      teamSaveStatus.className = 'badge badge-ok';
      teamSaveStatus.textContent = 'Tersimpan';

      teams = teams.map((tm) => {
        if (Number(tm.no) !== Number(teamDetail.no)) return tm;
        return Object.assign({}, tm, {
          sudahNilai: true,
          totalNilai: (res.totals && res.totals.totalNilai) || tm.totalNilai
        });
      });
      populateTeamSelect(teamDetail.no);
      updateWaktuHeaderUI();
      renderPenalties();
      updateAllSummaries();
      API.toast(res.message || 'Nilai berhasil disimpan.', 'ok', 2800);
    } catch (err) {
      API.toast((err && err.message) || 'Gagal menyimpan nilai.', 'error', 3600);
    } finally {
      isSaving = false;
      saveBtns.forEach((b) => { b.disabled = false; });
      if (saveAllSpinner) saveAllSpinner.classList.add('hidden');
      if (saveAllBtnText) saveAllBtnText.textContent = 'Simpan Semua Form';
    }
  }

  async function handleSaveWaktu() {
    if (!teamDetail || isSavingWaktu) return;
    const menit = Math.max(0, Math.min(59, parseInt(waktuMenitInput.value, 10) || 0));
    const detik = Math.max(0, Math.min(59, parseInt(waktuDetikInput.value, 10) || 0));

    isSavingWaktu = true;
    saveWaktuBtn.disabled = true;
    saveWaktuBtn.textContent = '...';

    try {
      const res = await API.saveTimer({
        tingkat: currentLevel,
        no: teamDetail.no,
        menit: menit,
        detik: detik
      });
      if (res.waktu) teamDetail.waktu = res.waktu;
      if (res.totals) teamDetail.totals = res.totals;

      updateWaktuHeaderUI();
      renderPenalties();
      updateAllSummaries();
      API.toast(res.message || ('Waktu diperbarui: ' + menit + ':' + pad2(detik)), 'ok', 2600);
    } catch (err) {
      API.toast((err && err.message) || 'Gagal menyimpan waktu.', 'error', 3400);
    } finally {
      isSavingWaktu = false;
      saveWaktuBtn.disabled = false;
      saveWaktuBtn.textContent = 'Simpan';
    }
  }

  async function handleExportPdf() {
    if (!teamDetail || isExportingPdf) return;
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
   * NAVIGASI KEYBOARD (← ↑ ↓ →, 0, K/C/B/S, Enter)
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
    } else if (e.key === 'Enter') {
      e.preventDefault();
      setScoreValue(focusedBtn.dataset.juri, focusedBtn.dataset.section, focusedBtn.dataset.no, focusedBtn.dataset.score);
      if (rowIdx < allRows.length - 1) {
        const nextBtns = Array.from(allRows[rowIdx + 1].querySelectorAll('.score-btn'));
        focusMatrixButton(nextBtns[Math.min(colIdx, nextBtns.length - 1)]);
      }
    } else {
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
          setScoreValue(tierBtn.dataset.juri, tierBtn.dataset.section, tierBtn.dataset.no, tierBtn.dataset.score);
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
    const scoreBtn = e.target.closest('.score-btn');
    if (scoreBtn) {
      setScoreValue(scoreBtn.dataset.juri, scoreBtn.dataset.section, scoreBtn.dataset.no, scoreBtn.dataset.score);
      focusMatrixButton(scoreBtn);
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
    if (pqBtn && teamDetail) {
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
      markDirty(true);
      renderPenalties();
      updateAllSummaries();
    }
  });

  penaltyListContainer.addEventListener('input', (e) => {
    const inp = e.target.closest('.penalty-manual-input');
    if (!inp || !teamDetail) return;
    const pno = Number(inp.dataset.pno);
    const unit = Math.abs(Number(inp.dataset.unit) || 10);
    const count = Math.max(0, Math.min(99, parseInt(inp.value, 10) || 0));
    const pItem = teamDetail.pengurangan.find((x) => Number(x.no) === pno);
    if (!pItem) return;
    pItem.poin = count === 0 ? '' : -(count * unit);
    markDirty(true);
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
