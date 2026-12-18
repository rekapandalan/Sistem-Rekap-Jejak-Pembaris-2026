// rekap.js - Logika Operator Rekap LOBB JEJAK PEMBARIS
(function () {
  const CFG = window.EVENT_CONFIG;
  const state = {
    role: 'Rekap Ganjil',
    parity: 'ganjil', // 'ganjil' | 'genap'
    level: 'SD',
    teams: [],
    selectedNo: null,
    selectedName: '',
    isSaved: false,
    isLocked: false,
    activeInput: null,
    pbb: [],       // [{ j1: '', j2: '' }]
    danton: [],    // [{ j1: '', j2: '' }]
    deductions: {},// { [no]: number/boolean }
    timeMin: 0,
    timeSec: 0
  };

  const el = (id) => document.getElementById(id);

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg, type = 'info') {
    const t = el('toast');
    t.textContent = msg;
    t.className = 'toast show ' + (type === 'ok' ? 'ok' : type === 'error' ? 'error' : '');
    clearTimeout(t._timer);
    t._timer = setTimeout(() => { t.className = 'toast'; }, 2800);
  }

  function loadSession() {
    try {
      const raw = sessionStorage.getItem(CFG.sessionKey);
      if (raw) {
        const s = JSON.parse(raw);
        if (s.role) state.role = s.role;
        if (s.parity === 'genap' || /genap/i.test(s.role || '')) {
          state.parity = 'genap';
        } else {
          state.parity = 'ganjil';
        }
      }
    } catch (_) {
      state.parity = 'ganjil';
    }
    document.body.classList.toggle('theme-genap', state.parity === 'genap');
    el('parityBadge').textContent = state.parity.toUpperCase();
    el('eventTitle').textContent = CFG.eventName;
  }

  // POST text/plain agar Google Apps Script Web App bebas preflight CORS
  async function callApi(payload) {
    const res = await fetch(CFG.apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (data.status === 'error') throw new Error(data.message || 'Gagal memproses data');
    return data;
  }

  function getLevelCfg() {
    return CFG.levels[state.level];
  }

  function getRubrik() {
    return CFG.rubrik[getLevelCfg().rubrikKey];
  }

  function getKategori(nilai, opsiList) {
    if (nilai === '' || nilai === null || nilai === undefined) return null;
    const n = Number(nilai);
    if (Number.isNaN(n)) return null;
    if (n === 0) return '0';
    const idx = opsiList.indexOf(n);
    if (idx === -1) return null;
    if (CFG.splitKategori.K.includes(idx)) return 'K';
    if (CFG.splitKategori.C.includes(idx)) return 'C';
    if (CFG.splitKategori.B.includes(idx)) return 'B';
    if (CFG.splitKategori.SB.includes(idx)) return 'SB';
    return null;
  }

  function applyInputColor(inputEl, opsiList) {
    const kat = getKategori(inputEl.value.trim(), opsiList);
    if (kat && CFG.kategoriColors[kat]) {
      inputEl.style.background = CFG.kategoriColors[kat].bg;
      inputEl.style.color = CFG.kategoriColors[kat].text;
      inputEl.style.borderColor = CFG.kategoriColors[kat].border;
    } else {
      inputEl.style.background = inputEl.value.trim() === '' ? '#FFFFFF' : '#FEF2F2';
      inputEl.style.color = inputEl.value.trim() === '' ? '#0F172A' : '#B91C1C';
      inputEl.style.borderColor = inputEl.value.trim() === '' ? '#CBD5E1' : '#EF4444';
    }
  }

  function resetScoreState() {
    const r = getRubrik();
    state.pbb = r.pbb.map(() => ({ j1: '', j2: '' }));
    state.danton = r.danton.map(() => ({ j1: '', j2: '' }));
    state.deductions = {};
    CFG.deductions.forEach((d) => { state.deductions[d.no] = d.mode === 'qty' ? 0 : false; });
    state.timeMin = 0;
    state.timeSec = 0;
    state.isSaved = false;
    state.isLocked = false;
  }

  function computeOvertime() {
    const m = Math.max(0, parseInt(state.timeMin, 10) || 0);
    const s = Math.max(0, Math.min(59, parseInt(state.timeSec, 10) || 0));
    const totalSec = m * 60 + s;
    const overSec = Math.max(0, totalSec - CFG.timeRule.maxSeconds);
    const penalty = overSec * CFG.timeRule.overtimePenaltyPerSecond;
    return { m, s, formatted: `${m}:${String(s).padStart(2, '0')}`, overSec, penalty };
  }

  function renderTables() {
    const lvl = getLevelCfg();
    const r = getRubrik();

    document.querySelectorAll('#levelTabs button').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.level === state.level);
    });

    el('thPbbJ1').textContent = `Juri 1`;
    el('thPbbJ2').textContent = `Juri 2`;
    el('thDantonJ1').textContent = `Juri 1 (${lvl.judges[0]})`;
    el('thDantonJ2').textContent = `Juri 2 (${lvl.judges[1]})`;
    el('pbbCountLabel').textContent = `${r.pbb.length} Materi (Maks ${lvl.maxPbbPerJuri}/juri)`;
    el('teamSub').textContent = `Tingkat: ${lvl.label} | Juri 1: ${lvl.judges[0]} | Juri 2: ${lvl.judges[1]}`;

    // Tabel PBB
    const pbbBody = el('pbbBody');
    pbbBody.innerHTML = r.pbb.map((item, idx) => `
      <tr data-section="pbb" data-idx="${idx}">
        <td class="num">${item.no}</td>
        <td>${escapeHtml(item.nama)}</td>
        <td class="score-td">
          <input class="score-input" type="text" inputmode="numeric"
            data-section="pbb" data-idx="${idx}" data-juri="j1"
            value="${escapeHtml(state.pbb[idx].j1)}" ${state.isLocked ? 'disabled' : ''} />
        </td>
        <td class="score-td">
          <input class="score-input" type="text" inputmode="numeric"
            data-section="pbb" data-idx="${idx}" data-juri="j2"
            value="${escapeHtml(state.pbb[idx].j2)}" ${state.isLocked ? 'disabled' : ''} />
        </td>
      </tr>
    `).join('');

    // Tabel Danton
    const dantonBody = el('dantonBody');
    dantonBody.innerHTML = r.danton.map((item, idx) => `
      <tr data-section="danton" data-idx="${idx}">
        <td class="num">${item.no}</td>
        <td>${escapeHtml(item.nama)}</td>
        <td class="score-td">
          <input class="score-input" type="text" inputmode="numeric"
            data-section="danton" data-idx="${idx}" data-juri="j1"
            value="${escapeHtml(state.danton[idx].j1)}" ${state.isLocked ? 'disabled' : ''} />
        </td>
        <td class="score-td">
          <input class="score-input" type="text" inputmode="numeric"
            data-section="danton" data-idx="${idx}" data-juri="j2"
            value="${escapeHtml(state.danton[idx].j2)}" ${state.isLocked ? 'disabled' : ''} />
        </td>
      </tr>
    `).join('');

    // Warna sel nilai awal
    document.querySelectorAll('.score-input').forEach((inp) => {
      const opsi = getRubrik()[inp.dataset.section][Number(inp.dataset.idx)].opsi;
      applyInputColor(inp, opsi);
      bindScoreInputEvents(inp);
    });

    // Tabel Pengurangan Poin
    const dedBody = el('deductionBody');
    dedBody.innerHTML = CFG.deductions.map((d) => {
      let ctrl = '';
      if (d.mode === 'toggle') {
        ctrl = `<input type="checkbox" data-ded="${d.no}" ${state.deductions[d.no] ? 'checked' : ''} ${state.isLocked ? 'disabled' : ''} /> (-${d.value})`;
      } else if (d.mode === 'qty') {
        ctrl = `<input type="number" min="0" style="width:52px;text-align:center;" data-ded="${d.no}" value="${Number(state.deductions[d.no] || 0)}" ${state.isLocked ? 'disabled' : ''} /> ${d.unit}`;
      } else if (d.mode === 'auto') {
        ctrl = `<span style="color:#64748B;">Otomatis (-5/dtk)</span>`;
      } else {
        ctrl = `<label><input type="checkbox" data-ded="${d.no}" ${state.deductions[d.no] ? 'checked' : ''} ${state.isLocked ? 'disabled' : ''} /> DQ</label>`;
      }
      return `
        <tr>
          <td class="num">${d.no}</td>
          <td>${escapeHtml(d.nama)}</td>
          <td style="white-space:nowrap;">${ctrl}</td>
          <td class="ded-val" id="dedVal_${d.no}">0</td>
        </tr>
      `;
    }).join('');

    dedBody.querySelectorAll('[data-ded]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const no = Number(inp.dataset.ded);
        const def = CFG.deductions.find((x) => x.no === no);
        state.deductions[no] = def.mode === 'qty'
          ? Math.max(0, parseInt(inp.value, 10) || 0)
          : inp.checked;
        updateTotals();
      });
    });

    el('timeMin').value = state.timeMin;
    el('timeSec').value = state.timeSec;
    el('timeMin').disabled = state.isLocked;
    el('timeSec').disabled = state.isLocked;

    updateStatusUi();
    updateTotals();
  }

  function updateStatusUi() {
    const isDq = Boolean(state.deductions[10]);
    const badge = el('statusBadge');
    if (isDq) {
      badge.textContent = 'Diskualifikasi';
      badge.className = 'badge-status dq';
    } else if (state.isSaved) {
      badge.textContent = state.isLocked ? 'Tersimpan (Terkunci)' : 'Mode Ubah Nilai';
      badge.className = 'badge-status saved';
    } else {
      badge.textContent = 'Belum Disimpan';
      badge.className = 'badge-status';
    }
    el('btnEdit').style.display = state.isSaved && state.isLocked ? 'inline-block' : 'none';
    el('btnSave').disabled = state.isLocked || !state.selectedNo;
  }

  function updateTotals() {
    const lvl = getLevelCfg();
    const sum = (arr, key) => arr.reduce((acc, row) => acc + (Number(row[key]) || 0), 0);
    const pbbJ1 = sum(state.pbb, 'j1');
    const pbbJ2 = sum(state.pbb, 'j2');
    const dantonJ1 = sum(state.danton, 'j1');
    const dantonJ2 = sum(state.danton, 'j2');
    const totalPbb = pbbJ1 + pbbJ2;
    const totalDanton = dantonJ1 + dantonJ2;

    const ot = computeOvertime();
    const timerRes = el('timerResult');
    if (ot.overSec > 0) {
      timerRes.textContent = `Lebih ${ot.overSec} dtk | -${ot.penalty} poin`;
      timerRes.className = 'timer-result over';
    } else {
      timerRes.textContent = `Max ${CFG.timeRule.maxLabel} | Denda 0`;
      timerRes.className = 'timer-result ok';
    }

    let totalDed = 0;
    CFG.deductions.forEach((d) => {
      let val = 0;
      if (d.mode === 'toggle') val = state.deductions[d.no] ? d.value : 0;
      else if (d.mode === 'qty') val = (Number(state.deductions[d.no]) || 0) * d.value;
      else if (d.mode === 'auto') val = ot.penalty;
      const cell = el(`dedVal_${d.no}`);
      if (cell) cell.textContent = d.mode === 'dq' ? (state.deductions[d.no] ? 'DQ' : '-') : (val > 0 ? `-${val}` : '0');
      totalDed += val;
    });

    const isDq = Boolean(state.deductions[10]);
    const grand = isDq ? 0 : totalPbb + totalDanton - totalDed;

    el('deductionTotalHeader').textContent = totalDed > 0 ? `-${totalDed}` : '0';
    el('summaryBody').innerHTML = `
      <tr><td>Juri 1 (${escapeHtml(lvl.judges[0])}) — PBB</td><td>${pbbJ1}</td></tr>
      <tr><td>Juri 1 (${escapeHtml(lvl.judges[0])}) — Danton</td><td>${dantonJ1}</td></tr>
      <tr><td>Juri 2 (${escapeHtml(lvl.judges[1])}) — PBB</td><td>${pbbJ2}</td></tr>
      <tr><td>Juri 2 (${escapeHtml(lvl.judges[1])}) — Danton</td><td>${dantonJ2}</td></tr>
      <tr><td>Total PBB</td><td>${totalPbb}</td></tr>
      <tr><td>Total Danton</td><td>${totalDanton}</td></tr>
      <tr><td>Pengurangan Poin</td><td style="color:#B91C1C;">${totalDed > 0 ? '-' + totalDed : '0'}</td></tr>
      <tr class="summary-total"><td>${isDq ? 'TOTAL (DISKUALIFIKASI)' : 'TOTAL NILAI'}</td><td>${grand}</td></tr>
    `;
    updateStatusUi();
  }

  function renderQuickBar(inputEl) {
    const groupsEl = el('quickGroups');
    const labelEl = el('quickLabel');
    if (!inputEl) {
      labelEl.textContent = 'Pilih sel nilai untuk tombol cepat';
      groupsEl.innerHTML = '';
      return;
    }
    const section = inputEl.dataset.section;
    const idx = Number(inputEl.dataset.idx);
    const juri = inputEl.dataset.juri === 'j1' ? 'Juri 1' : 'Juri 2';
    const item = getRubrik()[section][idx];
    labelEl.textContent = `${section.toUpperCase()} #${item.no} ${item.nama} (${juri})`;

    const makeGroup = (kat, values) => {
      const c = CFG.kategoriColors[kat];
      const btns = values.map((v) =>
        `<button type="button" class="q-btn" data-qval="${v}" style="background:${c.bg};color:${c.text};">${v}</button>`
      ).join('');
      return `<div class="q-group"><span class="q-tag" style="background:${c.bg};color:${c.text};">${kat}</span>${btns}</div>`;
    };

    groupsEl.innerHTML = [
      makeGroup('0', [0]),
      makeGroup('K', CFG.splitKategori.K.map((i) => item.opsi[i])),
      makeGroup('C', CFG.splitKategori.C.map((i) => item.opsi[i])),
      makeGroup('B', CFG.splitKategori.B.map((i) => item.opsi[i])),
      makeGroup('SB', CFG.splitKategori.SB.map((i) => item.opsi[i]))
    ].join('');

    groupsEl.querySelectorAll('[data-qval]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.isLocked || !state.activeInput) return;
        const val = btn.dataset.qval;
        const active = state.activeInput;
        active.value = val;
        state[active.dataset.section][Number(active.dataset.idx)][active.dataset.juri] = val;
        applyInputColor(active, item.opsi);
        updateTotals();
        moveFocus(active, el('enterDir').value === 'right' ? 'nextRowRight' : 'down');
      });
    });
  }

  function getInputSelector(section, idx, juri) {
    return document.querySelector(`.score-input[data-section="${section}"][data-idx="${idx}"][data-juri="${juri}"]`);
  }

  function moveFocus(currentEl, dir) {
    const order = ['pbb', 'danton'];
    const section = currentEl.dataset.section;
    const idx = Number(currentEl.dataset.idx);
    const juri = currentEl.dataset.juri;
    const len = getRubrik()[section].length;
    let target = null;

    if (dir === 'right') {
      target = juri === 'j1' ? getInputSelector(section, idx, 'j2') : null;
    } else if (dir === 'left') {
      target = juri === 'j2' ? getInputSelector(section, idx, 'j1') : null;
    } else if (dir === 'down') {
      if (idx + 1 < len) target = getInputSelector(section, idx + 1, juri);
      else if (section === 'pbb') target = getInputSelector('danton', 0, juri);
      else if (juri === 'j1') target = getInputSelector('pbb', 0, 'j2');
    } else if (dir === 'up') {
      if (idx - 1 >= 0) target = getInputSelector(section, idx - 1, juri);
      else if (section === 'danton') target = getInputSelector('pbb', getRubrik().pbb.length - 1, juri);
    } else if (dir === 'nextRowRight') {
      if (juri === 'j1') target = getInputSelector(section, idx, 'j2');
      else if (idx + 1 < len) target = getInputSelector(section, idx + 1, 'j1');
      else if (section === 'pbb') target = getInputSelector('danton', 0, 'j1');
    }

    if (target) {
      target.focus();
      target.select();
    }
  }

  function bindScoreInputEvents(inp) {
    inp.addEventListener('focus', () => {
      document.querySelectorAll('tr.active-row').forEach((tr) => tr.classList.remove('active-row'));
      inp.closest('tr').classList.add('active-row');
      state.activeInput = inp;
      renderQuickBar(inp);
    });

    inp.addEventListener('input', () => {
      const cleaned = inp.value.replace(/[^0-9]/g, '');
      inp.value = cleaned;
      const section = inp.dataset.section;
      const idx = Number(inp.dataset.idx);
      const juri = inp.dataset.juri;
      state[section][idx][juri] = cleaned;
      applyInputColor(inp, getRubrik()[section][idx].opsi);
      updateTotals();
    });

    inp.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); moveFocus(inp, 'down'); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); moveFocus(inp, 'up'); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); moveFocus(inp, 'right'); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); moveFocus(inp, 'left'); }
      else if (e.key === 'Enter') {
        e.preventDefault();
        moveFocus(inp, el('enterDir').value === 'right' ? 'nextRowRight' : 'down');
      }
    });
  }

  async function loadTeamList() {
    resetScoreState();
    renderTables();
    el('teamSelect').innerHTML = '<option value="">Memuat daftar tim...</option>';
    try {
      const res = await callApi({ action: 'getTeams', level: state.level, parity: state.parity });
      state.teams = res.teams || [];
      if (!state.teams.length) {
        el('teamSelect').innerHTML = '<option value="">Tidak ada tim</option>';
        return;
      }
      el('teamSelect').innerHTML = state.teams.map((t) =>
        `<option value="${escapeHtml(t.no)}">#${escapeHtml(t.no)} - ${escapeHtml(t.name)}</option>`
      ).join('');
      state.selectedNo = String(state.teams[0].no);
      state.selectedName = state.teams[0].name;
      await loadTeamScore();
    } catch (err) {
      el('teamSelect').innerHTML = '<option value="">Gagal memuat tim</option>';
      showToast('Gagal memuat daftar tim: ' + err.message, 'error');
    }
  }

  async function loadTeamScore() {
    const selNo = el('teamSelect').value;
    if (!selNo) return;
    const team = state.teams.find((t) => String(t.no) === String(selNo));
    state.selectedNo = String(selNo);
    state.selectedName = team ? team.name : `No. ${selNo}`;
    el('teamTitle').textContent = `#${state.selectedNo} — ${state.selectedName}`;

    resetScoreState();
    try {
      const res = await callApi({
        action: 'getScore',
        level: state.level,
        parity: state.parity,
        noTampil: state.selectedNo
      });
      if (res.data) {
        const d = res.data;
        if (Array.isArray(d.pbb)) d.pbb.forEach((row, i) => { if (state.pbb[i]) state.pbb[i] = { j1: row.j1 ?? '', j2: row.j2 ?? '' }; });
        if (Array.isArray(d.danton)) d.danton.forEach((row, i) => { if (state.danton[i]) state.danton[i] = { j1: row.j1 ?? '', j2: row.j2 ?? '' }; });
        if (d.deductions) Object.assign(state.deductions, d.deductions);
        if (d.timer && typeof d.timer === 'string' && d.timer.includes(':')) {
          const [mm, ss] = d.timer.split(':');
          state.timeMin = parseInt(mm, 10) || 0;
          state.timeSec = parseInt(ss, 10) || 0;
        }
        state.isSaved = Boolean(d.hasExistingData);
        state.isLocked = Boolean(d.hasExistingData);
      }
      renderTables();
      if (state.isSaved) showToast('Nilai tersimpan berhasil dimuat', 'ok');
    } catch (err) {
      renderTables();
      showToast('Gagal memuat nilai: ' + err.message, 'error');
    }
  }

  async function saveScore() {
    if (!state.selectedNo || state.isLocked) return;
    // Validasi setiap nilai terisi sesuai opsi rubrik atau 0
    const r = getRubrik();
    for (const section of ['pbb', 'danton']) {
      for (let i = 0; i < r[section].length; i++) {
        for (const j of ['j1', 'j2']) {
          const v = String(state[section][i][j]).trim();
          if (v !== '' && !getKategori(v, r[section][i].opsi)) {
            showToast(`${section.toUpperCase()} #${r[section][i].no} (${j.toUpperCase()}) nilai "${v}" tidak ada di rubrik!`, 'error');
            const inp = getInputSelector(section, i, j);
            if (inp) inp.focus();
            return;
          }
        }
      }
    }

    const ot = computeOvertime();
    const saveBtn = el('btnSave');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Menyimpan...';
    try {
      await callApi({
        action: 'saveScore',
        level: state.level,
        parity: state.parity,
        noTampil: state.selectedNo,
        timer: ot.formatted,
        overtimeSec: ot.overSec,
        overtimePenalty: ot.penalty,
        pbb: state.pbb,
        danton: state.danton,
        deductions: state.deductions
      });
      state.isSaved = true;
      state.isLocked = true;
      renderTables();
      showToast(`Nilai #${state.selectedNo} tersimpan ke Spreadsheet`, 'ok');
    } catch (err) {
      showToast('Gagal menyimpan: ' + err.message, 'error');
    } finally {
      saveBtn.textContent = 'Simpan Nilai';
      updateStatusUi();
    }
  }

  // Event Binding Global
  document.querySelectorAll('#levelTabs button').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state.level === btn.dataset.level) return;
      state.level = btn.dataset.level;
      loadTeamList();
    });
  });

  el('teamSelect').addEventListener('change', loadTeamScore);
  el('btnReload').addEventListener('click', loadTeamScore);
  el('btnSave').addEventListener('click', saveScore);
  el('btnPrint').addEventListener('click', () => window.print());
  el('btnEdit').addEventListener('click', () => {
    if (confirm(`Yakin ingin membuka kunci untuk mengubah nilai #${state.selectedNo} (${state.selectedName})?`)) {
      state.isLocked = false;
      renderTables();
    }
  });
  el('btnLogout').addEventListener('click', () => {
    sessionStorage.removeItem(CFG.sessionKey);
    window.location.href = 'login.html';
  });

  ['timeMin', 'timeSec'].forEach((id) => {
    el(id).addEventListener('input', () => {
      if (id === 'timeSec') {
        const s = parseInt(el(id).value, 10) || 0;
        if (s > 59) el(id).value = 59;
        if (s < 0) el(id).value = 0;
      }
      state.timeMin = parseInt(el('timeMin').value, 10) || 0;
      state.timeSec = parseInt(el('timeSec').value, 10) || 0;
      updateTotals();
    });
  });

  loadSession();
  loadTeamList();
})();
