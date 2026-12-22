// Radiosondes (Vaisala RS41). Decoding is done by the Go backend; this renders /api/sonde/* and SSE "sonde".
'use strict';

// list: serial -> sonde; track: serial -> [{t (ms), alt (m)}] for the little altitude line
const SD = { list: new Map(), track: new Map(), prof: new Map(), hover: null, timer: null };
const SD_TRACK_MAX = 600, SD_TRACK_GAP_MS = 5000, SD_PROF_STEP_M = 100, SD_PROF_MAX = 1200;

function sdTrackAdd(serial, ms, alt) {
  let tr = SD.track.get(serial);
  if (!tr) { tr = []; SD.track.set(serial, tr); }
  if (tr.length && ms - tr[tr.length - 1].t < SD_TRACK_GAP_MS) return;
  tr.push({ t: ms, alt });
  if (tr.length > SD_TRACK_MAX) SD.track.set(serial, tr.filter((_, i) => i % 2 === 0)); // thin out, keep the shape
}

// altitude over time as a tiny SVG polyline (numbers only, no decoded text in it)
function sdSpark(serial) {
  const tr = SD.track.get(serial);
  if (!tr || tr.length < 2) return '–';
  const W = 90, H = 22;
  const t0 = tr[0].t, t1 = tr[tr.length - 1].t;
  let lo = Infinity, hi = -Infinity;
  tr.forEach((p) => { lo = Math.min(lo, p.alt); hi = Math.max(hi, p.alt); });
  const pts = tr.map((p) => {
    const x = t1 > t0 ? ((p.t - t0) / (t1 - t0)) * (W - 2) + 1 : 1;
    const y = hi > lo ? H - 2 - ((p.alt - lo) / (hi - lo)) * (H - 4) : H / 2;
    return x.toFixed(1) + ',' + y.toFixed(1);
  }).join(' ');
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  svg.setAttribute('class', 'spark');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', Math.round(lo) + ' – ' + Math.round(hi) + ' m');
  const pl = document.createElementNS(ns, 'polyline');
  pl.setAttribute('points', pts);
  svg.appendChild(pl);
  return svg;
}

// one level of the sounding: what the air was like at a height
function sdProfAdd(serial, alt, temp, rh) {
  if (typeof alt !== 'number' || typeof temp !== 'number') return;
  let p = SD.prof.get(serial);
  if (!p) { p = []; SD.prof.set(serial, p); }
  if (p.length && Math.abs(alt - p[p.length - 1].alt) < SD_PROF_STEP_M) return;
  if (p.length < SD_PROF_MAX) p.push({ alt, temp, rh: typeof rh === 'number' ? rh : null });
}

function sdEl(name, attrs, text) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', name);
  Object.keys(attrs || {}).forEach((k) => el.setAttribute(k, attrs[k]));
  if (text !== undefined) el.textContent = text;
  return el;
}

const SD_BOX = { w: 260, h: 260, l: 38, r: 12, t: 8, b: 20 };

