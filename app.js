// Thin frontend: all radio logic is in the Go backend; this file only calls /api/* and draws on canvases.
// User-visible text comes from strings.js.
'use strict';

const $ = (s) => document.querySelector(s);
const MHZ = 1e6;

async function api(path, method = 'GET', body) {
  let r;
  try {
    r = await fetch('/api/' + path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) { // no network, server gone, phone asleep
    Conn.set('lost');
    throw new Error(t('conn.lost'));
  }
  if (r.status === 401) { Conn.set('auth'); throw new Error(t('conn.auth')); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || r.statusText);
  return j;
}

const PRESETS = STR[LANG].presets;

const S = {
  status: null,
  result: null, // /api/scan/result
  spec: null, // ultimul spectru adus de la server
  view: null, // {from,to} in Hz
  bands: [],
  selected: null, // Hz
  hover: null,
  sort: { k: 'freq_hz', asc: true },
  resultId: 0,
};

// ---------- utilitare ----------
function fitCanvas(c) {
  const dpr = window.devicePixelRatio || 1;
  let h = parseFloat(c.dataset.h);
  if (c.dataset.hm && window.matchMedia('(max-width: 719px)').matches) h = parseFloat(c.dataset.hm); // shorter on phones
  if (window.innerHeight < 500 && window.innerWidth > window.innerHeight) h = Math.min(h, Math.max(120, Math.round(window.innerHeight * 0.5))); // landscape phone
  c.style.height = h + 'px'; // inaltimea logica ramane fixa; atributul height se schimba cu dpr
  const w = c.clientWidth;
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
  }
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}
function niceStep(range, target) {
  const raw = range / target;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const m = raw / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}
const fmtMHz = (hz) => (hz / MHZ).toFixed(3);
// Browser edition before Connect: a missing dongle is the normal start, not a fault.
const notConnected = () => typeof window.sdrHasDongle === 'function' && !window.sdrHasDongle();
function showBanner(msg) {
  const b = $('#banner');
  const first = !!msg && notConnected() && !!S.status && msg === S.status.dongle_error; // a tool was started without the dongle
  b.textContent = first ? t('web.first') : msg || '';
  b.classList.toggle('note', first);
  b.hidden = !msg;
}

// ---------- stare / status ----------
function applyStatus(st) {
  const prev = S.status;
  S.status = st;
  const el = $('#state');
  el.className = 'chip st-' + st.state;
  el.textContent = t('state.' + st.state) === 'state.' + st.state ? st.state : t('state.' + st.state);
  const d = $('#dongle');
  if (st.dongle_ok) { d.className = 'chip ok'; d.textContent = t('chip.dongle.ok', st.tuner); }
  else if (notConnected()) { d.className = 'chip'; d.textContent = t('chip.dongle.none'); }
  else if (st.dongle_error) { d.className = 'chip bad'; d.textContent = t('chip.dongle.bad'); }
  else { d.className = 'chip'; d.textContent = t('chip.dongle.wait'); }
  // the walkie-talkie demo needs no dongle, and a real walkie job that cannot open it ends with an error
  showBanner(st.error || (!notConnected() && !st.dongle_ok && st.state !== 'walkie' && st.dongle_error) || '');

  const busy = st.state !== 'idle';
  $('#btn-scan').disabled = st.state === 'scan';
  $('#btn-cancel').disabled = st.state !== 'scan';
  $('#btn-stop').disabled = st.state !== 'listen';
  $('#btn-listen').textContent = t(st.state === 'listen' ? 'listen.retune' : 'listen.start');
  $('#progress').hidden = st.state !== 'scan';
  if (st.state === 'scan') setProgress(st.scan_at_hz, st.scan_from_hz, st.scan_to_hz);
  if (st.state === 'listen') {
    $('#live-info').textContent = `(${fmtMHz(st.freq_hz)} MHz · ${(st.mode || '').toUpperCase()})`;
  } else if (prev && prev.state === 'listen') {
    $('#live-info').textContent = t('live.stopped');
    setMeter(-120);
  }
  if (st.result_id && st.result_id !== S.resultId) loadResult();
  SDR.onStatus.forEach((f) => f(st));
  void busy;
}
function setProgress(at, from, to) {
  if (!to || to <= from) return;
  const p = Math.max(0, Math.min(1, (at - from) / (to - from)));
  $('#progress-bar').style.width = (p * 100).toFixed(1) + '%';
  $('#scan-hint').textContent = `${fmtMHz(at).replace(/\.?0+$/, '')} / ${fmtMHz(to).replace(/\.?0+$/, '')} MHz`;
}

