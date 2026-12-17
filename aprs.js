// APRS stations table. Decoding is done by the Go backend; this renders /api/aprs/* and SSE "aprs".
'use strict';

const AP = { list: new Map(), timer: null };

function apAgo(iso) {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  return s < 90 ? t('tpms.ago', s) : t('tpms.agoMin', Math.round(s / 60));
}

function apRender() {
  const rows = [...AP.list.values()].sort((a, b) => new Date(b.last) - new Date(a.last));
  const tb = $('#ap-tbl tbody');
  tb.textContent = '';
  rows.forEach((s) => {
    const tr = document.createElement('tr');
    const pos = s.lat === undefined ? '–' : s.lat.toFixed(4) + ', ' + s.lon.toFixed(4);
    const mv = s.speed_kmh === undefined ? '' : Units.speedKmh(s.speed_kmh) + (s.course === undefined ? '' : ' · ' + s.course + '°');
    const cells = [s.call, s.type || '–', pos, mv || '–', s.comment || s.info || '', String(s.count), apAgo(s.last)];
    cells.forEach((c) => { const td = document.createElement('td'); td.textContent = c; tr.appendChild(td); });
    tb.appendChild(tr);
  });
  $('#ap-count').textContent = rows.length ? t('aprs.count', rows.length) : '';
  $('#ap-none').hidden = rows.length > 0;
}

SDR.onEvent.aprs = (m) => { AP.list.set(m.station.call, m.station); apRender(); };
SDR.onEvent.aprs_clear = () => { AP.list.clear(); apRender(); };
SDR.onReconnect.push(() => {
  api('aprs/stations').then((r) => { (r.stations || []).forEach((s) => AP.list.set(s.call, s)); apRender(); }).catch(() => {});
});

SDR.onStatus.push((st) => {
  const b = $('#btn-aprs');
  if (!b) return;
  b.textContent = t(st.state === 'aprs' ? 'aprs.stop' : 'aprs.start');
  b.classList.toggle('recording', st.state === 'aprs');
});

SDR.onInit.push(() => {
  $('#btn-aprs').addEventListener('click', async () => {
    try {
      if (S.status && S.status.state === 'aprs') await api('stop', 'POST');
      else await api('aprs', 'POST', { freq_hz: parseFloat($('#ap-freq').value) * MHZ, gain: parseFloat($('#ap-gain').value) });
    } catch (e) { showBanner(e.message); }
  });
  $('#btn-aprs-clear').addEventListener('click', () => api('aprs/clear', 'POST').catch((e) => showBanner(e.message)));
  api('aprs/stations').then((r) => { (r.stations || []).forEach((s) => AP.list.set(s.call, s)); apRender(); }).catch(() => {});
  clearInterval(AP.timer);
  AP.timer = setInterval(apRender, 5000);
  apRender();
});

Units.watch(() => apRender());