// one panel: a value across, height upwards
function sdPanel(points, key, range, step, title, ymax) {
  const B = SD_BOX, w = B.w - B.l - B.r, h = B.h - B.t - B.b;
  const x = (v) => B.l + ((v - range[0]) / (range[1] - range[0])) * w;
  const y = (m) => B.t + h - (m / ymax) * h;
  const svg = sdEl('svg', { viewBox: '0 0 ' + B.w + ' ' + B.h, class: 'sd-prof', role: 'img', 'aria-label': title });
  const ystep = ymax > 20000 ? 10000 : ymax > 8000 ? 5000 : 2000;
  for (let m = 0; m <= ymax; m += ystep) {
    svg.appendChild(sdEl('line', { x1: B.l, x2: B.w - B.r, y1: y(m), y2: y(m), class: 'grid' }));
    svg.appendChild(sdEl('text', { x: B.l - 5, y: y(m) + 3.5, 'text-anchor': 'end' }, (m / 1000) + ' km'));
  }
  for (let v = range[0]; v <= range[1] + 1e-9; v += step) {
    svg.appendChild(sdEl('line', { x1: x(v), x2: x(v), y1: B.t, y2: B.t + h, class: 'grid' }));
    svg.appendChild(sdEl('text', { x: x(v), y: B.h - 6, 'text-anchor': 'middle' }, String(v)));
  }
  const pts = points.filter((p) => p[key] !== null).map((p) => x(p[key]).toFixed(1) + ',' + y(p.alt).toFixed(1));
  if (pts.length > 1) svg.appendChild(sdEl('polyline', { points: pts.join(' '), class: 'line' }));
  if (pts.length) {
    const last = pts[pts.length - 1].split(',');
    svg.appendChild(sdEl('circle', { cx: last[0], cy: last[1], r: 4, class: 'now' }));
  }
  const cross = sdEl('line', { x1: B.l, x2: B.w - B.r, y1: 0, y2: 0, class: 'cross', visibility: 'hidden' });
  const dot = sdEl('circle', { r: 4, class: 'now', visibility: 'hidden' });
  svg.append(cross, dot);
  svg.sdMark = (p) => {
    const on = !!p && p[key] !== null;
    cross.setAttribute('visibility', p ? 'visible' : 'hidden');
    dot.setAttribute('visibility', on ? 'visible' : 'hidden');
    if (p) { cross.setAttribute('y1', y(p.alt)); cross.setAttribute('y2', y(p.alt)); }
    if (on) { dot.setAttribute('cx', x(p[key])); dot.setAttribute('cy', y(p.alt)); }
  };
  svg.sdAlt = (clientY) => {
    const r = svg.getBoundingClientRect();
    return ((B.t + h - (clientY - r.top) * (B.h / r.height)) / h) * ymax;
  };
  return svg;
}

function sdLevelText(p) {
  return Units.altM(p.alt) + ' · ' + p.temp.toFixed(1) + ' °C' + (p.rh === null ? '' : ' · ' + Math.round(p.rh) + ' %');
}

// the profile of the most recently heard balloon that has one
function sdRenderAir() {
  const host = $('#sd-air');
  if (!host) return;
  const rows = [...SD.list.values()].sort((a, b) => new Date(b.last) - new Date(a.last));
  const s = rows.find((r) => (SD.prof.get(r.serial) || []).length > 0);
  $('#sd-air-none').hidden = !!s;
  host.hidden = !s;
  if (!s) { $('#sd-air-charts').textContent = ''; return; }
  const points = [...SD.prof.get(s.serial)].sort((a, b) => a.alt - b.alt);
  const ymax = Math.max(2000, Math.ceil(points[points.length - 1].alt / 5000) * 5000);
  let lo = Infinity, hi = -Infinity, coldest = points[0];
  points.forEach((p) => { lo = Math.min(lo, p.temp); hi = Math.max(hi, p.temp); if (p.temp < coldest.temp) coldest = p; });
  lo = Math.floor(lo / 20) * 20; hi = Math.max(lo + 20, Math.ceil(hi / 20) * 20);
  $('#sd-air-who').textContent = t('sonde.air.who', s.serial, coldest.temp.toFixed(1), Units.altM(coldest.alt));
  const read = $('#sd-air-read');
  const charts = [
    sdPanel(points, 'temp', [lo, hi], 20, t('sonde.air.temp'), ymax),
    sdPanel(points, 'rh', [0, 100], 25, t('sonde.air.rh'), ymax),
  ];
  const mark = (alt) => {
    let best = null;
    if (alt !== null) points.forEach((p) => { if (!best || Math.abs(p.alt - alt) < Math.abs(best.alt - alt)) best = p; });
    charts.forEach((c) => c.sdMark(best));
    read.textContent = sdLevelText(best || points[points.length - 1]);
  };
  const box = $('#sd-air-charts');
  box.textContent = '';
  charts.forEach((svg, i) => {
    const fig = document.createElement('figure');
    const cap = document.createElement('figcaption');
    cap.textContent = t(i ? 'sonde.air.rh' : 'sonde.air.temp');
    const move = (e) => { SD.hover = svg.sdAlt(e.clientY); mark(SD.hover); };
    svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerdown', move);
    svg.addEventListener('pointerleave', () => { SD.hover = null; mark(null); });
    fig.append(cap, svg);
    box.appendChild(fig);
  });
  mark(SD.hover);
  // the same as numbers, about one row per kilometre, highest first
  const every = [];
  [...points].reverse().forEach((p) => { if (!every.length || every[every.length - 1].alt - p.alt >= 1000) every.push(p); });
  moreFill($('#sd-air-tbl'), every.map((p) => [Units.altM(p.alt), p.temp.toFixed(1) + ' °C', p.rh === null ? '–' : Math.round(p.rh) + ' %']));
}

