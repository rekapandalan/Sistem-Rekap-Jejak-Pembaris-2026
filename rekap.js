/**
 * rekap.js — Logika Input Nilai Rekap Ganjil & Genap
 *            (Tombol Warna 0/K/C/B/SB, Navigasi Keyboard 2D + Enter,
 *             10 Pengurangan Poin, Kunci/Ubah Nilai & Cetak PDF F4/A4)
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

    // Wajib login sebagai Rekap Ganjil atau Rekap Genap
    const session = API.requireSession(['rekap_ganjil', 'rekap_genap']);
    if (!session) return;

    const PARITY = session.parity === 'genap' ? 'genap' : 'ganjil';
    const THEME = PARITY === 'genap' ? 'theme-genap' : 'theme-ganjil';
    const MAX_SECONDS = Number((CFG.TIMER && CFG.TIMER.maxSeconds) || 360);
    const PENALTY_PER_SEC = Number((CFG.TIMER && CFG.TIMER.overtimePenaltyPerSec) || 5);
    const PENALTY_SIGN = Number((CFG.TIMER && CFG.TIMER.penaltySign) || -1);
    const DEDUCTIONS_CFG = Array.isArray(CFG.DEDUCTIONS) ? CFG.DEDUCTIONS : [];

    const els = {
      dynamicPageStyle: document.getElementById('dynamicPageStyle'),
      eventLogo: document.getElementById('eventLogo'),
      eventLogoFallback: document.getElementById('eventLogoFallback'),
      eventName: document.getElementById('eventName'),
      roleSubtitle: document.getElementById('roleSubtitle'),
      parityBadge: document.getElementById('parityBadge'),
      levelTabs: document.getElementById('levelTabs'),
      teamSelect: document.getElementById('teamSelect'),
      btnPrevTeam: document.getElementById('btnPrevTeam'),
      btnNextTeam: document.getElementById('btnNextTeam'),
      paperSelect: document.getElementById('paperSelect'),
      btnPrintPdf: document.getElementById('btnPrintPdf'),
      btnRefresh: document.getElementById('btnRefresh'),
      btnLogout: document.getElementById('btnLogout'),
      appFooter: document.getElementById('appFooter'),
      pageAlert: document.getElementById('pageAlert'),

      activeTeamNo: document.getElementById('activeTeamNo'),
      activeTeamName: document.getElementById('activeTeamName'),
      activeLevelBadge: document.getElementById('activeLevelBadge'),
      recordStatusBadge: document.getElementById('recordStatusBadge'),
      dirtyBadge: document.getElementById('dirtyBadge'),
      dqBadge: document.getElementById('dqBadge'),
      btnFillZero: document.getElementById('btnFillZero'),
      btnUnlockEdit: document.getElementById('btnUnlockEdit'),
      btnUnlockBanner: document.getElementById('btnUnlockBanner'),
      btnSaveScores: document.getElementById('btnSaveScores'),
      lockBanner: document.getElementById('lockBanner'),

      metricPbb: document.getElementById('metricPbb'),
      metricPbbMax: document.getElementById('metricPbbMax'),
      metricDanton: document.getElementById('metricDanton'),
      metricDantonMax: document.getElementById('metricDantonMax'),
      metricDed: document.getElementById('metricDed'),
      metricDedSub: document.getElementById('metricDedSub'),
      metricTimer: document.getElementById('metricTimer'),
      metricTimerStatus: document.getElementById('metricTimerStatus'),
      btnEditTimer: document.getElementById('btnEditTimer'),
      metricGrandBox: document.getElementById('metricGrandBox'),
      metricGrand: document.getElementById('metricGrand'),
      metricSheetRef: document.getElementById('metricSheetRef'),

      fillProgressText: document.getElementById('fillProgressText'),
      fillBarInner: document.getElementById('fillBarInner'),
      fillPercentText: document.getElementById('fillPercentText'),

      contentLoading: document.getElementById('contentLoading'),
      rekapMainGrid: document.getElementById('rekapMainGrid'),
      pbbCardTitle: document.getElementById('pbbCardTitle'),
      pbbProgressBadge: document.getElementById('pbbProgressBadge'),
      pbbHeadJ1: document.getElementById('pbbHeadJ1'),
      pbbHeadJ2: document.getElementById('pbbHeadJ2'),
      pbbTbody: document.getElementById('pbbTbody'),
      pbbSumJ1: document.getElementById('pbbSumJ1'),
      pbbSumJ2: document.getElementById('pbbSumJ2'),
      pbbSumAll: document.getElementById('pbbSumAll'),

      dantonProgressBadge: document.getElementById('dantonProgressBadge'),
      dantonHeadJ1: document.getElementById('dantonHeadJ1'),
      dantonHeadJ2: document.getElementById('dantonHeadJ2'),
      dantonTbody: document.getElementById('dantonTbody'),
      dantonSumJ1: document.getElementById('dantonSumJ1'),
      dantonSumJ2: document.getElementById('dantonSumJ2'),
      dantonSumAll: document.getElementById('dantonSumAll'),

      dedTotalBadge: document.getElementById('dedTotalBadge'),
      dedList: document.getElementById('dedList'),

      chipsTitle: document.getElementById('chipsTitle'),
      chipsCountBadge: document.getElementById('chipsCountBadge'),
      teamChipsLoading: document.getElementById('teamChipsLoading'),
      teamChipsGrid: document.getElementById('teamChipsGrid'),

      scoreDock: document.getElementById('scoreDock'),
      dockTarget: document.getElementById('dockTarget'),
      flowDirection: document.getElementById('flowDirection'),
      autoAdvanceChk: document.getElementById('autoAdvanceChk'),
      btnClearActiveCell: document.getElementById('btnClearActiveCell'),
      dockGroups: document.getElementById('dockGroups'),

      printSheet: document.getElementById('printSheet'),

      confirmModal: document.getElementById('confirmModal'),
      confirmTitle: document.getElementById('confirmTitle'),
      confirmMessage: document.getElementById('confirmMessage'),
      confirmCloseX: document.getElementById('confirmCloseX'),
      confirmCancelBtn: document.getElementById('confirmCancelBtn'),
      confirmOkBtn: document.getElementById('confirmOkBtn'),

      timerModal: document.getElementById('timerModal'),
      timerModalCloseX: document.getElementById('timerModalCloseX'),
      timerModalErr: document.getElementById('timerModalErr'),
      tmMin: document.getElementById('tmMin'),
      tmSec: document.getElementById('tmSec'),
      tmPreview: document.getElementById('tmPreview'),
      tmCancelBtn: document.getElementById('tmCancelBtn'),
      tmSaveBtn: document.getElementById('tmSaveBtn')
    };

    const state = {
      level: 'SD',
      teams: [],
      activeNo: null,
      activeTeam: null,
      isLoadingList: false,
      isLoadingTeam: false,
      isSaving: false,

      hasSavedScores: false,
      isLocked: false,
      isDirty: false,
      savedSheetTotals: null,

      // Data tim aktif
      timer: { seconds: 0, formatted: '0:00', display: '0:00', status: '', overtimePenalty: 0 },
      pbb: { j1: [], j2: [] },
      danton: { j1: [], j2: [] },
      deductions: [], // { no, value, isFormula, customRaw }

      // Kursor navigasi keyboard 2D
      activeCell: { section: 'pbb', index: 0, judge: 0 }, // judge: 0 (j1) | 1 (j2)
      lastCycleCat: null,
      flowDirection: 'down',
      autoAdvance: true,
      paper: (CFG.PDF && CFG.PDF.defaultPaper) || 'F4'
    };

    const teamCache = {};
    const savedKnownMap = {}; // Catatan lokal tim yang sudah pernah terdeteksi tersimpan: "SD_1": true
    let modalResolve = null;

    /* =========================================================
     * HELPER KONFIGURASI & UTILITAS
     * ========================================================= */

    function getLvCfg() {
      return CFG.LEVELS[state.level] || CFG.LEVELS.SD;
    }

    function getRubricItem(section, index) {
      const lv = getLvCfg();
      const arr = section === 'danton' ? lv.danton : lv.pbb;
      return arr[index] || null;
    }

    function getScoreValue(section, index, judge) {
      const bucket = section === 'danton' ? state.danton : state.pbb;
      const arr = judge === 1 ? bucket.j2 : bucket.j1;
      const v = arr[index];
      return (v === '' || v === null || typeof v === 'undefined') ? '' : Number(v);
    }

    function setScoreValue(section, index, judge, val) {
      const bucket = section === 'danton' ? state.danton : state.pbb;
      const arr = judge === 1 ? bucket.j2 : bucket.j1;
      if (val === '' || val === null || typeof val === 'undefined') {
        arr[index] = '';
      } else {
        const num = Number(val);
        arr[index] = Number.isNaN(num) ? '' : num;
      }
    }

    function sumNumericArray(arr) {
      let total = 0;
      for (let i = 0; i < arr.length; i++) {
        const v = arr[i];
        if (v === '' || v === null || typeof v === 'undefined') continue;
        const n = Number(v);
        if (!Number.isNaN(n)) total += n;
      }
      return total;
    }

    function countFilledArray(arr) {
      let c = 0;
      for (let i = 0; i < arr.length; i++) {
        if (arr[i] !== '' && arr[i] !== null && typeof arr[i] !== 'undefined') c++;
      }
      return c;
    }

    function getGradeCode(value, rubricItem) {
      if (value === '' || value === null || typeof value === 'undefined') return '';
      const g = CFG.getScoreGrade(value, rubricItem);
      return g && g.code ? g.code : '';
    }

    function makeCellKey(section, index, judge) {
      return section + '_' + index + '_' + judge;
    }

    function getUnifiedRowIndex(section, index) {
      const pbbLen = getLvCfg().pbb.length;
      return section === 'danton' ? pbbLen + index : index;
    }

    function fromUnifiedRowIndex(rowIdx) {
      const pbbLen = getLvCfg().pbb.length;
      if (rowIdx < pbbLen) return { section: 'pbb', index: rowIdx };
      return { section: 'danton', index: rowIdx - pbbLen };
    }

    function getTotalRows() {
      const lv = getLvCfg();
      return lv.pbb.length + lv.danton.length;
    }

    function isDQActive() {
      const dq = state.deductions.find(function (d) { return d.no === 10; });
      return dq && String(dq.value || '').toUpperCase().indexOf('DISKUALIFIKASI') >= 0;
    }

    function computeAllTotals() {
      const pbbJ1 = sumNumericArray(state.pbb.j1);
      const pbbJ2 = sumNumericArray(state.pbb.j2);
      const dantonJ1 = sumNumericArray(state.danton.j1);
      const dantonJ2 = sumNumericArray(state.danton.j2);

      let dedSum = 0;
      let dedActiveCount = 0;
      for (let i = 0; i < state.deductions.length; i++) {
        const d = state.deductions[i];
        if (!d) continue;
        if (d.value === '' || d.value === null || typeof d.value === 'undefined') continue;
        if (typeof d.value === 'string' && d.value.toUpperCase().indexOf('DISKUALIFIKASI') >= 0) {
          dedActiveCount++;
          continue;
        }
        const n = Number(d.value);
        if (!Number.isNaN(n)) {
          dedSum += n;
          if (n !== 0) dedActiveCount++;
        }
      }

      const pbbAll = pbbJ1 + pbbJ2;
      const dantonAll = dantonJ1 + dantonJ2;
      const grandTotal = pbbAll + dantonAll + dedSum;

      return {
        pbbJ1: pbbJ1,
        pbbJ2: pbbJ2,
        pbbAll: pbbAll,
        dantonJ1: dantonJ1,
        dantonJ2: dantonJ2,
        dantonAll: dantonAll,
        dedSum: dedSum,
        dedActiveCount: dedActiveCount,
        dq: isDQActive(),
        grandTotal: grandTotal
      };
    }

    function showPageAlert(msg, kind) {
      if (!msg) {
        els.pageAlert.classList.add('hidden');
        els.pageAlert.textContent = '';
        return;
      }
      els.pageAlert.className = 'alert alert-' + (kind || 'error');
      els.pageAlert.textContent = msg;
      els.pageAlert.classList.remove('hidden');
    }

    /* =========================================================
     * INISIALISASI TEMA, BRANDING & PREFERENSI
     * ========================================================= */

    function initPage() {
      document.body.classList.remove('theme-ganjil', 'theme-genap', 'theme-timer');
      document.body.classList.add(THEME);

      if (CFG.EVENT) {
        els.eventName.textContent = CFG.EVENT.name || 'LOBB JEJAK PEMBARIS';
        els.appFooter.textContent = CFG.EVENT.footerText || '';
        document.title = (PARITY === 'genap' ? 'Rekap Genap' : 'Rekap Ganjil') + ' — ' + (CFG.EVENT.name || 'LOBB JEJAK PEMBARIS');
      }
      UI.applyBrandLogo(els.eventLogo, els.eventLogoFallback);

      els.roleSubtitle.textContent = session.roleLabel || (PARITY === 'genap' ? 'Rekap Genap' : 'Rekap Ganjil');
      els.parityBadge.textContent = PARITY === 'genap' ? 'GENAP' : 'GANJIL';
      els.chipsTitle.textContent = 'Daftar Nomor Tampil (' + (PARITY === 'genap' ? 'Genap' : 'Ganjil') + ')';

      // Pulihkan preferensi operator
      try {
        const lastLv = localStorage.getItem('rekap_jp_rekap_level');
        if (lastLv && CFG.LEVELS && CFG.LEVELS[lastLv]) state.level = lastLv;

        const lastFlow = localStorage.getItem('rekap_jp_flow');
        if (lastFlow === 'right' || lastFlow === 'down') state.flowDirection = lastFlow;

        const lastAuto = localStorage.getItem('rekap_jp_auto_advance');
        if (lastAuto === '0') state.autoAdvance = false;

        const lastPaper = localStorage.getItem('rekap_jp_paper');
        if (lastPaper && CFG.PDF && CFG.PDF.papers && CFG.PDF.papers[lastPaper]) {
          state.paper = lastPaper;
        }
      } catch (_) {}

      els.flowDirection.value = state.flowDirection;
      els.autoAdvanceChk.checked = state.autoAdvance;
      els.paperSelect.value = state.paper;
      applyPaperPageSize(state.paper);
      syncLevelTabsUI();
    }

    function applyPaperPageSize(paperKey) {
      const papers = (CFG.PDF && CFG.PDF.papers) || {};
      const cfg = papers[paperKey] || papers.F4 || { widthMm: 215, heightMm: 330 };
      const margin = paperKey === 'A4' ? '6mm 8mm' : '8mm 10mm';
      els.dynamicPageStyle.textContent =
        '@page { size: ' + cfg.widthMm + 'mm ' + cfg.heightMm + 'mm; margin: ' + margin + '; }';
    }

    function syncLevelTabsUI() {
      els.levelTabs.querySelectorAll('.level-tab').forEach(function (tab) {
        const active = tab.dataset.level === state.level;
        tab.classList.toggle('active', active);
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
      });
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
     * RENDER TABEL PBB & DANTON
     * ========================================================= */

    function buildScoreCellHtml(section, index, judge, rubricItem, val) {
      const isEmpty = (val === '' || val === null || typeof val === 'undefined');
      const grade = CFG.getScoreGrade(val, rubricItem);
      const isActive = (
        state.activeCell.section === section &&
        state.activeCell.index === index &&
        state.activeCell.judge === judge
      );

      const cls = ['score-cell-btn', 'tabular'];
      if (isEmpty) cls.push('cell-empty');
      if (isActive && !state.isLocked) cls.push('cell-active');

      const styleStr = isEmpty
        ? ''
        : 'background:' + grade.bg + ';color:' + grade.text + ';border-color:' + grade.border + ';';
      const inner = isEmpty
        ? '—'
        : '<span>' + UI.escapeHtml(val) + '</span>' +
          (grade.code ? '<span class="cell-grade-tag">' + UI.escapeHtml(grade.code) + '</span>' : '');

      const disabledAttr = (state.isLocked || state.isSaving) ? ' disabled' : '';
      return (
        '<button type="button" class="' + cls.join(' ') + '"' +
        ' data-cell-key="' + makeCellKey(section, index, judge) + '"' +
        ' data-section="' + section + '"' +
        ' data-index="' + index + '"' +
        ' data-judge="' + judge + '"' +
        ' style="' + styleStr + '"' + disabledAttr + '>' +
          inner +
        '</button>'
      );
    }

    function renderScoreTables() {
      const lv = getLvCfg();
      const j1 = lv.judges[0] || { label: 'JURI 1', name: '' };
      const j2 = lv.judges[1] || { label: 'JURI 2', name: '' };

      els.pbbCardTitle.textContent = 'A. PENILAIAN PBB (' + lv.pbb.length + ' Gerakan)';
      els.pbbHeadJ1.innerHTML = UI.escapeHtml(j1.label) + '<span class="judge-head-sub">' + UI.escapeHtml(j1.name) + '</span>';
      els.pbbHeadJ2.innerHTML = UI.escapeHtml(j2.label) + '<span class="judge-head-sub">' + UI.escapeHtml(j2.name) + '</span>';
      els.dantonHeadJ1.innerHTML = UI.escapeHtml(j1.label) + '<span class="judge-head-sub">' + UI.escapeHtml(j1.name) + '</span>';
      els.dantonHeadJ2.innerHTML = UI.escapeHtml(j2.label) + '<span class="judge-head-sub">' + UI.escapeHtml(j2.name) + '</span>';

      // Render baris PBB
      els.pbbTbody.innerHTML = lv.pbb.map(function (item, idx) {
        const v1 = getScoreValue('pbb', idx, 0);
        const v2 = getScoreValue('pbb', idx, 1);
        const rowSub = (v1 === '' ? 0 : v1) + (v2 === '' ? 0 : v2);
        const rowActive = !state.isLocked && state.activeCell.section === 'pbb' && state.activeCell.index === idx;
        return (
          '<tr data-row-key="pbb_' + idx + '"' + (rowActive ? ' class="row-active"' : '') + '>' +
            '<td class="col-no tabular">' + item.no + '</td>' +
            '<td class="col-item-name">' + UI.escapeHtml(item.name) + '</td>' +
            '<td class="col-judge">' + buildScoreCellHtml('pbb', idx, 0, item, v1) + '</td>' +
            '<td class="col-judge">' + buildScoreCellHtml('pbb', idx, 1, item, v2) + '</td>' +
            '<td class="col-subtotal tabular" id="sub_pbb_' + idx + '">' + rowSub + '</td>' +
          '</tr>'
        );
      }).join('');

      // Render baris Danton
      els.dantonTbody.innerHTML = lv.danton.map(function (item, idx) {
        const v1 = getScoreValue('danton', idx, 0);
        const v2 = getScoreValue('danton', idx, 1);
        const rowSub = (v1 === '' ? 0 : v1) + (v2 === '' ? 0 : v2);
        const rowActive = !state.isLocked && state.activeCell.section === 'danton' && state.activeCell.index === idx;
        return (
          '<tr data-row-key="danton_' + idx + '"' + (rowActive ? ' class="row-active"' : '') + '>' +
            '<td class="col-no tabular">' + item.no + '</td>' +
            '<td class="col-item-name">' + UI.escapeHtml(item.name) + '</td>' +
            '<td class="col-judge">' + buildScoreCellHtml('danton', idx, 0, item, v1) + '</td>' +
            '<td class="col-judge">' + buildScoreCellHtml('danton', idx, 1, item, v2) + '</td>' +
            '<td class="col-subtotal tabular" id="sub_danton_' + idx + '">' + rowSub + '</td>' +
          '</tr>'
        );
      }).join('');

      // Event klik sel
      els.rekapMainGrid.querySelectorAll('.score-cell-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (state.isLocked || state.isSaving) return;
          selectActiveCell(btn.dataset.section, Number(btn.dataset.index), Number(btn.dataset.judge), false);
        });
      });

      refreshTotalsAndProgress();
      renderDock();
    }

    function updateSingleCellUI(section, index, judge) {
      const rubricItem = getRubricItem(section, index);
      const val = getScoreValue(section, index, judge);
      const isEmpty = (val === '' || val === null || typeof val === 'undefined');
      const grade = CFG.getScoreGrade(val, rubricItem);

      const btn = els.rekapMainGrid.querySelector('[data-cell-key="' + makeCellKey(section, index, judge) + '"]');
      if (btn) {
        btn.classList.toggle('cell-empty', isEmpty);
        if (isEmpty) {
          btn.style.background = '';
          btn.style.color = '';
          btn.style.borderColor = '';
          btn.innerHTML = '—';
        } else {
          btn.style.background = grade.bg;
          btn.style.color = grade.text;
          btn.style.borderColor = grade.border;
          btn.innerHTML =
            '<span>' + UI.escapeHtml(val) + '</span>' +
            (grade.code ? '<span class="cell-grade-tag">' + UI.escapeHtml(grade.code) + '</span>' : '');
        }
      }

      // Update subtotal baris
      const v1 = getScoreValue(section, index, 0);
      const v2 = getScoreValue(section, index, 1);
      const subEl = document.getElementById('sub_' + section + '_' + index);
      if (subEl) subEl.textContent = String((v1 === '' ? 0 : v1) + (v2 === '' ? 0 : v2));
    }

    function selectActiveCell(section, index, judge, shouldScroll) {
      const lv = getLvCfg();
      const maxIdx = (section === 'danton' ? lv.danton.length : lv.pbb.length) - 1;
      const clampedIdx = Math.max(0, Math.min(maxIdx, index));
      const clampedJudge = judge === 1 ? 1 : 0;

      // Bersihkan highlight lama
      els.rekapMainGrid.querySelectorAll('.score-cell-btn.cell-active').forEach(function (el) {
        el.classList.remove('cell-active');
      });
      els.rekapMainGrid.querySelectorAll('tr.row-active').forEach(function (el) {
        el.classList.remove('row-active');
      });

      state.activeCell = { section: section, index: clampedIdx, judge: clampedJudge };
      state.lastCycleCat = null;

      if (!state.isLocked) {
        const nextBtn = els.rekapMainGrid.querySelector('[data-cell-key="' + makeCellKey(section, clampedIdx, clampedJudge) + '"]');
        if (nextBtn) {
          nextBtn.classList.add('cell-active');
          if (shouldScroll) {
            nextBtn.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          }
        }
        const nextRow = els.rekapMainGrid.querySelector('tr[data-row-key="' + section + '_' + clampedIdx + '"]');
        if (nextRow) nextRow.classList.add('row-active');
      }

      renderDock();
    }

    function getNextCellCoords(stepDelta) {
      const lv = getLvCfg();
      const totalRows = getTotalRows();
      const curRow = getUnifiedRowIndex(state.activeCell.section, state.activeCell.index);
      const curJudge = state.activeCell.judge;
      const step = stepDelta >= 0 ? 1 : -1;

      if (state.flowDirection === 'right') {
        let linear = curRow * 2 + curJudge + step;
        const maxLinear = totalRows * 2 - 1;
        if (linear < 0) linear = 0;
        if (linear > maxLinear) linear = maxLinear;
        const r = Math.floor(linear / 2);
        const j = linear % 2;
        const mapped = fromUnifiedRowIndex(r);
        return { section: mapped.section, index: mapped.index, judge: j };
      } else {
        // Bawah per juri (Juri 1 sampai habis, lalu Juri 2)
        let linear = curJudge * totalRows + curRow + step;
        const maxLinear = totalRows * 2 - 1;
        if (linear < 0) linear = 0;
        if (linear > maxLinear) linear = maxLinear;
        const j = Math.floor(linear / totalRows);
        const r = linear % totalRows;
        const mapped = fromUnifiedRowIndex(r);
        return { section: mapped.section, index: mapped.index, judge: j };
      }
    }

    function advanceCell(stepDelta) {
      const next = getNextCellCoords(stepDelta);
      selectActiveCell(next.section, next.index, next.judge, true);
    }

    /* =========================================================
     * RENDER STICKY DOCK (0, K, C, B, SB)
     * ========================================================= */

    function renderDock() {
      const hasTeam = state.activeNo !== null && !state.isLoadingTeam;
      if (!hasTeam) {
        els.dockTarget.innerHTML = '<span>Pilih nomor tampil terlebih dahulu.</span>';
        els.dockGroups.innerHTML = '';
        els.btnClearActiveCell.disabled = true;
        return;
      }

      const { section, index, judge } = state.activeCell;
      const lv = getLvCfg();
      const item = getRubricItem(section, index);
      const jInfo = lv.judges[judge] || { label: 'JURI ' + (judge + 1), name: '' };

      if (!item) {
        els.dockGroups.innerHTML = '';
        els.btnClearActiveCell.disabled = true;
        return;
      }

      const curVal = getScoreValue(section, index, judge);
      const curGrade = CFG.getScoreGrade(curVal, item);
      const disabled = state.isLocked || state.isSaving;

      els.dockTarget.innerHTML =
        '<span class="badge badge-parity">' + (section === 'danton' ? 'DANTON' : 'PBB') + ' #' + item.no + '</span>' +
        '<span>' + UI.escapeHtml(item.name) + '</span>' +
        '<span class="badge badge-neutral">' + UI.escapeHtml(jInfo.label + (jInfo.name ? ' · ' + jInfo.name : '')) + '</span>' +
        (state.isLocked ? '<span class="badge badge-success">Terkunci (Klik Ubah Nilai)</span>' : '');

      els.btnClearActiveCell.disabled = disabled || curVal === '';

      const vals = item.values; // Panjang 9: K(0,1), C(2,3,4), B(5,6,7), SB(8)
      const groups = [
        { code: '0', label: '0', cls: 'grp-zero', btnCls: 'opt-zero', slots: [{ val: 0, key: '0' }] },
        { code: 'K', label: 'K', cls: 'grp-K', btnCls: 'opt-K', slots: [{ val: vals[0], key: '1' }, { val: vals[1], key: '2' }] },
        { code: 'C', label: 'C', cls: 'grp-C', btnCls: 'opt-C', slots: [{ val: vals[2], key: '3' }, { val: vals[3], key: '4' }, { val: vals[4], key: '5' }] },
        { code: 'B', label: 'B', cls: 'grp-B', btnCls: 'opt-B', slots: [{ val: vals[5], key: '6' }, { val: vals[6], key: '7' }, { val: vals[7], key: '8' }] },
        { code: 'SB', label: 'SB', cls: 'grp-SB', btnCls: 'opt-SB', slots: [{ val: vals[8], key: '9' }] }
      ];

      els.dockGroups.innerHTML = groups.map(function (g) {
        const isGroupActive = curVal !== '' && curGrade.code === g.code;
        const buttonsHtml = g.slots.map(function (s) {
          const isOptActive = curVal !== '' && Number(curVal) === Number(s.val);
          return (
            '<button type="button" class="opt-btn ' + g.btnCls + (isOptActive ? ' opt-active' : '') + '"' +
            ' data-score-val="' + s.val + '"' + (disabled ? ' disabled' : '') + '>' +
              '<span>' + s.val + '</span>' +
              '<span class="opt-key">[' + s.key + ']</span>' +
            '</button>'
          );
        }).join('');

        return (
          '<div class="grade-group ' + g.cls + (isGroupActive ? ' group-active' : '') + '">' +
            '<span class="grp-label">' + g.label + '</span>' +
            buttonsHtml +
          '</div>'
        );
      }).join('');

      els.dockGroups.querySelectorAll('.opt-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (state.isLocked || state.isSaving) return;
          const val = Number(btn.dataset.scoreVal);
          applyValueToActiveCell(val, state.autoAdvance);
        });
      });
    }

    function applyValueToActiveCell(value, shouldAdvance) {
      if (state.isLocked || state.isSaving || state.activeNo === null) return;
      const { section, index, judge } = state.activeCell;
      const prev = getScoreValue(section, index, judge);
      setScoreValue(section, index, judge, value);

      if (prev !== value) {
        state.isDirty = true;
      }

      updateSingleCellUI(section, index, judge);
      refreshTotalsAndProgress();
      renderHeaderStatus();

      if (shouldAdvance) {
        advanceCell(1);
      } else {
        renderDock();
      }
    }

    function cycleCategoryOnActiveCell(catCode) {
      if (state.isLocked || state.isSaving || state.activeNo === null) return;
      const item = getRubricItem(state.activeCell.section, state.activeCell.index);
      if (!item || !Array.isArray(item.values)) return;

      const map = {
        K: [0, 1],
        C: [2, 3, 4],
        B: [5, 6, 7],
        SB: [8]
      };
      const indices = map[catCode];
      if (!indices) return;

      const curVal = getScoreValue(state.activeCell.section, state.activeCell.index, state.activeCell.judge);
      const curIdxInRubric = curVal === '' ? -1 : item.values.indexOf(Number(curVal));
      const posInCat = indices.indexOf(curIdxInRubric);

      let nextIdx;
      if (posInCat >= 0) {
        nextIdx = indices[(posInCat + 1) % indices.length];
      } else {
        nextIdx = indices[0];
      }

      state.lastCycleCat = catCode;
      applyValueToActiveCell(item.values[nextIdx], false);
    }

    /* =========================================================
     * RENDER 10 PENGURANGAN POIN
     * ========================================================= */

    function renderDeductions() {
      const disabled = state.isLocked || state.isSaving;

      els.dedList.innerHTML = DEDUCTIONS_CFG.map(function (cfg, idx) {
        const entry = state.deductions[idx] || { no: cfg.no, value: '', isFormula: false, customRaw: false };
        const val = entry.value;
        const isEmpty = (val === '' || val === null || typeof val === 'undefined');
        const isDQ = typeof val === 'string' && val.toUpperCase().indexOf('DISKUALIFIKASI') >= 0;
        const numVal = isEmpty || isDQ ? 0 : Number(val);
        const triggered = isDQ || (!isEmpty && !Number.isNaN(numVal) && numVal !== 0);

        let controlHtml = '';
        let metaExtra = '';

        if (entry.isFormula) {
          metaExtra = '<span class="badge badge-info" style="font-size:9.5px; padding:1px 6px;">Rumus Sheet (Otomatis)</span>';
          controlHtml = '<span class="ded-amount tabular">' + UI.escapeHtml(isEmpty ? '0' : val) + '</span>';
        } else if (cfg.unit === 'dq') {
          controlHtml =
            '<label class="ded-check-label dq-label' + (isDQ ? ' checked' : '') + '">' +
              '<input type="checkbox" class="ded-dq-chk" data-idx="' + idx + '"' + (isDQ ? ' checked' : '') + (disabled ? ' disabled' : '') + ' />' +
              '<span>' + (isDQ ? 'DIDISKUALIFIKASI' : 'Tandai DQ') + '</span>' +
            '</label>';
        } else if (cfg.unit === 'flat') {
          const checked = triggered;
          controlHtml =
            '<label class="ded-check-label' + (checked ? ' checked' : '') + '">' +
              '<input type="checkbox" class="ded-flat-chk" data-idx="' + idx + '"' + (checked ? ' checked' : '') + (disabled ? ' disabled' : '') + ' />' +
              '<span>' + (checked ? 'Ya' : 'Tidak') + '</span>' +
            '</label>' +
            '<span class="ded-amount tabular">' + (checked ? numVal : 0) + '</span>';
        } else if (cfg.autoTimer) {
          const ovSec = Math.max(0, (state.timer.seconds || 0) - MAX_SECONDS);
          const autoCalc = ovSec > 0 ? PENALTY_SIGN * ovSec * PENALTY_PER_SEC : 0;
          metaExtra =
            '<span class="badge ' + (ovSec > 0 ? 'badge-danger' : 'badge-success') + '" style="font-size:9.5px; padding:1px 6px;">' +
              (ovSec > 0 ? UI.escapeHtml(CFG.formatOvertimeLabel(ovSec)) : 'Tepat Waktu') +
            '</span>' +
            '<button type="button" class="timer-inline-btn ded-sync-timer" data-idx="' + idx + '"' + (disabled ? ' disabled' : '') + '>' +
              'Pakai hitung timer (' + autoCalc + ')' +
            '</button>';
          controlHtml =
            '<input type="number" step="1" class="form-input manual-ded-input tabular ded-raw-input" data-idx="' + idx + '"' +
            ' value="' + UI.escapeHtml(isEmpty ? '' : val) + '" placeholder="0"' + (disabled ? ' disabled' : '') + ' />';
        } else if (entry.customRaw) {
          metaExtra = '<span class="badge badge-warning" style="font-size:9.5px; padding:1px 6px;">Nilai manual sheet</span>';
          controlHtml =
            '<input type="number" step="1" class="form-input manual-ded-input tabular ded-raw-input" data-idx="' + idx + '"' +
            ' value="' + UI.escapeHtml(isEmpty ? '' : val) + '" placeholder="0"' + (disabled ? ' disabled' : '') + ' />';
        } else {
          // unit: menit / orang
          const qty = (!isEmpty && cfg.penalty !== 0 && !Number.isNaN(numVal))
            ? Math.round(Math.abs(numVal / cfg.penalty))
            : 0;
          controlHtml =
            '<div class="qty-stepper">' +
              '<button type="button" class="qty-btn ded-qty-minus" data-idx="' + idx + '"' + ((disabled || qty <= 0) ? ' disabled' : '') + '>&minus;</button>' +
              '<input type="number" min="0" step="1" inputmode="numeric" class="qty-input tabular ded-qty-input" data-idx="' + idx + '"' +
              ' value="' + qty + '"' + (disabled ? ' disabled' : '') + ' aria-label="Jumlah ' + UI.escapeHtml(cfg.unit) + '" />' +
              '<button type="button" class="qty-btn ded-qty-plus" data-idx="' + idx + '"' + (disabled ? ' disabled' : '') + '>+</button>' +
            '</div>' +
            '<span class="ded-amount tabular">' + (numVal || 0) + '</span>';
        }

        return (
          '<div class="ded-row' + (triggered ? ' ded-triggered' : '') + '">' +
            '<div class="ded-no tabular">' + cfg.no + '</div>' +
            '<div class="ded-info">' +
              '<div class="ded-name">' + UI.escapeHtml(cfg.name) + '</div>' +
              '<div class="ded-meta"><span>' + UI.escapeHtml(cfg.label) + '</span>' + metaExtra + '</div>' +
            '</div>' +
            '<div class="ded-control">' + controlHtml + '</div>' +
          '</div>'
        );
      }).join('');

      // Bind event pengurangan poin
      els.dedList.querySelectorAll('.ded-flat-chk').forEach(function (chk) {
        chk.addEventListener('change', function () {
          const i = Number(chk.dataset.idx);
          const cfg = DEDUCTIONS_CFG[i];
          state.deductions[i].value = chk.checked ? cfg.penalty : '';
          state.isDirty = true;
          renderDeductions();
          refreshTotalsAndProgress();
          renderHeaderStatus();
        });
      });

      els.dedList.querySelectorAll('.ded-dq-chk').forEach(function (chk) {
        chk.addEventListener('change', async function () {
          const i = Number(chk.dataset.idx);
          if (chk.checked) {
            const ok = await askConfirm(
              'Tandai Diskualifikasi?',
              'Tim #' + state.activeNo + ' akan ditandai DISKUALIFIKASI pada pengurangan poin #10.',
              'Ya, Tandai DQ',
              'btn-danger'
            );
            if (!ok) {
              chk.checked = false;
              return;
            }
            state.deductions[i].value = 'DISKUALIFIKASI';
          } else {
            state.deductions[i].value = '';
          }
          state.isDirty = true;
          renderDeductions();
          refreshTotalsAndProgress();
          renderHeaderStatus();
        });
      });

      function updateQty(idx, nextQty) {
        const cfg = DEDUCTIONS_CFG[idx];
        const q = Math.max(0, Math.floor(Number(nextQty) || 0));
        state.deductions[idx].value = q === 0 ? '' : (q * cfg.penalty);
        state.deductions[idx].customRaw = false;
        state.isDirty = true;
        renderDeductions();
        refreshTotalsAndProgress();
        renderHeaderStatus();
      }

      els.dedList.querySelectorAll('.ded-qty-minus').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const idx = Number(btn.dataset.idx);
          const cfg = DEDUCTIONS_CFG[idx];
          const cur = Number(state.deductions[idx].value || 0);
          const qty = cfg.penalty ? Math.round(Math.abs(cur / cfg.penalty)) : 0;
          updateQty(idx, qty - 1);
        });
      });

      els.dedList.querySelectorAll('.ded-qty-plus').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const idx = Number(btn.dataset.idx);
          const cfg = DEDUCTIONS_CFG[idx];
          const cur = Number(state.deductions[idx].value || 0);
          const qty = cfg.penalty ? Math.round(Math.abs(cur / cfg.penalty)) : 0;
          updateQty(idx, qty + 1);
        });
      });

      els.dedList.querySelectorAll('.ded-qty-input').forEach(function (inp) {
        inp.addEventListener('change', function () {
          updateQty(Number(inp.dataset.idx), inp.value);
        });
      });

      els.dedList.querySelectorAll('.ded-raw-input').forEach(function (inp) {
        inp.addEventListener('change', function () {
          const idx = Number(inp.dataset.idx);
          const raw = String(inp.value || '').trim();
          state.deductions[idx].value = raw === '' ? '' : Number(raw);
          state.isDirty = true;
          renderDeductions();
          refreshTotalsAndProgress();
          renderHeaderStatus();
        });
      });

      els.dedList.querySelectorAll('.ded-sync-timer').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const idx = Number(btn.dataset.idx);
          const ovSec = Math.max(0, (state.timer.seconds || 0) - MAX_SECONDS);
          const autoCalc = ovSec > 0 ? PENALTY_SIGN * ovSec * PENALTY_PER_SEC : 0;
          state.deductions[idx].value = autoCalc === 0 ? '' : autoCalc;
          state.isDirty = true;
          renderDeductions();
          refreshTotalsAndProgress();
          renderHeaderStatus();
        });
      });
    }

    /* =========================================================
     * REFRESH TOTAL, PROGRESS & STATUS HEADER
     * ========================================================= */

    function refreshTotalsAndProgress() {
      const lv = getLvCfg();
      const t = computeAllTotals();
      const maxPbb = (lv.maxPbbPerJudge || 0) * lv.judges.length;
      const maxDanton = (lv.maxDantonPerJudge || 0) * lv.judges.length;

      els.pbbSumJ1.textContent = String(t.pbbJ1);
      els.pbbSumJ2.textContent = String(t.pbbJ2);
      els.pbbSumAll.textContent = String(t.pbbAll);

      els.dantonSumJ1.textContent = String(t.dantonJ1);
      els.dantonSumJ2.textContent = String(t.dantonJ2);
      els.dantonSumAll.textContent = String(t.dantonAll);

      els.metricPbb.textContent = String(t.pbbAll);
      els.metricPbbMax.textContent = 'Maks ' + maxPbb;
      els.metricDanton.textContent = String(t.dantonAll);
      els.metricDantonMax.textContent = 'Maks ' + maxDanton;

      els.metricDed.textContent = String(t.dedSum);
      els.metricDedSub.textContent = t.dedActiveCount + ' pelanggaran';
      els.dedTotalBadge.textContent = t.dq ? 'DISKUALIFIKASI' : String(t.dedSum);

      // Timer display
      els.metricTimer.textContent = state.timer.formatted || '0:00';
      const ovSec = Math.max(0, (state.timer.seconds || 0) - MAX_SECONDS);
      if (state.timer.seconds > 0) {
        els.metricTimerStatus.textContent = ovSec > 0 ? ('✖ +' + ovSec + ' dtk') : '✔ Aman';
        els.metricTimerStatus.style.color = ovSec > 0 ? '#b91c1c' : '#15803d';
      } else {
        els.metricTimerStatus.textContent = 'Belum tercatat';
        els.metricTimerStatus.style.color = '';
      }

      // Grand Total / DQ
      els.dqBadge.classList.toggle('hidden', !t.dq);
      if (t.dq) {
        els.metricGrandBox.classList.remove('metric-grand');
        els.metricGrandBox.classList.add('metric-dq');
        els.metricGrand.textContent = 'DISKUALIFIKASI';
      } else {
        els.metricGrandBox.classList.add('metric-grand');
        els.metricGrandBox.classList.remove('metric-dq');
        els.metricGrand.textContent = String(t.grandTotal);
      }

      if (state.savedSheetTotals && !state.isDirty) {
        els.metricSheetRef.textContent = 'Sheet: ' + state.savedSheetTotals.grandTotal;
      } else if (state.isDirty) {
        els.metricSheetRef.textContent = 'Perlu disimpan';
      } else {
        els.metricSheetRef.textContent = 'Belum tersimpan';
      }

      // Kelengkapan sel
      const pbbFilled = countFilledArray(state.pbb.j1) + countFilledArray(state.pbb.j2);
      const pbbTotalCells = lv.pbb.length * 2;
      const dantonFilled = countFilledArray(state.danton.j1) + countFilledArray(state.danton.j2);
      const dantonTotalCells = lv.danton.length * 2;
      const filledAll = pbbFilled + dantonFilled;
      const totalCells = pbbTotalCells + dantonTotalCells;
      const pct = totalCells > 0 ? Math.round((filledAll / totalCells) * 100) : 0;

      els.pbbProgressBadge.textContent = pbbFilled + ' / ' + pbbTotalCells + ' terisi';
      els.dantonProgressBadge.textContent = dantonFilled + ' / ' + dantonTotalCells + ' terisi';
      els.fillProgressText.textContent = 'Kelengkapan: ' + filledAll + ' / ' + totalCells + ' sel';
      els.fillPercentText.textContent = pct + '%';
      els.fillBarInner.style.width = pct + '%';
      els.fillBarInner.classList.toggle('complete', pct === 100);
    }

    function renderHeaderStatus() {
      const lv = getLvCfg();
      els.activeLevelBadge.textContent = lv.label;

      const hasTeam = state.activeNo !== null && !state.isLoadingTeam;
      els.btnPrintPdf.disabled = !hasTeam;
      els.btnFillZero.disabled = !hasTeam || state.isLocked || state.isSaving;
      els.btnEditTimer.disabled = !hasTeam || state.isLocked || state.isSaving;

      els.lockBanner.classList.toggle('hidden', !(hasTeam && state.isLocked));
      els.btnUnlockEdit.classList.toggle('hidden', !(hasTeam && state.isLocked));
      els.dirtyBadge.classList.toggle('hidden', !state.isDirty || state.isLocked);

      if (!state.activeTeam) {
        els.activeTeamNo.textContent = '--';
        els.activeTeamName.textContent = state.isLoadingTeam ? 'Memuat tim...' : 'Pilih nomor tampil';
        els.recordStatusBadge.className = 'badge badge-neutral';
        els.recordStatusBadge.textContent = state.isLoadingTeam ? 'Memuat...' : 'Kosong';
      } else {
        els.activeTeamNo.textContent = String(state.activeTeam.no);
        els.activeTeamName.textContent = state.activeTeam.name || ('TIM #' + state.activeTeam.no);
        if (state.isLocked && state.hasSavedScores) {
          els.recordStatusBadge.className = 'badge badge-success';
          els.recordStatusBadge.textContent = 'Tersimpan & Terkunci';
        } else if (state.hasSavedScores) {
          els.recordStatusBadge.className = 'badge badge-warning';
          els.recordStatusBadge.textContent = 'Mode Ubah Nilai';
        } else {
          els.recordStatusBadge.className = 'badge badge-neutral';
          els.recordStatusBadge.textContent = 'Belum Disimpan';
        }
      }

      if (state.isSaving) {
        els.btnSaveScores.disabled = true;
        els.btnSaveScores.innerHTML = '<span class="spinner" aria-hidden="true"></span> Menyimpan...';
      } else if (!hasTeam) {
        els.btnSaveScores.disabled = true;
        els.btnSaveScores.textContent = 'Simpan Nilai';
      } else if (state.isLocked) {
        els.btnSaveScores.disabled = true;
        els.btnSaveScores.textContent = 'Tersimpan';
      } else {
        els.btnSaveScores.disabled = false;
        els.btnSaveScores.textContent = state.hasSavedScores ? 'Simpan Perubahan' : 'Simpan Nilai';
      }

      const idx = state.teams.findIndex(function (t) { return t.no === state.activeNo; });
      els.btnPrevTeam.disabled = !hasTeam || idx <= 0;
      els.btnNextTeam.disabled = !hasTeam || idx === -1 || idx >= state.teams.length - 1;
    }

    function renderTeamSelectAndChips() {
      const total = state.teams.length;
      els.chipsCountBadge.textContent = total + ' tim';

      if (total === 0) {
        els.teamSelect.innerHTML = '<option value="">Tidak ada tim ' + PARITY + '</option>';
      } else {
        els.teamSelect.innerHTML = state.teams.map(function (t) {
          const key = state.level + '_' + t.no;
          const mark = savedKnownMap[key] ? ' ✓' : '';
          const sel = t.no === state.activeNo ? ' selected' : '';
          return '<option value="' + t.no + '"' + sel + '>#' + t.no + ' — ' + UI.escapeHtml(t.name) + mark + '</option>';
        }).join('');
      }

      els.teamChipsLoading.classList.add('hidden');
      els.teamChipsGrid.classList.remove('hidden');
      els.teamChipsGrid.innerHTML = state.teams.map(function (t) {
        const key = state.level + '_' + t.no;
        const isKnownSaved = Boolean(savedKnownMap[key]);
        const cls = ['team-chip'];
        if (t.no === state.activeNo) cls.push('active');
        if (isKnownSaved) cls.push('saved-known');

        const badgeText = isKnownSaved ? 'Tersimpan' : (t.timer && t.timer !== '0:00' ? '⏱ ' + t.timer : '—');
        return (
          '<button type="button" class="' + cls.join(' ') + '" data-no="' + t.no + '">' +
            '<div class="team-chip-top">' +
              '<span class="team-chip-no tabular">#' + t.no + '</span>' +
              '<span class="team-chip-badge tabular">' + UI.escapeHtml(badgeText) + '</span>' +
            '</div>' +
            '<span class="team-chip-name">' + UI.escapeHtml(t.name) + '</span>' +
          '</button>'
        );
      }).join('');

      els.teamChipsGrid.querySelectorAll('.team-chip').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const no = Number(btn.dataset.no);
          if (no && no !== state.activeNo) attemptSwitchTeam(no);
        });
      });
    }

    /* =========================================================
     * LOAD LIST, DETAIL TIM, SIMPAN & UNLOCK
     * ========================================================= */

    async function guardLeaveCurrentTeam() {
      if (state.isDirty && !state.isLocked && state.activeNo !== null) {
        return await askConfirm(
          'Perubahan Belum Disimpan',
          'Nilai untuk tim #' + state.activeNo + ' belum disimpan ke spreadsheet. Yakin pindah dan membuang perubahan?',
          'Ya, Pindah',
          'btn-warning'
        );
      }
      return true;
    }

    async function loadTeamList(level, forceRefresh, preferredNo) {
      state.level = level;
      try { localStorage.setItem('rekap_jp_rekap_level', level); } catch (_) {}
      syncLevelTabsUI();
      showPageAlert('');

      if (!forceRefresh && Array.isArray(teamCache[level])) {
        state.teams = teamCache[level];
        renderTeamSelectAndChips();
        const target = resolveInitialTeamNo(preferredNo);
        if (target !== null) await loadTeamDetail(target);
        return;
      }

      state.isLoadingList = true;
      els.teamChipsLoading.classList.remove('hidden');
      els.teamChipsGrid.classList.add('hidden');
      els.teamSelect.innerHTML = '<option value="">Memuat daftar tim...</option>';

      try {
        const res = await API.getTeams(level, PARITY);
        const list = (res && res.data && Array.isArray(res.data.teams)) ? res.data.teams : [];
        teamCache[level] = list;
        state.teams = list;
        renderTeamSelectAndChips();

        const target = resolveInitialTeamNo(preferredNo);
        if (target !== null) {
          await loadTeamDetail(target);
        } else {
          state.activeNo = null;
          state.activeTeam = null;
          els.contentLoading.classList.add('hidden');
          els.rekapMainGrid.classList.add('hidden');
          renderHeaderStatus();
        }
      } catch (err) {
        els.teamChipsLoading.classList.add('hidden');
        els.contentLoading.classList.add('hidden');
        showPageAlert(err.message || 'Gagal memuat daftar tim dari spreadsheet.', 'error');
        renderHeaderStatus();
      } finally {
        state.isLoadingList = false;
      }
    }

    function resolveInitialTeamNo(preferredNo) {
      if (state.teams.length === 0) return null;
      if (preferredNo && state.teams.some(function (t) { return t.no === Number(preferredNo); })) {
        return Number(preferredNo);
      }
      return state.teams[0].no;
    }

    function normalizeArrayLen(arr, len) {
      const out = [];
      for (let i = 0; i < len; i++) {
        const v = (Array.isArray(arr) && i < arr.length) ? arr[i] : '';
        out.push((v === '' || v === null || typeof v === 'undefined') ? '' : Number(v));
      }
      return out;
    }

    function normalizeDeductionsFromServer(serverArr) {
      return DEDUCTIONS_CFG.map(function (cfg, idx) {
        const match = Array.isArray(serverArr)
          ? serverArr.find(function (x) { return Number(x.no) === cfg.no; })
          : null;
        if (!match) {
          return { no: cfg.no, value: '', isFormula: false, customRaw: false };
        }
        const raw = match.value;
        const isFormula = Boolean(match.isFormula);
        let customRaw = false;

        if (!isFormula && (cfg.unit === 'menit' || cfg.unit === 'orang')) {
          if (raw !== '' && raw !== null && typeof raw !== 'undefined') {
            const num = Number(raw);
            if (!Number.isNaN(num) && num !== 0 && cfg.penalty !== 0) {
              // Bila nilai bukan kelipatan tarif negatif standar, tampilkan input manual apa adanya
              const isExactNegMultiple = (num < 0) && (Math.abs(num) % Math.abs(cfg.penalty) === 0);
              if (!isExactNegMultiple) customRaw = true;
            }
          }
        }
        return {
          no: cfg.no,
          value: (raw === null || typeof raw === 'undefined') ? '' : raw,
          isFormula: isFormula,
          customRaw: customRaw
        };
      });
    }

    async function loadTeamDetail(no) {
      showPageAlert('');
      state.isLoadingTeam = true;
      state.activeNo = Number(no);
      state.isDirty = false;
      state.activeCell = { section: 'pbb', index: 0, judge: 0 };

      const fromList = state.teams.find(function (t) { return t.no === Number(no); }) || { no: Number(no), name: 'TIM #' + no };
      state.activeTeam = fromList;

      els.contentLoading.classList.remove('hidden');
      els.rekapMainGrid.classList.add('hidden');
      renderHeaderStatus();
      renderTeamSelectAndChips();

      try {
        const res = await API.getTeamData(state.level, no);
        const d = res.data;
        const lv = getLvCfg();

        state.activeTeam = { no: Number(d.no), name: d.name || fromList.name, parity: d.parity };
        state.timer = d.timer || { seconds: 0, formatted: '0:00', display: '0:00', status: '', overtimePenalty: 0 };
        state.pbb = {
          j1: normalizeArrayLen(d.pbb && d.pbb.j1, lv.pbb.length),
          j2: normalizeArrayLen(d.pbb && d.pbb.j2, lv.pbb.length)
        };
        state.danton = {
          j1: normalizeArrayLen(d.danton && d.danton.j1, lv.danton.length),
          j2: normalizeArrayLen(d.danton && d.danton.j2, lv.danton.length)
        };
        state.deductions = normalizeDeductionsFromServer(d.deductions);
        state.hasSavedScores = Boolean(d.hasSavedScores);
        state.isLocked = Boolean(d.hasSavedScores);
        state.savedSheetTotals = d.totals || null;
        state.isDirty = false;

        if (state.hasSavedScores) {
          savedKnownMap[state.level + '_' + d.no] = true;
        }

        const idx = state.teams.findIndex(function (t) { return t.no === Number(d.no); });
        if (idx >= 0) {
          state.teams[idx].name = state.activeTeam.name;
          state.teams[idx].timer = state.timer.formatted || '0:00';
        }

        els.contentLoading.classList.add('hidden');
        els.rekapMainGrid.classList.remove('hidden');
        renderScoreTables();
        renderDeductions();
        refreshTotalsAndProgress();
      } catch (err) {
        els.contentLoading.classList.add('hidden');
        showPageAlert(err.message || 'Gagal mengambil data tim #' + no + '.', 'error');
      } finally {
        state.isLoadingTeam = false;
        renderHeaderStatus();
        renderTeamSelectAndChips();
        renderDock();
      }
    }

    async function attemptSwitchTeam(no) {
      if (Number(no) === state.activeNo) return;
      const ok = await guardLeaveCurrentTeam();
      if (!ok) {
        if (state.activeNo !== null) els.teamSelect.value = String(state.activeNo);
        return;
      }
      await loadTeamDetail(Number(no));
    }

    async function attemptSwitchLevel(level) {
      if (level === state.level) return;
      const ok = await guardLeaveCurrentTeam();
      if (!ok) return;
      await loadTeamList(level, false, null);
    }

    async function unlockForEdit() {
      if (!state.isLocked || state.activeNo === null || state.isSaving) return;
      const ok = await askConfirm(
        'Ubah Nilai Tim #' + state.activeNo + '?',
        'Nilai tim ini sudah tersimpan di spreadsheet. Buka kunci untuk melakukan koreksi?',
        'Ya, Buka Kunci',
        'btn-warning'
      );
      if (!ok) return;
      state.isLocked = false;
      renderHeaderStatus();
      renderScoreTables();
      renderDeductions();
      UI.showToast('Kunci dibuka. Silakan koreksi nilai lalu klik Simpan Perubahan.', 'info');
    }

    async function fillEmptyWithZero() {
      if (state.isLocked || state.isSaving || state.activeNo === null) return;
      const lv = getLvCfg();
      let emptyCount = 0;

      for (let i = 0; i < lv.pbb.length; i++) {
        if (state.pbb.j1[i] === '') emptyCount++;
        if (state.pbb.j2[i] === '') emptyCount++;
      }
      for (let i = 0; i < lv.danton.length; i++) {
        if (state.danton.j1[i] === '') emptyCount++;
        if (state.danton.j2[i] === '') emptyCount++;
      }

      if (emptyCount === 0) {
        UI.showToast('Semua sel PBB dan Danton sudah terisi.', 'info');
        return;
      }

      const ok = await askConfirm(
        'Isi ' + emptyCount + ' Sel Kosong dengan 0?',
        'Seluruh kolom PBB & Danton yang masih kosong akan diisi nilai 0. Nilai yang sudah terisi tidak berubah.',
        'Ya, Isi 0',
        'btn-primary'
      );
      if (!ok) return;

      for (let i = 0; i < lv.pbb.length; i++) {
        if (state.pbb.j1[i] === '') state.pbb.j1[i] = 0;
        if (state.pbb.j2[i] === '') state.pbb.j2[i] = 0;
      }
      for (let i = 0; i < lv.danton.length; i++) {
        if (state.danton.j1[i] === '') state.danton.j1[i] = 0;
        if (state.danton.j2[i] === '') state.danton.j2[i] = 0;
      }
      state.isDirty = true;
      renderScoreTables();
      renderHeaderStatus();
      UI.showToast(emptyCount + ' sel kosong diisi 0. Jangan lupa klik Simpan Nilai.', 'success');
    }

    async function saveCurrentScores() {
      if (state.isSaving || state.isLocked || state.activeNo === null) return;
      showPageAlert('');

      const lv = getLvCfg();
      const totalCells = (lv.pbb.length + lv.danton.length) * 2;
      const filled = countFilledArray(state.pbb.j1) + countFilledArray(state.pbb.j2) +
                     countFilledArray(state.danton.j1) + countFilledArray(state.danton.j2);

      if (filled < totalCells) {
        const missing = totalCells - filled;
        const okPartial = await askConfirm(
          'Masih Ada ' + missing + ' Sel Kosong',
          'Baru ' + filled + ' dari ' + totalCells + ' sel terisi. Tetap simpan sekarang ke spreadsheet?',
          'Ya, Tetap Simpan',
          'btn-warning'
        );
        if (!okPartial) return;
      }

      // Kirim hanya pengurangan yang bukan rumus otomatis spreadsheet
      const dedPayload = state.deductions
        .filter(function (d) { return !d.isFormula; })
        .map(function (d) {
          return { no: d.no, value: d.value === null || typeof d.value === 'undefined' ? '' : d.value };
        });

      const payload = {
        level: state.level,
        no: Number(state.activeNo),
        pbb: { j1: state.pbb.j1.slice(), j2: state.pbb.j2.slice() },
        danton: { j1: state.danton.j1.slice(), j2: state.danton.j2.slice() },
        deductions: dedPayload
      };

      state.isSaving = true;
      renderHeaderStatus();
      renderDock();

      try {
        const res = await API.saveScores(payload);
        const d = res.data || {};
        state.hasSavedScores = true;
        state.isLocked = true;
        state.isDirty = false;
        state.savedSheetTotals = d.totals || null;
        savedKnownMap[state.level + '_' + state.activeNo] = true;

        const officialTotal = d.totals ? d.totals.grandTotal : computeAllTotals().grandTotal;
        UI.showToast(
          'Tim #' + state.activeNo + ' berhasil disimpan & diwarnai! Total: ' + (isDQActive() ? 'DISKUALIFIKASI' : officialTotal),
          'success',
          3800
        );
      } catch (err) {
        showPageAlert(err.message || 'Gagal menyimpan nilai ke spreadsheet.', 'error');
        UI.showToast('Gagal menyimpan nilai.', 'error');
      } finally {
        state.isSaving = false;
        renderHeaderStatus();
        renderScoreTables();
        renderDeductions();
        refreshTotalsAndProgress();
        renderTeamSelectAndChips();
      }
    }

    /* =========================================================
     * MODAL MINI EDIT TIMER (Opsional, lewat API.saveTimer)
     * ========================================================= */

    function updateTimerModalPreview() {
      const m = Number(els.tmMin.value || 0);
      const s = Number(els.tmSec.value || 0);
      if (!Number.isInteger(m) || m < 0 || m > 59 || !Number.isInteger(s) || s < 0 || s > 59) {
        els.tmPreview.textContent = 'Masukkan menit 0–59 dan detik 0–59.';
        return;
      }
      const total = m * 60 + s;
      const ov = Math.max(0, total - MAX_SECONDS);
      const pen = ov > 0 ? PENALTY_SIGN * ov * PENALTY_PER_SEC : 0;
      els.tmPreview.textContent =
        'Preview: ' + CFG.formatSeconds(total) +
        ' (' + CFG.formatOvertimeLabel(ov) + ', penalti ' + pen + ')';
    }

    function openTimerModal() {
      if (state.isLocked || state.activeNo === null) return;
      els.timerModalErr.classList.add('hidden');
      const sec = Math.max(0, Math.floor(Number(state.timer.seconds) || 0));
      els.tmMin.value = String(Math.floor(sec / 60));
      els.tmSec.value = String(sec % 60).padStart(2, '0');
      updateTimerModalPreview();
      els.timerModal.classList.remove('hidden');
      els.tmMin.focus();
      els.tmMin.select();
    }

    function closeTimerModal() {
      els.timerModal.classList.add('hidden');
    }

    async function submitTimerModal() {
      els.timerModalErr.classList.add('hidden');
      const m = els.tmMin.value === '' ? 0 : Number(els.tmMin.value);
      const s = els.tmSec.value === '' ? 0 : Number(els.tmSec.value);
      if (!Number.isInteger(m) || m < 0 || m > 59 || !Number.isInteger(s) || s < 0 || s > 59) {
        els.timerModalErr.textContent = 'Menit dan detik harus berupa angka bulat antara 0 sampai 59.';
        els.timerModalErr.classList.remove('hidden');
        return;
      }
      const totalSec = m * 60 + s;
      els.tmSaveBtn.disabled = true;
      els.tmSaveBtn.innerHTML = '<span class="spinner" aria-hidden="true"></span> Menyimpan...';

      try {
        const res = await API.saveTimer(state.level, state.activeNo, totalSec);
        const d = res.data || {};
        state.timer = {
          seconds: d.seconds !== undefined ? Number(d.seconds) : totalSec,
          formatted: d.formatted || CFG.formatSeconds(totalSec),
          display: d.formatted || CFG.formatSeconds(totalSec),
          status: d.timerStatus || '',
          overtimePenalty: d.overtimePenalty !== undefined ? d.overtimePenalty : 0
        };

        // Jika baris #7 tidak pakai rumus, sinkronkan nilainya secara otomatis
        const idx7 = state.deductions.findIndex(function (x) { return x.no === 7; });
        if (idx7 >= 0 && !state.deductions[idx7].isFormula) {
          const ov = Math.max(0, state.timer.seconds - MAX_SECONDS);
          state.deductions[idx7].value = ov > 0 ? (PENALTY_SIGN * ov * PENALTY_PER_SEC) : '';
        }

        const tIdx = state.teams.findIndex(function (t) { return t.no === state.activeNo; });
        if (tIdx >= 0) state.teams[tIdx].timer = state.timer.formatted;

        renderDeductions();
        refreshTotalsAndProgress();
        renderTeamSelectAndChips();
        closeTimerModal();
        UI.showToast('Waktu tampil diperbarui ke ' + state.timer.formatted + '.', 'success');
      } catch (err) {
        els.timerModalErr.textContent = err.message || 'Gagal menyimpan waktu tampil.';
        els.timerModalErr.classList.remove('hidden');
      } finally {
        els.tmSaveBtn.disabled = false;
        els.tmSaveBtn.textContent = 'Simpan Waktu';
      }
    }

    /* =========================================================
     * CETAK PDF (F4 / A4 — 1 HALAMAN RAPI)
     * ========================================================= */

    function renderPrintSheet() {
      if (!state.activeTeam) {
        els.printSheet.innerHTML = '';
        return;
      }

      applyPaperPageSize(state.paper);
      els.printSheet.className = state.paper === 'A4' ? 'paper-a4' : 'paper-f4';

      const lv = getLvCfg();
      const j1 = lv.judges[0] || { label: 'JURI 1', name: '' };
      const j2 = lv.judges[1] || { label: 'JURI 2', name: '' };
      const totals = computeAllTotals();
      const nowStr = new Date().toLocaleString('id-ID', {
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
      });

      const ovSec = Math.max(0, (state.timer.seconds || 0) - MAX_SECONDS);
      const timerTxt = (state.timer.formatted || '0:00') + (state.timer.seconds > 0 ? (ovSec > 0 ? ' (Overtime +' + ovSec + ' dtk)' : ' (Aman)') : '');

      function coloredCellTd(val, item) {
        if (val === '' || val === null || typeof val === 'undefined') {
          return '<td class="ps-c">-</td>';
        }
        const g = CFG.getScoreGrade(val, item);
        return '<td class="ps-c" style="background:' + g.bg + ';color:' + g.text + ';font-weight:700;">' +
          UI.escapeHtml(val) + (g.code ? ' <small>(' + UI.escapeHtml(g.code) + ')</small>' : '') +
        '</td>';
      }

      const pbbRowsHtml = lv.pbb.map(function (item, idx) {
        const v1 = getScoreValue('pbb', idx, 0);
        const v2 = getScoreValue('pbb', idx, 1);
        const sub = (v1 === '' ? 0 : v1) + (v2 === '' ? 0 : v2);
        return (
          '<tr>' +
            '<td class="ps-c" style="width:26px;">' + item.no + '</td>' +
            '<td>' + UI.escapeHtml(item.name) + '</td>' +
            coloredCellTd(v1, item) +
            coloredCellTd(v2, item) +
            '<td class="ps-r" style="width:46px;font-weight:700;">' + sub + '</td>' +
          '</tr>'
        );
      }).join('');

      const dantonRowsHtml = lv.danton.map(function (item, idx) {
        const v1 = getScoreValue('danton', idx, 0);
        const v2 = getScoreValue('danton', idx, 1);
        const sub = (v1 === '' ? 0 : v1) + (v2 === '' ? 0 : v2);
        return (
          '<tr>' +
            '<td class="ps-c" style="width:22px;">' + item.no + '</td>' +
            '<td>' + UI.escapeHtml(item.name) + '</td>' +
            coloredCellTd(v1, item) +
            coloredCellTd(v2, item) +
            '<td class="ps-r" style="width:38px;font-weight:700;">' + sub + '</td>' +
          '</tr>'
        );
      }).join('');

      const dedRowsHtml = DEDUCTIONS_CFG.map(function (cfg, idx) {
        const entry = state.deductions[idx] || { value: '' };
        const val = entry.value;
        const txt = (val === '' || val === null || typeof val === 'undefined') ? '0' : String(val);
        const isHit = txt !== '0';
        return (
          '<tr' + (isHit ? ' style="background:#fee2e2;font-weight:700;"' : '') + '>' +
            '<td class="ps-c" style="width:20px;">' + cfg.no + '</td>' +
            '<td>' + UI.escapeHtml(cfg.name) + '</td>' +
            '<td class="ps-r" style="width:72px;">' + UI.escapeHtml(txt) + '</td>' +
          '</tr>'
        );
      }).join('');

      const logoPath = (CFG.EVENT && CFG.EVENT.logoPath) ? CFG.EVENT.logoPath : '';
      const logoImg = logoPath
        ? '<img src="' + UI.escapeHtml(logoPath) + '" class="ps-logo" alt="Logo" onerror="this.style.display=\'none\';" />'
        : '';

      els.printSheet.innerHTML =
        '<div class="ps-header">' +
          '<div class="ps-brand">' +
            logoImg +
            '<div>' +
              '<div class="ps-title">' + UI.escapeHtml((CFG.EVENT && CFG.EVENT.name) || 'LOBB JEJAK PEMBARIS') + '</div>' +
              '<div class="ps-subtitle">REKAPITULASI NILAI RESMI — TINGKAT ' + UI.escapeHtml(lv.label) + ' (' + (PARITY === 'genap' ? 'GENAP' : 'GANJIL') + ')</div>' +
            '</div>' +
          '</div>' +
          '<div class="ps-meta-right">' +
            '<div>Kertas: <strong>' + UI.escapeHtml(state.paper) + '</strong></div>' +
            '<div>Dicetak: ' + UI.escapeHtml(nowStr) + '</div>' +
          '</div>' +
        '</div>' +

        '<div class="ps-info-bar">' +
          '<div class="ps-info-cell"><div class="ps-info-lbl">No. Tampil</div><div class="ps-info-val">#' + state.activeTeam.no + '</div></div>' +
          '<div class="ps-info-cell"><div class="ps-info-lbl">Nama Pasukan / Sekolah</div><div class="ps-info-val">' + UI.escapeHtml(state.activeTeam.name) + '</div></div>' +
          '<div class="ps-info-cell"><div class="ps-info-lbl">Tingkat</div><div class="ps-info-val">' + UI.escapeHtml(lv.label) + '</div></div>' +
          '<div class="ps-info-cell"><div class="ps-info-lbl">Waktu Tampil</div><div class="ps-info-val" style="font-size:7.6pt;">' + UI.escapeHtml(timerTxt) + '</div></div>' +
        '</div>' +

        '<div class="ps-section-title">A. PENILAIAN GERAKAN PBB (' + lv.pbb.length + ' ITEM)</div>' +
        '<table class="ps-table">' +
          '<thead><tr>' +
            '<th class="ps-c">No</th>' +
            '<th>Gerakan PBB</th>' +
            '<th class="ps-c" style="width:74px;">' + UI.escapeHtml(j1.label) + '<br/><small>' + UI.escapeHtml(j1.name) + '</small></th>' +
            '<th class="ps-c" style="width:74px;">' + UI.escapeHtml(j2.label) + '<br/><small>' + UI.escapeHtml(j2.name) + '</small></th>' +
            '<th class="ps-r">Total</th>' +
          '</tr></thead>' +
          '<tbody>' + pbbRowsHtml + '</tbody>' +
          '<tfoot><tr style="background:#f1f5f9;font-weight:800;">' +
            '<td colspan="2">TOTAL PBB</td>' +
            '<td class="ps-c">' + totals.pbbJ1 + '</td>' +
            '<td class="ps-c">' + totals.pbbJ2 + '</td>' +
            '<td class="ps-r">' + totals.pbbAll + '</td>' +
          '</tr></tfoot>' +
        '</table>' +

        '<div class="ps-bottom-grid">' +
          '<div>' +
            '<div class="ps-section-title">B. PENILAIAN DANTON</div>' +
            '<table class="ps-table">' +
              '<thead><tr>' +
                '<th class="ps-c">No</th><th>Aspek</th>' +
                '<th class="ps-c" style="width:52px;">J1</th>' +
                '<th class="ps-c" style="width:52px;">J2</th>' +
                '<th class="ps-r">Total</th>' +
              '</tr></thead>' +
              '<tbody>' + dantonRowsHtml + '</tbody>' +
              '<tfoot><tr style="background:#f1f5f9;font-weight:800;">' +
                '<td colspan="2">TOTAL DANTON</td>' +
                '<td class="ps-c">' + totals.dantonJ1 + '</td>' +
                '<td class="ps-c">' + totals.dantonJ2 + '</td>' +
                '<td class="ps-r">' + totals.dantonAll + '</td>' +
              '</tr></tfoot>' +
            '</table>' +
          '</div>' +

          '<div>' +
            '<div class="ps-section-title">C. PENGURANGAN POIN</div>' +
            '<table class="ps-table">' +
              '<thead><tr><th class="ps-c">No</th><th>Jenis Pelanggaran</th><th class="ps-r">Poin</th></tr></thead>' +
              '<tbody>' + dedRowsHtml + '</tbody>' +
              '<tfoot><tr style="background:#f1f5f9;font-weight:800;">' +
                '<td colspan="2">TOTAL PENGURANGAN</td>' +
                '<td class="ps-r">' + (totals.dq ? 'DQ' : totals.dedSum) + '</td>' +
              '</tr></tfoot>' +
            '</table>' +
          '</div>' +
        '</div>' +

        '<div class="ps-grand-box">' +
          '<div class="ps-grand-item"><div class="ps-grand-lbl">Total PBB</div><div class="ps-grand-val">' + totals.pbbAll + '</div></div>' +
          '<div class="ps-grand-item"><div class="ps-grand-lbl">Total Danton</div><div class="ps-grand-val">' + totals.dantonAll + '</div></div>' +
          '<div class="ps-grand-item"><div class="ps-grand-lbl">Pengurangan Poin</div><div class="ps-grand-val">' + (totals.dq ? 'DQ' : totals.dedSum) + '</div></div>' +
          '<div class="ps-grand-item ' + (totals.dq ? 'is-dq' : 'is-final') + '">' +
            '<div class="ps-grand-lbl">Total Nilai Akhir</div>' +
            '<div class="ps-grand-val">' + (totals.dq ? 'DISKUALIFIKASI' : totals.grandTotal) + '</div>' +
          '</div>' +
        '</div>' +

        '<div class="ps-signs">' +
          '<div class="ps-sign-box"><div>Operator Rekap (' + (PARITY === 'genap' ? 'Genap' : 'Ganjil') + ')</div><div class="ps-sign-space"></div><div class="ps-sign-line">( _________________________ )</div></div>' +
          '<div class="ps-sign-box"><div>Kepala Rekap / Koordinator Juri</div><div class="ps-sign-space"></div><div class="ps-sign-line">( _________________________ )</div></div>' +
        '</div>' +

        '<div class="ps-footer">' + UI.escapeHtml((CFG.EVENT && CFG.EVENT.footerText) || 'REKAP ANDALAN  |  IG : rekapandalan  |  cosmoatribut') + '</div>';
    }

    function triggerPrint() {
      if (!state.activeTeam) return;
      renderPrintSheet();
      setTimeout(function () {
        window.print();
      }, 60);
    }

    /* =========================================================
     * EVENT LISTENERS & NAVIGASI KEYBOARD 2D
     * ========================================================= */

    function bindEvents() {
      // Tab tingkat
      els.levelTabs.querySelectorAll('.level-tab').forEach(function (tab) {
        tab.addEventListener('click', function () {
          attemptSwitchLevel(tab.dataset.level);
        });
      });

      // Dropdown tim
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

      // Cetak PDF & Pilihan Kertas
      els.paperSelect.addEventListener('change', function () {
        state.paper = els.paperSelect.value === 'A4' ? 'A4' : 'F4';
        try { localStorage.setItem('rekap_jp_paper', state.paper); } catch (_) {}
        applyPaperPageSize(state.paper);
      });
      els.btnPrintPdf.addEventListener('click', triggerPrint);
      window.addEventListener('beforeprint', renderPrintSheet);

      // Topbar aksi
      els.btnRefresh.addEventListener('click', async function () {
        const ok = await guardLeaveCurrentTeam();
        if (!ok) return;
        await loadTeamList(state.level, true, state.activeNo);
        UI.showToast('Data disegarkan dari spreadsheet.', 'info');
      });

      els.btnLogout.addEventListener('click', async function () {
        const ok = await guardLeaveCurrentTeam();
        if (!ok) return;
        API.logout('index.html');
      });

      // Aksi utama rekap
      els.btnSaveScores.addEventListener('click', saveCurrentScores);
      els.btnUnlockEdit.addEventListener('click', unlockForEdit);
      els.btnUnlockBanner.addEventListener('click', unlockForEdit);
      els.btnFillZero.addEventListener('click', fillEmptyWithZero);

      // Pengaturan dock
      els.flowDirection.addEventListener('change', function () {
        state.flowDirection = els.flowDirection.value === 'right' ? 'right' : 'down';
        try { localStorage.setItem('rekap_jp_flow', state.flowDirection); } catch (_) {}
      });
      els.autoAdvanceChk.addEventListener('change', function () {
        state.autoAdvance = Boolean(els.autoAdvanceChk.checked);
        try { localStorage.setItem('rekap_jp_auto_advance', state.autoAdvance ? '1' : '0'); } catch (_) {}
      });
      els.btnClearActiveCell.addEventListener('click', function () {
        if (state.isLocked || state.isSaving) return;
        applyValueToActiveCell('', false);
      });

      // Modal edit timer
      els.btnEditTimer.addEventListener('click', openTimerModal);
      els.timerModalCloseX.addEventListener('click', closeTimerModal);
      els.tmCancelBtn.addEventListener('click', closeTimerModal);
      els.tmSaveBtn.addEventListener('click', submitTimerModal);
      els.tmMin.addEventListener('input', updateTimerModalPreview);
      els.tmSec.addEventListener('input', updateTimerModalPreview);
      [els.tmMin, els.tmSec].forEach(function (inp) {
        inp.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') {
            e.preventDefault();
            submitTimerModal();
          }
        });
      });
      els.timerModal.addEventListener('click', function (e) {
        if (e.target === els.timerModal) closeTimerModal();
      });

      // Modal konfirmasi
      els.confirmOkBtn.addEventListener('click', function () { closeConfirm(true); });
      els.confirmCancelBtn.addEventListener('click', function () { closeConfirm(false); });
      els.confirmCloseX.addEventListener('click', function () { closeConfirm(false); });
      els.confirmModal.addEventListener('click', function (e) {
        if (e.target === els.confirmModal) closeConfirm(false);
      });

      // Keyboard 2D navigation & shortcut cepat
      document.addEventListener('keydown', function (e) {
        // Prioritas modal terbuka
        if (!els.confirmModal.classList.contains('hidden')) {
          if (e.key === 'Escape') { e.preventDefault(); closeConfirm(false); }
          return;
        }
        if (!els.timerModal.classList.contains('hidden')) {
          if (e.key === 'Escape') { e.preventDefault(); closeTimerModal(); }
          return;
        }

        // Ctrl+S / Cmd+S selalu siap menyimpan
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
          e.preventDefault();
          if (!state.isLocked && !state.isSaving && state.activeNo !== null) saveCurrentScores();
          return;
        }

        // Jangan bajak tombol saat mengetik di input / select / textarea
        const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
        if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') {
          if (e.key === 'Escape') e.target.blur();
          return;
        }

        if (state.isLocked || state.isSaving || state.isLoadingTeam || state.activeNo === null) return;

        const key = e.key;
        const lower = key.toLowerCase();

        // Navigasi panah 2D
        if (key === 'ArrowDown') {
          e.preventDefault();
          const nextRow = Math.min(getTotalRows() - 1, getUnifiedRowIndex(state.activeCell.section, state.activeCell.index) + 1);
          const m = fromUnifiedRowIndex(nextRow);
          selectActiveCell(m.section, m.index, state.activeCell.judge, true);
          return;
        }
        if (key === 'ArrowUp') {
          e.preventDefault();
          const prevRow = Math.max(0, getUnifiedRowIndex(state.activeCell.section, state.activeCell.index) - 1);
          const m = fromUnifiedRowIndex(prevRow);
          selectActiveCell(m.section, m.index, state.activeCell.judge, true);
          return;
        }
        if (key === 'ArrowRight') {
          e.preventDefault();
          selectActiveCell(state.activeCell.section, state.activeCell.index, 1, false);
          return;
        }
        if (key === 'ArrowLeft') {
          e.preventDefault();
          selectActiveCell(state.activeCell.section, state.activeCell.index, 0, false);
          return;
        }

        // Enter / Tab -> pindah ke sel berikutnya
        if (key === 'Enter') {
          e.preventDefault();
          advanceCell(1);
          return;
        }
        if (key === 'Tab') {
          e.preventDefault();
          advanceCell(e.shiftKey ? -1 : 1);
          return;
        }

        // Hapus isi sel
        if (key === 'Backspace' || key === 'Delete') {
          e.preventDefault();
          applyValueToActiveCell('', false);
          return;
        }

        // Digit 0 -> nilai 0; Digit 1–9 -> slot rubrik 0..8
        if (/^[0-9]$/.test(key) && !e.ctrlKey && !e.altKey && !e.metaKey) {
          e.preventDefault();
          const d = Number(key);
          if (d === 0) {
            applyValueToActiveCell(0, state.autoAdvance);
          } else {
            const item = getRubricItem(state.activeCell.section, state.activeCell.index);
            if (item && item.values && item.values[d - 1] !== undefined) {
              applyValueToActiveCell(item.values[d - 1], state.autoAdvance);
            }
          }
          return;
        }

        // Huruf kategori: K / C / B / S (siklus nilai dalam kategori, konfirmasi dengan Enter)
        if (!e.ctrlKey && !e.altKey && !e.metaKey) {
          if (lower === 'k') { e.preventDefault(); cycleCategoryOnActiveCell('K'); return; }
          if (lower === 'c') { e.preventDefault(); cycleCategoryOnActiveCell('C'); return; }
          if (lower === 'b') { e.preventDefault(); cycleCategoryOnActiveCell('B'); return; }
          if (lower === 's') { e.preventDefault(); cycleCategoryOnActiveCell('SB'); return; }
        }
      });

      // Peringatan sebelum tutup tab bila ada perubahan belum disimpan
      window.addEventListener('beforeunload', function (e) {
        if (state.isDirty && !state.isLocked) {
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
