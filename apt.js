// NOAA weather satellite pictures (Satellites > NOAA APT). Decoding, calibration and the map work are done by the Go
// backend (internal/apt, internal/wximage, internal/server/apt.go); this file starts the job, shows the receiver status
// and displays /api/apt/image while it grows. All numbers are put in the page with textContent; the picture is an <img>
// that points at the server.
'use strict';

addStrings({
  'sat.apt': 'NOAA APT',
  'apt.h': 'NOAA weather pictures (APT)',
  'apt.preset': 'Satellite',
  'apt.preset.n19': 'NOAA 19 (137.100 MHz)',
  'apt.preset.n15': 'NOAA 15 (137.620 MHz)',
  'apt.preset.n18': 'NOAA 18 (137.9125 MHz)',
  'apt.preset.other': 'Other frequency',
  'apt.freq': 'Frequency (MHz)',
  'apt.gain': 'Gain (dB)',
  'apt.start': 'Receive a pass',
  'apt.stop': 'Stop',
  'apt.pass': 'Use the selected pass',
  'apt.pass.set': 'Pass: {0}{1}',
  'apt.pass.none': 'No pass is selected in the pass list.',
  'apt.save': 'Save picture',
  'apt.clear': 'Clear',
  'apt.saved': 'Saved: {0}',
  'apt.help': 'The old NOAA satellites send a plain analogue picture (APT) that a small dongle can receive. The pass is about 10 to 15 minutes: start the receiver a minute before the satellite rises and leave it running until it sets. The picture grows line by line, two lines per second. A small whip antenna gets only the middle of a high pass, with a lot of noise. A 137 MHz V-dipole (two 53 cm rods at 120 degrees, flat side up) or a quadrifilar helix (QFH) outdoors with a clear sky is far better. Pick the pass in the pass list first if you want the picture put on the map.',
  'apt.status.note': 'Which satellites still send: NOAA 15 and NOAA 18 were switched off in 2025, and NOAA 19 may be off as well or soon. The pass list marks the ones that are listed as working. If the receiver only ever shows noise, the satellite is probably not transmitting. Meteor LRPT (next tab) is the one that is still on the air.',
  'apt.status.h': 'Receiver',
  'apt.st.idle': 'Not running.',
  'apt.st.search': 'Listening, no satellite signal yet.',
  'apt.st.carrier': 'Signal found, looking for the line pattern.',
  'apt.st.lines': 'Receiving the picture.',
  'apt.st.ended': 'Reception ended.',
  'apt.st.file': 'Decoding the recording {0}.',
  'apt.k.lock': 'Line lock',
  'apt.k.lines': 'Lines',
  'apt.k.quality': 'Line quality',
  'apt.k.carrier': 'Carrier',
  'apt.k.offset': 'Frequency offset',
  'apt.k.snr': 'Signal to noise',
  'apt.k.level': 'Input level',
  'apt.k.a': 'Picture A (left)',
  'apt.k.b': 'Picture B (right)',
  'apt.k.pos': 'On the map',
  'apt.yes': 'yes',
  'apt.no': 'no',
  'apt.v.lines': '{0} ({1} good, {2} s)',
  'apt.v.ch': 'channel {0}: {1}',
  'apt.ch.unknown': 'not known yet (needs about 70 s of signal)',
  'apt.ch.1': 'visible light',
  'apt.ch.2': 'near infrared',
  'apt.ch.3A': 'short-wave infrared (daytime)',
  'apt.ch.3B': 'mid infrared',
  'apt.ch.4': 'thermal infrared',
  'apt.ch.5': 'thermal infrared',
  'apt.pic.h': 'Picture',
  'apt.view': 'Show',
  'apt.view.both': 'Both pictures with the measuring strips',
  'apt.view.a': 'Picture A only',
  'apt.view.b': 'Picture B only',
  'apt.view.thermal': 'Infrared in temperature colours',
  'apt.view.mcir': 'False colour (sea, land, cloud)',
  'apt.view.raw': 'Every line as received',
  'apt.overlay': 'Draw coasts, borders and a grid',
  'apt.map': 'Put the picture on a map (north up)',
  'apt.overlay.needs': 'The coast lines and the map need the satellite and the time of the pass: choose a pass in the pass list and press “Use the selected pass” before you start.',
  'apt.nomap': 'Not on the map: {0}.',
  'apt.none': 'No picture yet. Press “Receive a pass” shortly before the satellite rises.',
  'apt.fillnote': 'Wide dark stripes are places where the signal was lost. A pass moving north to south has the picture north-up; one moving south to north is upside down on the screen until it is put on the map.',
  'apt.alt': 'NOAA APT picture',
  'apt.clip': 'The dongle input is overloaded. Lower the gain.',
  'apt.weak': 'The input level is very low. Raise the gain.',
  'apt.file.h': 'Decode a recording',
  'apt.file.pick': 'Recording (.wav or .cu8)',
  'apt.file.go': 'Decode',
  'apt.file.none': 'No recordings. Record the pass first (Record tab), or save a WAV from another program.',
  'apt.file.help': 'A WAV of the demodulated audio (like from SDR++ or gqrx FM output) or a recording of the radio signal is decoded the same way.',
});

