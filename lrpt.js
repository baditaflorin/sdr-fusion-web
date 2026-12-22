// Meteor-M LRPT weather pictures (Satellites > Meteor LRPT). Decoding is done by the Go backend (internal/lrpt);
// this file starts the job, shows the receiver status and a constellation plot, and displays /api/lrpt/image while it grows.
// All numbers are put in the page with textContent; the picture is an <img> that points at the server.
'use strict';

addStrings({
  'sat.lrpt': 'Meteor LRPT',
  'lrpt.h': 'Meteor weather satellite pictures (LRPT)',
  'lrpt.preset': 'Satellite',
  'lrpt.preset.m23': 'Meteor-M2-3 (137.900 MHz)',
  'lrpt.preset.m24': 'Meteor-M2-4 (137.100 MHz)',
  'lrpt.preset.other': 'Other frequency',
  'lrpt.freq': 'Frequency (MHz)',
  'lrpt.gain': 'Gain (dB)',
  'lrpt.start': 'Receive a pass',
  'lrpt.stop': 'Stop',
  'lrpt.pass': 'Use the selected pass',
  'lrpt.pass.set': 'Pass: {0}{1}',
  'lrpt.pass.none': 'No pass is selected in the pass list.',
  'lrpt.save': 'Save pictures',
  'lrpt.clear': 'Clear',
  'lrpt.saved': 'Saved {0} files: {1}',
  'lrpt.help': 'Meteor-M satellites send colour weather pictures as a digital signal (offset QPSK, 72 kbit/s) that your dongle can decode. Start the receiver a minute before the satellite rises and leave it running until it sets (about 10 to 15 minutes). A small whip antenna gets only the middle of a high pass, and the picture will have gaps. A 137 MHz V-dipole or a quadrifilar helix (QFH) held outdoors with a clear sky is far better: it gives whole passes with few gaps. Meteor-M2-3 is on 137.900 MHz, Meteor-M2-4 on 137.100 MHz; the pass times are in the pass list. The interleaved 80 kbit/s mode that Meteor sometimes uses is not decoded.',
  'lrpt.status.h': 'Receiver',
  'lrpt.st.idle': 'Not running.',
  'lrpt.st.search': 'Listening, no satellite signal yet.',
  'lrpt.st.carrier': 'Signal found, looking for the frame pattern.',
  'lrpt.st.frames': 'Receiving pictures.',
  'lrpt.st.ended': 'Reception ended.',
  'lrpt.k.carrier': 'Signal lock',
  'lrpt.k.frame': 'Frame lock',
  'lrpt.k.offset': 'Frequency offset',
  'lrpt.k.snr': 'Signal to noise (Es/N0)',
  'lrpt.k.level': 'Input level',
  'lrpt.k.frames': 'Frames',
  'lrpt.k.rs': 'Error correction',
  'lrpt.k.segments': 'Picture strips',
  'lrpt.k.rows': 'Picture rows',
  'lrpt.k.sat': 'Satellite ID',
  'lrpt.yes': 'yes',
  'lrpt.no': 'no',
  'lrpt.v.frames': '{0} good, {1} lost ({2} per second)',
  'lrpt.v.rs': '{0} fixed, {1} not fixable',
  'lrpt.v.rows': '{0} ({1} per channel at most)',
  'lrpt.sat.m23': 'Meteor-M2-3',
  'lrpt.sat.m24': 'Meteor-M2-4',
  'lrpt.sat.unknown': 'number {0}',
  'lrpt.clip': 'The dongle input is overloaded ({0} % of samples at the limit). Lower the gain.',
  'lrpt.weak': 'The input level is very low ({0} %). Raise the gain.',
  'lrpt.const': 'Signal points (a good signal shows four tight dots)',
  'lrpt.pic.h': 'Picture',
  'lrpt.ch': 'Show',
  'lrpt.ch.rgb': 'Colour picture',
  'lrpt.ch.n': 'Channel {0}',
  'lrpt.part': 'Which pass',
  'lrpt.part.0': 'This pass',
  'lrpt.part.n': 'Earlier pass {0}',
  'lrpt.flip': 'Turn upside down',
  'lrpt.flip.hint': 'Satellites moving south to north send the picture upside down: tick this then.',
  'lrpt.stretch': 'Stronger contrast',
  'lrpt.none': 'No picture yet. Press “Receive a pass” shortly before the satellite rises.',
  'lrpt.rows': '{0} rows of 8 lines',
  'lrpt.fillnote': 'Strips that were not received are filled with the picture above them, so gaps look like smears. Channels 64 to 69 are different wavelengths: which one is visible light or infrared depends on the satellite.',
  'lrpt.alt': 'Meteor LRPT picture',
});

