// Satellites tab, sub-tab "Passes": a list of passes for your place, a sky plot of the selected pass, the Doppler curve of a
// chosen signal, the live tuning frequency (Doppler corrected), the linear transponder helper and the orbit check.
// All the maths is in the Go backend (/api/sat/*, internal/satpass); this file asks and draws. Receive only: nothing here transmits.
'use strict';

addStrings({
  'sat.passes': 'Passes',
  'sat.ctl.h': 'Where and what',
  'sat.lat': 'Latitude (N+)', 'sat.lon': 'Longitude (E+)', 'sat.alt': 'Height above sea level (m)',
  'sat.here': 'Use my location',
  'sat.hours': 'Look ahead', 'sat.hours.n': '{0} hours',
  'sat.minel': 'Lowest useful height in the sky (degrees)',
  'sat.filter': 'Show', 'sat.f.all': 'Everything listed as working', 'sat.f.weather': 'Weather pictures', 'sat.f.voice': 'Voice and pictures (FM, SSTV)',
  'sat.f.linear': 'Linear transponders (SSB, CW)', 'sat.f.telemetry': 'Telemetry and beacons', 'sat.f.orbcomm': 'Orbcomm', 'sat.f.iridium': 'Iridium',
  'sat.inactive': 'Also show the ones switched off',
  'sat.update': 'Show passes',
  'sat.tle.h': 'Orbit data (element sets)',
  'sat.tle.paste': 'Your own element set (2 or 3 lines per satellite)', 'sat.tle.add': 'Add', 'sat.tle.clear': 'Remove mine',
  'sat.tle.help': 'The program downloads orbit data from Celestrak (at most every 6 hours) and keeps a copy. A copy older than a week gives times that are off by minutes. Without a network it uses the last copy, or the small set built into the program.',
  'sat.tle.group': '{0}: {1} satellites, {2} h old ({3})', 'sat.tle.err': 'could not refresh: {0}', 'sat.tle.snapshot': 'built-in copy only',
  'sat.tle.src.network': 'downloaded', 'sat.tle.src.disk': 'saved copy', 'sat.tle.src.snapshot': 'built-in copy',
  'sat.tle.pasted': 'Yours: {0}', 'sat.tle.added': '{0} element set(s) added.',
  'sat.list.h': 'Passes over your place', 'sat.list.none': 'No passes in this time. Try a longer look-ahead or a lower height.',
  'sat.col.sat': 'Satellite', 'sat.col.start': 'Rises', 'sat.col.max': 'Highest', 'sat.col.dur': 'Lasts', 'sat.col.dir': 'From to', 'sat.col.state': 'Status',
  'sat.st.active': 'working', 'sat.st.check': 'unsure', 'sat.st.inactive': 'switched off', 'sat.st.mine': 'yours',
  'sat.min': '{0} min', 'sat.in': 'in {0} min', 'sat.up': 'up now',
  'sat.errors': 'No orbit data for: {0}',
  'sat.sky.h': 'Sky and tuning', 'sat.sky.none': 'Click a pass in the list.',
  'sat.sig': 'Signal', 'sat.sig.f': 'Frequency (MHz)',
  'sat.live': '{0} at {1} (compass {2}), height {3} degrees, distance {4}',
  'sat.below': 'now below the horizon: {0} degrees, distance {1}',
  'sat.tune': 'Tune to {0} MHz (the satellite sends {1}; Doppler {2} kHz)',
  'sat.noF': 'Pick a signal or type a frequency to see the Doppler shift.',
  'sat.outrange': 'This signal is outside the 24-1766 MHz the dongle can tune.',
  'sat.dop.h': 'Doppler curve of the selected pass', 'sat.dop.help': 'How far the signal moves in frequency during the pass: up while it comes toward you, down when it goes away. The line is the shift in kHz; the marker is now.',
  'sat.lin.h': 'Linear transponder', 'sat.lin.tp': 'Transponder', 'sat.lin.pos': 'Where in the passband',
  'sat.lin.res': 'A station that sends {0} MHz up is heard at {1} MHz. To hear it, tune to {2} MHz (Doppler {3} kHz).',
  'sat.lin.send': 'Uplink as sent from the ground: {0} MHz ({1} kHz from the satellite value). The shift is the other way round on the way up. This program never transmits.',
  'sat.lin.inv': 'Inverting: up in the uplink is down in the downlink.', 'sat.lin.non': 'Not inverting: up is up.',
  'sat.lin.none': 'This satellite has no linear transponder in the catalogue.',
  'sat.fit.h': 'Orbit check from a beacon', 'sat.fit.f': 'Beacon frequency (MHz)', 'sat.fit.data': 'Measurements: one line per sample, time (UTC, like 2026-12-17T00:12:05Z, or Unix seconds) and the measured frequency offset in Hz (or the measured frequency in Hz)',
  'sat.fit.file': 'Load a file', 'sat.fit.run': 'Check the orbit',
  'sat.fit.help': 'Record a steady beacon (a CW or BPSK carrier) over a pass and note its frequency every few seconds. The program compares your curve with the one computed from the element set and tells how far the satellite is from where the data says, and how far your dongle is off in frequency.',
  'sat.fit.need': 'Pick a satellite from the list first (or paste its element set above).',
  'sat.fit.bad': 'Could not read {0} line(s); the first is line {1}.', 'sat.fit.few': 'Need at least 10 measurements over at least a minute.',
  'sat.fit.limit': 'The best match is at the edge of the search window: the orbit data is far off, or the times or the frequency are wrong.',
  'sat.fit.ahead': 'The satellite is {0} s ahead of the prediction (it passes earlier).', 'sat.fit.behind': 'The satellite is {0} s behind the prediction (it passes later).',
  'sat.fit.res': '{0} Your dongle reads {1} Hz high ({2} ppm), if the beacon is on its nominal frequency. The curves differ by {3} Hz on average after the fit (before: {4} Hz).',
  'sat.fit.sigma': 'Uncertainty about {0} s.',
  'sat.dir': '{0} to {1}', 'sat.dash': '–', 'sat.nopos': 'Type the latitude and longitude of the antenna, or press “Use my location”.',
});

