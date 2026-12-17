// Cell survey (More > Cells): which GSM broadcast carriers and which LTE cells can be received, by identity only. The maths is all in the
// Go backend (internal/cellsurvey); this file calls /api/cells* and draws. Everything that comes from the air goes into the page with
// textContent only. See docs/CELLS.md.
'use strict';

addStrings({
  'more.cells': 'Cells',
  'state.cells': 'Cell survey',
  'cells.h': 'Cell survey',
  'cells.plan': 'Band',
  'cells.plan.gsm900': 'GSM 900 (925-960 MHz)',
  'cells.plan.gsm850': 'GSM 850 (869-894 MHz)',
  'cells.plan.lte-b20': 'LTE band 20 (791-821 MHz)',
  'cells.plan.lte-b8': 'LTE band 8 (925-960 MHz)',
  'cells.plan.lte-b5': 'LTE band 5 (869-894 MHz)',
  'cells.plan.lte-b28': 'LTE band 28 (758-803 MHz)',
  'cells.plan.gsm1800': 'DCS 1800 (1805-1880 MHz): out of range',
  'cells.plan.lte-b3': 'LTE band 3 (1805-1880 MHz): out of range',
  'cells.plan.lte-b7': 'LTE band 7 (2620-2690 MHz): out of range',
  'cells.freq': 'One channel (MHz, empty = the whole band)',
  'cells.gain': 'Gain (dB)',
  'cells.dwell': 'Seconds per window (empty = automatic)',
  'cells.start': 'Start survey',
  'cells.stop': 'Stop',
  'cells.clear': 'Clear',
  'cells.export': 'Export CSV',
  'cells.legal': 'Identities only: the survey reads the identity a base station broadcasts about itself (GSM BSIC, location area and cell number; LTE physical cell id, frame timing and bandwidth). It does not read calls, messages, paging, subscriber identities or any user traffic, and nothing ciphered. The radio samples are analysed in memory and not stored. Check the law where you are before you use it.',
  'cells.range': 'DCS 1800 (1805-1880 MHz) and LTE bands 3 (1805-1880 MHz) and 7 (2620-2690 MHz) are above what this dongle can tune (about 1766 MHz). They are listed so you can see them, but they are not surveyed and nothing is simulated.',
  'cells.help': 'A sweep tunes to one window after another. GSM: a quick power check, then the windows with a signal are recorded for about a second to find the broadcast carrier (frequency burst, synchronisation burst, then the system information that carries the location area and cell number). LTE: each window is searched for the primary and secondary synchronisation signals. A band takes from half a minute to a few minutes; Stop ends it and keeps what was found.',
  'cells.view.h': 'Cells found',
  'cells.none': 'No survey yet.',
  'cells.run': 'Window {0} of {1} ({2}): {3} found so far.',
  'cells.run0': 'Starting the survey.',
  'cells.done': 'Finished: {0} found in {1} windows.',
  'cells.stopped': 'Stopped at window {0} of {1}: {2} found.',
  'cells.err': 'The survey ended with an error: {0}',
  'cells.cleared': 'Cleared.',
  'cells.bad.freq': 'Enter the channel frequency in MHz, or leave it empty to sweep the band.',
  'cells.gsm.h': 'GSM broadcast carriers',
  'cells.lte.h': 'LTE cells',
  'cells.ch': 'Channel',
  'cells.f': 'Freq (MHz)',
  'cells.err.khz': 'Error (kHz)',
  'cells.ppm': 'ppm',
  'cells.lvl': 'Level (dBFS)',
  'cells.bsic': 'BSIC (NCC/BCC)',
  'cells.plmn': 'MCC-MNC',
  'cells.lac': 'LAC',
  'cells.cid': 'Cell id',
  'cells.pci': 'PCI',
  'cells.cp': 'Prefix',
  'cells.frame': 'Frame start (ms)',
  'cells.bw': 'Bandwidth',
  'cells.ev': 'Evidence',
  'cells.note': 'Note',
  'cells.gsm.none': 'No GSM carriers yet.',
  'cells.lte.none': 'No LTE cells yet.',
  'cells.gsm.ev': 'sync {0}, blocks {1}/{2}',
  'cells.lte.ev': 'PSS {0} dB, SSS {1} (x{2})',
  'cells.bw.est': '{0} MHz (estimate)',
  'cells.bw.min': 'at least {0} MHz (estimate)',
  'cells.bw.none': 'not known',
  'cells.cp.normal': 'normal',
  'cells.cp.extended': 'extended',
  'cells.kind.power': 'power only',
  'cells.ppmline': 'The frequency error is the dongle\'s own: base stations keep their carriers within a fraction of a ppm. Median over {0} carriers: {1} ppm.',
  'cells.bw.hint': 'LTE bandwidth is a spectrum estimate, not read from the broadcast: the master information block is not decoded.',
});

