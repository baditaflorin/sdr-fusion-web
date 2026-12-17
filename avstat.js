// Aircraft extras: receiver position, polar coverage plot, traffic statistics and alerts.
// The numbers come from the Go backend (/api/avstat, /api/home, SSE "alert"); this file only draws them.
'use strict';

const AV = { alerts: [], cov: null, stats: null, timer: null, homeTimer: null };
const AV_BANNER_MS = 10 * 60 * 1000;

function avInt(n) { return Number.isFinite(n) ? Math.round(n).toLocaleString() : '–'; }
function avColor(name, fallback) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback; }

// ---------- receiver position ----------
function avHome() {
  const la = parseFloat($('#av-lat').value.replace(',', '.')), lo = parseFloat($('#av-lon').value.replace(',', '.'));
  return Number.isFinite(la) && Number.isFinite(lo) && Math.abs(la) <= 90 && Math.abs(lo) <= 180 ? { lat: la, lon: lo } : null;
}
function avSendHome() {
  const h = avHome();
  if (!h) return Promise.resolve();
  return api('home', 'POST', h).then(avRefresh).catch((e) => showBanner(e.message));
}

// ---------- polar coverage ----------
function avDrawPolar() {
  const c = $('#av-polar');
  if (!c) return;
  const { ctx, w, h } = fitCanvas(c);
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2, R = Math.min(w, h) / 2 - 22;
  if (!(R > 10)) return; // the canvas is hidden or tiny (tab not on screen): nothing to draw, and a negative radius would throw
  const dim = avColor('--dim', '#8b94a7'), line = avColor('--line', '#2a3242'), acc = avColor('--accent', '#4aa3ff'), txt = avColor('--text', '#e6e9ef');
  const cov = AV.cov;
  const maxKm = cov && cov.max_km > 0 ? cov.max_km : 100;
  const step = [25, 50, 100, 200, 250, 500].find((s) => maxKm / s <= 4) || 500;
  const top = Math.ceil(maxKm / step) * step;
  ctx.lineWidth = 1;
  ctx.strokeStyle = line; ctx.fillStyle = dim; ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'left';
  for (let km = step; km <= top; km += step) {
    const r = R * km / top;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 2 * Math.PI); ctx.stroke();
    ctx.fillText(Units.distShort(km), cx + 3, cy - r - 2);
  }
  for (let d = 0; d < 360; d += 30) {
    const a = (d - 90) * Math.PI / 180;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + R * Math.cos(a), cy + R * Math.sin(a)); ctx.stroke();
  }
  ctx.textAlign = 'center'; ctx.fillStyle = txt;
  [['N', 0], ['E', 90], ['S', 180], ['W', 270]].forEach(([l, d]) => {
    const a = (d - 90) * Math.PI / 180;
    ctx.fillText(l, cx + (R + 12) * Math.cos(a), cy + (R + 12) * Math.sin(a) + 4);
  });
  if (!cov || !cov.home_set) {
    ctx.fillStyle = dim; ctx.fillText(t('av.nohome'), cx, cy);
    return;
  }
  ctx.fillStyle = acc;
  ctx.globalAlpha = 0.45;
  const n = cov.sectors.length, span = 2 * Math.PI / n;
  cov.sectors.forEach((s, i) => {
    if (!s.max_km) return;
    const a0 = (i * 360 / n - 90) * Math.PI / 180, r = R * s.max_km / top;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, a0, a0 + span); ctx.closePath(); ctx.fill();
  });
  ctx.globalAlpha = 1;
  ctx.strokeStyle = acc; ctx.lineWidth = 1.5;
  cov.sectors.forEach((s, i) => {
    if (!s.max_km) return;
    const a0 = (i * 360 / n - 90) * Math.PI / 180, r = R * s.max_km / top;
    ctx.beginPath(); ctx.arc(cx, cy, r, a0, a0 + span); ctx.stroke();
  });
  ctx.fillStyle = txt; ctx.beginPath(); ctx.arc(cx, cy, 3, 0, 2 * Math.PI); ctx.fill();
}

function avRenderCoverage() {
  const cov = AV.cov, el = $('#av-cov-sum');
  if (!cov || !cov.home_set) { el.textContent = t('av.nohome'); avDrawPolar(); return; }
  if (!cov.positions) { el.textContent = t('av.nopos'); avDrawPolar(); return; }
  let best = null, bi = -1;
  cov.sectors.forEach((s, i) => { if (!best || s.max_km > best.max_km) { best = s; bi = i; } });
  const mid = bi * 360 / cov.sectors.length + 180 / cov.sectors.length;
  el.textContent = t('av.farthest', Units.dist(best.max_km), Math.round(mid), best.callsign || best.icao, best.alt_ft === undefined ? '–' : Units.alt(best.alt_ft)) + ' · ' + t('av.positions', avInt(cov.positions));
  avDrawPolar();
}

// ---------- statistics ----------
function avBars(el, items, fmt) {
  el.textContent = '';
  const max = Math.max(1, ...items.map((i) => i.count));
  items.forEach((i) => {
    const row = document.createElement('div'); row.className = 'bar-row';
    const nm = document.createElement('span'); nm.className = 'bar-name'; nm.textContent = i.name;
    const bar = document.createElement('span'); bar.className = 'bar-track';
    const fill = document.createElement('span'); fill.className = 'bar-fill'; fill.style.width = (100 * i.count / max) + '%';
    bar.appendChild(fill);
    const v = document.createElement('span'); v.className = 'bar-val'; v.textContent = fmt ? fmt(i) : String(i.count);
    row.append(nm, bar, v);
    el.appendChild(row);
  });
}

