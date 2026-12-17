// Satellite data links and distress beacons (Satellites > Data): CubeSat telemetry (AX.25 packets from AFSK, BPSK and
// GMSK downlinks) and 406 MHz emergency beacons (Cospas-Sarsat). Decoding is done by the Go backend
// (internal/cubesat, internal/cospas, internal/server/satdata.go); this file starts the jobs and shows the frames and
// bursts. Everything decoded is put in the page with textContent. Nothing is ever sent to the internet from here:
// the export buttons only download a file.
'use strict';

addStrings({
  'sat.data': 'Data',
  'sdat.cub.h': 'CubeSat telemetry',
  'sdat.freq': 'Frequency (MHz)',
  'sdat.mode': 'Signal type',
  'sdat.mode.auto': 'Automatic (1200 AFSK, 1200 BPSK, 9600 GMSK)',
  'sdat.mode.afsk1200': '1200 baud AFSK (like APRS)',
  'sdat.mode.bpsk1200': '1200 baud BPSK',
  'sdat.mode.bpsk2400': '2400 baud BPSK',
  'sdat.mode.bpsk4800': '4800 baud BPSK',
  'sdat.mode.gmsk2400': '2400 baud GMSK/GFSK',
  'sdat.mode.gmsk4800': '4800 baud GMSK/GFSK',
  'sdat.mode.gmsk9600': '9600 baud GMSK/GFSK',
  'sdat.norad': 'Satellite number (NORAD, optional)',
  'sdat.gain': 'Gain (dB)',
  'sdat.start': 'Listen',
  'sdat.stop': 'Stop',
  'sdat.clear': 'Clear',
  'sdat.pass': 'Use the selected pass',
  'sdat.pass.none': 'No pass is selected in the pass list.',
  'sdat.pass.set': 'Satellite number set to {0}. Set the frequency yourself: it depends on the satellite.',
  'sdat.try': 'Try with a made-up signal',
  'sdat.try.done': 'Made-up signal: {0} of {1} frames decoded. This only shows that the decoder works.',
  'sdat.try.cos': 'Made-up signal: {0} of {1} beacons decoded. This only shows that the decoder works.',
  'sdat.cub.help': 'Small amateur satellites send their status as short data packets (AX.25) on 145.8 MHz or 435-438 MHz. Pick the frequency from the satellite’s own page, start the receiver shortly before it rises and enter its satellite number if you want your recording marked with it. A whip antenna hears only the strongest passes; a small Yagi or a turnstile is far better. A packet is shown only when its check code is right. What the data bytes mean is different for every satellite and is not decoded here: they are shown as text (when readable) and as hex. Every decoder was tested with made-up signals only, not with a real satellite.',
  'sdat.cub.state': 'Receiver',
  'sdat.cub.idle': 'Not running.',
  'sdat.cub.run': '{0} s listened, {1} packets, {2} with a wrong check code (dropped).',
  'sdat.mstat': '{0}: {1} packets, carrier {2}',
  'sdat.carrier.yes': 'found',
  'sdat.carrier.no': 'not found',
  'sdat.cub.frames.h': 'Packets received',
  'sdat.col.time': 'Time',
  'sdat.col.mode': 'Type',
  'sdat.col.from': 'From',
  'sdat.col.to': 'To',
  'sdat.col.kind': 'Kind',
  'sdat.col.info': 'Content',
  'sdat.col.level': 'Level (dBFS)',
  'sdat.col.off': 'Offset (Hz)',
  'sdat.col.norad': 'Sat.',
  'sdat.none.cub': 'No packets yet.',
  'sdat.count.cub': '{0} packets (the newest {1} shown)',
  'sdat.exp.h': 'Export your packets',
  'sdat.exp.call': 'Your station name (call sign)',
  'sdat.exp.loc': 'Your locator (like KN06ie)',
  'sdat.exp.norad': 'Satellite number for packets without one',
  'sdat.exp.sids': 'Download SiDS file',
  'sdat.exp.csv': 'Download CSV',
  'sdat.exp.hex': 'Download hex list',
  'sdat.exp.help': 'These buttons only make a file on your own computer. Nothing is sent anywhere. To share your packets with a satellite team or the SatNOGS database, send the SiDS file there yourself. A SiDS record needs the satellite number and your station name; the locator is rounded to the middle of its square, so a 6-character locator gives about 5 km of position.',
  'sdat.exp.need': 'Enter your station name first.',
  'sdat.cos.h': '406 MHz distress beacons',
  'sdat.cos.freq': 'Frequency (MHz)',
  'sdat.cos.help': 'Emergency beacons (EPIRB, ELT, PLB) send a short digital message on 406 MHz about every 50 seconds when they are switched on. Real beacons are almost never on the air: a few are tested at set times, and a real activation is an emergency (do not switch one on, and call the rescue centre if you hear one). This receiver watches the whole 406.0-406.1 MHz band at once, tuned to 406.0525 MHz so the dongle’s own centre spike stays off the beacon channels. It shows the 15-character beacon ID, the country, the kind of beacon and, for some beacon types, the position it sends. Messages are checked with the two error-correcting codes (BCH) of the Cospas-Sarsat specification and shown only when they check. The decoder was tested with made-up signals only: nothing has been heard on the air.',
  'sdat.cos.state': 'Receiver',
  'sdat.cos.idle': 'Not running.',
  'sdat.cos.run': '{0} s listened, {1} carriers examined, {2} decoded.',
  'sdat.cos.bursts.h': 'Beacon messages received',
  'sdat.col.id': 'Beacon ID',
  'sdat.col.country': 'Country',
  'sdat.col.proto': 'Kind',
  'sdat.col.pos': 'Position',
  'sdat.col.snr': 'Signal to noise (dB)',
  'sdat.col.flags': 'Notes',
  'sdat.none.cos': 'No beacon heard. That is normal: beacons are almost never on the air.',
  'sdat.count.cos': '{0} messages',
  'sdat.flag.test': 'self-test',
  'sdat.flag.testproto': 'test protocol',
  'sdat.flag.fixed': '{0} bit errors repaired',
  'sdat.flag.inv': 'phase reversed',
  'sdat.flag.nopos2': 'second part damaged',
  'sdat.cos.rej': 'Examined but not decoded: {0}',
  'sdat.cos.seen.h': 'Last carriers examined',
  'sdat.verify.h': 'What has been checked',
  'sdat.verify': 'CubeSat: all signal types were checked with made-up signals only. The frame check and the address layout are shared with the tested APRS decoder; the SiDS fields were compared with the convention text. 406 MHz: the error-correcting codes and one worked example were checked against the Cospas-Sarsat text; the radio part was checked with made-up bursts only; the country list is copied from a secondary source. Nothing has been heard on the air yet.',
});