const APTS = { rep: null, running: false, shown: '', lastLoad: 0, timer: null, pass: null, positioned: false, note: '', source: '', lines: 0 };
const AP_PRESETS = { n19: 137.1, n15: 137.62, n18: 137.9125 };
const AP_NORAD = { 33591: 'apt.preset.n19', 25338: 'apt.preset.n15', 28654: 'apt.preset.n18' };
const AP_NAME = { 33591: 'NOAA 19', 25338: 'NOAA 15', 28654: 'NOAA 18' };
const AP_REFRESH_MS = 2500;

ExtUI.sub('sat', 'apt', 'sat.apt', 'apt');

ExtUI.card({
  tab: 'sat', sub: 'apt', side: 'aside', id: 'apt-ctl', title: 'apt.h',
  html: `
    <div class="row2">
      <label><span data-i18n="apt.preset"></span><select id="ap-preset" data-persist>
        <option value="n19" data-i18n="apt.preset.n19"></option>
        <option value="n15" data-i18n="apt.preset.n15"></option>
        <option value="n18" data-i18n="apt.preset.n18"></option>
        <option value="other" data-i18n="apt.preset.other"></option>
      </select></label>
      <label><span data-i18n="apt.freq"></span><input id="ap-freq" data-persist type="number" inputmode="decimal" step="any" value="137.1"></label>
    </div>
    <div class="row2">
      <label><span data-i18n="apt.gain"></span><input id="ap-gain" data-persist type="number" inputmode="numeric" min="0" max="50" step="1" value="40"></label>
    </div>
    <div class="btns">
      <button id="btn-apt" class="primary" data-i18n="apt.start"></button>
      <button id="btn-apt-pass" data-i18n="apt.pass" hidden></button>
    </div>
    <div class="hint" id="ap-pass" hidden></div>
    <div class="btns">
      <button id="btn-apt-save" data-i18n="apt.save"></button>
      <button id="btn-apt-clear" data-i18n="apt.clear"></button>
    </div>
    <div class="hint" id="ap-saved"></div>
    <div class="hint" data-i18n="apt.help"></div>
    <div class="hint" data-i18n="apt.status.note"></div>`,
});

ExtUI.card({
  tab: 'sat', sub: 'apt', side: 'aside', id: 'apt-status', title: 'apt.status.h',
  html: `
    <div id="ap-state" class="hint" style="margin-top:0"></div>
    <dl class="kv" id="ap-kv"></dl>
    <div class="hint warn" id="ap-warn" hidden></div>`,
});

ExtUI.card({
  tab: 'sat', sub: 'apt', side: 'aside', id: 'apt-file', title: 'apt.file.h',
  html: `
    <label><span data-i18n="apt.file.pick"></span><select id="ap-file"></select></label>
    <div class="btns"><button id="btn-apt-file" data-i18n="apt.file.go"></button></div>
    <div class="hint" id="ap-file-none" data-i18n="apt.file.none" hidden></div>
    <div class="hint" data-i18n="apt.file.help"></div>`,
});

