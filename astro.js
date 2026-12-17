// Radio astronomy and GPS (More > Sky): the hydrogen line spectrum with a velocity axis, the sun-noise strip chart, and the
// GPS satellites-in-view table. All numbers come from the Go backend (internal/radioastro, internal/gnss); this file draws them.
// With a whip antenna neither shows anything real: the texts below say so plainly.
'use strict';

addStrings({
  'more.astro': 'Sky',
  'hline.h': 'Hydrogen line and Sun noise',
  'hline.gain': 'Gain (dB)',
  'hline.int': 'Integrate for',
  'hline.int.300': '5 minutes',
  'hline.int.900': '15 minutes',
  'hline.int.3600': '1 hour',
  'hline.int.0': 'until stopped',
  'hline.dir': 'Where the antenna points',
  'hline.dir.plane': 'Highest point of the Milky Way plane',
  'hline.dir.zenith': 'Straight up',
  'hline.dir.galactic': 'Galactic longitude and latitude',
  'hline.dir.radec': 'Right ascension and declination',
  'hline.l': 'l (deg)',
  'hline.b': 'b (deg)',
  'hline.ra': 'RA (hours)',
  'hline.dec': 'Dec (deg)',
  'hline.order': 'Baseline curve',
  'hline.order.0': 'flat (median)',
  'hline.order.1': 'straight line',
  'hline.order.2': 'order 2',
  'hline.order.3': 'order 3',
  'hline.order.4': 'order 4',
  'hline.order.6': 'order 6',
  'hline.ppm': 'Dongle frequency error (ppm)',
  'hline.start': 'Start',
  'hline.stop': 'Stop',
  'hline.clear': 'Start over',
  'hline.csv': 'Download CSV',
  'hline.help': 'A learning tool. With the whip antenna and no amplifier the hydrogen line is far too weak to see: the dongle\'s own noise is hundreds of times stronger. A real measurement needs a dish of about 1 m, a low-noise amplifier and a 1420 MHz filter (see docs/ASTRO.md). Until then the spectrum shows noise, and that is what it should show.',
  'hline.view.h': 'Hydrogen line, 1420.406 MHz',
  'hline.view.excess': 'Over the baseline (%)',
  'hline.view.db': 'Over the baseline (dB)',
  'hline.view.raw': 'Raw power and baseline',
  'hline.idle': 'Not running. Start it to integrate a spectrum.',
  'hline.running': 'Integrated {0} s of {1} ({2} s with interference left out). Noise {3} % per channel (the radiometer equation gives {4} %).',
  'hline.running.open': 'Integrated {0} s (until stopped, {2} s with interference left out). Noise {3} % per channel (the radiometer equation gives {4} %).',
  'hline.done': 'Finished after {0} s. Noise {3} % per channel.',
  'hline.wait': 'Collecting the first second…',
  'hline.noline': 'No hydrogen line found. With a whip antenna that is the expected result, not a fault.',
  'hline.below': 'The chosen direction is below the horizon ({0} deg).',
  'hline.clip': 'The dongle input is overloaded ({0} % of samples at the limit). Lower the gain.',
  'hline.pk.h': 'Lines found',
  'hline.pk.v': 'Velocity (km/s)',
  'hline.pk.w': 'Width (km/s)',
  'hline.pk.e': 'Height (%)',
  'hline.pk.snr': 'Times the noise',
  'hline.pk.f': 'Frequency (MHz)',
  'hline.pk.note': 'Velocity is relative to the Local Standard of Rest (the average of the stars near the Sun); positive means moving away.',
  'hline.info.h': 'Pointing and velocity correction',
  'hline.info.dir': 'Direction',
  'hline.info.dirv': 'l {0}°, b {1}° (RA {2} h, Dec {3}°), elevation {4}°',
  'hline.info.corr': 'Velocity correction',
  'hline.info.corrv': '{0} km/s (Earth\'s orbit {1}, Earth\'s spin {2}, the Sun\'s own motion {3})',
  'hline.info.chan': 'One channel',
  'hline.info.chanv': '{0} Hz = {1} km/s',
  'hline.info.pos': 'Observer',
  'hline.info.posv': '{0}°, {1}°',
  'hline.info.posdef': '{0}°, {1}° (the position was never set: this is a default; set it in the ADS-B tab)',
  'sun.h': 'Sun noise',
  'sun.info': 'Sun: azimuth {0}°, elevation {1}°. Vertical line: the Sun crosses the south (meridian) at {2}.',
  'sun.night': 'The Sun is below the horizon now ({0}°).',
  'sun.help': 'Total power in a band of the dongle against time, in per cent around its middle value. A fixed antenna drifts through the Sun\'s direction once a day; an antenna that sees the Sun clearly shows a hump there. A whip cannot: the dongle\'s own gain drifts by more than the Sun adds.',
  'sun.none': 'No data yet.',
  'gnss.h': 'GPS satellites in view',
  'gnss.gain': 'Gain (dB)',
  'gnss.osc': 'Dongle oscillator',
  'gnss.osc.2': 'precise (TCXO), within 2 ppm',
  'gnss.osc.40': 'ordinary, up to 40 ppm',
  'gnss.start': 'Start',
  'gnss.stop': 'Stop',
  'gnss.help': 'Real GPS reception needs an active antenna: a small patch with its own amplifier that is powered with 3 to 5 V through the cable (a bias tee). This dongle has no bias tee. With the whip antenna you will see no satellites. An external bias tee with its own battery could power an active antenna (not tried here). Only a satellite found in two searches in a row counts as in view.',
  'gnss.view.h': 'Satellites found',
  'gnss.col.prn': 'Satellite (PRN)',
  'gnss.col.dop': 'Doppler (Hz)',
  'gnss.col.cp': 'Code phase (chips)',
  'gnss.col.cn0': 'Signal (dB-Hz)',
  'gnss.col.hits': 'Found in',
  'gnss.wait': 'Searching. The first answer takes a few seconds.',
  'gnss.status': 'Window {0}: {1} searches, {2} s of {3} s. Last search covered ±{4} kHz of Doppler in {5} ms of signal. A false find has about 1 chance in {6} per satellite and search.',
  'gnss.none': 'No signal: needs an active antenna. Nothing above the noise was found in {0} searches. That is normal with a passive whip.',
  'gnss.tentative': 'seen once',
  'gnss.confirmed': 'Satellites in view: {0} (found twice or more in this window).',
  'gnss.prev': 'Previous window: {0}.',
  'gnss.prev.none': 'none',
  'gnss.times': '{0} times',
});