const LR = { rep: null, meta: null, running: false, shown: '', rows: 0, parts: 0, lastLoad: 0, timer: null, pass: null, pts: [], rgb: [0, 0, 0], height: 0 };
const LR_PRESETS = { m23: 137.9, m24: 137.1 };
const LR_NORAD = { 57166: 'lrpt.sat.m23', 59051: 'lrpt.sat.m24' };
const LR_REFRESH_MS = 4000;

function lrSatName(norad) { return LR_NORAD[norad] ? t(LR_NORAD[norad]) : t('lrpt.sat.unknown', norad); }

ExtUI.sub('sat', 'lrpt', 'sat.lrpt', 'lrpt');

ExtUI.card({
  tab: 'sat', sub: 'lrpt', side: 'aside', id: 'lrpt-ctl', title: 'lrpt.h',
  html: `
    <div class="row2">
      <label><span data-i18n="lrpt.preset"></span><select id="lr-preset" data-persist>
        <option value="m23" data-i18n="lrpt.preset.m23"></option>
        <option value="m24" data-i18n="lrpt.preset.m24"></option>
        <option value="other" data-i18n="lrpt.preset.other"></option>
      </select></label>
      <label><span data-i18n="lrpt.freq"></span><input id="lr-freq" data-persist type="number" inputmode="decimal" step="any" value="137.9"></label>
    </div>
    <div class="row2">
      <label><span data-i18n="lrpt.gain"></span><input id="lr-gain" data-persist type="number" inputmode="numeric" min="0" max="50" step="1" value="40"></label>
    </div>
    <div class="btns">
      <button id="btn-lrpt" class="primary" data-i18n="lrpt.start"></button>
      <button id="btn-lrpt-pass" data-i18n="lrpt.pass" hidden></button>
    </div>
    <div class="hint" id="lr-pass" hidden></div>
    <div class="btns">
      <button id="btn-lrpt-save" data-i18n="lrpt.save"></button>
      <button id="btn-lrpt-clear" data-i18n="lrpt.clear"></button>
    </div>
    <div class="hint" id="lr-saved"></div>
    <div class="hint" data-i18n="lrpt.help"></div>`,
});

ExtUI.card({
  tab: 'sat', sub: 'lrpt', side: 'aside', id: 'lrpt-status', title: 'lrpt.status.h',
  html: `
    <div id="lr-state" class="hint" style="margin-top:0"></div>
    <dl class="kv" id="lr-kv"></dl>
    <div class="hint warn" id="lr-warn" hidden></div>
    <canvas id="lr-const" data-h="170" style="width:100%;display:block;margin-top:10px;background:#000;border-radius:6px"></canvas>
    <div class="hint" data-i18n="lrpt.const"></div>`,
});