const SAT = { cat: [], tleGroups: [], passes: [], sel: null, entry: null, track: [], curve: [], timer: null, debounce: null, loaded: false };
const SAT_FILTER_GROUPS = ['weather', 'voice', 'linear', 'telemetry', 'orbcomm', 'iridium'];

ExtUI.sub('sat', 'passes', 'sat.passes', '');

const satTpl = (label, input) => '<label><span data-i18n="' + label + '"></span>' + input + '</label>';

ExtUI.card({
  tab: 'sat', sub: 'passes', side: 'aside', id: 'sat-ctl', title: 'sat.ctl.h',
  html: '<div class="row2">' +
    satTpl('sat.lat', '<input id="sat-lat" data-persist type="number" inputmode="decimal" step="any" placeholder="46.180">') +
    satTpl('sat.lon', '<input id="sat-lon" data-persist type="number" inputmode="decimal" step="any" placeholder="21.310">') + '</div>' +
    '<div class="row2">' +
    satTpl('sat.alt', '<input id="sat-alt" data-persist type="number" inputmode="numeric" step="1" value="100">') +
    satTpl('sat.minel', '<input id="sat-minel" data-persist type="number" inputmode="numeric" min="0" max="80" step="1" value="10">') + '</div>' +
    '<div class="btns one"><button id="btn-sat-here" data-i18n="sat.here"></button></div>' +
    '<div class="row2">' +
    satTpl('sat.hours', '<select id="sat-hours" data-persist><option value="12">12</option><option value="24" selected>24</option><option value="48">48</option><option value="72">72</option></select>') +
    satTpl('sat.filter', '<select id="sat-filter" data-persist></select>') + '</div>' +
    '<label class="chk"><input id="sat-inactive" data-persist type="checkbox"><span data-i18n="sat.inactive"></span></label>' +
    '<div class="btns one"><button id="btn-sat-update" class="primary" data-i18n="sat.update"></button></div>',
});

ExtUI.card({
  tab: 'sat', sub: 'passes', side: 'aside', id: 'sat-tle', title: 'sat.tle.h',
  html: '<div id="sat-tle-list" class="hint"></div><div id="sat-tle-warn" class="hint warn"></div>' +
    '<label><span data-i18n="sat.tle.paste"></span><textarea id="sat-tle-text" rows="4" spellcheck="false" autocomplete="off" style="display:block;width:100%;margin-top:4px;font:12px ui-monospace,monospace;color:var(--text);background:var(--panel-2);border:1px solid var(--line);border-radius:7px;padding:7px 9px"></textarea></label>' +
    '<div class="btns"><button id="btn-sat-tle-add" data-i18n="sat.tle.add"></button><button id="btn-sat-tle-clear" data-i18n="sat.tle.clear"></button></div>' +
    '<div class="hint" id="sat-tle-msg"></div><div class="hint" data-i18n="sat.tle.help"></div>',
});