const AH = { rep: null, view: null, gn: null };

ExtUI.sub('more', 'astro', 'more.astro', 'hline gnss');

ExtUI.card({ tab: 'more', sub: 'astro', side: 'aside', id: 'ah-ctl', title: 'hline.h', html: `
  <div class="row2">
    <label><span data-i18n="hline.gain"></span><input id="ah-gain" data-persist type="number" inputmode="numeric" min="0" max="50" step="1" value="40"></label>
    <label><span data-i18n="hline.int"></span>
      <select id="ah-int" data-persist>
        <option value="300" data-i18n="hline.int.300"></option>
        <option value="900" data-i18n="hline.int.900"></option>
        <option value="3600" data-i18n="hline.int.3600"></option>
        <option value="0" data-i18n="hline.int.0"></option>
      </select></label>
  </div>
  <label><span data-i18n="hline.dir"></span>
    <select id="ah-dir" data-persist>
      <option value="plane" data-i18n="hline.dir.plane"></option>
      <option value="zenith" data-i18n="hline.dir.zenith"></option>
      <option value="galactic" data-i18n="hline.dir.galactic"></option>
      <option value="radec" data-i18n="hline.dir.radec"></option>
    </select></label>
  <div class="row2" id="ah-gal" hidden>
    <label><span data-i18n="hline.l"></span><input id="ah-l" data-persist type="number" inputmode="decimal" min="0" max="360" step="any" value="80"></label>
    <label><span data-i18n="hline.b"></span><input id="ah-b" data-persist type="number" inputmode="decimal" min="-90" max="90" step="any" value="0"></label>
  </div>
  <div class="row2" id="ah-eq" hidden>
    <label><span data-i18n="hline.ra"></span><input id="ah-ra" data-persist type="number" inputmode="decimal" min="0" max="24" step="any" value="20"></label>
    <label><span data-i18n="hline.dec"></span><input id="ah-dec" data-persist type="number" inputmode="decimal" min="-90" max="90" step="any" value="40"></label>
  </div>
  <div class="row2">
    <label><span data-i18n="hline.order"></span>
      <select id="ah-order" data-persist>
        <option value="0" data-i18n="hline.order.0"></option>
        <option value="1" data-i18n="hline.order.1"></option>
        <option value="2" data-i18n="hline.order.2"></option>
        <option value="3" data-i18n="hline.order.3" selected></option>
        <option value="4" data-i18n="hline.order.4"></option>
        <option value="6" data-i18n="hline.order.6"></option>
      </select></label>
    <label><span data-i18n="hline.ppm"></span><input id="ah-ppm" data-persist type="number" inputmode="decimal" min="-300" max="300" step="any" value="0"></label>
  </div>
  <div class="btns">
    <button id="btn-hline" class="primary" data-i18n="hline.start"></button>
    <button id="btn-hline-clear" data-i18n="hline.clear"></button>
  </div>
  <div class="btns one"><button id="btn-hline-csv" data-i18n="hline.csv"></button></div>
  <div class="hint warn" data-i18n="hline.help"></div>` });