ExtUI.card({
  tab: 'sat', sub: 'lrpt', side: 'main', id: 'lrpt-pic', title: 'lrpt.pic.h',
  html: `
    <div class="row2">
      <label><span data-i18n="lrpt.ch"></span><select id="lr-ch"></select></label>
      <label><span data-i18n="lrpt.part"></span><select id="lr-part"></select></label>
    </div>
    <label class="chk"><input type="checkbox" id="lr-flip" data-persist> <span data-i18n="lrpt.flip"></span></label>
    <div class="hint" style="margin-top:0" data-i18n="lrpt.flip.hint"></div>
    <label class="chk"><input type="checkbox" id="lr-stretch" data-persist> <span data-i18n="lrpt.stretch"></span></label>
    <div id="lr-rows" class="hint"></div>
    <div id="lr-none" class="hint" data-i18n="lrpt.none"></div>
    <img id="lr-img" alt="" decoding="async" hidden style="display:block;width:100%;height:auto;background:#000;border-radius:4px;margin-top:8px">
    <div class="hint" data-i18n="lrpt.fillnote"></div>`,
});

function lrYes(b) { return t(b ? 'lrpt.yes' : 'lrpt.no'); }

function lrRow(tb, k, v) {
  const a = document.createElement('dt'); a.textContent = t(k);
  const b = document.createElement('dd'); b.textContent = v;
  tb.append(a, b);
}

function lrDrawConst() {
  const c = $('#lr-const');
  if (!c || !c.clientWidth) return;
  const { ctx, w, h } = fitCanvas(c);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#333'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
  const s = Math.min(w, h) / 2 / 160, n = LR.pts.length;
  LR.pts.forEach((p, i) => {
    ctx.fillStyle = 'rgba(80,220,120,' + (0.15 + 0.7 * (i / Math.max(1, n))).toFixed(2) + ')';
    ctx.fillRect(w / 2 + p[0] * s - 1, h / 2 - p[1] * s - 1, 2.5, 2.5);
  });
}

function lrStateText() {
  const r = LR.rep;
  if (!LR.running) return t(r && r.frames > 0 ? 'lrpt.st.ended' : 'lrpt.st.idle');
  if (!r || !r.demod_lock) return t('lrpt.st.search');
  return t(r.frame_lock ? 'lrpt.st.frames' : 'lrpt.st.carrier');
}

function lrRender() {
  const r = LR.rep;
  $('#lr-state').textContent = lrStateText();
  const tb = $('#lr-kv');
  tb.textContent = '';
  const warn = $('#lr-warn');
  warn.hidden = true;
  if (r) {
    const maxRows = (r.channels || []).reduce((m, c) => Math.max(m, c.rows), 0);
    lrRow(tb, 'lrpt.k.carrier', lrYes(r.demod_lock) + ' (' + Math.round(100 * r.lock) + ' %)');
    lrRow(tb, 'lrpt.k.frame', lrYes(r.frame_lock));
    lrRow(tb, 'lrpt.k.offset', Math.round(r.offset_hz) + ' Hz');
    lrRow(tb, 'lrpt.k.snr', r.demod_lock ? r.snr_db.toFixed(1) + ' dB' : '–');
    lrRow(tb, 'lrpt.k.level', r.level_pct.toFixed(0) + ' %');
    lrRow(tb, 'lrpt.k.frames', t('lrpt.v.frames', r.frames, r.bad_frames, r.frames_per_s.toFixed(1)));
    lrRow(tb, 'lrpt.k.rs', t('lrpt.v.rs', r.rs_corrected, r.rs_failed));
    lrRow(tb, 'lrpt.k.segments', String(r.segments));
    lrRow(tb, 'lrpt.k.rows', t('lrpt.v.rows', r.rows, maxRows));
    if (r.scid) lrRow(tb, 'lrpt.k.sat', String(r.scid));
    if (r.saturation > 0.02) { warn.textContent = t('lrpt.clip', (100 * r.saturation).toFixed(0)); warn.hidden = false; }
    else if (LR.running && r.level_pct < 2) { warn.textContent = t('lrpt.weak', r.level_pct.toFixed(1)); warn.hidden = false; }
    if (r.scope_i && r.scope_i.length) {
      r.scope_i.forEach((x, i) => LR.pts.push([x, r.scope_q[i]]));
      if (LR.pts.length > 512) LR.pts.splice(0, LR.pts.length - 512);
    }
  }
  lrDrawConst();
}