ExtUI.card({
  tab: 'sat', sub: 'apt', side: 'main', id: 'apt-pic', title: 'apt.pic.h',
  html: `
    <div class="row2">
      <label><span data-i18n="apt.view"></span><select id="ap-view" data-persist>
        <option value="both" data-i18n="apt.view.both"></option>
        <option value="a" data-i18n="apt.view.a"></option>
        <option value="b" data-i18n="apt.view.b"></option>
        <option value="thermal" data-i18n="apt.view.thermal"></option>
        <option value="mcir" data-i18n="apt.view.mcir"></option>
        <option value="raw" data-i18n="apt.view.raw"></option>
      </select></label>
    </div>
    <label class="chk"><input type="checkbox" id="ap-overlay" data-persist> <span data-i18n="apt.overlay"></span></label>
    <label class="chk"><input type="checkbox" id="ap-map" data-persist> <span data-i18n="apt.map"></span></label>
    <div id="ap-needs" class="hint" data-i18n="apt.overlay.needs" hidden></div>
    <div id="ap-nomap" class="hint warn" hidden></div>
    <div id="ap-none" class="hint" data-i18n="apt.none"></div>
    <img id="ap-img" alt="" decoding="async" hidden style="display:block;width:100%;height:auto;background:#000;border-radius:4px;margin-top:8px">
    <div class="hint" data-i18n="apt.fillnote"></div>`,
});

function apYes(b) { return t(b ? 'apt.yes' : 'apt.no'); }

function apRow(tb, k, v) {
  const a = document.createElement('dt'); a.textContent = t(k);
  const b = document.createElement('dd'); b.textContent = v;
  tb.append(a, b);
}

function apChannel(c) {
  if (!c) return t('apt.ch.unknown');
  return t('apt.v.ch', c, t('apt.ch.' + c));
}

function apStateText() {
  const r = APTS.rep;
  if (!APTS.running) return t(r && r.lines > 0 ? 'apt.st.ended' : 'apt.st.idle');
  if (APTS.source && APTS.source !== 'radio') return t('apt.st.file', APTS.source);
  if (!r || !r.locked) return t(r && r.carrier ? 'apt.st.carrier' : 'apt.st.search');
  return t('apt.st.lines');
}

function aptRender() {
  const r = APTS.rep;
  $('#ap-state').textContent = apStateText();
  const tb = $('#ap-kv');
  tb.textContent = '';
  const warn = $('#ap-warn');
  warn.hidden = true;
  if (r) {
    apRow(tb, 'apt.k.lock', apYes(r.locked));
    apRow(tb, 'apt.k.lines', t('apt.v.lines', r.lines, r.valid_lines, Math.round(r.seconds)));
    apRow(tb, 'apt.k.quality', Math.round(100 * r.sync_quality) + ' %');
    if (r.has_rf) {
      apRow(tb, 'apt.k.carrier', apYes(r.carrier));
      apRow(tb, 'apt.k.offset', Math.round(r.offset_hz) + ' Hz');
      apRow(tb, 'apt.k.snr', r.carrier ? r.snr_db.toFixed(1) + ' dB' : '–');
      apRow(tb, 'apt.k.level', r.level_db.toFixed(0) + ' dB');
      if (APTS.running && r.level_db > -3) { warn.textContent = t('apt.clip'); warn.hidden = false; }
      else if (APTS.running && r.level_db < -60) { warn.textContent = t('apt.weak'); warn.hidden = false; }
    }
    apRow(tb, 'apt.k.a', apChannel(r.channel_a));
    apRow(tb, 'apt.k.b', apChannel(r.channel_b));
  }
  apRow(tb, 'apt.k.pos', apYes(APTS.positioned));
  const nm = $('#ap-nomap');
  const wants = $('#ap-overlay').checked || $('#ap-map').checked;
  nm.hidden = !(wants && !APTS.positioned && APTS.note);
  nm.textContent = APTS.note ? t('apt.nomap', APTS.note) : '';
  $('#ap-needs').hidden = !(wants && !APTS.positioned && !APTS.pass);
}