ExtUI.card({ tab: 'more', sub: 'astro', side: 'main', id: 'ah-view', title: 'hline.view.h', html: `
  <label><select id="ah-show" data-persist>
    <option value="excess" data-i18n="hline.view.excess"></option>
    <option value="db" data-i18n="hline.view.db"></option>
    <option value="raw" data-i18n="hline.view.raw"></option>
  </select></label>
  <div class="canvas-wrap"><canvas id="ah-spec" data-h="260" data-hm="220" height="260"></canvas></div>
  <div class="hint" id="ah-state"></div>
  <div class="hint warn" id="ah-warn" hidden></div>
  <h2 data-i18n="hline.pk.h"></h2>
  <div class="tbl-wrap tbl-cards">
    <table id="ah-pk"><thead><tr>
      <th data-i18n="hline.pk.v"></th><th data-i18n="hline.pk.w"></th><th data-i18n="hline.pk.e"></th><th data-i18n="hline.pk.snr"></th><th data-i18n="hline.pk.f"></th>
    </tr></thead><tbody></tbody></table>
  </div>
  <div class="hint" data-i18n="hline.pk.note"></div>
  <h2 data-i18n="hline.info.h"></h2>
  <dl class="kv" id="ah-info"></dl>` });

ExtUI.card({ tab: 'more', sub: 'astro', side: 'main', id: 'ah-sunc', title: 'sun.h', html: `
  <div class="canvas-wrap"><canvas id="ah-sun" data-h="150" data-hm="130" height="150"></canvas></div>
  <div class="hint" id="ah-suninfo"></div>
  <div class="hint" data-i18n="sun.help"></div>` });

ExtUI.card({ tab: 'more', sub: 'astro', side: 'aside', id: 'ag-ctl', title: 'gnss.h', html: `
  <div class="row2">
    <label><span data-i18n="gnss.gain"></span><input id="ag-gain" data-persist type="number" inputmode="numeric" min="0" max="50" step="1" value="45"></label>
    <label><span data-i18n="gnss.osc"></span>
      <select id="ag-osc" data-persist>
        <option value="2" data-i18n="gnss.osc.2"></option>
        <option value="40" data-i18n="gnss.osc.40"></option>
      </select></label>
  </div>
  <div class="btns one"><button id="btn-gnss" class="primary" data-i18n="gnss.start"></button></div>
  <div class="hint warn" data-i18n="gnss.help"></div>` });

ExtUI.card({ tab: 'more', sub: 'astro', side: 'main', id: 'ag-view', title: 'gnss.view.h', html: `
  <div class="hint" id="ag-state"></div>
  <div class="hint warn" id="ag-msg"></div>
  <div class="tbl-wrap tbl-cards">
    <table id="ag-tbl"><thead><tr>
      <th class="l" data-i18n="gnss.col.prn"></th><th data-i18n="gnss.col.dop"></th><th data-i18n="gnss.col.cp"></th><th class="l" data-i18n="gnss.col.cn0"></th><th data-i18n="gnss.col.hits"></th>
    </tr></thead><tbody></tbody></table>
  </div>` });

