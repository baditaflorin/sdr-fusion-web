// ADS-B aircraft table. Decoding is done by the Go backend; this file renders /api/adsb/* and SSE "adsb".
'use strict';

const AD = { list: new Map(), timer: null };
const AD_MAX_AGE_MS = 90000;

function adAgo(iso) {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  return s < 90 ? t('tpms.ago', s) : t('tpms.agoMin', Math.round(s / 60));
}

function adRender() {
  const now = Date.now();
  for (const [k, a] of AD.list) if (now - new Date(a.last).getTime() > AD_MAX_AGE_MS) AD.list.delete(k);
  const rows = [...AD.list.values()].sort((a, b) => new Date(b.last) - new Date(a.last));
  const tb = $('#ad-tbl tbody');
  tb.textContent = '';
  rows.forEach((a) => {
    const tr = document.createElement('tr');
    const cells = [
      a.icao, a.callsign || '–',
      a.alt_ft === undefined ? '–' : a.alt_ft.toLocaleString() + ' ft',
      a.lat === undefined ? '–' : a.lat.toFixed(4) + ', ' + a.lon.toFixed(4),
      a.speed_kt === undefined ? '–' : Math.round(a.speed_kt) + ' kt · ' + Math.round(a.heading) + '°',
      a.vrate_fpm === undefined ? '–' : (a.vrate_fpm > 0 ? '+' : '') + a.vrate_fpm + ' ft/min',
      String(a.messages), adAgo(a.last),
    ];
    cells.forEach((c) => { const td = document.createElement('td'); td.textContent = c; tr.appendChild(td); });
    tb.appendChild(tr);
  });
  $('#ad-count').textContent = rows.length ? t('adsb.count', rows.length) : '';
  $('#ad-none').hidden = rows.length > 0;
}

SDR.onEvent.adsb = (m) => { AD.list.set(m.aircraft.icao, m.aircraft); adRender(); };
SDR.onReconnect.push(() => {
  api('adsb/aircraft').then((r) => { (r.aircraft || []).forEach((a) => AD.list.set(a.icao, a)); adRender(); }).catch(() => {});
});
SDR.onEvent.adsb_clear = () => { AD.list.clear(); adRender(); };

SDR.onStatus.push((st) => {
  const b = $('#btn-adsb');
  if (!b) return;
  b.textContent = t(st.state === 'adsb' ? 'adsb.stop' : 'adsb.start');
  b.classList.toggle('recording', st.state === 'adsb');
});

SDR.onInit.push(() => {
  $('#btn-adsb').addEventListener('click', async () => {
    try {
      if (S.status && S.status.state === 'adsb') await api('stop', 'POST');
      else await api('adsb', 'POST', { gain: parseFloat($('#ad-gain').value) });
    } catch (e) { showBanner(e.message); }
  });
  $('#btn-adsb-clear').addEventListener('click', () => api('adsb/clear', 'POST').catch((e) => showBanner(e.message)));
  api('adsb/aircraft').then((r) => { (r.aircraft || []).forEach((a) => AD.list.set(a.icao, a)); adRender(); }).catch(() => {});
  clearInterval(AD.timer);
  AD.timer = setInterval(adRender, 5000);
  adRender();
});