function apUrl(tag) {
  const q = new URLSearchParams({ view: $('#ap-view').value || 'both', t: tag });
  if ($('#ap-overlay').checked) q.set('overlay', '1');
  if ($('#ap-map').checked && $('#ap-view').value !== 'both' && $('#ap-view').value !== 'raw') q.set('map', '1');
  return '/api/apt/image?' + q.toString();
}

// load the picture when the number of lines (or the choice) changed, at most once per AP_REFRESH_MS
function apLoadImage(force) {
  clearTimeout(APTS.timer); APTS.timer = null;
  const key = [$('#ap-view').value, $('#ap-overlay').checked, $('#ap-map').checked, APTS.lines, APTS.positioned].join('|');
  if (!force && key === APTS.shown) return;
  if (!APTS.lines) { $('#ap-img').hidden = true; $('#ap-none').hidden = false; APTS.shown = ''; return; }
  APTS.lastLoad = Date.now();
  const pre = new Image();
  pre.onload = () => { const im = $('#ap-img'); im.src = pre.src; im.alt = t('apt.alt'); im.hidden = false; $('#ap-none').hidden = true; APTS.shown = key; };
  pre.src = apUrl(Date.now());
}

function apSchedule(force) {
  const wait = APTS.lastLoad + AP_REFRESH_MS - Date.now();
  if (force || wait <= 0) apLoadImage(force);
  else if (!APTS.timer) APTS.timer = setTimeout(() => apLoadImage(false), wait);
}

function apApply(m, running) { // the state or an "apt" event
  APTS.running = running === undefined ? !!m.running : running;
  APTS.rep = m.report || null;
  APTS.positioned = !!m.positioned;
  APTS.note = m.position_note || '';
  if (m.source !== undefined) APTS.source = m.source || '';
  APTS.lines = APTS.rep ? APTS.rep.lines : 0;
  aptRender();
  const b = $('#btn-apt');
  b.textContent = t(APTS.running ? 'apt.stop' : 'apt.start');
  b.classList.toggle('recording', APTS.running);
  if (m.saved !== undefined) $('#ap-saved').textContent = m.saved ? t('apt.saved', m.saved) : '';
  apSchedule(false);
}

async function apRefresh() {
  try { apApply(await api('apt/state')); } catch (_) { /* server not reachable: the connection banner says so */ }
}

// The pass list (sat.js) may offer the selected pass: window.SatUI.selectedPass() -> {norad, name, aos}, aos as an
// ISO time string, a Date or milliseconds; null when nothing is selected. Without it the button stays hidden.
function apSelectedPass() {
  try {
    const p = window.SatUI && typeof window.SatUI.selectedPass === 'function' ? window.SatUI.selectedPass() : null;
    if (!p || !p.norad) return null;
    let aos = '';
    if (p.aos) { const d = new Date(p.aos); if (!isNaN(d)) aos = d.toISOString(); }
    return { norad: parseInt(p.norad, 10), name: p.name || '', aos };
  } catch (_) { return null; }
}

function apShowPass() {
  const el = $('#ap-pass');
  if (!APTS.pass) { el.hidden = true; return; }
  el.hidden = false;
  el.textContent = t('apt.pass.set', APTS.pass.name || AP_NAME[APTS.pass.norad] || ('#' + APTS.pass.norad), APTS.pass.aos ? ' · ' + new Date(APTS.pass.aos).toLocaleString() : '');
}