function avRenderStats() {
  const s = AV.stats;
  if (!s) return;
  $('#av-total').textContent = t('av.total', avInt(s.aircraft), avInt(s.with_position));
  const hrs = $('#av-hours');
  hrs.textContent = '';
  const max = Math.max(1, ...s.hours.map((h) => h.aircraft));
  s.hours.forEach((h) => {
    const col = document.createElement('div'); col.className = 'hcol';
    const b = document.createElement('div'); b.className = 'hbar'; b.style.height = (100 * h.aircraft / max) + '%';
    const hh = new Date(h.start);
    col.title = t('av.hourtip', String(hh.getHours()).padStart(2, '0') + ':00', h.aircraft);
    col.appendChild(b);
    hrs.appendChild(col);
  });
  avBars($('#av-airlines'), s.airlines || []);
  avBars($('#av-countries'), s.countries || []);
  avBars($('#av-alts'), (s.alt_bands || []).filter((b) => b.count > 0).map((b) => (b.from_ft === undefined ? b : { ...b, name: Units.band(b.from_ft, b.to_ft) })));
  $('#av-airlines-none').hidden = (s.airlines || []).length > 0;
}

// ---------- alerts ----------
function avRenderAlerts() {
  const ul = $('#av-alerts');
  ul.textContent = '';
  AV.alerts.slice(0, 30).forEach((a) => {
    const li = document.createElement('li');
    li.className = a.severity;
    const tm = document.createElement('span'); tm.className = 'dim'; tm.textContent = new Date(a.time).toLocaleTimeString() + ' ';
    const kd = document.createElement('span'); kd.className = 'tag'; kd.textContent = t('av.kind.' + a.kind);
    const tx = document.createElement('span'); tx.textContent = ' ' + a.text; // decoded text: textContent only
    li.append(tm, kd, tx);
    ul.appendChild(li);
  });
  $('#av-alerts-none').hidden = AV.alerts.length > 0;
  const recent = AV.alerts.find((a) => a.severity === 'alarm' && Date.now() - new Date(a.time).getTime() < AV_BANNER_MS);
  const ban = $('#alert-banner');
  if (recent && !AV.dismissed) { ban.hidden = false; ban.textContent = t('av.alarm', recent.text); } else { ban.hidden = true; }
}

function avBeep() {
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'square'; o.frequency.value = 880; g.gain.value = 0.15;
    o.connect(g); g.connect(ac.destination); o.start();
    setTimeout(() => { o.frequency.value = 660; }, 200);
    setTimeout(() => { o.stop(); ac.close(); }, 450);
  } catch (_) { /* no audio available */ }
}

function avNotify(a) {
  if (a.severity !== 'alarm' || !$('#av-notify').checked) return;
  avBeep();
  if ('Notification' in window && Notification.permission === 'granted') {
    try { new Notification(t('av.kind.emergency'), { body: a.text }); } catch (_) { /* some browsers only allow it from a service worker */ }
  }
}

SDR.onEvent.alert = (a) => { AV.alerts.unshift(a); AV.dismissed = false; avRenderAlerts(); avNotify(a); };
SDR.onEvent.home = () => avRefresh();
SDR.onEvent.avstat_clear = () => { AV.alerts = []; avRefresh(); };

function avRefresh() {
  return api('avstat').then((r) => {
    AV.cov = r.coverage; AV.stats = r.stats; AV.alerts = r.alerts || [];
    avRenderCoverage(); avRenderStats(); avRenderAlerts();
  }).catch(() => {});
}
SDR.onReconnect.push(avRefresh);

SDR.onInit.push(() => {
  $('#alert-banner').addEventListener('click', () => { AV.dismissed = true; avRenderAlerts(); });
  ['#av-lat', '#av-lon'].forEach((id) => $(id).addEventListener('change', () => { clearTimeout(AV.homeTimer); AV.homeTimer = setTimeout(avSendHome, 300); }));
  $('#btn-av-here').addEventListener('click', () => {
    if (!navigator.geolocation) { showBanner(t('av.nogeo')); return; }
    navigator.geolocation.getCurrentPosition((p) => {
      $('#av-lat').value = p.coords.latitude.toFixed(3); $('#av-lon').value = p.coords.longitude.toFixed(3); // 3 decimals: about 100 m
      Persist.save($('#av-lat')); Persist.save($('#av-lon'));
      avSendHome();
    }, (e) => showBanner(t('av.geoerr', e.message)), { timeout: 15000 });
  });
  $('#btn-av-clear').addEventListener('click', () => api('avstat/clear', 'POST').catch((e) => showBanner(e.message)));
  $('#av-notify').addEventListener('change', () => {
    if ($('#av-notify').checked && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission();
  });
  window.addEventListener('resize', avDrawPolar);
  const start = () => avRefresh();
  // the position is remembered in the browser; the server forgets it on restart, so send it again
  const h = avHome();
  (h ? api('home', 'POST', h).catch(() => {}) : Promise.resolve()).then(start);
  clearInterval(AV.timer);
  AV.timer = setInterval(() => { if (S.status && (S.status.state === 'adsb' || S.status.state === 'modes')) avRefresh(); else avRenderAlerts(); }, 10000);
});

Units.watch(() => { avRenderCoverage(); avRenderStats(); });
