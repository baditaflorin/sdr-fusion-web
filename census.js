// FM station census and DX log: sweep the FM band, read RDS on every peak (backend job "census").
'use strict';

const CE = { rows: [], dx: [], snap: null };

function ceFmt(r) {
  return [
    (r.freq_hz / 1e6).toFixed(1),
    r.ps || (r.status === 'weak' ? t('census.weak') : '–'),
    r.pi || '–',
    r.pty || '–',
    r.snr_db.toFixed(0),
    r.stereo === undefined ? (r.status === 'rds' ? '–' : '') : t(r.stereo ? 'census.stereo' : 'census.mono'),
    r.ms ? t('census.' + r.ms) : '',
    r.afs ? String(r.afs) : '',
    r.rt || '',
  ];
}

function ceRender() {
  const s = CE.snap;
  const tb = $('#ce-tbl tbody');
  tb.textContent = '';
  CE.rows.forEach((r) => {
    const tr = document.createElement('tr');
    if (r.new) tr.className = 'occ';
    ceFmt(r).forEach((v, i) => { const td = document.createElement('td'); td.textContent = v; if (i === 1 || i === 8) td.className = 'l'; tr.appendChild(td); });
    if (r.new) { const tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = t('census.new'); tr.cells[1].appendChild(tag); }
    tb.appendChild(tr);
  });
  $('#ce-none').hidden = CE.rows.length > 0;
  $('#ce-count').textContent = CE.rows.length ? '(' + CE.rows.length + ')' : '';
  const st = $('#ce-state');
  if (!s || !s.run) st.textContent = '';
  else if (s.step === 'sweep') st.textContent = t('census.sweeping', s.run);
  else if (s.step === 'rds') st.textContent = t('census.reading', s.run, s.done, s.total);
  else st.textContent = t('census.done', s.run, CE.rows.length, s.dx_count || 0);
}

function ceRenderDX() {
  const tb = $('#dx-tbl tbody');
  tb.textContent = '';
  CE.dx.forEach((e) => {
    const tr = document.createElement('tr');
    [new Date(e.time).toLocaleTimeString(), (e.freq_hz / 1e6).toFixed(1), e.ps || '–', e.pi, e.snr_db.toFixed(0), String(e.run)].forEach((v, i) => {
      const td = document.createElement('td'); td.textContent = v; if (i === 2) td.className = 'l'; tr.appendChild(td);
    });
    tb.appendChild(tr);
  });
  $('#dx-none').hidden = CE.dx.length > 0;
}

async function ceRefresh() {
  try {
    CE.snap = await api('census/state');
    CE.rows = CE.snap.rows || [];
    CE.dx = (await api('census/dx')).entries || [];
  } catch (_) { return; }
  ceRender(); ceRenderDX();
}

SDR.onEvent.census = (m) => { CE.snap = m; CE.rows = m.rows || []; ceRender(); };
SDR.onEvent.census_row = () => { /* the snapshot that follows carries the rows */ };
SDR.onReconnect.push(ceRefresh);
SDR.onStatus.push((st) => {
  const b = $('#btn-census');
  if (!b) return;
  const on = st.state === 'census';
  b.textContent = t(on ? 'census.stop' : 'census.start');
  b.classList.toggle('recording', on);
  if (!on) ceRefresh(); else if (CE.snap && CE.snap.step === 'done') ceRefresh();
});

SDR.onInit.push(() => {
  $('#btn-census').addEventListener('click', async () => {
    try {
      if (S.status && S.status.state === 'census') { await api('stop', 'POST'); return; }
      const g = parseFloat($('#ce-gain').value), mx = parseInt($('#ce-max').value, 10);
      await api('census', 'POST', { gain: Number.isFinite(g) ? g : undefined, max: Number.isFinite(mx) ? mx : 40, repeat: $('#ce-repeat').checked });
    } catch (e) { showBanner(e.message); }
  });
  $('#btn-census-csv').addEventListener('click', async () => {
    try {
      const r = await fetch('/api/census/csv');
      if (!r.ok) throw new Error(t('census.none'));
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement('a'); a.href = url; a.download = 'fm_census.csv'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (e) { showBanner(e.message); }
  });
  ceRefresh();
});