// ---------- scanare ----------
async function startScan() {
  Persist.saveAll();
  const start = parseFloat($('#sc-start').value), end = parseFloat($('#sc-end').value);
  try {
    $('#scan-hint').textContent = '';
    await api('scan', 'POST', {
      start_hz: start * MHZ, end_hz: end * MHZ,
      bin_hz: parseFloat($('#sc-bin').value),
      gain: parseFloat($('#sc-gain').value),
      thr_db: parseFloat($('#sc-thr').value),
    });
  } catch (e) { showBanner(e.message); }
}
async function loadResult() {
  try {
    const r = await api('scan/result');
    S.result = r;
    S.resultId = r.id;
    S.view = { from: r.start_hz, to: r.end_hz };
    $('#scan-hint').textContent = t('sweep.summary', r.points.toLocaleString(), r.floor_db, r.gain);
    await loadSpectrum();
    renderTable();
  } catch (e) { /* inca nu exista rezultat */ }
}
let specTimer = null;
function loadSpectrumSoon() { clearTimeout(specTimer); specTimer = setTimeout(loadSpectrum, 90); }
async function loadSpectrum() {
  if (!S.result || !S.view) return;
  const c = $('#spec');
  const n = Math.min(4000, Math.max(200, Math.round(c.clientWidth)));
  try {
    S.spec = await api(`scan/spectrum?from=${S.view.from}&to=${S.view.to}&n=${n}`);
    drawSpec();
  } catch (e) { showBanner(e.message); }
}

// ---------- desen spectru scanat ----------
const PAD = { l: 46, r: 10, t: 8, b: 40 };
function xOf(hz, w) { return PAD.l + (hz - S.view.from) / (S.view.to - S.view.from) * (w - PAD.l - PAD.r); }
function hzOf(x, w) { return S.view.from + (x - PAD.l) / (w - PAD.l - PAD.r) * (S.view.to - S.view.from); }