// ---------- drawing helpers ----------
function ahCss(name, fallback) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback; }

// draws one or more curves against a numeric x axis; marks = [{x, label, color}] vertical lines
function ahPlot(canvas, curves, o) {
  const { ctx, w, h } = fitCanvas(canvas);
  const dim = ahCss('--dim', '#8b94a7'), line = ahCss('--line', '#2a3242');
  ctx.clearRect(0, 0, w, h);
  ctx.font = '11px system-ui, sans-serif';
  if (!curves.length || !curves[0].y.length) {
    ctx.fillStyle = dim; ctx.textAlign = 'center'; ctx.fillText(o.empty || '', w / 2, h / 2);
    return;
  }
  const padL = 46, padR = 8, padT = 8, padB = 30;
  const pw = w - padL - padR, ph = h - padT - padB;
  let x0 = o.x0, x1 = o.x1, lo = Infinity, hi = -Infinity;
  curves.forEach((c) => c.y.forEach((v) => { if (v >= (o.valid ?? -Infinity) && Number.isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }));
  if (!(hi > lo)) { lo -= 1; hi += 1; }
  const pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
  if (o.zero) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
  const X = (x) => padL + (x - x0) / (x1 - x0) * pw, Y = (v) => padT + (1 - (v - lo) / (hi - lo)) * ph;
  ctx.strokeStyle = line; ctx.fillStyle = dim; ctx.lineWidth = 1; ctx.textAlign = 'right';
  const ys = niceStep(hi - lo, 5);
  for (let v = Math.ceil(lo / ys) * ys; v <= hi; v += ys) {
    ctx.beginPath(); ctx.moveTo(padL, Y(v)); ctx.lineTo(w - padR, Y(v)); ctx.stroke();
    ctx.fillText(o.yfmt ? o.yfmt(v) : String(+v.toFixed(3)), padL - 4, Y(v) + 4);
  }
  ctx.textAlign = 'center';
  const want = Math.max(2, Math.floor(pw / (o.tickPx || 70))); // as many labels as fit
  let ticks = [];
  if (o.time) { // clock axis: steps of whole seconds/minutes/hours, aligned to local time
    const steps = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200, 14400, 21600, 43200, 86400];
    const st = steps.find((v) => v >= (x1 - x0) / want) || 86400;
    const off = -new Date(x0 * 1000).getTimezoneOffset() * 60;
    for (let v = Math.ceil((x0 + off) / st) * st - off; v <= x1; v += st) ticks.push(v);
  } else {
    const xs = niceStep(x1 - x0, want);
    for (let v = Math.ceil(x0 / xs) * xs; v <= x1; v += xs) ticks.push(v);
  }
  ticks.forEach((v) => { ctx.beginPath(); ctx.moveTo(X(v), padT); ctx.lineTo(X(v), padT + ph); ctx.stroke(); ctx.fillText(o.xfmt ? o.xfmt(v) : String(+v.toFixed(2)), X(v), h - 16); });
  ctx.fillText(o.xlabel || '', padL + pw / 2, h - 3);
  ctx.save(); ctx.beginPath(); ctx.rect(padL, padT, pw, ph); ctx.clip();
  curves.forEach((c) => {
    ctx.strokeStyle = c.color; ctx.lineWidth = c.width || 1.3; ctx.beginPath();
    let pen = false;
    c.y.forEach((v, i) => {
      if (!(v >= (o.valid ?? -Infinity)) || !Number.isFinite(v)) { pen = false; return; }
      const px = X(c.x0 + i * c.dx), py = Y(v);
      if (pen) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      pen = true;
    });
    ctx.stroke();
  });
  ctx.restore();
  (o.marks || []).forEach((m) => {
    if (m.x < x0 || m.x > x1) return;
    ctx.strokeStyle = m.color; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(X(m.x), padT); ctx.lineTo(X(m.x), padT + ph); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = m.color; ctx.textAlign = 'left'; ctx.fillText(m.label, Math.min(X(m.x) + 3, w - 60), padT + 11);
  });
}

function ahNum(v, d) { // no "-0.0"
  if (!Number.isFinite(v)) return '–';
  const s = v.toFixed(d);
  return /^-0(\.0*)?$/.test(s) ? s.slice(1) : s;
}

