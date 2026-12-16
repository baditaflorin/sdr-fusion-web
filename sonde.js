// Radiosondes (Vaisala RS41). Decoding is done by the Go backend; this renders /api/sonde/* and SSE "sonde".
'use strict';

// list: serial -> sonde; track: serial -> [{t (ms), alt (m)}] for the little altitude line
const SD = { list: new Map(), track: new Map(), timer: null };
const SD_TRACK_MAX = 600, SD_TRACK_GAP_MS = 5000;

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
    typeof s.alt_m === 'number' ? Math.round(s.alt_m).toLocaleString() + ' m' : '–',
    typeof s.ascent_ms === 'number' ? (s.ascent_ms > 0 ? '+' : '') + s.ascent_ms.toFixed(1) + ' m/s' : '–',
    sdFmtState(s),
    typeof s.batt_v === 'number' ? s.batt_v.toFixed(1) + ' V' : '–',
    sdSpark(s.serial),
    moreAgo(s.last),
  ]));
  $('#sd-count').textContent = rows.length ? t('more.count', rows.length) : '';
  $('#sd-none').hidden = rows.length > 0;
}
const sdRenderSoon = moreThrottle(sdRender, 500);

function sdLoad() {
  return api('sonde/list?track=1').then((r) => {
    (r.sondes || []).forEach((s) => {
      SD.list.set(s.serial, s);
      SD.track.delete(s.serial);
      (s.track || []).forEach((p) => sdTrackAdd(s.serial, new Date(p.t).getTime(), p.alt_m));
    });
    sdRender();
  }).catch(() => {});
}

SDR.onEvent.sonde = (m) => {
  const s = m.sonde;
  if (!s || !s.serial) return;
  SD.list.set(s.serial, s);
  if (typeof s.alt_m === 'number') sdTrackAdd(s.serial, new Date(s.pos_time && s.pos_time > '2000' ? s.pos_time : s.last).getTime(), s.alt_m);
  sdRenderSoon();
};
SDR.onEvent.sonde_clear = () => { SD.list.clear(); SD.track.clear(); sdRender(); };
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