const SATD = { frames: [], bursts: [], cub: null, cos: null, timer: null };
const SATD_SHOW = 100;

ExtUI.sub('sat', 'data', 'sat.data', 'cubesat cospas');

ExtUI.card({
  tab: 'sat', sub: 'data', side: 'aside', id: 'sdat-cub-ctl', title: 'sdat.cub.h',
  html: `
    <div class="row2">
      <label><span data-i18n="sdat.freq"></span><input id="sdat-freq" data-persist type="number" inputmode="decimal" step="any" value="437.5"></label>
      <label><span data-i18n="sdat.gain"></span><input id="sdat-gain" data-persist type="number" inputmode="decimal" step="any" value="40"></label>
    </div>
    <div class="row2">
      <label><span data-i18n="sdat.mode"></span><select id="sdat-mode" data-persist>
        <option value="auto" data-i18n="sdat.mode.auto"></option>
        <option value="afsk1200" data-i18n="sdat.mode.afsk1200"></option>
        <option value="bpsk1200" data-i18n="sdat.mode.bpsk1200"></option>
        <option value="bpsk2400" data-i18n="sdat.mode.bpsk2400"></option>
        <option value="bpsk4800" data-i18n="sdat.mode.bpsk4800"></option>
        <option value="gmsk2400" data-i18n="sdat.mode.gmsk2400"></option>
        <option value="gmsk4800" data-i18n="sdat.mode.gmsk4800"></option>
        <option value="gmsk9600" data-i18n="sdat.mode.gmsk9600"></option>
      </select></label>
      <label><span data-i18n="sdat.norad"></span><input id="sdat-norad" data-persist type="number" inputmode="numeric" min="0" max="999999" step="1" value="0"></label>
    </div>
    <div class="btns">
      <button id="btn-cubesat" class="primary" type="button" data-i18n="sdat.start"></button>
      <button id="btn-cubesat-clear" type="button" data-i18n="sdat.clear"></button>
      <button id="btn-cubesat-pass" type="button" data-i18n="sdat.pass" hidden></button>
      <button id="btn-cubesat-try" type="button" data-i18n="sdat.try"></button>
    </div>
    <div class="hint" id="sdat-cub-state"></div>
    <div class="hint" id="sdat-cub-modes"></div>
    <div class="hint" id="sdat-cub-msg"></div>
    <div class="hint" data-i18n="sdat.cub.help"></div>`,
});