// ---------- hydrogen line ----------
function ahDrawSpec() {
  const r = AH.rep, c = $('#ah-spec');
  const show = $('#ah-show').value;
  if (!r || !r.ready || !r.excess || !r.excess.length) { ahPlot(c, [], { empty: t('hline.wait') }); return; }
  const n = r.excess.length, x0 = r.v0_kms, dx = r.dv_kms, x1 = x0 + (n - 1) * dx;
  const acc = ahCss('--accent', '#4aa3ff'), alt = ahCss('--accent-2', '#ffb84a');
  let curves, yfmt, ylabel;
  if (show === 'raw') {
    curves = [{ x0, dx, y: r.power, color: acc }, { x0, dx, y: r.baseline, color: alt, width: 1.6 }];
    yfmt = (v) => v.toFixed(2);
  } else if (show === 'db') {
    curves = [{ x0, dx, y: r.excess.map((e) => 10 * Math.log10(Math.max(1e-6, 1 + e))), color: acc }];
    yfmt = (v) => v.toFixed(3);
  } else {
    curves = [{ x0, dx, y: r.excess.map((e) => e * 100), color: acc }];
    yfmt = (v) => v.toFixed(2);
  }
  const marks = (r.peaks || []).map((p) => ({ x: p.v_lsr_kms, label: ahNum(p.v_lsr_kms, 1), color: ahCss('--ok', '#46d19a') }));
  ahPlot(c, curves, { x0, x1, xlabel: t('hline.pk.v'), yfmt, marks, zero: show !== 'raw' });
  void ylabel;
}

function ahRender() {
  const r = AH.rep;
  ahDrawSpec();
  const st = $('#ah-state'), warn = $('#ah-warn');
  if (!r) { st.textContent = t('hline.idle'); warn.hidden = true; moreFill($('#ah-pk'), []); $('#ah-info').textContent = ''; ahDrawSun(); return; }
  const msgs = [];
  if (!r.ready) st.textContent = t('hline.wait');
  else {
    const key = r.done ? 'hline.done' : r.target_s > 0 ? 'hline.running' : 'hline.running.open';
    st.textContent = t(key, Math.round(r.elapsed_s), r.target_s, Math.round(r.elapsed_s - r.integrated_s), ahNum(r.noise_rms * 100, 2), ahNum(r.expected_rms * 100, 2));
    if (!(r.peaks && r.peaks.length)) msgs.push(t('hline.noline'));
  }
  if (r.pointing && r.pointing.el_deg < 0) msgs.push(t('hline.below', ahNum(r.pointing.el_deg, 1)));
  if (r.clip_pct > 1) msgs.push(t('hline.clip', ahNum(r.clip_pct, 1)));
  warn.textContent = msgs.join(' '); warn.hidden = !msgs.length;
  moreFill($('#ah-pk'), (r.peaks || []).map((p) => [ahNum(p.v_lsr_kms, 1), ahNum(p.fwhm_kms, 1), ahNum(p.excess * 100, 2), ahNum(p.snr, 1), (p.freq_hz / 1e6).toFixed(4)]));
  const dl = $('#ah-info');
  dl.textContent = '';
  const add = (k, v) => { const dt = document.createElement('dt'); dt.textContent = k; const dd = document.createElement('dd'); dd.textContent = v; dl.append(dt, dd); };
  const p = r.pointing, c = r.corr;
  if (p && c) {
    add(t('hline.info.dir'), t('hline.info.dirv', ahNum(p.l_deg, 1), ahNum(p.b_deg, 1), ahNum(p.ra_deg / 15, 2), ahNum(p.dec_deg, 1), ahNum(p.el_deg, 1)));
    add(t('hline.info.corr'), t('hline.info.corrv', ahNum(c.total_kms, 2), ahNum(c.orbit_kms, 2), ahNum(c.rotation_kms, 2), ahNum(c.solar_kms, 2)));
  }
  add(t('hline.info.chan'), t('hline.info.chanv', ahNum(r.bin_hz, 0), ahNum(299792.458 * r.bin_hz / r.rest_hz, 3)));
  add(t('hline.info.pos'), t(r.home_set ? 'hline.info.posv' : 'hline.info.posdef', ahNum(r.lat_deg, 2), ahNum(r.lon_deg, 2)));
  ahDrawSun();
}