function drawSpec() {
  const { ctx, w, h } = fitCanvas($('#spec'));
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#0b0e14'; ctx.fillRect(0, 0, w, h);
  if (!S.spec || !S.view) {
    ctx.fillStyle = '#8b94a7'; ctx.font = '13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(t('spectrum.empty'), w / 2, h / 2);
    return;
  }
  const plotH = h - PAD.t - PAD.b;
  const lo = S.spec.floor_db - 6, hi = Math.max(S.spec.max_db + 4, lo + 20);
  const yOf = (db) => PAD.t + (hi - db) / (hi - lo) * plotH;

  // grila orizontala (dB)
  ctx.font = '11px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  const ys = niceStep(hi - lo, 5);
  for (let v = Math.ceil(lo / ys) * ys; v <= hi; v += ys) {
    const y = yOf(v);
    ctx.strokeStyle = '#1d2433'; ctx.beginPath(); ctx.moveTo(PAD.l, y); ctx.lineTo(w - PAD.r, y); ctx.stroke();
    ctx.fillStyle = '#8b94a7'; ctx.fillText(v.toFixed(0), PAD.l - 6, y);
  }
  // grila verticala (MHz)
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  const range = S.view.to - S.view.from, xs = niceStep(range, Math.max(4, (w - PAD.l) / 90));
  for (let f = Math.ceil(S.view.from / xs) * xs; f <= S.view.to; f += xs) {
    const x = xOf(f, w);
    ctx.strokeStyle = '#1d2433'; ctx.beginPath(); ctx.moveTo(x, PAD.t); ctx.lineTo(x, PAD.t + plotH); ctx.stroke();
    ctx.fillStyle = '#8b94a7';
    ctx.fillText((f / MHZ).toFixed(xs < 1e5 ? 3 : xs < 1e6 ? 2 : xs < 1e7 ? 1 : 0), x, PAD.t + plotH + 4);
  }
  // benzi alocate (bara de jos)
  const by = h - 18;
  const bs = S.bands.filter((b) => b.hi_hz > S.view.from && b.lo_hz < S.view.to)
    .sort((a, b) => (b.hi_hz - b.lo_hz) - (a.hi_hz - a.lo_hz));
  ctx.font = '10px sans-serif'; ctx.textBaseline = 'middle';
  bs.forEach((b, i) => {
    const x0 = Math.max(PAD.l, xOf(b.lo_hz, w)), x1 = Math.min(w - PAD.r, xOf(b.hi_hz, w));
    if (x1 - x0 < 2) return;
    ctx.fillStyle = `hsla(${(i * 47) % 360}, 55%, 50%, .35)`;
    ctx.fillRect(x0, by, x1 - x0, 14);
    if (x1 - x0 > 60) {
      ctx.save(); ctx.beginPath(); ctx.rect(x0, by, x1 - x0, 14); ctx.clip();
      ctx.fillStyle = '#dfe5f1'; ctx.textAlign = 'left'; ctx.fillText(b.name, x0 + 3, by + 7.5); ctx.restore();
    }
  });
  // curba
  const db = S.spec.db, n = db.length, pw = w - PAD.l - PAD.r;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const x = PAD.l + (i + 0.5) / n * pw, y = yOf(db[i]);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.lineTo(PAD.l + pw, PAD.t + plotH); ctx.lineTo(PAD.l, PAD.t + plotH); ctx.closePath();
  const g = ctx.createLinearGradient(0, PAD.t, 0, PAD.t + plotH);
  g.addColorStop(0, 'rgba(74,163,255,.55)'); g.addColorStop(1, 'rgba(74,163,255,.05)');
  ctx.fillStyle = g; ctx.fill();
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const x = PAD.l + (i + 0.5) / n * pw, y = yOf(db[i]);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = '#4aa3ff'; ctx.lineWidth = 1; ctx.stroke();
  // linia zgomotului
  ctx.setLineDash([4, 4]); ctx.strokeStyle = '#ffb84a88';
  ctx.beginPath(); ctx.moveTo(PAD.l, yOf(S.spec.floor_db)); ctx.lineTo(w - PAD.r, yOf(S.spec.floor_db)); ctx.stroke();
  ctx.setLineDash([]);
  // semnale
  for (const p of visiblePeaks()) {
    if (p.freq_hz < S.view.from || p.freq_hz > S.view.to) continue;
    const x = xOf(p.freq_hz, w), y = yOf(p.db);
    ctx.fillStyle = p.possible_local_noise ? '#8b94a7' : '#ff6b6b';
    ctx.beginPath(); ctx.moveTo(x, y - 3); ctx.lineTo(x - 4, y - 10); ctx.lineTo(x + 4, y - 10); ctx.closePath(); ctx.fill();
  }
  // frecventa aleasa
  if (S.selected && S.selected >= S.view.from && S.selected <= S.view.to) {
    const x = xOf(S.selected, w);
    ctx.strokeStyle = '#46d19a'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x, PAD.t); ctx.lineTo(x, PAD.t + plotH); ctx.stroke(); ctx.lineWidth = 1;
  }
  // hover
  if (S.hover) {
    ctx.strokeStyle = '#ffffff55';
    ctx.beginPath(); ctx.moveTo(S.hover.x, PAD.t); ctx.lineTo(S.hover.x, PAD.t + plotH); ctx.stroke();
  }
}

function visiblePeaks() {
  if (!S.result) return [];
  const hideSpur = $('#f-spur').checked, minSnr = parseFloat($('#f-snr').value);
  return S.result.peaks.filter((p) => p.snr_db >= minSnr && !(hideSpur && p.possible_local_noise));
}

