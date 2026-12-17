// Satellites tab, sub-tab "Data bursts": ORBCOMM data packets (137-138 MHz) and Iridium burst counting (1626 MHz).
// The Go packages internal/orbcomm and internal/iridium do the work; this file starts and stops the two jobs, keeps the
// tables and charts up to date from the "orbcomm" and "iridium" events and draws them. Decoded text goes in with
// textContent or canvas only, never innerHTML.
'use strict';

addStrings({
  'sat.burst': 'Data bursts',
  // ORBCOMM
  'lb.o.h': 'ORBCOMM satellite data (137-138 MHz)',
  'lb.o.freq': 'Frequency (MHz)',
  'lb.gain': 'Gain (dB)',
  'lb.start': 'Listen',
  'lb.stop': 'Stop',
  'lb.o.clear': 'Clear packets',
  'lb.o.help': 'ORBCOMM satellites send short data packets all the time, in the 137.2-137.8 MHz range. This listens to a 250 kHz wide window, lists every signal in it, and decodes the packets of the strongest data signal. The packets are shown as bytes, with their type named where public descriptions exist. Messages are coded or encrypted and are not read. A small whip antenna hears a satellite only when it is high in the sky, so be patient. Receive only.',
  'lb.o.badFreq': 'ORBCOMM is between 137 and 138 MHz.',
  'lb.o.idle': 'Not listening. Press Listen when a satellite may be overhead.',
  'lb.o.sig.h': 'Signals in the window',
  'lb.o.sig.none': 'No signal found in the window yet.',
  'lb.o.col.kind': 'What',
  'lb.o.col.freq': 'Frequency (MHz)',
  'lb.o.col.level': 'Level over noise',
  'lb.o.col.width': 'Width',
  'lb.o.col.slope': 'Drift',
  'lb.o.col.bursts': 'Appeared',
  'lb.o.col.note': 'Note',
  'lb.o.kind.orbcomm-like': 'looks like ORBCOMM data',
  'lb.o.kind.carrier': 'steady narrow signal',
  'lb.o.kind.wide': 'wide signal (not ORBCOMM)',
  'lb.o.now': 'now',
  'lb.o.gone': 'gone',
  'lb.o.decoding': 'being decoded',
  'lb.o.slope': '{0} Hz/s',
  'lb.o.times': '{0} times',
  'lb.o.dop.h': 'Doppler curve of the decoded signal',
  'lb.o.dop.help': 'The frequency of the signal against time. A satellite coming toward you sends at a higher frequency than it does when it moves away, so the line falls during a pass. Green points come from the demodulator (about one per second, accurate to a few Hz), blue points from the spectrum (rougher). The dashed line is the prediction from the satellite list, when that is available. The frequency includes the error of your dongle.',
  'lb.o.dop.none': 'No frequency points yet: a signal has to be found first.',
  'lb.o.dop.axis': 'kHz from the tuned frequency',
  'lb.o.pk.h': 'Packets',
  'lb.o.pk.none': 'No packet yet. A packet only counts when its checksum is right; noise never gives one.',
  'lb.o.pk.count': '{0} packets so far, the latest {1} are shown',
  'lb.o.col.time': 'Time',
  'lb.o.col.type': 'Type',
  'lb.o.col.cert': 'Known?',
  'lb.o.col.len': 'Bytes',
  'lb.o.col.what': 'What it says',
  'lb.o.col.hex': 'Packet (hex)',
  'lb.o.cert.identified': 'identified',
  'lb.o.cert.guessed': 'guessed',
  'lb.o.cert.unknown': 'unknown',
  'lb.o.fixed': 'one bit was repaired',
  'lb.o.demod': 'Decoding: {0} packets in all, satellite number {1}, it says it uses {2} MHz.',
  // Iridium
  'lb.i.h': 'Iridium bursts (1616-1626.5 MHz)',
  'lb.i.rate': 'Sample rate',
  'lb.i.rate.2048': '2.048 MS/s (usual)',
  'lb.i.rate.2400': '2.4 MS/s (widest)',
  'lb.i.rate.1024': '1.024 MS/s (less CPU)',
  'lb.i.help': 'Iridium phones and pagers talk to satellites in very short bursts. This only counts the bursts and measures their length, level and frequency; it never reads what is in them. With a small whip antenna most bursts are below the noise, so "no bursts" is a normal and honest answer. A patch or L-band antenna helps a lot. Globalstar is not covered: it sends at 2.48 GHz, above what this dongle can tune (1.766 GHz). Receive only.',
  'lb.i.idle': 'Not listening.',
  'lb.i.badFreq': 'Iridium is between 1616 and 1626.5 MHz.',
  'lb.i.over.yes': 'Satellite overhead now',
  'lb.i.over.no': 'No satellite overhead',
  'lb.i.rate.h': 'Bursts per 5 seconds',
  'lb.i.rate.none': 'Nothing yet.',
  'lb.i.hist.h': 'Where the bursts are (41.667 kHz channels)',
  'lb.i.hist.help': 'Each bar is one Iridium channel. Doppler and the error of the dongle can move a burst by up to a channel, so this shows where the activity is rather than which channel the satellite was given.',
  'lb.i.hist.out': 'other',
  'lb.i.lines.h': 'Doppler lines and passes',
  'lb.i.lines.none': 'No burst series yet.',
  'lb.i.col.line': 'Line',
  'lb.i.col.bursts': 'Bursts',
  'lb.i.col.rate': 'Per second',
  'lb.i.col.freq': 'Frequency (MHz)',
  'lb.i.col.slope': 'Drift (Hz/s)',
  'lb.i.col.state': 'State',
  'lb.i.active': 'active',
  'lb.i.ended': 'ended',
  'lb.i.noslope': 'not measurable yet',
  'lb.i.pass': 'Pass {0}: {1} bursts over {2} s, at most {3} per second, frequency moved {4} kHz, {5}',
  'lb.i.pass.now': ' (now)',
  'lb.i.pass.nodir': 'direction unknown',
  'lb.i.pass.away': 'moving away',
  'lb.i.pass.toward': 'coming closer',
  'lb.i.extra': 'Ignored: {0} sparks (the whole band at once), {1} steady transmitters.',
  'lb.i.noise': 'Noise {0} dB (full scale).',
});