function lrFillSelects() {
  const ch = $('#lr-ch'), cur = ch.value || 'rgb';
  const have = ((LR.rep && LR.rep.channels) || []).map((c) => String(c.apid));
  const want = ['rgb'].concat(have);
  if (ch.options.length !== want.length || [...ch.options].some((o, i) => o.value !== want[i])) {
    ch.textContent = '';
    want.forEach((v) => {
      const o = document.createElement('option');
      o.value = v; o.textContent = v === 'rgb' ? t('lrpt.ch.rgb') : t('lrpt.ch.n', v);
      ch.appendChild(o);
    });
    ch.value = want.includes(cur) ? cur : 'rgb';
  }
  const pt = $('#lr-part');
  if (pt.options.length !== LR.parts + 1) {
    const keep = pt.value || '0';
    pt.textContent = '';
    for (let i = 0; i <= LR.parts; i++) {
      const o = document.createElement('option');
      o.value = String(i); o.textContent = i === 0 ? t('lrpt.part.0') : t('lrpt.part.n', i);
      pt.appendChild(o);
    }
    pt.value = +keep <= LR.parts ? keep : '0';
  }
}

function lrUrl(tag) {
  const q = new URLSearchParams({ channel: $('#lr-ch').value || 'rgb', part: $('#lr-part').value || '0', t: tag });
  if ($('#lr-flip').checked) q.set('flip', '1');
  if ($('#lr-stretch').checked) q.set('stretch', '1');
  return '/api/lrpt/image?' + q.toString();
}

// load the picture when the number of rows (or the choice) changed, at most once per LR_REFRESH_MS
function lrLoadImage(force) {
  clearTimeout(LR.timer); LR.timer = null;
  const rows = LR.rows;
  const key = [$('#lr-ch').value, $('#lr-part').value, $('#lr-flip').checked, $('#lr-stretch').checked, rows, LR.rgb.join()].join('|');
  if (!force && key === LR.shown) return;
  if (!rows && $('#lr-part').value === '0') { $('#lr-img').hidden = true; $('#lr-none').hidden = false; return; }
  LR.lastLoad = Date.now();
  const pre = new Image();
  pre.onload = () => { const im = $('#lr-img'); im.src = pre.src; im.alt = t('lrpt.alt'); im.hidden = false; $('#lr-none').hidden = true; LR.shown = key; };
  pre.src = lrUrl(Date.now());
}

function lrSchedule(force) {
  const wait = LR.lastLoad + LR_REFRESH_MS - Date.now();
  if (force || wait <= 0) lrLoadImage(force);
  else if (!LR.timer) LR.timer = setTimeout(() => lrLoadImage(false), wait);
}

function lrApply(m) { // the state or an "lrpt" event
  LR.running = !!m.running;
  LR.meta = m.meta || null;
  LR.rep = m.report || null;
  LR.parts = m.parts || 0;
  LR.rgb = m.rgb || [0, 0, 0];
  LR.rows = LR.rep ? LR.rep.rows : 0;
  lrFillSelects();
  lrRender();
  $('#lr-rows').textContent = LR.rows ? t('lrpt.rows', LR.rows) : '';
  const b = $('#btn-lrpt');
  b.textContent = t(LR.running ? 'lrpt.stop' : 'lrpt.start');
  b.classList.toggle('recording', LR.running);
  const sv = $('#lr-saved');
  sv.textContent = m.saved && m.saved.length ? t('lrpt.saved', m.saved.length, m.saved.join(', ')) : '';
  lrSchedule(false);
}

async function lrRefresh() {
  try { lrApply(await api('lrpt/state')); } catch (_) { /* server not reachable: the connection banner says so */ }
}

