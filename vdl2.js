// VDL Mode 2 (aircraft datalink, 136 MHz): station table and a short log of the latest frames.
// Decoding is done by the Go backend; this renders /api/vdl2/* and SSE "vdl2". ACARS text, flight numbers and
// registrations are radio data: textContent only.
'use strict';

const VD = { list: new Map(), frames: [], timer: null };
const VD_LOG_MAX = 40;

function vdKind(k) {
  const key = 'vdl2.kind.' + (k === 'ground station' ? 'ground' : k);
  return t(key) === key ? (k || '–') : t(key);
}

function vdRender() {
  const rows = [...VD.list.values()].sort((a, b) => new Date(b.last) - new Date(a.last));
  moreFill($('#vd-tbl'), rows.map((s) => {
    const ident = [s.reg, s.flight].filter(Boolean).join(' · ');
    const last = (s.name || '') + (s.label ? ' · ' + s.label : '');
    return [
      s.icao, vdKind(s.kind), ident || '–',
      s.freq_hz ? (s.freq_hz / MHZ).toFixed(3) + ' MHz' : '–',
      typeof s.level_db === 'number' ? s.level_db.toFixed(1) : '–',
      last || '–', String(s.count), moreAgo(s.last),
    ];
  }));
  $('#vd-count').textContent = rows.length ? t('more.count', rows.length) : '';
  $('#vd-none').hidden = rows.length > 0;
}

function vdHhmmss(iso) {
  const d = new Date(iso);
  return isNaN(d) ? '' : d.toLocaleTimeString([], { hour12: false });
}

function vdRenderLog() {
  const onlyAcars = $('#vd-acars').checked;
  const list = VD.frames.filter((f) => !onlyAcars || (f.acars && f.acars.text)).slice(-VD_LOG_MAX).reverse(); // newest first
  const box = $('#vd-log');
  const frag = document.createDocumentFragment();
  list.forEach((f) => {
    const row = document.createElement('div');
    row.className = 'log-row';
    const a = f.acars;
    const head = document.createElement('div');
    head.className = 'log-head';
    const src = f.src ? f.src.icao + (f.src.type ? ' (' + f.src.type + ')' : '') : '?';
    const dst = f.dst ? f.dst.icao + (f.dst.type ? ' (' + f.dst.type + ')' : '') : '?';
    head.textContent = [vdHhmmss(f.time), (f.freq_hz / MHZ).toFixed(3), src + ' → ' + dst, f.name || f.kind || '',
      typeof f.snr_db === 'number' ? f.snr_db.toFixed(0) + ' dB' : ''].filter(Boolean).join(' · ');
    row.appendChild(head);
    if (a && (a.text || a.label)) {
      const meta = [a.label && 'label ' + a.label, a.reg, a.flight].filter(Boolean).join(' · ');
      if (meta) { const m = document.createElement('div'); m.className = 'log-meta'; m.textContent = meta; row.appendChild(m); }
      if (a.text) { const tx = document.createElement('div'); tx.className = 'log-text'; tx.textContent = a.text; row.appendChild(tx); }
    }
    frag.appendChild(row);
  });
  box.textContent = '';
  box.appendChild(frag);
  $('#vd-log-count').textContent = list.length ? t('more.count', list.length) : '';
  $('#vd-log-none').hidden = list.length > 0;
  box.hidden = list.length === 0;
}
const vdRenderAll = () => { vdRender(); vdRenderLog(); };
const vdRenderSoon = moreThrottle(vdRenderAll, 500);

function vdLoad() {
  return api('vdl2/stations').then((r) => {
    (r.stations || []).forEach((s) => VD.list.set(s.icao, s));
    if (r.frames) VD.frames = r.frames.slice(-VD_LOG_MAX * 3); // oldest first
    vdRenderAll();
  }).catch(() => {});
}

SDR.onEvent.vdl2 = (m) => {
  if (m.station) VD.list.set(m.station.icao, m.station);
  if (m.frame) { VD.frames.push(m.frame); if (VD.frames.length > VD_LOG_MAX * 3) VD.frames.splice(0, VD.frames.length - VD_LOG_MAX * 3); }
  vdRenderSoon();
};
SDR.onEvent.vdl2_clear = () => { VD.list.clear(); VD.frames = []; vdRenderAll(); };
SDR.onReconnect.push(vdLoad);

SDR.onStatus.push((st) => {
  const b = $('#btn-vdl2');
  if (!b) return;
  b.textContent = t(st.state === 'vdl2' ? 'vdl2.stop' : 'vdl2.start');
  b.classList.toggle('recording', st.state === 'vdl2');
});

SDR.onInit.push(() => {
  $('#vd-acars').addEventListener('change', vdRenderLog);
  $('#btn-vdl2').addEventListener('click', async () => {
    try {
      if (S.status && S.status.state === 'vdl2') await api('stop', 'POST');
      else await api('vdl2', 'POST', { freq_hz: Math.round(parseFloat($('#vd-freq').value) * MHZ), gain: parseFloat($('#vd-gain').value) });
    } catch (e) { showBanner(e.message); }
  });
  $('#btn-vdl2-clear').addEventListener('click', () => api('vdl2/clear', 'POST').catch((e) => showBanner(e.message)));
  vdLoad();
  clearInterval(VD.timer);
  VD.timer = setInterval(vdRender, 5000); // only the table: "x s ago" must stay fresh, the log must not jump while read
  vdRenderAll();
});