const LB = { orb: null, pk: [], dop: null, irid: null, ib: null, pred: null, predKey: '', pollO: 0, pollI: 0 };

function lbColor(name, fb) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fb; }
function lbTime(iso) { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString(); }
function lbMHz(hz, dp) { return (hz / 1e6).toFixed(dp === undefined ? 4 : dp); }
function lbRunning(kind) { return !!(S.status && S.status.state === kind); }

function lbRow(tb, cells, title) {
  const tr = document.createElement('tr');
  cells.forEach((c) => {
    const td = document.createElement('td');
    td.textContent = c;
    tr.appendChild(td);
  });
  if (title) tr.title = title;
  tb.appendChild(tr);
  return tr;
}

// ---------- cards ----------
ExtUI.sub('sat', 'burst', 'sat.burst', 'orbcomm iridium');

ExtUI.card({
  tab: 'sat', sub: 'burst', side: 'aside', id: 'lb-o-ctl', title: 'lb.o.h',
  html: `
    <div class="row2">
      <label><span data-i18n="lb.o.freq"></span><input id="lb-o-freq" data-persist type="number" inputmode="decimal" step="0.001" min="137" max="138" value="137.5"></label>
      <label><span data-i18n="lb.gain"></span><input id="lb-o-gain" data-persist type="number" inputmode="numeric" min="0" max="50" step="1" value="40"></label>
    </div>
    <div class="btns">
      <button id="lb-o-go" class="primary" type="button" data-i18n="lb.start"></button>
      <button id="lb-o-clear" type="button" data-i18n="lb.o.clear"></button>
    </div>
    <p id="lb-o-status" class="dim"></p>
    <div class="hint" data-i18n="lb.o.help"></div>`,
});
ExtUI.card({
  tab: 'sat', sub: 'burst', side: 'main', id: 'lb-o-sig', title: 'lb.o.sig.h',
  html: `
    <div class="tbl-wrap tbl-cards"><table id="lb-o-tbl"><thead><tr>
      <th data-i18n="lb.o.col.kind"></th><th data-i18n="lb.o.col.freq"></th><th data-i18n="lb.o.col.level"></th><th data-i18n="lb.o.col.width"></th>
      <th data-i18n="lb.o.col.slope"></th><th data-i18n="lb.o.col.bursts"></th><th data-i18n="lb.o.col.note"></th>
    </tr></thead><tbody></tbody></table></div>
    <p id="lb-o-signone" class="dim" data-i18n="lb.o.sig.none"></p>`,
});
ExtUI.card({
  tab: 'sat', sub: 'burst', side: 'main', id: 'lb-o-dop', title: 'lb.o.dop.h',
  html: `
    <div class="canvas-wrap"><canvas id="lb-o-dopc" data-h="220" data-hm="190" height="220" role="img" aria-label="Doppler curve"></canvas></div>
    <div class="hint" data-i18n="lb.o.dop.help"></div>`,
});
ExtUI.card({
  tab: 'sat', sub: 'burst', side: 'main', id: 'lb-o-pk', title: 'lb.o.pk.h',
  html: `
    <p id="lb-o-pkcount" class="dim"></p>
    <div class="tbl-wrap tbl-cards"><table id="lb-o-pktbl"><thead><tr>
      <th data-i18n="lb.o.col.time"></th><th data-i18n="lb.o.col.type"></th><th data-i18n="lb.o.col.cert"></th><th data-i18n="lb.o.col.len"></th>
      <th data-i18n="lb.o.col.what"></th><th data-i18n="lb.o.col.hex"></th>
    </tr></thead><tbody></tbody></table></div>
    <p id="lb-o-pknone" class="dim" data-i18n="lb.o.pk.none"></p>`,
});