// The pass list (sat.js) may offer the selected pass: window.SatUI.selectedPass() -> {norad, name, aos}, aos as an
// ISO time string, a Date or milliseconds; null when nothing is selected. Without it the button stays hidden.
function lrSelectedPass() {
  try {
    const p = window.SatUI && typeof window.SatUI.selectedPass === 'function' ? window.SatUI.selectedPass() : null;
    if (!p || !p.norad) return null;
    let aos = '';
    if (p.aos) { const d = new Date(p.aos); if (!isNaN(d)) aos = d.toISOString(); }
    return { norad: parseInt(p.norad, 10), name: p.name || '', aos };
  } catch (_) { return null; }
}

function lrShowPass() {
  const el = $('#lr-pass');
  if (!LR.pass) { el.hidden = true; return; }
  el.hidden = false;
  el.textContent = t('lrpt.pass.set', LR.pass.name || lrSatName(LR.pass.norad), LR.pass.aos ? ' · ' + new Date(LR.pass.aos).toLocaleString() : '');
}

SDR.onEvent.lrpt = lrApply;
SDR.onEvent.lrpt_clear = () => { LR.pts = []; LR.shown = ''; lrRefresh(); };
SDR.onReconnect.push(lrRefresh);
SDR.onStatus.push((st) => {
  const b = $('#btn-lrpt');
  if (!b) return;
  const on = st.state === 'lrpt';
  b.textContent = t(on ? 'lrpt.stop' : 'lrpt.start');
  b.classList.toggle('recording', on);
  const pb = $('#btn-lrpt-pass');
  if (pb) pb.hidden = !(window.SatUI && typeof window.SatUI.selectedPass === 'function');
  if (!on && LR.running) lrRefresh(); // the job ended: fetch the final state and picture
});

SDR.onInit.push(() => {
  const preset = $('#lr-preset'), freq = $('#lr-freq');
  const syncFreq = () => { if (LR_PRESETS[preset.value]) { freq.value = String(LR_PRESETS[preset.value]); Persist.save(freq); } };
  const syncPreset = () => {
    const f = parseFloat(freq.value);
    const k = Object.keys(LR_PRESETS).find((n) => Math.abs(LR_PRESETS[n] - f) < 0.0005);
    preset.value = k || 'other'; Persist.save(preset);
  };
  preset.addEventListener('change', syncFreq);
  freq.addEventListener('input', syncPreset);
  syncPreset();

  $('#btn-lrpt').addEventListener('click', async () => {
    try {
      if (S.status && S.status.state === 'lrpt') { await api('stop', 'POST'); return; }
      const g = parseFloat($('#lr-gain').value), f = parseFloat(freq.value);
      const body = { freq_hz: Math.round(f * MHZ), gain: Number.isFinite(g) ? g : undefined };
      if (LR.pass) { body.norad = LR.pass.norad; if (LR.pass.aos) body.aos = LR.pass.aos; }
      LR.pts = []; LR.shown = '';
      await api('lrpt', 'POST', body);
    } catch (e) { showBanner(e.message); }
  });
  $('#btn-lrpt-pass').addEventListener('click', () => {
    const p = lrSelectedPass();
    if (!p) { LR.pass = null; lrShowPass(); showBanner(t('lrpt.pass.none')); return; }
    showBanner('');
    LR.pass = p;
    const k = Object.keys(LR_NORAD).find((n) => +n === p.norad);
    if (k) { preset.value = +k === 57166 ? 'm23' : 'm24'; syncFreq(); }
    lrShowPass();
  });
  $('#btn-lrpt-save').addEventListener('click', async () => {
    try {
      const r = await api('lrpt/save', 'POST', { part: parseInt($('#lr-part').value, 10) || 0, flip: $('#lr-flip').checked });
      $('#lr-saved').textContent = t('lrpt.saved', r.files.length, r.files.join(', '));
    } catch (e) { showBanner(e.message); }
  });
  $('#btn-lrpt-clear').addEventListener('click', () => api('lrpt/clear', 'POST').catch((e) => showBanner(e.message)));
  ['#lr-ch', '#lr-part', '#lr-flip', '#lr-stretch'].forEach((s) => $(s).addEventListener('change', () => lrSchedule(true)));
  window.addEventListener('resize', lrDrawConst);
  lrRefresh();
});