ExtUI.card({
  tab: 'sat', sub: 'data', side: 'aside', id: 'sdat-exp', title: 'sdat.exp.h',
  html: `
    <div class="row2">
      <label><span data-i18n="sdat.exp.call"></span><input id="sdat-call" data-persist type="text" maxlength="20" autocomplete="off" spellcheck="false"></label>
      <label><span data-i18n="sdat.exp.loc"></span><input id="sdat-loc" data-persist type="text" maxlength="6" autocomplete="off" spellcheck="false" placeholder="KN06ie"></label>
    </div>
    <label><span data-i18n="sdat.exp.norad"></span><input id="sdat-exp-norad" data-persist type="number" inputmode="numeric" min="0" max="999999" step="1" value="0"></label>
    <div class="btns">
      <button id="btn-sdat-sids" type="button" data-i18n="sdat.exp.sids"></button>
      <button id="btn-sdat-csv" type="button" data-i18n="sdat.exp.csv"></button>
      <button id="btn-sdat-hex" type="button" data-i18n="sdat.exp.hex"></button>
    </div>
    <div class="hint" data-i18n="sdat.exp.help"></div>`,
});

ExtUI.card({
  tab: 'sat', sub: 'data', side: 'aside', id: 'sdat-cos-ctl', title: 'sdat.cos.h',
  html: `
    <div class="row2">
      <label><span data-i18n="sdat.cos.freq"></span><input id="sdat-cos-freq" data-persist type="number" inputmode="decimal" step="any" value="406.0525"></label>
      <label><span data-i18n="sdat.gain"></span><input id="sdat-cos-gain" data-persist type="number" inputmode="decimal" step="any" value="40"></label>
    </div>
    <div class="btns">
      <button id="btn-cospas" class="primary" type="button" data-i18n="sdat.start"></button>
      <button id="btn-cospas-clear" type="button" data-i18n="sdat.clear"></button>
      <button id="btn-cospas-try" type="button" data-i18n="sdat.try"></button>
    </div>
    <div class="hint" id="sdat-cos-state"></div>
    <div class="hint" id="sdat-cos-rej"></div>
    <div class="hint" id="sdat-cos-msg"></div>
    <div class="hint" data-i18n="sdat.cos.help"></div>`,
});

ExtUI.card({
  tab: 'sat', sub: 'data', side: 'main', id: 'sdat-cub-list', title: 'sdat.cub.frames.h',
  html: `
    <p id="sdat-cub-count" class="dim"></p>
    <div class="tbl-wrap tbl-cards"><table id="sdat-cub-tbl"><thead><tr>
      <th data-i18n="sdat.col.time"></th><th data-i18n="sdat.col.mode"></th><th data-i18n="sdat.col.norad"></th>
      <th data-i18n="sdat.col.from"></th><th data-i18n="sdat.col.to"></th><th data-i18n="sdat.col.kind"></th>
      <th data-i18n="sdat.col.info"></th><th data-i18n="sdat.col.level"></th><th data-i18n="sdat.col.off"></th>
    </tr></thead><tbody></tbody></table></div>
    <p id="sdat-cub-none" class="dim" data-i18n="sdat.none.cub"></p>`,
});