// interactiuni pe spectrul scanat: mouse (wheel, drag, click, double-click) and touch (pinch, drag, tap, double-tap),
// all through pointer events. The canvas has touch-action: pan-y, so vertical swipes still scroll the page.
function setView(from, to) {
  const full = { from: S.result.start_hz, to: S.result.end_hz };
  const minSpan = 100e3;
  let span = Math.max(minSpan, Math.min(full.to - full.from, to - from));
  const mid = (from + to) / 2;
  from = mid - span / 2; to = mid + span / 2;
  if (from < full.from) { to += full.from - from; from = full.from; }
  if (to > full.to) { from -= to - full.to; to = full.to; }
  S.view = { from: Math.max(full.from, from), to: Math.min(full.to, to) };
}
function zoomAt(f, k) { // k < 1 zooms in, around frequency f
  if (!S.view || !S.result) return;
  setView(f - (f - S.view.from) * k, f + (S.view.to - f) * k);
  drawSpec(); loadSpectrumSoon();
}
(function () {
  const c = $('#spec');
  const ptrs = new Map(); // pointerId -> {x, y} (client coordinates)
  let g = null;           // current gesture: {mode: 'tap' | 'pan' | 'pinch', ...}
  let lastTap = { t: 0, x: 0, y: 0 };
  const pos = (e) => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width }; };
  const plotW = () => c.getBoundingClientRect().width - PAD.l - PAD.r;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function showTip(p) {
    if (!S.spec || !S.view) return;
    const f = hzOf(p.x, p.w);
    S.hover = { x: p.x };
    const i = Math.max(0, Math.min(S.spec.db.length - 1, Math.floor((p.x - PAD.l) / (p.w - PAD.l - PAD.r) * S.spec.db.length)));
    const tip = $('#tip');
    tip.hidden = false;
    tip.textContent = `${fmtMHz(f)} MHz · ${S.spec.db[i]} dB`;
    tip.style.left = Math.max(4, Math.min(p.x + 12, p.w - 150)) + 'px'; tip.style.top = Math.max(4, p.y - 34) + 'px';
  }
  function hideTip() { S.hover = null; $('#tip').hidden = true; }

  c.addEventListener('wheel', (e) => {
    if (!S.view || !S.result) return;
    e.preventDefault();
    const p = pos(e);
    zoomAt(hzOf(p.x, p.w), e.deltaY < 0 ? 0.8 : 1.25);
  }, { passive: false });

  c.addEventListener('pointerdown', (e) => {
    if (!S.view || !S.result || (e.pointerType === 'mouse' && e.button !== 0)) return;
    try { c.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) g = { mode: 'tap', x0: e.clientX, view: { ...S.view }, touch: e.pointerType !== 'mouse' };
    else if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()], r = c.getBoundingClientRect();
      const mx = (a.x + b.x) / 2 - r.left;
      g = { mode: 'pinch', d0: Math.max(10, dist(a, b)), view: { ...S.view }, f0: hzOf(mx, r.width), touch: true };
      hideTip();
    }
  });
  c.addEventListener('pointermove', (e) => {
    const p = pos(e);
    if (!g) { if (e.pointerType === 'mouse' && S.spec && S.view) { showTip(p); drawSpec(); } return; }
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (g.mode === 'tap') {
      if (Math.abs(e.clientX - g.x0) <= (g.touch ? 8 : 3)) return;
      g.mode = 'pan'; hideTip();
    }
    if (g.mode === 'pan') {
      const span = g.view.to - g.view.from, df = -(e.clientX - g.x0) / plotW() * span;
      setView(g.view.from + df, g.view.to + df); drawSpec();
    } else if (g.mode === 'pinch' && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()], r = c.getBoundingClientRect();
      const span = (g.view.to - g.view.from) * g.d0 / Math.max(10, dist(a, b));
      const frac = ((a.x + b.x) / 2 - r.left - PAD.l) / plotW();
      const from = g.f0 - frac * span;
      setView(from, from + span); drawSpec();
    }
  });
  const end = (e, cancelled) => {
    if (!ptrs.delete(e.pointerId) || !g) return;
    if (g.mode === 'pinch') {
      if (ptrs.size === 1) { const [q] = [...ptrs.values()]; g = { mode: 'pan', x0: q.x, view: { ...S.view }, touch: true }; }
      else { g = null; }
      if (ptrs.size === 0) loadSpectrumSoon();
      return;
    }
    const gg = g; g = null;
    if (gg.mode === 'pan') { loadSpectrumSoon(); return; }
    if (cancelled) return;
    // a tap (or click): first tap picks a frequency, a second one close in time and space also starts listening
    const p = pos(e), now = performance.now(), s = snapFreq(p.x, p.w, gg.touch ? 22 : 10);
    selectFreq(s.hz);
    if (gg.touch) { showTip(p); drawSpec(); }
    if (now - lastTap.t < 380 && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < 30) {
      lastTap.t = 0;
      if (s.mode) $('#ls-mode').value = s.mode;
      listen();
    } else lastTap = { t: now, x: p.x, y: p.y };
  };
  c.addEventListener('pointerup', (e) => end(e, false));
  c.addEventListener('pointercancel', (e) => end(e, true));
  c.addEventListener('lostpointercapture', (e) => { if (ptrs.has(e.pointerId)) end(e, true); });
  c.addEventListener('mouseleave', () => { hideTip(); drawSpec(); });

  const zoomBtn = (k) => () => {
    if (!S.view || !S.result) return;
    const f = S.selected && S.selected >= S.view.from && S.selected <= S.view.to ? S.selected : (S.view.from + S.view.to) / 2;
    zoomAt(f, k);
  };
  $('#btn-zin').addEventListener('click', zoomBtn(0.5));
  $('#btn-zout').addEventListener('click', zoomBtn(2));
  $('#btn-reset').addEventListener('click', () => {
    if (!S.result) return;
    S.view = { from: S.result.start_hz, to: S.result.end_hz }; loadSpectrum();
  });
})();