const CELLUI = { run: null, busy: false, plans: [] };

ExtUI.sub('more', 'cells', 'more.cells', 'cells');

ExtUI.card({ tab: 'more', sub: 'cells', side: 'aside', id: 'cellui-ctl', title: 'cells.h', html: `
  <label><span data-i18n="cells.plan"></span>
    <select id="cellui-plan" data-persist>
      <option value="gsm900" data-i18n="cells.plan.gsm900" selected></option>
      <option value="gsm850" data-i18n="cells.plan.gsm850"></option>
      <option value="lte-b20" data-i18n="cells.plan.lte-b20"></option>
      <option value="lte-b8" data-i18n="cells.plan.lte-b8"></option>
      <option value="lte-b5" data-i18n="cells.plan.lte-b5"></option>
      <option value="lte-b28" data-i18n="cells.plan.lte-b28"></option>
      <option value="gsm1800" data-i18n="cells.plan.gsm1800" disabled></option>
      <option value="lte-b3" data-i18n="cells.plan.lte-b3" disabled></option>
      <option value="lte-b7" data-i18n="cells.plan.lte-b7" disabled></option>
    </select></label>
  <label><span data-i18n="cells.freq"></span><input id="cellui-freq" data-persist type="number" inputmode="decimal" min="24" max="1766" step="any"></label>
  <div class="row2">
    <label><span data-i18n="cells.gain"></span><input id="cellui-gain" data-persist type="number" inputmode="numeric" min="0" max="50" step="1" value="40"></label>
    <label><span data-i18n="cells.dwell"></span><input id="cellui-dwell" data-persist type="number" inputmode="decimal" min="0.05" max="3" step="any"></label>
  </div>
  <div class="btns">
    <button id="btn-cells" class="primary" data-i18n="cells.start"></button>
    <button id="btn-cells-clear" data-i18n="cells.clear"></button>
    <button id="btn-cells-export" data-i18n="cells.export"></button>
  </div>
  <div class="hint warn" data-i18n="cells.legal"></div>
  <div class="hint" data-i18n="cells.range"></div>
  <div class="hint" data-i18n="cells.help"></div>` });

ExtUI.card({ tab: 'more', sub: 'cells', side: 'main', id: 'cellui-view', title: 'cells.view.h', html: `
  <div class="hint" id="cellui-state" data-i18n="cells.none"></div>
  <h2 data-i18n="cells.gsm.h"></h2>
  <div class="tbl-wrap tbl-cards">
    <table id="cellui-gsm"><thead><tr>
      <th data-i18n="cells.ch"></th><th data-i18n="cells.f"></th><th data-i18n="cells.err.khz"></th><th data-i18n="cells.ppm"></th><th data-i18n="cells.lvl"></th>
      <th class="l" data-i18n="cells.bsic"></th><th class="l" data-i18n="cells.plmn"></th><th data-i18n="cells.lac"></th><th data-i18n="cells.cid"></th>
      <th class="l" data-i18n="cells.ev"></th><th class="l" data-i18n="cells.note"></th>
    </tr></thead><tbody></tbody></table>
  </div>
  <div class="hint" id="cellui-gsm-none" data-i18n="cells.gsm.none"></div>
  <h2 data-i18n="cells.lte.h"></h2>
  <div class="tbl-wrap tbl-cards">
    <table id="cellui-lte"><thead><tr>
      <th data-i18n="cells.ch"></th><th data-i18n="cells.f"></th><th data-i18n="cells.err.khz"></th><th data-i18n="cells.ppm"></th><th data-i18n="cells.lvl"></th>
      <th data-i18n="cells.pci"></th><th class="l" data-i18n="cells.cp"></th><th data-i18n="cells.frame"></th><th class="l" data-i18n="cells.bw"></th>
      <th class="l" data-i18n="cells.ev"></th><th class="l" data-i18n="cells.note"></th>
    </tr></thead><tbody></tbody></table>
  </div>
  <div class="hint" id="cellui-lte-none" data-i18n="cells.lte.none"></div>
  <div class="hint" id="cellui-ppm"></div>
  <div class="hint" data-i18n="cells.bw.hint"></div>` });