ExtUI.card({
  tab: 'sat', sub: 'burst', side: 'aside', id: 'lb-i-ctl', title: 'lb.i.h',
  html: `
    <div class="row2">
      <label><span data-i18n="lb.o.freq"></span><input id="lb-i-freq" data-persist type="number" inputmode="decimal" step="0.001" min="1616" max="1626.5" value="1626.25"></label>
      <label><span data-i18n="lb.gain"></span><input id="lb-i-gain" data-persist type="number" inputmode="numeric" min="0" max="50" step="1" value="40"></label>
    </div>
    <div class="row2">
      <label><span data-i18n="lb.i.rate"></span>
        <select id="lb-i-rate" data-persist>
          <option value="2048000" data-i18n="lb.i.rate.2048"></option>
          <option value="2400000" data-i18n="lb.i.rate.2400"></option>
          <option value="1024000" data-i18n="lb.i.rate.1024"></option>
        </select></label>
    </div>
    <div class="btns">
      <button id="lb-i-go" class="primary" type="button" data-i18n="lb.start"></button>
    </div>
    <p id="lb-i-over" class="dim"></p>
    <p id="lb-i-status" class="dim"></p>
    <div class="hint" data-i18n="lb.i.help"></div>`,
});
ExtUI.card({
  tab: 'sat', sub: 'burst', side: 'main', id: 'lb-i-rate-card', title: 'lb.i.rate.h',
  html: `
    <div class="canvas-wrap"><canvas id="lb-i-ratec" data-h="150" data-hm="130" height="150" role="img" aria-label="Bursts per 5 seconds"></canvas></div>`,
});
ExtUI.card({
  tab: 'sat', sub: 'burst', side: 'main', id: 'lb-i-hist-card', title: 'lb.i.hist.h',
  html: `
    <div class="canvas-wrap"><canvas id="lb-i-histc" data-h="150" data-hm="130" height="150" role="img" aria-label="Bursts per channel"></canvas></div>
    <div class="hint" data-i18n="lb.i.hist.help"></div>`,
});
ExtUI.card({
  tab: 'sat', sub: 'burst', side: 'main', id: 'lb-i-lines', title: 'lb.i.lines.h',
  html: `
    <div class="tbl-wrap tbl-cards"><table id="lb-i-tbl"><thead><tr>
      <th data-i18n="lb.i.col.line"></th><th data-i18n="lb.i.col.bursts"></th><th data-i18n="lb.i.col.rate"></th>
      <th data-i18n="lb.i.col.freq"></th><th data-i18n="lb.i.col.slope"></th><th data-i18n="lb.i.col.state"></th>
    </tr></thead><tbody></tbody></table></div>
    <p id="lb-i-none" class="dim" data-i18n="lb.i.lines.none"></p>
    <ul id="lb-i-passes" class="dim"></ul>
    <p id="lb-i-extra" class="dim"></p>`,
});