// click aproape de un semnal detectat (<= r px) => se lipeste de el; altfel rotunjeste la 1 kHz
function snapFreq(x, w, r = 10) {
  const f = hzOf(x, w);
  let best = null, bd = r;
  for (const p of visiblePeaks()) {
    if (p.freq_hz < S.view.from || p.freq_hz > S.view.to) continue;
    const d = Math.abs(xOf(p.freq_hz, w) - x);
    if (d < bd) { bd = d; best = p; }
  }
  return best ? { hz: best.freq_hz, mode: best.mode } : { hz: Math.round(f / 1000) * 1000 };
}
function selectFreq(hz) {
  S.selected = hz;
  $('#ls-freq').value = (hz / MHZ).toFixed(4).replace(/0+$/, '').replace(/\.$/, '.0');
  Persist.save($('#ls-freq'));
  drawSpec(); markRow();
}

// ---------- tabel ----------
function renderTable() {
  const rows = visiblePeaks().slice();
  const { k, asc } = S.sort;
  rows.sort((a, b) => (typeof a[k] === 'string' ? a[k].localeCompare(b[k]) : a[k] - b[k]) * (asc ? 1 : -1));
  const total = S.result ? S.result.peaks.length : 0;
  $('#pk-count').textContent = S.result ? t('peaks.count', rows.length, total) : '';
  const tb = $('#tbl tbody');
  tb.innerHTML = '';
  if (!rows.length) {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td class="empty" colspan="6">${S.result ? t('peaks.none.filtered') : t('peaks.none.yet')}</td>`;
    tb.appendChild(tr); return;
  }
  for (const p of rows) {
    const tr = document.createElement('tr');
    tr.dataset.f = p.freq_hz;
    tr.innerHTML = `<td>${fmtMHz(p.freq_hz)}</td><td>${p.db}</td><td>${p.snr_db}</td><td>${Math.round(p.bw_hz / 1000)}</td>
      <td></td><td><button class="play small" type="button" title="${t('peaks.play')}" aria-label="${t('peaks.play')}">▶</button></td>`;
    const bandCell = tr.children[4];
    bandCell.textContent = p.band;
    if (p.possible_local_noise) { const tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = t('peaks.spur'); bandCell.appendChild(tag); }
    tr.addEventListener('click', () => selectFreq(p.freq_hz));
    tr.querySelector('.play').addEventListener('click', (e) => { e.stopPropagation(); selectFreq(p.freq_hz); $('#ls-mode').value = p.mode; listen(); });
    tb.appendChild(tr);
  }
  markRow();
  document.querySelectorAll('#tbl th').forEach((th) => {
    th.classList.toggle('sorted', th.dataset.k === k); th.classList.toggle('asc', th.dataset.k === k && asc);
  });
  const ps = $('#pk-sort'); if (ps) ps.value = k;
}
function markRow() {
  document.querySelectorAll('#tbl tbody tr').forEach((tr) => tr.classList.toggle('sel', S.selected && Math.abs(+tr.dataset.f - S.selected) < 1));
}

// ---------- ascultare ----------
async function listen() {
  Persist.saveAll();
  const f = parseFloat($('#ls-freq').value) * MHZ;
  const gain = parseFloat($('#ls-gain').value);
  try {
    S.selected = f;
    if ($('#ls-browser').checked) Player.start(); // must start from this tap/click (autoplay policy; unlocks iOS audio)
    await api('listen', 'POST', {
      freq_hz: f, mode: $('#ls-mode').value, gain,
      bw_hz: (parseFloat($('#ls-bw').value) || 0) * 1000, speakers: $('#ls-speakers').checked,
    });
    drawSpec();
  } catch (e) { showBanner(e.message); }
}
function stepHz() {
  const m = $('#ls-mode').value;
  const mode = m === 'auto' ? (parseFloat($('#ls-freq').value) < 108 && parseFloat($('#ls-freq').value) >= 87.5 ? 'wfm' : 'nfm') : m;
  return mode === 'wfm' ? 100e3 : mode === 'am' ? 25e3 : mode === 'usb' || mode === 'lsb' ? 1e3 : 12.5e3;
}
function nudge(dir) {
  const f = parseFloat($('#ls-freq').value) * MHZ + dir * stepHz();
  $('#ls-freq').value = (f / MHZ).toFixed(4).replace(/0+$/, '').replace(/\.$/, '.0');
  if (S.status && S.status.state === 'listen') listen();
}
function setMeter(db) {
  const p = Math.max(0, Math.min(1, (db + 60) / 60));
  $('#meter-bar').style.width = (p * 100).toFixed(0) + '%';
  $('#lv-db').textContent = db > -119 ? db.toFixed(1) + ' dB' : '–';
}

// ---------- canal in direct: spectru + cascada ----------
const live = { db: null, center: 0, span: 960e3, lo: -90, hi: -20, wfLo: null, wfHi: null };
function colorMap(t) {
  t = Math.max(0, Math.min(1, t));
  const stops = [[0, [8, 10, 30]], [0.25, [20, 50, 140]], [0.5, [30, 170, 200]], [0.75, [250, 220, 60]], [1, [255, 255, 255]]];
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) {
      const [t0, c0] = stops[i - 1], [t1, c1] = stops[i], u = (t - t0) / (t1 - t0);
      return c0.map((v, j) => Math.round(v + (c1[j] - v) * u));
    }
  }
  return [255, 255, 255];
}
function onSpectrum(m) {
  live.db = m.db; live.center = m.center_hz; live.span = m.span_hz;
  const sorted = m.db.slice().sort((a, b) => a - b);
  const med = sorted[sorted.length >> 1], mx = sorted[sorted.length - 1];
  live.lo += ((med - 6) - live.lo) * 0.08; live.hi += ((mx + 4) - live.hi) * 0.08;
  if (live.wfLo === null) { live.wfLo = med - 4; live.wfHi = mx; }
  live.wfLo += (med - 4 - live.wfLo) * 0.05; live.wfHi += (mx - live.wfHi) * 0.05;
  drawLive(); pushWaterfall(m.db);
}
function drawLive() {
  const { ctx, w, h } = fitCanvas($('#live'));
  ctx.fillStyle = '#0b0e14'; ctx.fillRect(0, 0, w, h);
  if (!live.db) {
    ctx.fillStyle = '#8b94a7'; ctx.font = '13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(t('live.empty'), w / 2, h / 2); return;
  }
  const n = live.db.length, lo = live.lo, hi = Math.max(live.hi, lo + 15);
  const yOf = (db) => 6 + (hi - db) / (hi - lo) * (h - 24);
  ctx.beginPath();
  for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * w, y = yOf(live.db[i]); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
  ctx.lineTo(w, h - 18); ctx.lineTo(0, h - 18); ctx.closePath();
  ctx.fillStyle = 'rgba(70,209,154,.25)'; ctx.fill();
  ctx.beginPath();
  for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * w, y = yOf(live.db[i]); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
  ctx.strokeStyle = '#46d19a'; ctx.stroke();
  ctx.fillStyle = '#8b94a7'; ctx.font = '11px sans-serif'; ctx.textBaseline = 'bottom';
  [-400e3, -200e3, 0, 200e3, 400e3].forEach((off) => {
    const x = (0.5 + off / live.span) * w;
    ctx.strokeStyle = '#ffffff1a'; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h - 16); ctx.stroke();
    ctx.textAlign = off < -300e3 ? 'left' : off > 300e3 ? 'right' : 'center';
    ctx.fillText(((live.center + off) / MHZ).toFixed(2), x, h - 2);
  });
  ctx.strokeStyle = '#ffb84a'; ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h - 16); ctx.stroke();
}
function pushWaterfall(db) {
  const c = $('#wf'), ctx = c.getContext('2d'), W = c.width, H = c.height;
  ctx.drawImage(c, 0, 0, W, H - 1, 0, 1, W, H - 1);
  const img = ctx.createImageData(W, 1), span = Math.max(live.wfHi - live.wfLo, 15);
  for (let x = 0; x < W; x++) {
    const v = db[Math.min(db.length - 1, Math.floor(x / W * db.length))];
    const [r, g, b] = colorMap((v - live.wfLo) / span);
    img.data[x * 4] = r; img.data[x * 4 + 1] = g; img.data[x * 4 + 2] = b; img.data[x * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}
function retuneFromCanvas(e) {
  if (!live.db || !S.status || S.status.state !== 'listen') return;
  const r = e.currentTarget.getBoundingClientRect();
  const hz = Math.round((live.center + ((e.clientX - r.left) / r.width - 0.5) * live.span) / 1000) * 1000;
  $('#ls-freq').value = (hz / MHZ).toFixed(3); listen();
}
$('#live').addEventListener('click', retuneFromCanvas);
$('#wf').addEventListener('click', retuneFromCanvas);

// ---------- event stream: auto-reconnect, resync, 401 hint ----------
const Events = {
  es: null, retry: 0, timer: null, hiddenAt: 0, probedAt: 0,
  bind(es) {
    es.addEventListener('status', (e) => applyStatus(JSON.parse(e.data)));
    es.addEventListener('scan', (e) => { const m = JSON.parse(e.data); setProgress(m.at_hz, m.from_hz, m.to_hz); });
    es.addEventListener('level', (e) => {
      const m = JSON.parse(e.data); setMeter(m.level_db); $('#lv-freq').textContent = fmtMHz(m.freq_hz) + ' MHz · ' + m.mode.toUpperCase();
    });
    es.addEventListener('spectrum', (e) => onSpectrum(JSON.parse(e.data)));
    Object.keys(SDR.onEvent).forEach((name) => es.addEventListener(name, (e) => SDR.onEvent[name](JSON.parse(e.data))));
  },
  resync() { SDR.onReconnect.forEach((f) => { try { f(); } catch (e) { console.error(e); } }); },
  open() {
    clearTimeout(this.timer);
    if (this.es) { this.es.onopen = this.es.onerror = null; try { this.es.close(); } catch (_) { /* ignore */ } }
    const es = this.es = new EventSource('/api/events');
    this.bind(es);
    // The in-page engine of the browser edition cannot drop and has no onopen/onerror.
    es.onopen = () => {
      const was = Conn.state;
      this.retry = 0;
      Conn.set('ok');
      if (was !== 'ok') this.resync(); // the server sends a fresh status first; lists are refetched here
    };
    es.onerror = () => {
      Conn.set('lost');
      this.probe();
      if (es.readyState === 2) { // CLOSED: the browser gave up (for instance after a 401), so retry ourselves
        const d = Conn.state === 'auth' ? 30000 : Math.min(15000, 1000 * 2 ** this.retry++);
        this.timer = setTimeout(() => this.open(), d);
      }
    };
  },
  probe() { // is it the network or the access token?
    const now = Date.now();
    if (now - this.probedAt < 3000) return;
    this.probedAt = now;
    fetch('/api/status', { cache: 'no-store' }).then((r) => { if (r.status === 401) Conn.set('auth'); }).catch(() => {});
  },
  // Safari freezes the stream while the page is in the background; reopen it (and refetch) when we are back.
  wake() {
    if (window.SDR_MODE === 'browser') return; // the in-page engine cannot drop
    if (document.hidden) { this.hiddenAt = Date.now(); return; }
    const long = this.hiddenAt && Date.now() - this.hiddenAt > 8000;
    this.hiddenAt = 0;
    if (!this.es || (this.es.readyState !== undefined && this.es.readyState !== 1) || long) { this.open(); if (long && Conn.state === 'ok') this.resync(); }
  },
};

// ---------- init ----------
(function init() {
  applyStrings();
  Persist.restore(); // remembered frequencies, gains, ...
  $('#live-info').textContent = t('live.idle');
  $('#state').textContent = t('state.idle');
  $('#dongle').textContent = t('chip.dongle.wait');
  const sel = $('#preset');
  const custom = document.createElement('option'); custom.value = ''; custom.textContent = t('sweep.custom'); sel.appendChild(custom);
  PRESETS.forEach(([name, a, b], i) => { const o = document.createElement('option'); o.value = i; o.textContent = name; sel.appendChild(o); });
  const syncPreset = () => {
    const a = parseFloat($('#sc-start').value), b = parseFloat($('#sc-end').value);
    const i = PRESETS.findIndex((p) => p[1] === a && p[2] === b);
    sel.value = i < 0 ? '' : String(i);
  };
  sel.addEventListener('change', () => {
    if (sel.value === '') return;
    const [, a, b] = PRESETS[sel.value]; $('#sc-start').value = a; $('#sc-end').value = b; Persist.save($('#sc-start')); Persist.save($('#sc-end'));
  });
  ['#sc-start', '#sc-end'].forEach((q) => $(q).addEventListener('input', syncPreset));
  syncPreset();
  const thrLabel = () => { $('#sc-thr-l').textContent = t('sweep.thr', $('#sc-thr').value); };
  thrLabel(); $('#sc-thr').addEventListener('input', thrLabel);
  const snrLabel = () => { $('#f-snr-l').textContent = t('peaks.minSnr', $('#f-snr').value); };
  snrLabel(); $('#f-snr').addEventListener('input', () => { snrLabel(); renderTable(); drawSpec(); });
  $('#f-spur').addEventListener('change', () => { renderTable(); drawSpec(); });
  $('#btn-scan').addEventListener('click', startScan);
  $('#btn-ag').addEventListener('click', async () => {
    const f = parseFloat($('#ls-freq').value);
    try { $('#scan-hint').textContent = t('sweep.autoRun', f); await api('autogain', 'POST', { freq_hz: f * MHZ }); }
    catch (e) { showBanner(e.message); }
  });
  $('#btn-cancel').addEventListener('click', () => api('stop', 'POST').catch((e) => showBanner(e.message)));
  $('#btn-stop').addEventListener('click', () => api('stop', 'POST').catch((e) => showBanner(e.message)));
  $('#btn-listen').addEventListener('click', listen);
  $('#f-up').addEventListener('click', () => nudge(1));
  $('#f-dn').addEventListener('click', () => nudge(-1));
  $('#ls-freq').addEventListener('keydown', (e) => { if (e.key === 'Enter') listen(); });
  $('#ls-gain').addEventListener('change', () => { if (S.status && S.status.state === 'listen') listen(); });
  $('#ls-mode').addEventListener('change', () => { if (S.status && S.status.state === 'listen') listen(); });
  $('#ls-bw').addEventListener('change', () => { if (S.status && S.status.state === 'listen') listen(); });
  $('#ls-speakers').addEventListener('change', () => { if (S.status && S.status.state === 'listen') listen(); });
  document.querySelectorAll('#tbl th[data-k]').forEach((th) => th.addEventListener('click', () => {
    S.sort = { k: th.dataset.k, asc: S.sort.k === th.dataset.k ? !S.sort.asc : true }; renderTable();
  }));
  // phones have no clickable column headings: a "sort by" menu does the same
  const ps = $('#pk-sort');
  document.querySelectorAll('#tbl th[data-k]').forEach((th) => { const o = document.createElement('option'); o.value = th.dataset.k; o.textContent = th.textContent; ps.appendChild(o); });
  ps.value = S.sort.k;
  ps.addEventListener('change', () => { S.sort = { k: ps.value, asc: ps.value === 'freq_hz' || ps.value === 'band' }; renderTable(); });

  // canvases follow their container (window resize, rotation, a tab becoming visible, the sidebar collapsing)
  const redraw = () => { drawSpec(); drawLive(); if (S.result) loadSpectrumSoon(); };
  window.addEventListener('resize', redraw);
  window.addEventListener('orientationchange', () => setTimeout(redraw, 150)); // iOS reports the new size a moment later
  if (window.ResizeObserver) {
    let lastW = {};
    const ro = new ResizeObserver((ents) => {
      let changed = false;
      ents.forEach((en) => { const w = Math.round(en.contentRect.width); if (lastW[en.target.id] !== w) { lastW[en.target.id] = w; changed = true; } });
      if (changed) redraw();
    });
    ['spec', 'live'].forEach((id) => ro.observe($('#' + id)));
  }

  SDR.onEvent.autogain = (m) => {
    const r = m.result;
    $('#sc-gain').value = Math.round(r.gain); Persist.save($('#sc-gain')); syncPreset();
    $('#scan-hint').textContent = t('sweep.autoDone', (m.freq_hz / 1e6).toFixed(3), r.gain, r.clip_pct.toFixed(2), r.reason);
  };
  SDR.onInit.forEach((f) => f());
  Events.open();
  document.addEventListener('visibilitychange', () => Events.wake());
  window.addEventListener('pageshow', (e) => { if (e.persisted && window.SDR_MODE !== 'browser') Events.open(); }); // back from the bfcache: the old stream is dead
  window.addEventListener('online', () => { if (Conn.state !== 'ok') Events.open(); });

  api('bands').then((b) => { S.bands = b; drawSpec(); }).catch(() => {});
  api('probe', 'POST').catch(() => {});
  drawSpec(); drawLive(); renderTable();
})();