ExtUI.card({
  tab: 'sat', sub: 'data', side: 'main', id: 'sdat-cos-list', title: 'sdat.cos.bursts.h',
  html: `
    <p id="sdat-cos-count" class="dim"></p>
    <div class="tbl-wrap tbl-cards"><table id="sdat-cos-tbl"><thead><tr>
      <th data-i18n="sdat.col.time"></th><th data-i18n="sdat.col.id"></th><th data-i18n="sdat.col.country"></th>
      <th data-i18n="sdat.col.proto"></th><th data-i18n="sdat.col.pos"></th><th data-i18n="sdat.col.snr"></th>
      <th data-i18n="sdat.col.off"></th><th data-i18n="sdat.col.flags"></th>
    </tr></thead><tbody></tbody></table></div>
    <p id="sdat-cos-none" class="dim" data-i18n="sdat.none.cos"></p>
    <p class="dim" id="sdat-cos-seen"></p>`,
});

ExtUI.card({
  tab: 'sat', sub: 'data', side: 'main', id: 'sdat-verify', title: 'sdat.verify.h',
  html: '<div class="hint" data-i18n="sdat.verify"></div>',
});

// ---------- helpers ----------

function sdatTime(iso) {
  const d = new Date(iso);
  return isNaN(d) ? '' : d.toLocaleTimeString();
}

function sdatRow(tb, cells) {
  const tr = document.createElement('tr');
  cells.forEach((c) => { const td = document.createElement('td'); td.textContent = c; tr.appendChild(td); });
  tb.appendChild(tr);
  return tr;
}

function sdatHexHead(hex, n) {
  hex = hex || '';
  return hex.length > 2 * n ? hex.slice(0, 2 * n) + '…' : hex;
}

// ---------- CubeSat ----------

function sdatRenderFrames() {
  const tb = $('#sdat-cub-tbl tbody');
  tb.textContent = '';
  const list = SATD.frames.slice(-SATD_SHOW).reverse();
  list.forEach((f) => {
    const a = f.ax25;
    const info = f.text || (a ? sdatHexHead(f.hex, 24) : sdatHexHead(f.hex, 24));
    const tr = sdatRow(tb, [sdatTime(f.time), f.mode, f.norad ? String(f.norad) : '–', a ? a.src : '–', a ? a.dst : '–',
      a ? (a.name || a.kind) : '–', info, f.level_db === undefined ? '' : Number(f.level_db).toFixed(1), String(Math.round(f.offset_hz || 0))]);
    tr.title = f.aprs || f.hex || ''; // the whole frame as hex (or the APRS line) on hover
  });
  $('#sdat-cub-none').hidden = SATD.frames.length > 0;
  $('#sdat-cub-count').textContent = SATD.frames.length ? t('sdat.count.cub', SATD.frames.length, list.length) : '';
}

function sdatRenderCubState() {
  const r = SATD.cub, run = S.status && S.status.state === 'cubesat';
  $('#sdat-cub-state').textContent = run && r ? t('sdat.cub.run', Math.round(r.seconds || 0), r.frames || 0, r.bad_fcs || 0) : t('sdat.cub.idle');
  const ms = $('#sdat-cub-modes');
  ms.textContent = run && r && r.modes ? r.modes.map((m) => t('sdat.mstat', m.mode, m.frames, t(m.locked ? 'sdat.carrier.yes' : 'sdat.carrier.no'))).join(' · ') : '';
}

SDR.onEvent.cubesat = (m) => { SATD.cub = m.report || null; sdatRenderCubState(); };
SDR.onEvent.cubesat_frame = (m) => {
  if (!m || !m.frame) return;
  SATD.frames.push(m.frame);
  if (SATD.frames.length > 500) SATD.frames.shift();
  sdatRenderFrames();
};
SDR.onEvent.cubesat_clear = () => { SATD.frames = []; sdatRenderFrames(); };

async function sdatLoadFrames() {
  try {
    const r = await api('cubesat/frames');
    SATD.frames = r.frames || [];
    SATD.cub = r.report || null;
    sdatRenderFrames();
    sdatRenderCubState();
  } catch (_) { /* the connection banner says so */ }
}

// ---------- 406 MHz ----------