// ---------- charts ----------
function lbFrame(c) {
  const { ctx, w, h } = fitCanvas(c);
  ctx.clearRect(0, 0, w, h);
  return { ctx, w, h, dim: lbColor('--dim', '#8b94a7'), line: lbColor('--line', '#2a3242'), acc: lbColor('--accent', '#4aa3ff'), ok: lbColor('--ok', '#46d19a'), txt: lbColor('--text', '#e6e9ef') };
}

function lbNote(f, msg) {
  f.ctx.fillStyle = f.dim; f.ctx.font = '12px system-ui, sans-serif'; f.ctx.textAlign = 'center';
  f.ctx.fillText(msg, f.w / 2, f.h / 2);
}

// Doppler chart of the decoded signal: points of the monitor (blue), the demodulator (green) and the prediction (dashed).
function lbDrawDoppler() {
  const c = $('#lb-o-dopc');
  if (!c) return;
  const f = lbFrame(c), { ctx, w, h } = f;
  const d = LB.dop, pts = d && d.points ? d.points : [];
  if (pts.length < 2) { lbNote(f, t('lb.o.dop.none')); return; }
  const t0 = new Date(pts[0].t).getTime(), t1 = Math.max(new Date(pts[pts.length - 1].t).getTime(), t0 + 30000);
  const ys = pts.map((p) => p.offset_hz / 1000);
  let lo = Math.min(...ys), hi = Math.max(...ys);
  const pred = LB.pred && LB.pred.length ? LB.pred : null;
  let pOff = 0;
  if (pred) { // the prediction has its own zero: line it up with the measured points by their mean
    const m = ys.reduce((a, b) => a + b, 0) / ys.length;
    const pm = pred.reduce((a, p) => a + p.hz / 1000, 0) / pred.length;
    pOff = m - pm;
    pred.forEach((p) => { lo = Math.min(lo, p.hz / 1000 + pOff); hi = Math.max(hi, p.hz / 1000 + pOff); });
  }
  const pad = Math.max(0.2, (hi - lo) * 0.1);
  lo -= pad; hi += pad;
  const L = 44, R = 8, T = 8, B = 22;
  const X = (ms) => L + (w - L - R) * (ms - t0) / (t1 - t0), Y = (k) => T + (h - T - B) * (1 - (k - lo) / (hi - lo));
  ctx.strokeStyle = f.line; ctx.fillStyle = f.dim; ctx.font = '11px system-ui, sans-serif'; ctx.lineWidth = 1; ctx.textAlign = 'right';
  const step = niceStep(hi - lo, 4);
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) {
    ctx.beginPath(); ctx.moveTo(L, Y(v)); ctx.lineTo(w - R, Y(v)); ctx.stroke();
    ctx.fillText(v.toFixed(step < 1 ? 1 : 0), L - 4, Y(v) + 4);
  }
  ctx.textAlign = 'center';
  const ts = niceStep((t1 - t0) / 1000, 4);
  for (let s = 0; s <= (t1 - t0) / 1000; s += ts) ctx.fillText(s + ' s', X(t0 + s * 1000), h - 6);
  ctx.save(); ctx.translate(10, T + (h - T - B) / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText(t('lb.o.dop.axis'), 0, 0); ctx.restore();
  if (pred) {
    ctx.strokeStyle = f.dim; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.5; ctx.beginPath();
    pred.forEach((p, i) => { const x = X(p.ms), y = Y(p.hz / 1000 + pOff); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
    ctx.stroke(); ctx.setLineDash([]);
  }
  pts.forEach((p) => {
    ctx.fillStyle = p.locked ? f.ok : f.acc;
    ctx.beginPath(); ctx.arc(X(new Date(p.t).getTime()), Y(p.offset_hz / 1000), p.locked ? 2.5 : 2, 0, 2 * Math.PI); ctx.fill();
  });
}

// Optional: a satellite pass list (sat.js) may offer window.SatUI.predictedDoppler({f0_hz, from_ms, to_ms}), returning (or
// resolving to) a list of {t | t_ms | ms (milliseconds or ISO time), hz | doppler_hz}. Without it nothing is drawn.
async function lbPredicted() {
  const SU = window.SatUI;
  const d = LB.dop;
  if (!SU || typeof SU.predictedDoppler !== 'function' || !d || !d.points || d.points.length < 2) { LB.pred = null; return; }
  const from = new Date(d.points[0].t).getTime(), to = new Date(d.points[d.points.length - 1].t).getTime();
  const f0 = d.nominal_hz || d.centre_hz;
  const key = [Math.round(f0), Math.round(from / 5000), Math.round(to / 5000)].join();
  if (key === LB.predKey) return;
  LB.predKey = key;
  try {
    const r = await SU.predictedDoppler({ f0_hz: f0, from_ms: from, to_ms: to });
    const list = Array.isArray(r) ? r : r && Array.isArray(r.points) ? r.points : null;
    LB.pred = list ? list.map((p) => {
      const tv = p.t !== undefined ? p.t : p.t_ms !== undefined ? p.t_ms : p.ms;
      return { ms: typeof tv === 'number' ? tv : new Date(tv).getTime(), hz: p.hz !== undefined ? p.hz : p.doppler_hz };
    }).filter((p) => Number.isFinite(p.ms) && Number.isFinite(p.hz)) : null;
  } catch (_) { LB.pred = null; }
}

function lbBars(c, vals, labels, color, emptyKey) {
  const f = lbFrame(c), { ctx, w, h } = f;
  const max = Math.max(0, ...vals);
  if (!vals.length || max === 0) { lbNote(f, t(emptyKey)); return; }
  const L = 28, B = 18, T = 6, R = 4;
  const bw = (w - L - R) / vals.length;
  const top = Math.max(2, Math.ceil(max * 1.1));
  ctx.strokeStyle = f.line; ctx.fillStyle = f.dim; ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.lineWidth = 1;
  const step = Math.max(1, Math.round(niceStep(top, 3)));
  for (let v = 0; v <= top; v += step) {
    const y = T + (h - T - B) * (1 - v / top);
    ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(w - R, y); ctx.stroke();
    ctx.fillText(String(v), L - 4, y + 4);
  }
  ctx.fillStyle = color;
  vals.forEach((v, i) => {
    const bh = (h - T - B) * v / top;
    ctx.fillRect(L + i * bw + Math.min(1, bw / 4), h - B - bh, Math.max(1, bw - 2 * Math.min(1, bw / 4)), bh);
  });
  ctx.fillStyle = f.dim; ctx.textAlign = 'center';
  labels.forEach(([i, s]) => ctx.fillText(s, Math.min(w - 14, Math.max(L + 10, L + (i + 0.5) * bw)), h - 4));
}

function lbDrawIridium() {
  const r = LB.irid;
  const rate = r && r.rate ? r.rate : [];
  const rc = $('#lb-i-ratec');
  if (rc) {
    const vals = rate.map((p) => p.count);
    const labels = [];
    const every = Math.max(1, Math.round(vals.length / 4));
    for (let i = 0; i < vals.length; i += every) labels.push([i, Math.round(rate[i].t) + ' s']);
    lbBars(rc, vals, labels, lbColor('--accent', '#4aa3ff'), 'lb.i.rate.none');
  }
  const hc = $('#lb-i-histc');
  if (hc) {
    const ch = (r && r.channels ? r.channels : []).filter((x) => x.n > 0);
    const out = (r && r.channels ? r.channels : []).filter((x) => x.n === 0).reduce((a, x) => a + x.count, 0);
    let vals = [], labels = [];
    if (ch.length) {
      const lo = Math.max(1, ch[0].n - 2), hi = Math.min(240, ch[ch.length - 1].n + 2);
      for (let n = lo; n <= hi; n++) vals.push((ch.find((x) => x.n === n) || { count: 0 }).count);
      labels = [[0, lbMHz(1616e6 + 20833 * (2 * lo - 1), 2)]];
      if (!out) labels.push([vals.length - 1, lbMHz(1616e6 + 20833 * (2 * hi - 1), 2)]);
    }
    if (out) { vals.push(out); labels.push([vals.length - 1, t('lb.i.hist.out')]); }
    lbBars(hc, vals, labels, lbColor('--ok', '#46d19a'), 'lb.i.rate.none');
  }
}

// ---------- ORBCOMM ----------
function lbRenderOrb() {
  const r = LB.orb;
  const tb = $('#lb-o-tbl tbody');
  if (!tb) return;
  tb.textContent = '';
  const tr = r && r.tracks ? r.tracks.filter((x) => x.active || x.demod).slice(0, 10) : [];
  tr.forEach((x) => {
    const note = x.demod ? t('lb.o.decoding') : '';
    lbRow(tb, [
      t('lb.o.kind.' + x.kind) || x.kind,
      lbMHz(x.freq_hz, 4),
      x.snr_db.toFixed(0) + ' dB',
      (x.width_hz / 1000).toFixed(1) + ' kHz',
      x.slope_hz_per_s !== undefined ? t('lb.o.slope', Math.round(x.slope_hz_per_s)) : '–',
      x.bursts > 1 ? t('lb.o.times', x.bursts) : t('lb.o.now'),
      note,
    ]);
  });
  $('#lb-o-signone').hidden = tr.length > 0;
  const st = $('#lb-o-status');
  if (st) {
    if (!r) st.textContent = lbRunning('orbcomm') ? '' : t('lb.o.idle');
    else if (r.demod && r.demod.locked) st.textContent = t('lb.o.demod', r.packets_total, r.demod.sat_id, lbMHz(r.demod.channel_hz, 4));
    else st.textContent = r.status || '';
  }
}

function lbRenderPackets() {
  const tb = $('#lb-o-pktbl tbody');
  if (!tb) return;
  tb.textContent = '';
  const list = LB.pk.slice(-60).reverse();
  list.forEach((p) => {
    const what = p.text + (p.corrected ? ' (' + t('lb.o.fixed') + ')' : '');
    lbRow(tb, [lbTime(p.t), p.type_hex + ' ' + p.name, t('lb.o.cert.' + p.status), String(p.len), what, p.hex]);
  });
  $('#lb-o-pknone').hidden = list.length > 0;
  $('#lb-o-pkcount').textContent = LB.pkTotal ? t('lb.o.pk.count', LB.pkTotal, list.length) : '';
}

async function lbPollOrb() {
  if (Date.now() - LB.pollO < 1800) return;
  LB.pollO = Date.now();
  try {
    const [pk, dop] = await Promise.all([api('orbcomm/packets?limit=60'), api('orbcomm/doppler')]);
    LB.pk = pk.packets || []; LB.pkTotal = pk.total || 0; LB.dop = dop;
    lbRenderPackets();
    await lbPredicted();
    lbDrawDoppler();
  } catch (_) { /* the banner shows connection problems */ }
}

SDR.onEvent.orbcomm = (m) => {
  if (!m || !m.report) return;
  LB.orb = m.report;
  lbRenderOrb();
  lbPollOrb();
};

// ---------- Iridium ----------
function lbRenderIridium() {
  const r = LB.irid;
  const over = $('#lb-i-over'), st = $('#lb-i-status');
  if (!over || !st) return;
  if (!r) {
    over.textContent = '';
    st.textContent = lbRunning('iridium') ? '' : t('lb.i.idle');
  } else {
    over.textContent = t(r.overhead ? 'lb.i.over.yes' : 'lb.i.over.no');
    over.style.color = r.overhead ? lbColor('--ok', '#46d19a') : '';
    over.style.fontWeight = r.overhead ? '600' : '';
    st.textContent = r.status || '';
  }
  const tb = $('#lb-i-tbl tbody');
  tb.textContent = '';
  const ser = r && r.series ? r.series.slice().reverse() : [];
  ser.forEach((s) => {
    lbRow(tb, [
      '#' + s.id, String(s.bursts), s.rate_per_s ? s.rate_per_s.toFixed(1) : '–', lbMHz(s.freq_hz, 4),
      s.slope_hz_per_s !== undefined ? Math.round(s.slope_hz_per_s) + ' ± ' + Math.round(s.slope_err_hz_per_s) : t('lb.i.noslope'),
      t(s.active ? 'lb.i.active' : 'lb.i.ended'),
    ]);
  });
  $('#lb-i-none').hidden = ser.length > 0;
  const ul = $('#lb-i-passes');
  ul.textContent = '';
  (r && r.passes ? r.passes : []).slice().reverse().forEach((p, i, all) => {
    const secs = Math.round((new Date(p.end) - new Date(p.start)) / 1000);
    const dir = p.direction === 'moving away' ? t('lb.i.pass.away') : p.direction === 'approaching' ? t('lb.i.pass.toward') : t('lb.i.pass.nodir');
    const li = document.createElement('li');
    li.textContent = t('lb.i.pass', all.length - i, p.bursts, secs, p.peak_rate_per_s.toFixed(1), (p.doppler_span_hz / 1000).toFixed(1), dir) + (p.active ? t('lb.i.pass.now') : '');
    ul.appendChild(li);
  });
  const ex = $('#lb-i-extra');
  ex.textContent = r && (r.impulses || r.continuous) ? t('lb.i.extra', r.impulses, r.continuous) : '';
  lbDrawIridium();
}

SDR.onEvent.iridium = (m) => {
  if (!m || !m.report) return;
  LB.irid = m.report;
  lbRenderIridium();
};

// ---------- start / stop ----------
SDR.onStatus.push((st) => {
  [['orbcomm', '#lb-o-go'], ['iridium', '#lb-i-go']].forEach(([kind, id]) => {
    const b = $(id);
    if (!b) return;
    b.textContent = t(st.state === kind ? 'lb.stop' : 'lb.start');
    b.classList.toggle('recording', st.state === kind);
  });
  if (st.state !== 'orbcomm') lbRenderOrb();
  if (st.state !== 'iridium') lbRenderIridium();
});

// after a reconnect (or a page reload) the last report and the lists come from the server
function lbLoad() {
  api('live?kind=orbcomm').then((r) => { if (r && r.report) { LB.orb = r.report; lbRenderOrb(); } }).catch(() => {});
  api('live?kind=iridium').then((r) => { if (r && r.report) { LB.irid = r.report; lbRenderIridium(); } }).catch(() => {});
  LB.pollO = 0;
  lbPollOrb();
}
SDR.onReconnect.push(lbLoad);

SDR.onInit.push(() => {
  $('#lb-o-go').addEventListener('click', async () => {
    try {
      if (lbRunning('orbcomm')) { await api('stop', 'POST'); return; }
      const f = parseFloat($('#lb-o-freq').value) * MHZ;
      if (!(f >= 137e6 && f <= 138e6)) { showBanner(t('lb.o.badFreq')); return; }
      const g = parseFloat($('#lb-o-gain').value);
      LB.orb = null; LB.pred = null; LB.predKey = '';
      await api('orbcomm', 'POST', { freq_hz: f, gain: Number.isFinite(g) ? g : undefined });
    } catch (e) { showBanner(e.message); }
  });
  $('#lb-o-clear').addEventListener('click', async () => {
    try { await api('orbcomm/clear', 'POST'); LB.pk = []; LB.pkTotal = 0; lbRenderPackets(); } catch (e) { showBanner(e.message); }
  });
  $('#lb-i-go').addEventListener('click', async () => {
    try {
      if (lbRunning('iridium')) { await api('stop', 'POST'); return; }
      const f = parseFloat($('#lb-i-freq').value) * MHZ;
      if (!(f >= 1616e6 && f <= 1626.5e6)) { showBanner(t('lb.i.badFreq')); return; }
      const g = parseFloat($('#lb-i-gain').value);
      LB.irid = null;
      await api('iridium', 'POST', { freq_hz: f, gain: Number.isFinite(g) ? g : undefined, rate: parseInt($('#lb-i-rate').value, 10) });
    } catch (e) { showBanner(e.message); }
  });
  window.addEventListener('resize', () => { lbDrawDoppler(); lbDrawIridium(); });
  lbRenderOrb();
  lbRenderPackets();
  lbRenderIridium();
  lbDrawDoppler();
  lbLoad();
});