function cellUiFix(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v.toFixed(d) : '–'; }
function cellUiRunning() { return !!(S.status && S.status.state === 'cells'); }

function cellUiMedian(v) {
  const a = v.filter((x) => Number.isFinite(x)).sort((x, y) => x - y);
  if (!a.length) return NaN;
  const m = a.length >> 1;
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

function cellUiRowGSM(r) {
  const bsic = r.bsic >= 0 ? r.bsic + ' (' + r.ncc + '/' + r.bcc + ')' : '–';
  const ev = r.kind === 'power' ? t('cells.kind.power') : t('cells.gsm.ev', r.sch_ok || 0, r.bcch_ok || 0, r.bcch_total || 0);
  return [r.channel >= 0 ? String(r.channel) : '–', cellUiFix(r.freq_hz / 1e6, 3), cellUiFix(r.err_hz / 1e3, 1), cellUiFix(r.ppm, 1), cellUiFix(r.level_dbfs, 1), bsic,
    r.plmn || '–', r.has_lai ? String(r.lac) : '–', r.has_cell ? String(r.cell_id) : '–', ev, r.note || ''];
}

function cellUiRowLTE(r) {
  const bw = r.bw_mhz ? t('cells.bw.est', r.bw_mhz) : r.bw_min_mhz ? t('cells.bw.min', r.bw_min_mhz) : t('cells.bw.none');
  return [r.channel >= 0 ? String(r.channel) : '–', cellUiFix(r.freq_hz / 1e6, 3), cellUiFix(r.err_hz / 1e3, 1), cellUiFix(r.ppm, 1), cellUiFix(r.level_dbfs, 1), String(r.pci),
    t('cells.cp.' + r.cp) === 'cells.cp.' + r.cp ? String(r.cp) : t('cells.cp.' + r.cp), cellUiFix(r.frame_ms, 2), bw,
    t('cells.lte.ev', cellUiFix(r.pss_ratio_db, 1), cellUiFix(r.sss_score, 2), cellUiFix(r.sss_margin, 1)), r.bw_note || ''];
}

function cellUiRender() {
  const run = CELLUI.run;
  const rows = run && Array.isArray(run.rows) ? run.rows : [];
  const gsm = rows.filter((r) => r.tech === 'GSM'), lte = rows.filter((r) => r.tech === 'LTE');
  moreFill($('#cellui-gsm'), gsm.map(cellUiRowGSM));
  moreFill($('#cellui-lte'), lte.map(cellUiRowLTE));
  $('#cellui-gsm-none').hidden = gsm.length > 0;
  $('#cellui-lte-none').hidden = lte.length > 0;
  const st = $('#cellui-state');
  if (!run || !run.plan) st.textContent = t('cells.none');
  else if (run.running) st.textContent = run.total ? t('cells.run', Math.min(run.done + 1, run.total), run.total, run.current || '', rows.length) : t('cells.run0');
  else if (run.stopped) st.textContent = t('cells.stopped', run.done + 1, run.total, rows.length);
  else if (run.error) st.textContent = t('cells.err', run.error);
  else st.textContent = t('cells.done', rows.length, run.total);
  const ppm = cellUiMedian(rows.filter((r) => r.kind !== 'power' && r.channel >= 0).map((r) => r.ppm));
  const n = rows.filter((r) => r.kind !== 'power' && r.channel >= 0).length;
  $('#cellui-ppm').textContent = Number.isFinite(ppm) ? t('cells.ppmline', n, ppm.toFixed(1)) : '';
  cellUiButtons();
}
const cellUiRenderSoon = moreThrottle(cellUiRender, 400);

function cellUiButtons() {
  const run = cellUiRunning() || !!(CELLUI.run && CELLUI.run.running);
  const b = document.getElementById('btn-cells');
  if (!b) return;
  b.textContent = t(run ? 'cells.stop' : 'cells.start');
  b.classList.toggle('recording', run);
  b.disabled = CELLUI.busy;
  $('#btn-cells-clear').disabled = CELLUI.busy || run;
  $('#btn-cells-export').disabled = CELLUI.busy || !(CELLUI.run && CELLUI.run.rows && CELLUI.run.rows.length);
}
SDR.onStatus.push(cellUiButtons);

SDR.onEvent.cells = (m) => {
  if (!CELLUI.run) CELLUI.run = { plan: '', rows: [] };
  const run = CELLUI.run;
  run.running = !!m.running;
  if (typeof m.done === 'number') run.done = m.done;
  if (typeof m.total === 'number') run.total = m.total;
  if (m.current !== undefined) run.current = m.current;
  if (m.row) {
    const i = run.rows.findIndex((r) => r.tech === m.row.tech && r.band === m.row.band && (r.tech === 'LTE' ? r.pci === m.row.pci && Math.abs(r.freq_hz - m.row.freq_hz) < 1e5 : Math.abs(r.freq_hz - m.row.freq_hz) < 6e4));
    if (i >= 0) run.rows[i] = m.row; else run.rows.push(m.row);
  }
  if (m.final) { cellUiRestore(); return; }
  cellUiRenderSoon();
};
SDR.onEvent.cells_clear = () => { CELLUI.run = null; cellUiRender(); };

async function cellUiRestore() {
  try {
    const r = await api('cells');
    CELLUI.run = r.run;
    CELLUI.plans = r.plans || [];
    cellUiRender();
  } catch (_) { /* no server yet: nothing to restore */ }
}
SDR.onReconnect.push(cellUiRestore);

SDR.onInit.push(() => {
  cellUiRestore();
  $('#btn-cells').addEventListener('click', async () => {
    if (CELLUI.busy) return;
    CELLUI.busy = true; cellUiButtons();
    try {
      if (cellUiRunning() || (CELLUI.run && CELLUI.run.running)) {
        await api('stop', 'POST');
      } else {
        const body = { plan: $('#cellui-plan').value };
        const g = parseFloat($('#cellui-gain').value); if (Number.isFinite(g)) body.gain = g;
        const d = parseFloat($('#cellui-dwell').value); if (Number.isFinite(d)) body.dwell_s = d;
        const fs = $('#cellui-freq').value.trim();
        if (fs !== '') {
          const f = parseFloat(fs);
          if (!Number.isFinite(f)) { showBanner(t('cells.bad.freq')); return; }
          body.freq_hz = Math.round(f * 1e6);
        }
        showBanner('');
        await api('cells', 'POST', body);
        await cellUiRestore();
      }
    } catch (e) { showBanner(e.message); } finally { CELLUI.busy = false; cellUiButtons(); }
  });
  $('#btn-cells-clear').addEventListener('click', async () => {
    if (CELLUI.busy) return;
    CELLUI.busy = true; cellUiButtons();
    try { await api('cells/clear', 'POST', {}); showBanner(''); CELLUI.run = null; cellUiRender(); } catch (e) { showBanner(e.message); } finally { CELLUI.busy = false; cellUiButtons(); }
  });
  $('#btn-cells-export').addEventListener('click', async () => {
    if (CELLUI.busy) return;
    CELLUI.busy = true; cellUiButtons();
    try {
      const r = await fetch('/api/cells/export', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || r.statusText); }
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement('a'); a.href = url; a.download = 'cells.csv'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (e) { showBanner(e.message); } finally { CELLUI.busy = false; cellUiButtons(); }
  });
  cellUiRender();
});