function sdatPos(b) {
  if (b.position) return b.position.lat.toFixed(4) + ', ' + b.position.lon.toFixed(4) + ' (' + b.position.source + ')';
  return b.position_note || '–';
}

function sdatFlags(d) {
  const b = d.beacon, f = [];
  if (b.self_test) f.push(t('sdat.flag.test'));
  if (b.test_protocol) f.push(t('sdat.flag.testproto'));
  if (b.corrected_pdf1 || b.corrected_pdf2) f.push(t('sdat.flag.fixed', b.corrected_pdf1 + b.corrected_pdf2));
  if (d.inverted) f.push(t('sdat.flag.inv'));
  if (b.format === 'long' && !b.pdf2_ok) f.push(t('sdat.flag.nopos2'));
  return f.join(', ');
}

function sdatRenderBursts() {
  const tb = $('#sdat-cos-tbl tbody');
  tb.textContent = '';
  SATD.bursts.slice(-SATD_SHOW).reverse().forEach((d) => {
    const b = d.beacon;
    sdatRow(tb, [sdatTime(d.time), b.id, b.country + ' (' + b.mid + ')', b.protocol, sdatPos(b), Number(d.snr_db).toFixed(1), String(Math.round(d.offset_hz)), sdatFlags(d)]);
  });
  $('#sdat-cos-none').hidden = SATD.bursts.length > 0;
  $('#sdat-cos-count').textContent = SATD.bursts.length ? t('sdat.count.cos', SATD.bursts.length) : '';
}

function sdatRenderCosState() {
  const r = SATD.cos, run = S.status && S.status.state === 'cospas';
  $('#sdat-cos-state').textContent = run && r ? t('sdat.cos.run', Math.round(r.seconds || 0), r.bursts || 0, r.decoded || 0) : t('sdat.cos.idle');
  const rej = r && r.rejected ? Object.keys(r.rejected).map((k) => r.rejected[k] + '× ' + k).join('; ') : '';
  $('#sdat-cos-rej').textContent = rej ? t('sdat.cos.rej', rej) : '';
  const seen = r && r.seen && r.seen.length ? r.seen.slice(-5).map((c) => (c.freq_hz ? (c.freq_hz / MHZ).toFixed(4) : Math.round(c.offset_hz) + ' Hz') + ': ' + c.outcome).join(' · ') : '';
  $('#sdat-cos-seen').textContent = seen ? t('sdat.cos.seen.h') + ' ' + seen : '';
}

SDR.onEvent.cospas = (m) => { SATD.cos = m.report || null; sdatRenderCosState(); };
SDR.onEvent.cospas_burst = (m) => {
  if (!m || !m.detection) return;
  SATD.bursts.push(m.detection);
  sdatRenderBursts();
};
SDR.onEvent.cospas_clear = () => { SATD.bursts = []; sdatRenderBursts(); };

async function sdatLoadBursts() {
  try {
    const r = await api('cospas/bursts');
    SATD.bursts = r.detections || [];
    SATD.cos = r.report || null;
    sdatRenderBursts();
    sdatRenderCosState();
  } catch (_) { /* the connection banner says so */ }
}

SDR.onReconnect.push(() => { sdatLoadFrames(); sdatLoadBursts(); });
SDR.onStatus.push((st) => {
  [['btn-cubesat', 'cubesat'], ['btn-cospas', 'cospas']].forEach(([id, kind]) => {
    const b = document.getElementById(id);
    if (!b) return;
    b.textContent = t(st.state === kind ? 'sdat.stop' : 'sdat.start');
    b.classList.toggle('recording', st.state === kind);
  });
  const pb = $('#btn-cubesat-pass');
  if (pb) pb.hidden = !(window.SatUI && typeof window.SatUI.selectedPass === 'function');
  sdatRenderCubState();
  sdatRenderCosState();
});

// ---------- downloads ----------

async function sdatDownload(format, name) {
  const call = $('#sdat-call').value.trim(), loc = $('#sdat-loc').value.trim();
  const norad = parseInt($('#sdat-exp-norad').value, 10);
  const q = new URLSearchParams({ format });
  if (format === 'sids') {
    if (!call) { showBanner(t('sdat.exp.need')); return; }
    q.set('callsign', call);
    if (loc) q.set('locator', loc);
  }
  if (norad > 0) q.set('norad', String(norad));
  try {
    const r = await fetch('/api/cubesat/export?' + q.toString());
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || r.statusText);
    const url = URL.createObjectURL(await r.blob());
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  } catch (e) { showBanner(e.message); }
}