function ahDrawSun() {
  const r = AH.rep, c = $('#ah-sun'), info = $('#ah-suninfo');
  const h = r && r.history;
  if (!r || !h || !h.power || h.power.length < 2) { ahPlot(c, [], { empty: t('sun.none') }); info.textContent = ''; return; }
  const good = h.power.filter((v) => v > 0).sort((a, b) => a - b);
  if (!good.length) { ahPlot(c, [], { empty: t('sun.none') }); return; }
  const med = good[Math.floor(good.length / 2)];
  const y = h.power.map((v) => (v > 0 ? (v / med - 1) * 100 : -Infinity));
  const tStart = h.t0_unix, tEnd = tStart + h.step_s * (h.power.length - 1);
  const x1 = tEnd + Math.max(60, (tEnd - tStart) * 0.12); // room to the right for the next crossing
  const ev = (r.sun && r.sun.events) || {};
  const marks = [];
  (ev.transits || []).forEach((tr) => marks.push({ x: tr.unix, label: new Date(tr.unix * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), color: ahCss('--accent-2', '#ffb84a') }));
  const opt = tEnd - tStart < 900 ? { hour: '2-digit', minute: '2-digit', second: '2-digit' } : { hour: '2-digit', minute: '2-digit' };
  const fmt = (v) => new Date(v * 1000).toLocaleTimeString([], opt);
  ahPlot(c, [{ x0: tStart, dx: h.step_s, y, color: ahCss('--accent', '#4aa3ff') }], { x0: tStart, x1, valid: -1e8, marks, xfmt: fmt, yfmt: (v) => v.toFixed(1) + '%', zero: true, xlabel: '', time: true, tickPx: opt.second ? 80 : 60 });
  const s = r.sun;
  if (s) {
    const tr = (ev.transits || []).reduce((best, x) => (!best || Math.abs(x.unix - r.time_unix) < Math.abs(best.unix - r.time_unix) ? x : best), null);
    info.textContent = s.up ? t('sun.info', ahNum(s.az_deg, 0), ahNum(s.el_deg, 1), tr ? fmt(tr.unix) : '–') : t('sun.night', ahNum(s.el_deg, 1)) + (tr ? ' ' + t('sun.info', ahNum(s.az_deg, 0), ahNum(s.el_deg, 1), fmt(tr.unix)) : '');
  }
}

function ahPrep(m) { // the report carries an ISO time: the chart wants unix seconds for "nearest transit"
  if (m && m.time) m.time_unix = new Date(m.time).getTime() / 1000;
  return m;
}

SDR.onEvent.hline = (m) => { AH.rep = ahPrep(m); ahRender(); };
SDR.onEvent.hline_clear = () => { AH.rep = null; ahRender(); };

function ahFetch() {
  api('hline').then((r) => { AH.rep = r.none ? null : ahPrep(r); ahRender(); }).catch(() => {});
}

function ahDirection() {
  const mode = $('#ah-dir').value;
  const n = (id) => parseFloat($(id).value);
  if (mode === 'galactic') return { mode, l_deg: n('#ah-l'), b_deg: n('#ah-b') };
  if (mode === 'radec') return { mode, ra_deg: n('#ah-ra') * 15, dec_deg: n('#ah-dec') };
  return { mode };
}

function ahDirFields() {
  const m = $('#ah-dir').value;
  $('#ah-gal').hidden = m !== 'galactic';
  $('#ah-eq').hidden = m !== 'radec';
}

