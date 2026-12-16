// Tyre-pressure (TPMS) sensors: start/stop listening on 433.92 MHz and show the sensors heard.
// Decoding is done by the Go backend; this file only calls /api/tpms* and renders a table.
'use strict';

const TP = { sensors: new Map(), timer: null };

function tpAgo(iso) {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  return s < 90 ? t('tpms.ago', s) : t('tpms.agoMin', Math.round(s / 60));
}

function tpRender() {
  const tb = $('#tp-tbl tbody');
  const list = [...TP.sensors.values()].sort((a, b) => new Date(b.last) - new Date(a.last));
  tb.textContent = '';
  list.forEach((s) => {
    const tr = document.createElement('tr');
    const cells = [
      s.model, s.id,
      (s.pressure_kpa / 100).toFixed(2) + ' bar · ' + s.pressure_kpa.toFixed(0) + ' kPa',
      s.temp_c === undefined ? '–' : Math.round(s.temp_c) + ' °C',
      s.rssi_db.toFixed(1), String(s.transmissions), tpAgo(s.last),
    ];
    cells.forEach((c) => { const td = document.createElement('td'); td.textContent = c; tr.appendChild(td); });
    tb.appendChild(tr);
  });
  $('#tp-count').textContent = list.length ? t('tpms.count', list.length) : '';
  $('#tp-none').hidden = list.length > 0;
}

SDR.onEvent.tpms = (m) => { TP.sensors.set(m.sensor.model + '/' + m.sensor.id, m.sensor); tpRender(); };
SDR.onReconnect.push(() => {
  api('tpms/sensors').then((r) => { (r.sensors || []).forEach((s) => TP.sensors.set(s.model + '/' + s.id, s)); tpRender(); }).catch(() => {});
});
SDR.onEvent.tpms_clear = () => { TP.sensors.clear(); tpRender(); };

SDR.onStatus.push((st) => {
  const b = $('#btn-tpms');
  if (!b) return;
  b.textContent = t(st.state === 'tpms' ? 'tpms.stop' : 'tpms.start');
  b.classList.toggle('recording', st.state === 'tpms');
});

SDR.onInit.push(() => {
  $('#btn-tpms').addEventListener('click', async () => {
    try {
      if (S.status && S.status.state === 'tpms') await api('stop', 'POST');
      else await api('tpms', 'POST', { freq_hz: parseFloat($('#tp-freq').value) * MHZ, gain: parseFloat($('#tp-gain').value) });
    } catch (e) { showBanner(e.message); }
  });
  $('#btn-tpms-clear').addEventListener('click', () => api('tpms/clear', 'POST').catch((e) => showBanner(e.message)));
  api('tpms/sensors').then((r) => { (r.sensors || []).forEach((s) => TP.sensors.set(s.model + '/' + s.id, s)); tpRender(); }).catch(() => {});
  clearInterval(TP.timer);
  TP.timer = setInterval(tpRender, 5000); // keep "x s ago" fresh
  tpRender();
});