function sdTemp(s) {
  if (typeof s.temp_c === 'number') return s.temp_c.toFixed(1) + ' °C';
  return s.cal_missing > 0 ? t('sonde.cal') : '–';
}

function sdFmtState(s) {
  const k = 'sonde.state.' + s.state;
  return s.state && t(k) !== k ? t(k) : '–';
}

function sdRender() {
  const rows = [...SD.list.values()].sort((a, b) => new Date(b.last) - new Date(a.last));
  moreFill($('#sd-tbl'), rows.map((s) => [
    s.serial,
    s.freq_hz ? (s.freq_hz / MHZ).toFixed(3) + ' MHz' : '–',
    morePos(s.lat, s.lon),
    typeof s.alt_m === 'number' ? Units.altM(s.alt_m) : '–',
    sdTemp(s),
    typeof s.humidity_pct === 'number' ? Math.round(s.humidity_pct) + ' %' : '–',
    typeof s.ascent_ms === 'number' ? Units.vrate(s.ascent_ms / 0.00508) : '–',
    sdFmtState(s),
    typeof s.batt_v === 'number' ? s.batt_v.toFixed(1) + ' V' : '–',
    sdSpark(s.serial),
    moreAgo(s.last),
  ]));
  $('#sd-count').textContent = rows.length ? t('more.count', rows.length) : '';
  $('#sd-none').hidden = rows.length > 0;
  sdRenderAir();
}
const sdRenderSoon = moreThrottle(sdRender, 500);

function sdLoad() {
  return api('sonde/list?track=1').then((r) => {
    (r.sondes || []).forEach((s) => {
      SD.list.set(s.serial, s);
      SD.track.delete(s.serial);
      (s.track || []).forEach((p) => sdTrackAdd(s.serial, new Date(p.t).getTime(), p.alt_m));
      SD.prof.delete(s.serial);
      (s.profile || []).forEach((p) => sdProfAdd(s.serial, p.alt_m, p.temp_c, p.humidity_pct));
    });
    sdRender();
  }).catch(() => {});
}

SDR.onEvent.sonde = (m) => {
  const s = m.sonde;
  if (!s || !s.serial) return;
  SD.list.set(s.serial, s);
  sdProfAdd(s.serial, s.alt_m, s.temp_c, s.humidity_pct);
  if (typeof s.alt_m === 'number') sdTrackAdd(s.serial, new Date(s.pos_time && s.pos_time > '2000' ? s.pos_time : s.last).getTime(), s.alt_m);
  sdRenderSoon();
};
SDR.onEvent.sonde_clear = () => { SD.list.clear(); SD.track.clear(); SD.prof.clear(); sdRender(); };
SDR.onReconnect.push(sdLoad);

SDR.onStatus.push((st) => {
  const b = $('#btn-sonde');
  if (!b) return;
  b.textContent = t(st.state === 'sonde' ? 'sonde.stop' : 'sonde.start');
  b.classList.toggle('recording', st.state === 'sonde');
});

SDR.onInit.push(() => {
  const mode = $('#sd-mode');
  const sync = () => { // frequency only for one channel; dwell only while scanning
    $('#sd-freq-l').hidden = mode.value !== 'freq';
    $('#sd-dwell-l').hidden = mode.value !== 'scan';
  };
  mode.addEventListener('change', sync);
  sync();
  $('#btn-sonde').addEventListener('click', async () => {
    try {
      if (S.status && S.status.state === 'sonde') { await api('stop', 'POST'); return; }
      const gain = parseFloat($('#sd-gain').value);
      if (mode.value === 'freq') await api('sonde', 'POST', { freq_hz: Math.round(parseFloat($('#sd-freq').value) * MHZ), gain });
      else {
        const dwell = parseFloat($('#sd-dwell').value);
        await api('sonde', 'POST', { scan: true, gain, dwell_s: dwell > 0 ? dwell : 3 });
      }
    } catch (e) { showBanner(e.message); }
  });
  $('#btn-sonde-clear').addEventListener('click', () => api('sonde/clear', 'POST').catch((e) => showBanner(e.message)));
  sdLoad();
  clearInterval(SD.timer);
  SD.timer = setInterval(sdRender, 5000);
  sdRender();
});

Units.watch(() => sdRender());
