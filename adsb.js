// ADS-B aircraft table. Decoding is done by the Go backend; this file renders /api/adsb/* and SSE "adsb".
'use strict';

const AD = { list: new Map(), timer: null };
const AD_MAX_AGE_MS = 90000;

function adAgo(iso) {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  return s < 90 ? t('tpms.ago', s) : t('tpms.agoMin', Math.round(s / 60));
}

// "Wizz Air · Hungary" or "N123AB · United States": from the callsign prefix, the US registration and the address block
function adOrigin(a) {
  const who = a.airline || a.reg || '';
  return [who, a.country].filter(Boolean).join(' · ') || '–';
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
      a.icao, a.callsign || '–', adOrigin(a),
      a.alt_ft === undefined ? '–' : a.alt_ft.toLocaleString() + ' ft',
      a.lat === undefined ? '–' : a.lat.toFixed(4) + ', ' + a.lon.toFixed(4),
      a.speed_kt === undefined ? '–' : Math.round(a.speed_kt) + ' kt · ' + Math.round(a.heading) + '°',
      a.vrate_fpm === undefined ? '–' : (a.vrate_fpm > 0 ? '+' : '') + a.vrate_fpm + ' ft/min',
      String(a.messages), adAgo(a.last),
    ];
    cells.forEach((c, i) => { const td = document.createElement('td'); td.textContent = c; if (i === 2) td.className = 'l'; tr.appendChild(td); });
    if (a.emergency) { tr.className = 'emerg'; tr.cells[1].textContent += ' ⚠ ' + a.emergency; }
    tb.appendChild(tr);
  });
  $('#ad-count').textContent = rows.length ? t('adsb.count', rows.length) : '';
  $('#ad-none').hidden = rows.length > 0;
}

SDR.onEvent.adsb = (m) => { AD.list.set(m.aircraft.icao, m.aircraft); adRender(); };
SDR.onReconnect.push(() => {
  api('adsb/aircraft').then((r) => { (r.aircraft || []).forEach((a) => AD.list.set(a.icao, a)); adRender(); }).catch(() => {});
});
SDR.onEvent.adsb_clear = () => { AD.list.clear(); adRender(); MC.list.clear(); mcRender(); };

// Mode A/C replies (older transponders): a four-digit code, and the altitude when the code is a Gillham altitude.
const MC = { list: new Map() };
function mcRender() {
  const now = Date.now();
  for (const [k, e] of MC.list) if (now - new Date(e.last).getTime() > 60000) MC.list.delete(k);
  const rows = [...MC.list.values()].sort((a, b) => new Date(b.last) - new Date(a.last));
  const tb = $('#mc-tbl tbody');
  tb.textContent = '';
  rows.forEach((e) => {
    const tr = document.createElement('tr');
    const emerg = ['7500', '7600', '7700'].includes(e.code);
    const alt = e.alt_ft === undefined ? '–' : e.alt_ft.toLocaleString() + ' ft';
    [e.code + (e.spi ? ' · SPI' : '') + (emerg ? ' ⚠' : ''), alt, String(e.count), e.level_db.toFixed(0) + ' dB', adAgo(e.last)].forEach((c) => {
      const td = document.createElement('td'); td.textContent = c; tr.appendChild(td);
    });
    if (emerg) tr.className = 'emerg';
    tb.appendChild(tr);
  });
  $('#mc-count').textContent = rows.length ? t('adsb.count', rows.length) : '';
  $('#mc-none').hidden = rows.length > 0;
}
SDR.onEvent.modeac = (e) => { MC.list.set(e.code, e); mcRender(); };
SDR.onReconnect.push(() => {
  api('modeac').then((r) => { (r.codes || []).forEach((e) => MC.list.set(e.code, e)); mcRender(); }).catch(() => {});
});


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
      else await api('adsb', 'POST', { gain: parseFloat($('#ad-gain').value), no_modeac: !$('#ad-modeac').checked });
    } catch (e) { showBanner(e.message); }
  });
  $('#btn-adsb-clear').addEventListener('click', () => api('adsb/clear', 'POST').catch((e) => showBanner(e.message)));
  api('adsb/aircraft').then((r) => { (r.aircraft || []).forEach((a) => AD.list.set(a.icao, a)); adRender(); }).catch(() => {});
  clearInterval(AD.timer);
  AD.timer = setInterval(adRender, 5000);
  adRender();
});