ExtUI.card({
  tab: 'sat', sub: 'passes', side: 'main', id: 'sat-list', title: 'sat.list.h',
  html: '<div class="tbl-wrap tbl-cards"><table id="sat-tbl" class="tbl-n"><thead><tr>' +
    '<th class="l" data-i18n="sat.col.sat"></th><th class="l" data-i18n="sat.col.start"></th><th data-i18n="sat.col.max"></th><th data-i18n="sat.col.dur"></th>' +
    '<th class="l" data-i18n="sat.col.dir"></th><th class="l" data-i18n="sat.col.state"></th></tr></thead><tbody></tbody></table></div>' +
    '<div class="hint" id="sat-none" data-i18n="sat.list.none" hidden></div><div class="hint warn" id="sat-errs"></div>',
});

ExtUI.card({
  tab: 'sat', sub: 'passes', side: 'main', id: 'sat-sky', title: 'sat.sky.h',
  html: '<div class="hint" id="sat-sky-none" data-i18n="sat.sky.none"></div>' +
    '<div id="sat-sky-body" hidden><div class="row2">' +
    satTpl('sat.sig', '<select id="sat-sig"></select>') +
    satTpl('sat.sig.f', '<input id="sat-f" type="number" inputmode="decimal" step="any">') + '</div>' +
    '<div class="canvas-wrap"><canvas id="sat-polar" data-h="320" data-hm="300" height="320"></canvas></div>' +
    '<div id="sat-live" style="margin-top:8px;font-weight:600"></div><div id="sat-tune" class="hint"></div><div id="sat-notes" class="hint"></div></div>',
});

ExtUI.card({
  tab: 'sat', sub: 'passes', side: 'main', id: 'sat-dop', title: 'sat.dop.h',
  html: '<div class="canvas-wrap"><canvas id="sat-dopc" data-h="200" data-hm="180" height="200"></canvas></div><div class="hint" data-i18n="sat.dop.help"></div>',
});

ExtUI.card({
  tab: 'sat', sub: 'passes', side: 'main', id: 'sat-lin', title: 'sat.lin.h',
  html: '<div class="hint" id="sat-lin-none" data-i18n="sat.lin.none"></div><div id="sat-lin-body" hidden>' +
    satTpl('sat.lin.tp', '<select id="sat-lin-tp"></select>') +
    satTpl('sat.lin.pos', '<input id="sat-lin-pos" type="range" min="0" max="1000" value="500">') +
    '<div id="sat-lin-res" style="font-weight:600"></div><div id="sat-lin-send" class="hint"></div><div id="sat-lin-inv" class="hint"></div></div>',
});

ExtUI.card({
  tab: 'sat', sub: 'passes', side: 'main', id: 'sat-fit', title: 'sat.fit.h',
  html: satTpl('sat.fit.f', '<input id="sat-fit-f" type="number" inputmode="decimal" step="any">') +
    '<label><span data-i18n="sat.fit.data"></span><textarea id="sat-fit-data" rows="5" spellcheck="false" autocomplete="off" style="display:block;width:100%;margin-top:4px;font:12px ui-monospace,monospace;color:var(--text);background:var(--panel-2);border:1px solid var(--line);border-radius:7px;padding:7px 9px"></textarea></label>' +
    '<div class="btns"><label class="chk" style="margin:0"><span data-i18n="sat.fit.file"></span><input id="sat-fit-file" type="file" accept=".csv,.txt,text/plain" style="max-width:60%"></label><button id="btn-sat-fit" class="primary" data-i18n="sat.fit.run"></button></div>' +
    '<div id="sat-fit-res" style="margin-top:8px;font-weight:600"></div><div class="hint" id="sat-fit-detail"></div><div class="hint" data-i18n="sat.fit.help"></div>',
});