async function apLoadFiles() {
  let r;
  try { r = await api('recordings'); } catch (_) { return; }
  const sel = $('#ap-file'), keep = sel.value;
  sel.textContent = '';
  (r.recordings || []).filter((e) => /\.(wav|cu8)$/i.test(e.name)).forEach((e) => {
    const o = document.createElement('option');
    o.value = e.name; o.textContent = e.name;
    sel.appendChild(o);
  });
  if (keep) sel.value = keep;
  $('#ap-file-none').hidden = sel.options.length > 0;
  $('#btn-apt-file').disabled = sel.options.length === 0;
}

SDR.onEvent.apt = (m) => apApply(m, true);
SDR.onEvent.recordings = apLoadFiles;
SDR.onReconnect.push(apRefresh);
SDR.onStatus.push((st) => {
  const b = $('#btn-apt');
  if (!b) return;
  const on = st.state === 'apt';
  b.textContent = t(on ? 'apt.stop' : 'apt.start');
  b.classList.toggle('recording', on);
  const pb = $('#btn-apt-pass');
  if (pb) pb.hidden = !(window.SatUI && typeof window.SatUI.selectedPass === 'function');
  if (!on && APTS.running) { APTS.running = false; apRefresh(); } // the job ended: fetch the final state and picture
});

SDR.onInit.push(() => {
  const preset = $('#ap-preset'), freq = $('#ap-freq');
  const syncFreq = () => { if (AP_PRESETS[preset.value]) { freq.value = String(AP_PRESETS[preset.value]); Persist.save(freq); } };
  const syncPreset = () => {
    const f = parseFloat(freq.value);
    const k = Object.keys(AP_PRESETS).find((n) => Math.abs(AP_PRESETS[n] - f) < 0.0005);
    preset.value = k || 'other'; Persist.save(preset);
  };
  preset.addEventListener('change', syncFreq);
  freq.addEventListener('input', syncPreset);
  syncPreset();

  $('#btn-apt').addEventListener('click', async () => {
    try {
      if (S.status && S.status.state === 'apt') { await api('stop', 'POST'); return; }
      const g = parseFloat($('#ap-gain').value), f = parseFloat(freq.value);
      const body = { freq_hz: Math.round(f * MHZ), gain: Number.isFinite(g) ? g : undefined };
      if (APTS.pass) { body.norad = APTS.pass.norad; if (APTS.pass.aos) body.aos = APTS.pass.aos; }
      APTS.shown = '';
      await api('apt', 'POST', body);
    } catch (e) { showBanner(e.message); }
  });
  $('#btn-apt-pass').addEventListener('click', () => {
    const p = apSelectedPass();
    if (!p) { APTS.pass = null; apShowPass(); showBanner(t('apt.pass.none')); return; }
    showBanner('');
    APTS.pass = p;
    const k = Object.keys(AP_NORAD).find((n) => +n === p.norad);
    if (k) { preset.value = { 33591: 'n19', 25338: 'n15', 28654: 'n18' }[k]; syncFreq(); }
    apShowPass();
    aptRender();
  });
  $('#btn-apt-save').addEventListener('click', async () => {
    try {
      const r = await api('apt/save', 'POST', {
        view: $('#ap-view').value, overlay: $('#ap-overlay').checked,
        map: $('#ap-map').checked && $('#ap-view').value !== 'both' && $('#ap-view').value !== 'raw',
      });
      $('#ap-saved').textContent = t('apt.saved', r.name);
    } catch (e) { showBanner(e.message); }
  });
  $('#btn-apt-clear').addEventListener('click', () => api('apt/clear', 'POST').then(apRefresh).catch((e) => showBanner(e.message)));
  $('#btn-apt-file').addEventListener('click', async () => {
    const name = $('#ap-file').value;
    if (!name) return;
    try {
      const body = { name };
      if (APTS.pass) { body.norad = APTS.pass.norad; if (APTS.pass.aos) body.aos = APTS.pass.aos; }
      APTS.shown = '';
      await api('apt/file', 'POST', body);
    } catch (e) { showBanner(e.message); }
  });
  ['#ap-view', '#ap-overlay', '#ap-map'].forEach((s) => $(s).addEventListener('change', () => { aptRender(); apSchedule(true); }));
  apLoadFiles();
  apRefresh();
});