// ---------- GPS ----------
function agRender() {
  const g = AH.gn;
  const tb = $('#ag-tbl');
  const st = $('#ag-state'), msg = $('#ag-msg');
  if (!g) { st.textContent = ''; msg.textContent = ''; moreFill(tb, []); return; }
  const confirmed = (g.sats || []).filter((s) => s.confirmed);
  st.textContent = t('gnss.status', g.window, g.attempts, Math.round(g.elapsed_s), g.window_s, ahNum(g.search_hz / 1000, 1), g.duration_ms, g.pfa > 0 ? Math.round(1 / g.pfa) : '–');
  let good = false;
  if (!g.attempts) msg.textContent = t('gnss.wait');
  else if (!(g.sats || []).length && g.attempts >= 2 && !(g.previous || []).length) msg.textContent = t('gnss.none', g.attempts);
  else {
    good = confirmed.length > 0 || (g.previous || []).length > 0;
    const prev = (g.previous || []).map((s) => s.prn).join(', ') || t('gnss.prev.none');
    msg.textContent = (confirmed.length ? t('gnss.confirmed', confirmed.length) + ' ' : '') + t('gnss.prev', prev);
  }
  msg.classList.toggle('warn', !good); // red only for "no signal"
  const rows = (g.sats || []).map((s) => {
    const bar = document.createElement('div');
    const w = Math.max(2, Math.min(100, (s.cn0_dbhz - 20) / 35 * 100));
    bar.style.cssText = 'height:8px;border-radius:4px;background:' + (s.confirmed ? ahCss('--ok', '#46d19a') : ahCss('--dim', '#8b94a7')) + ';width:' + w + '%;min-width:3px;margin-top:3px';
    const cell = document.createElement('div');
    const txt = document.createElement('span'); txt.textContent = ahNum(s.cn0_dbhz, 1);
    cell.append(txt, bar);
    return [s.prn + (s.confirmed ? '' : ' (' + t('gnss.tentative') + ')'), ahNum(s.doppler_hz, 0), ahNum(s.code_phase_chips, 1), cell, t('gnss.times', s.hits)];
  });
  moreFill(tb, rows);
}

SDR.onEvent.gnss = (m) => { AH.gn = m; agRender(); };
function agFetch() { api('gnss').then((r) => { AH.gn = r.none ? null : r; agRender(); }).catch(() => {}); }

SDR.onReconnect.push(() => { ahFetch(); agFetch(); });
SDR.onStatus.push((st) => {
  [['#btn-hline', 'hline'], ['#btn-gnss', 'gnss']].forEach(([sel, kind]) => {
    const b = $(sel);
    if (!b) return;
    b.textContent = t(st.state === kind ? kind + '.stop' : kind + '.start');
    b.classList.toggle('recording', st.state === kind);
  });
});

SDR.onInit.push(() => {
  $('#ah-dir').addEventListener('change', ahDirFields);
  $('#ah-show').addEventListener('change', ahDrawSpec);
  ahDirFields();
  $('#btn-hline').addEventListener('click', async () => {
    try {
      if (S.status && S.status.state === 'hline') { await api('stop', 'POST'); return; }
      Persist.saveAll();
      const g = parseFloat($('#ah-gain').value), ppm = parseFloat($('#ah-ppm').value);
      await api('hline', 'POST', {
        gain: Number.isFinite(g) ? g : undefined, integrate_s: parseInt($('#ah-int').value, 10),
        direction: ahDirection(), baseline_order: parseInt($('#ah-order').value, 10), ppm: Number.isFinite(ppm) ? ppm : undefined,
      });
    } catch (e) { showBanner(e.message); }
  });
  $('#btn-hline-clear').addEventListener('click', () => api('hline/clear', 'POST').catch((e) => showBanner(e.message)));
  $('#btn-hline-csv').addEventListener('click', async () => {
    try {
      const r = await fetch('/api/hline/csv');
      if (!r.ok) throw new Error(t('sun.none'));
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement('a'); a.href = url; a.download = 'hydrogen_line.csv'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (e) { showBanner(e.message); }
  });
  $('#btn-gnss').addEventListener('click', async () => {
    try {
      if (S.status && S.status.state === 'gnss') { await api('stop', 'POST'); return; }
      Persist.saveAll();
      const g = parseFloat($('#ag-gain').value);
      await api('gnss', 'POST', { gain: Number.isFinite(g) ? g : undefined, max_ppm: parseFloat($('#ag-osc').value) });
    } catch (e) { showBanner(e.message); }
  });
  window.addEventListener('resize', () => { ahDrawSpec(); ahDrawSun(); });
  if (window.ResizeObserver) { // a card that was hidden (phone: other sub-tab) is drawn again when it appears
    const ro = new ResizeObserver(() => { ahDrawSpec(); ahDrawSun(); });
    ro.observe($('#ah-spec')); ro.observe($('#ah-sun'));
  }
  ahFetch(); agFetch();
  ahRender(); agRender();
});