// ---------- helpers ----------
function satPos() {
  const num = (id) => parseFloat($(id).value.replace(',', '.'));
  const lat = num('#sat-lat'), lon = num('#sat-lon'), alt = num('#sat-alt');
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { lat, lon, alt: Number.isFinite(alt) ? alt : 0 };
}
function satQ() {
  const p = satPos();
  return p ? 'lat=' + p.lat + '&lon=' + p.lon + '&alt=' + p.alt : null;
}
function satVisible() { const el = $('#sat-list'); return !!el && el.offsetParent !== null; }
function satColor(name, fallback) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback; }
function satKHz(hz) { return (hz / 1000).toFixed(2); }
function satMHz(hz, d = 4) { return (hz / 1e6).toFixed(d); }
function satCompass(az) { return ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'][Math.round(az / 22.5) % 16]; }
function satTime(iso) {
  const d = new Date(iso), today = new Date();
  const hm = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return d.toDateString() === today.toDateString() ? hm : d.toLocaleDateString([], { weekday: 'short' }) + ' ' + hm;
}
function satEntry(id) { return SAT.cat.find((e) => e.norad_id === id) || null; }
function satTxList(e) { return e ? e.transmitters.filter((x) => x.in_range) : []; }

// ---------- element set status ----------
function satRenderTle(groups, pasted) {
  const el = $('#sat-tle-list');
  el.textContent = '';
  let any = false;
  (groups || []).forEach((g) => {
    const d = document.createElement('div');
    const alone = g.name.startsWith('cat-'), e = alone ? satEntry(parseInt(g.name.slice(4), 10)) : null, label = alone ? (e ? e.name : g.name) : g.name;
    if (g.source === 'snapshot' && !g.count) d.textContent = label + ': ' + t('sat.tle.snapshot');
    else d.textContent = t('sat.tle.group', label, g.count, Math.round(g.age_hours), t('sat.tle.src.' + g.source));
    if (g.error) { d.appendChild(document.createElement('br')); const s = document.createElement('span'); s.className = 'warn'; s.textContent = t('sat.tle.err', g.error); d.appendChild(s); any = true; }
    el.appendChild(d);
  });
  if (pasted && pasted.length) { const d = document.createElement('div'); d.textContent = t('sat.tle.pasted', pasted.map((p) => p.name || p.norad_id).join(', ')); el.appendChild(d); }
  return any;
}
function satWarnTle(infos) {
  const w = (infos || []).map((i) => i.warn).filter(Boolean);
  $('#sat-tle-warn').textContent = w.length ? w[0] : '';
}

// ---------- catalogue and passes ----------
async function satLoadCatalog() {
  try {
    const m = await api('sat/catalog');
    SAT.cat = m.satellites || [];
    SAT.tleGroups = m.tle_groups || [];
    satRenderTle(SAT.tleGroups, null);
    const infos = SAT.cat.map((e) => e.tle).filter(Boolean);
    satWarnTle(infos.sort((a, b) => b.age_hours - a.age_hours));
    SAT.loaded = true;
  } catch (e) { showBanner(e.message); }
}

function satIds() {
  const f = $('#sat-filter').value, inactive = $('#sat-inactive').checked;
  if (f === 'all' && !inactive) return null; // the server's default list
  return SAT.cat.filter((e) => (inactive || e.status !== 'inactive') && (f === 'all' || (e.groups || []).includes(f))).map((e) => e.norad_id);
}

async function satLoadPasses() {
  const q = satQ();
  if (!q) { showBanner(t('sat.nopos')); return; }
  const btn = $('#btn-sat-update');
  btn.disabled = true;
  try {
    if (!SAT.loaded) await satLoadCatalog();
    const ids = satIds();
    if (ids && !ids.length) { SAT.passes = []; satRenderPasses(); return; }
    const m = await api('sat/passes?' + q + '&hours=' + $('#sat-hours').value + '&minel=' + (parseFloat($('#sat-minel').value) || 0) + (ids ? '&sats=' + ids.join(',') : ''));
    SAT.passes = m.passes || [];
    satWarnTle(m.tle || []);
    const errs = (m.errors || []).map((e) => e.norad_id);
    $('#sat-errs').textContent = errs.length ? t('sat.errors', errs.join(', ')) : '';
    satRenderPasses();
    api('sat/tle').then((r) => satRenderTle(r.groups, r.pasted)).catch(() => {});
  } catch (e) { showBanner(e.message); } finally { btn.disabled = false; }
}

function satRenderPasses() {
  const rows = SAT.passes.map((p) => {
    const e = satEntry(p.norad_id);
    const start = document.createElement('span');
    const aos = new Date(p.aos).getTime(), now = Date.now(), up = p.in_progress || aos <= now, mins = Math.round((aos - now) / 60000);
    start.textContent = up ? t('sat.up') : satTime(p.aos) + (mins < 120 ? ' (' + t('sat.in', mins) + ')' : '');
    start.title = p.aos + ' UTC';
    const st = document.createElement('span');
    st.className = 'tag';
    st.style.margin = '0'; st.style.whiteSpace = 'nowrap';
    st.textContent = e ? t('sat.st.' + e.status) : t('sat.st.mine');
    return { p, cells: [p.name, start, Math.round(p.max_el_deg) + '°', t('sat.min', (p.duration_s / 60).toFixed(1)), t('sat.dir', p.aos_dir, p.los_dir), st] };
  });
  moreFill($('#sat-tbl'), rows.map((r) => r.cells));
  $('#sat-tbl').querySelectorAll('tbody tr').forEach((tr, i) => {
    tr.style.cursor = 'pointer';
    tr.classList.toggle('sel', SAT.sel === rows[i].p);
    tr.addEventListener('click', () => satSelect(rows[i].p));
  });
  $('#sat-none').hidden = SAT.passes.length > 0;
}

// ---------- the selected pass ----------
async function satSelect(p) {
  SAT.sel = p;
  SAT.entry = satEntry(p.norad_id);
  $('#sat-sky-none').hidden = true;
  $('#sat-sky-body').hidden = false;
  $('#sat-tbl').querySelectorAll('tbody tr').forEach((tr, i) => tr.classList.toggle('sel', SAT.passes[i] === p));
  const sel = $('#sat-sig');
  sel.textContent = '';
  satTxList(SAT.entry).forEach((x, i) => {
    const o = document.createElement('option');
    o.value = String(x.freq_hz);
    o.textContent = x.name + ' ' + satMHz(x.freq_hz, 4) + ' MHz';
    o.dataset.idx = String(i);
    sel.appendChild(o);
  });
  const none = document.createElement('option');
  none.value = ''; none.textContent = t('sat.dash');
  sel.appendChild(none);
  if (sel.options.length > 1) sel.selectedIndex = 0; else sel.selectedIndex = sel.options.length - 1;
  satSigChanged();
  const lin = SAT.entry ? SAT.entry.transmitters.filter((x) => x.transponder) : [];
  $('#sat-lin-none').hidden = lin.length > 0;
  $('#sat-lin-body').hidden = lin.length === 0;
  const tp = $('#sat-lin-tp');
  tp.textContent = '';
  lin.forEach((x, i) => { const o = document.createElement('option'); o.value = String(i); o.textContent = x.name; tp.appendChild(o); });
  const q = satQ();
  const pad = 30 * 1000;
  const from = Math.floor((new Date(p.aos).getTime() - pad) / 1000), to = Math.ceil((new Date(p.los).getTime() + pad) / 1000);
  try {
    const tr = await api('sat/track?sat=' + p.norad_id + '&' + q + '&from=' + from + '&to=' + to + '&step=' + Math.max(2, Math.ceil((to - from) / 600)));
    if (SAT.sel !== p) return;
    SAT.track = tr.points || [];
  } catch (e) { showBanner(e.message); SAT.track = []; }
  satDrawPolar(null);
  satLoadCurve();
  satTick();
}

function satSigChanged() {
  const v = $('#sat-sig').value;
  if (v) $('#sat-f').value = satMHz(parseFloat(v), 4);
  const e = SAT.entry;
  $('#sat-notes').textContent = e ? [e.notes, (satTxList(e)[parseInt($('#sat-sig').selectedOptions[0] && $('#sat-sig').selectedOptions[0].dataset.idx, 10)] || {}).note, e.evidence].filter(Boolean).join(' · ') : '';
  $('#sat-fit-f').value = $('#sat-f').value;
  satLoadCurve();
  satTick();
}

function satFreq() { const f = parseFloat($('#sat-f').value.replace(',', '.')); return Number.isFinite(f) && f > 0 ? f * 1e6 : 0; }

async function satLoadCurve() {
  const p = SAT.sel, f = satFreq(), q = satQ();
  SAT.curve = [];
  if (!p || !f || !q) { satDrawDoppler(); return; }
  const from = Math.floor(new Date(p.aos).getTime() / 1000), to = Math.ceil(new Date(p.los).getTime() / 1000);
  try {
    const m = await api('sat/doppler?sat=' + p.norad_id + '&' + q + '&f=' + f + '&from=' + from + '&to=' + to + '&step=' + Math.max(2, Math.ceil((to - from) / 400)));
    if (SAT.sel !== p || satFreq() !== f) return;
    SAT.curve = m.points || [];
  } catch (e) { showBanner(e.message); }
  satDrawDoppler();
}

// ---------- live readout (once a second while the tab is on screen) ----------
async function satTick() {
  const p = SAT.sel, q = satQ();
  if (!p || !q || !satVisible()) return;
  const f = satFreq();
  try {
    const m = await api('sat/now?sat=' + p.norad_id + '&' + q + (f ? '&f=' + f : ''));
    if (SAT.sel !== p) return;
    const l = m.look;
    const live = $('#sat-live');
    if (m.above_horizon) live.textContent = t('sat.live', p.name, Math.round(l.az_deg) + '°', satCompass(l.az_deg), l.el_deg.toFixed(1), Units.dist(l.range_km));
    else live.textContent = t('sat.below', l.el_deg.toFixed(1), Units.dist(l.range_km));
    const tune = $('#sat-tune');
    if (f && f >= 24e6 && f <= 1766e6) tune.textContent = m.above_horizon ? t('sat.tune', satMHz(m.rx_hz, 4), satMHz(m.f_hz, 4), satKHz(m.doppler_hz)) : '';
    else tune.textContent = f ? t('sat.outrange') : t('sat.noF');
    satDrawPolar(l);
    satDrawDoppler(Date.now());
  } catch (_) { /* the banner shows connection problems; keep ticking */ }
  satLinTick();
}

async function satLinTick() {
  const p = SAT.sel, q = satQ(), e = SAT.entry;
  if (!p || !q || !e || $('#sat-lin-body').hidden) return;
  const lin = e.transmitters.filter((x) => x.transponder), tpi = parseInt($('#sat-lin-tp').value, 10) || 0, tp = lin[tpi] && lin[tpi].transponder;
  if (!tp) return;
  const f = tp.downlink_low_hz + (tp.downlink_high_hz - tp.downlink_low_hz) * (parseInt($('#sat-lin-pos').value, 10) / 1000);
  try {
    const m = await api('sat/linear?sat=' + p.norad_id + '&tp=' + tpi + '&f=' + Math.round(f) + '&' + q);
    const pl = m.plan;
    $('#sat-lin-res').textContent = t('sat.lin.res', satMHz(pl.uplink_hz, 4), satMHz(pl.downlink_hz, 4), satMHz(pl.rx_tune_hz, 4), satKHz(pl.down_shift_hz));
    $('#sat-lin-send').textContent = t('sat.lin.send', satMHz(pl.uplink_send_hz, 4), satKHz(pl.uplink_shift_hz));
    $('#sat-lin-inv').textContent = t(pl.inverting ? 'sat.lin.inv' : 'sat.lin.non');
  } catch (_) { /* ignore */ }
}

// ---------- drawing ----------
function satDrawPolar(look) {
  const c = $('#sat-polar');
  if (!c || !SAT.sel) return;
  const { ctx, w, h } = fitCanvas(c);
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2, R = Math.min(w, h) / 2 - 22;
  const dim = satColor('--dim', '#8b94a7'), line = satColor('--line', '#2a3242'), acc = satColor('--accent', '#4aa3ff'), txt = satColor('--text', '#e6e9ef'), ok = satColor('--ok', '#46d19a');
  const xy = (az, el) => { const r = R * (90 - Math.max(0, el)) / 90, a = (az - 90) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  ctx.lineWidth = 1; ctx.strokeStyle = line; ctx.fillStyle = dim; ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'left';
  [0, 30, 60].forEach((el) => { const r = R * (90 - el) / 90; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 2 * Math.PI); ctx.stroke(); if (el) ctx.fillText(el + '°', cx + 3, cy - r + 11); });
  for (let d = 0; d < 360; d += 45) { const a = (d - 90) * Math.PI / 180; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + R * Math.cos(a), cy + R * Math.sin(a)); ctx.stroke(); }
  ctx.textAlign = 'center'; ctx.fillStyle = txt;
  [['N', 0], ['E', 90], ['S', 180], ['W', 270]].forEach(([l, d]) => { const a = (d - 90) * Math.PI / 180; ctx.fillText(l, cx + (R + 12) * Math.cos(a), cy + (R + 12) * Math.sin(a) + 4); });
  const pts = SAT.track.filter((q) => q.el_deg >= 0);
  if (pts.length) {
    ctx.strokeStyle = acc; ctx.lineWidth = 2; ctx.beginPath();
    pts.forEach((q, i) => { const [x, y] = xy(q.az_deg, q.el_deg); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
    ctx.stroke();
    const a = xy(pts[0].az_deg, pts[0].el_deg), b = xy(pts[pts.length - 1].az_deg, pts[pts.length - 1].el_deg);
    ctx.fillStyle = ok; ctx.beginPath(); ctx.arc(a[0], a[1], 4, 0, 2 * Math.PI); ctx.fill();
    ctx.fillStyle = dim; ctx.beginPath(); ctx.arc(b[0], b[1], 4, 0, 2 * Math.PI); ctx.fill();
  }
  if (look && look.el_deg >= 0) {
    const [x, y] = xy(look.az_deg, look.el_deg);
    ctx.fillStyle = txt; ctx.beginPath(); ctx.arc(x, y, 6, 0, 2 * Math.PI); ctx.fill();
    ctx.strokeStyle = acc; ctx.lineWidth = 2; ctx.stroke();
  }
}

function satDrawDoppler(nowMs) {
  const c = $('#sat-dopc');
  if (!c) return;
  const { ctx, w, h } = fitCanvas(c);
  ctx.clearRect(0, 0, w, h);
  const dim = satColor('--dim', '#8b94a7'), line = satColor('--line', '#2a3242'), acc = satColor('--accent', '#4aa3ff'), txt = satColor('--text', '#e6e9ef');
  const pts = SAT.curve;
  if (pts.length < 2) { ctx.fillStyle = dim; ctx.font = '13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(t('sat.noF'), w / 2, h / 2); return; }
  const L = 52, B = 22, T = 8, Rr = 8, pw = w - L - Rr, ph = h - B - T;
  const t0 = new Date(pts[0].t).getTime(), t1 = new Date(pts[pts.length - 1].t).getTime();
  const max = Math.max(...pts.map((q) => Math.abs(q.shift_hz))) / 1000 || 1;
  const top = Math.ceil(max / (max > 10 ? 5 : 1)) * (max > 10 ? 5 : 1);
  const X = (ms) => L + pw * (ms - t0) / (t1 - t0), Y = (k) => T + ph * (1 - (k + top) / (2 * top));
  ctx.strokeStyle = line; ctx.fillStyle = dim; ctx.font = '11px system-ui, sans-serif'; ctx.lineWidth = 1; ctx.textAlign = 'right';
  [-top, 0, top].forEach((k) => { ctx.beginPath(); ctx.moveTo(L, Y(k)); ctx.lineTo(w - Rr, Y(k)); ctx.stroke(); ctx.fillText((k > 0 ? '+' : '') + k + ' kHz', L - 4, Y(k) + 4); });
  ctx.textAlign = 'center';
  ctx.fillText(new Date(t0).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), L, h - 6);
  ctx.fillText(new Date(t1).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), w - Rr - 8, h - 6);
  ctx.strokeStyle = acc; ctx.lineWidth = 2; ctx.beginPath();
  pts.forEach((q, i) => { const x = X(new Date(q.t).getTime()), y = Y(q.shift_hz / 1000); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
  ctx.stroke();
  if (nowMs && nowMs >= t0 && nowMs <= t1) {
    ctx.strokeStyle = txt; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(nowMs), T); ctx.lineTo(X(nowMs), T + ph); ctx.stroke();
  }
}

// ---------- element sets ----------
async function satAddTle() {
  const msg = $('#sat-tle-msg');
  msg.textContent = '';
  try {
    const m = await api('sat/tle', 'POST', { text: $('#sat-tle-text').value });
    msg.textContent = t('sat.tle.added', m.added) + (m.errors && m.errors.length ? ' ' + m.errors.join(' ') : '');
    $('#sat-tle-text').value = '';
    satRenderTle((await api('sat/tle')).groups, m.pasted);
    satLoadPasses();
  } catch (e) { msg.textContent = e.message; }
}
async function satClearTle() {
  try { await api('sat/tle', 'POST', { clear: true }); satRenderTle((await api('sat/tle')).groups, []); satLoadPasses(); } catch (e) { showBanner(e.message); }
}

// ---------- orbit check ----------
function satParseFit(text, nomHz) {
  const pts = []; let bad = 0, firstBad = 0;
  text.split(/\r?\n/).forEach((ln, i) => {
    const s = ln.trim();
    if (!s || s[0] === '#') return;
    const parts = s.split(/[,;\t ]+/);
    let ms = NaN;
    if (/^\d+(\.\d+)?$/.test(parts[0])) ms = parseFloat(parts[0]) * 1000; else ms = Date.parse(parts[0]);
    const v = parseFloat(parts[1]);
    if (!Number.isFinite(ms) || !Number.isFinite(v)) { if (!/[a-z]/i.test(parts[0]) || /^\d{4}-/.test(parts[0])) { bad++; if (!firstBad) firstBad = i + 1; } return; }
    pts.push({ t: new Date(ms).toISOString(), offset_hz: Math.abs(v) > 1e6 ? v - nomHz : v });
  });
  return { pts, bad, firstBad };
}
async function satFit() {
  const res = $('#sat-fit-res'), det = $('#sat-fit-detail');
  res.textContent = ''; det.textContent = '';
  const p = SAT.sel, q = satPos();
  if (!p) { res.textContent = t('sat.fit.need'); return; }
  if (!q) { res.textContent = t('sat.nopos'); return; }
  const f = parseFloat($('#sat-fit-f').value.replace(',', '.')) * 1e6;
  if (!Number.isFinite(f) || f <= 0) { res.textContent = t('sat.noF'); return; }
  const r = satParseFit($('#sat-fit-data').value, f);
  if (r.bad) det.textContent = t('sat.fit.bad', r.bad, r.firstBad);
  if (r.pts.length < 10) { res.textContent = t('sat.fit.few'); return; }
  let pts = r.pts;
  if (pts.length > 5000) { const k = Math.ceil(pts.length / 5000); pts = pts.filter((_, i) => i % k === 0); }
  try {
    const m = await api('sat/fit', 'POST', { sat: p.norad_id, f_hz: f, lat: q.lat, lon: q.lon, alt: q.alt, points: pts });
    const x = m.fit;
    if (x.at_limit) { res.textContent = t('sat.fit.limit'); return; }
    const dir = x.shift_s >= 0 ? 'sat.fit.ahead' : 'sat.fit.behind';
    res.textContent = t('sat.fit.res', t(dir, Math.abs(x.shift_s).toFixed(1)), x.offset_hz.toFixed(0), x.offset_ppm.toFixed(1), x.rms_hz.toFixed(0), x.rms_no_fit_hz.toFixed(0));
    det.textContent = [t('sat.fit.sigma', x.shift_sigma_s.toFixed(2)), det.textContent].filter(Boolean).join(' ');
  } catch (e) { res.textContent = e.message; }
}

// ---------- start ----------
SDR.onInit.push(() => {
  const f = $('#sat-filter');
  [['all', 'sat.f.all']].concat(SAT_FILTER_GROUPS.map((g) => [g, 'sat.f.' + g])).forEach(([v, k]) => { const o = document.createElement('option'); o.value = v; o.textContent = t(k); f.appendChild(o); });
  Persist.restore();
  const fillHome = () => api('home').then((h) => { if (h.set) { $('#sat-lat').value = h.lat.toFixed(3); $('#sat-lon').value = h.lon.toFixed(3); } }).catch(() => {});
  // The orbit data comes from the internet: it is asked for when a satellite page is on screen, not at every start of the page.
  const start = () => { SAT.started = true; fillHome().then(() => { if (satPos()) satLoadPasses(); else satLoadCatalog(); }); };
  fillHome();
  if (typeof IntersectionObserver === 'undefined') start();
  else {
    const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { io.disconnect(); start(); } });
    document.querySelectorAll('.card[data-tab="sat"]').forEach((c) => io.observe(c));
  }

  const sendHome = () => { const p = satPos(); if (p) api('home', 'POST', { lat: p.lat, lon: p.lon }).catch(() => {}); };
  ['#sat-lat', '#sat-lon', '#sat-alt', '#sat-minel', '#sat-hours', '#sat-filter', '#sat-inactive'].forEach((id) => $(id).addEventListener('change', () => {
    Persist.save($(id));
    if (id === '#sat-lat' || id === '#sat-lon') { sendHome(); ['lat', 'lon'].forEach((k) => { const o = $('#av-' + k); if (o) o.value = $('#sat-' + k).value; }); }
    clearTimeout(SAT.debounce); SAT.debounce = setTimeout(satLoadPasses, 400);
  }));
  $('#btn-sat-update').addEventListener('click', satLoadPasses);
  $('#btn-sat-here').addEventListener('click', () => {
    if (!navigator.geolocation) { showBanner(t('av.nogeo')); return; }
    navigator.geolocation.getCurrentPosition((p) => {
      $('#sat-lat').value = p.coords.latitude.toFixed(3); $('#sat-lon').value = p.coords.longitude.toFixed(3); // 3 decimals: about 100 m
      if (Number.isFinite(p.coords.altitude)) $('#sat-alt').value = Math.round(p.coords.altitude);
      ['#sat-lat', '#sat-lon', '#sat-alt'].forEach((id) => Persist.save($(id)));
      sendHome(); satLoadPasses();
    }, () => showBanner(t('av.nogeo')), { enableHighAccuracy: false, timeout: 15000 });
  });
  $('#btn-sat-tle-add').addEventListener('click', satAddTle);
  $('#btn-sat-tle-clear').addEventListener('click', satClearTle);
  $('#sat-sig').addEventListener('change', satSigChanged);
  $('#sat-f').addEventListener('change', () => { $('#sat-fit-f').value = $('#sat-f').value; satLoadCurve(); satTick(); });
  $('#sat-lin-tp').addEventListener('change', satLinTick);
  $('#sat-lin-pos').addEventListener('input', satLinTick);
  $('#btn-sat-fit').addEventListener('click', satFit);
  $('#sat-fit-file').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file || file.size > 2e6) return;
    const rd = new FileReader();
    rd.onload = () => { $('#sat-fit-data').value = String(rd.result); };
    rd.readAsText(file);
  });
  Units.watch(satTick);
  window.addEventListener('resize', () => { satDrawPolar(null); satDrawDoppler(Date.now()); });
  SAT.timer = setInterval(satTick, 1000);
});
SDR.onReconnect.push(() => { if (SAT.started && satPos()) satLoadPasses(); });