// ---------- init ----------

function sdatSelectedNorad() {
  try {
    const p = window.SatUI && typeof window.SatUI.selectedPass === 'function' ? window.SatUI.selectedPass() : null;
    return p && p.norad ? parseInt(p.norad, 10) : 0;
  } catch (_) { return 0; }
}

SDR.onInit.push(() => {
  $('#btn-cubesat').addEventListener('click', async () => {
    try {
      if (S.status && S.status.state === 'cubesat') { await api('stop', 'POST'); return; }
      const f = parseFloat($('#sdat-freq').value) * MHZ, g = parseFloat($('#sdat-gain').value);
      const n = parseInt($('#sdat-norad').value, 10);
      await api('cubesat', 'POST', { freq_hz: f, mode: $('#sdat-mode').value, norad: n > 0 ? n : 0, gain: Number.isFinite(g) ? g : undefined });
    } catch (e) { showBanner(e.message); }
  });
  $('#btn-cubesat-clear').addEventListener('click', () => api('cubesat/clear', 'POST').catch((e) => showBanner(e.message)));
  $('#btn-cubesat-pass').addEventListener('click', async () => {
    const n = sdatSelectedNorad();
    if (!n) { $('#sdat-cub-msg').textContent = t('sdat.pass.none'); return; }
    $('#sdat-norad').value = String(n); Persist.save($('#sdat-norad'));
    $('#sdat-cub-msg').textContent = t('sdat.pass.set', n);
    api('cubesat/norad', 'POST', { norad: n }).catch((e) => showBanner(e.message));
  });
  $('#sdat-norad').addEventListener('change', () => {
    const n = parseInt($('#sdat-norad').value, 10);
    if (n >= 0) api('cubesat/norad', 'POST', { norad: n }).catch((e) => showBanner(e.message));
  });
  $('#btn-cubesat-try').addEventListener('click', async () => {
    try {
      const mode = $('#sdat-mode').value;
      const r = await api('cubesat/selftest', 'POST', { mode: mode === 'auto' ? 'afsk1200' : mode });
      $('#sdat-cub-msg').textContent = t('sdat.try.done', (r.frames || []).length, r.sent);
    } catch (e) { showBanner(e.message); }
  });
  $('#btn-sdat-sids').addEventListener('click', () => sdatDownload('sids', 'cubesat-sids.json'));
  $('#btn-sdat-csv').addEventListener('click', () => sdatDownload('csv', 'cubesat-frames.csv'));
  $('#btn-sdat-hex').addEventListener('click', () => sdatDownload('hex', 'cubesat-frames.txt'));

  $('#btn-cospas').addEventListener('click', async () => {
    try {
      if (S.status && S.status.state === 'cospas') { await api('stop', 'POST'); return; }
      const f = parseFloat($('#sdat-cos-freq').value) * MHZ, g = parseFloat($('#sdat-cos-gain').value);
      await api('cospas', 'POST', { freq_hz: f, gain: Number.isFinite(g) ? g : undefined });
    } catch (e) { showBanner(e.message); }
  });
  $('#btn-cospas-clear').addEventListener('click', () => api('cospas/clear', 'POST').catch((e) => showBanner(e.message)));
  $('#btn-cospas-try').addEventListener('click', async () => {
    try {
      const r = await api('cospas/selftest', 'POST', { second_beacon: true });
      $('#sdat-cos-msg').textContent = t('sdat.try.cos', (r.detections || []).length, r.sent);
    } catch (e) { showBanner(e.message); }
  });

  sdatLoadFrames();
  sdatLoadBursts();
  clearInterval(SATD.timer);
  SATD.timer = setInterval(() => { sdatRenderCubState(); sdatRenderCosState(); }, 5000);
  sdatRenderFrames();
  sdatRenderBursts();
  sdatRenderCubState();
  sdatRenderCosState();
});
