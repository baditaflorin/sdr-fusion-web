// Home sensors (433 / 868 MHz): weather stations, thermometers, rain and wind sensors, alarm contacts, remotes and
// tyre-pressure sensors, decoded by the Go backend (internal/sensors). This file starts and stops the job, keeps the
// device table up to date from the "sensors" events and draws it. Decoded text goes in with textContent only.
'use strict';

addStrings({
  'sens.h': 'Home sensors (433 / 868 MHz)',
  'sens.table.h': 'Sensors heard',
  'sens.freq': 'Frequency',
  'sens.freq.433': '433.92 MHz (EU ISM)',
  'sens.freq.868': '868.3 MHz (EU SRD)',
  'sens.freq.other': 'Other (MHz)',
  'sens.freqOther': 'Frequency (MHz)',
  'sens.gain': 'Gain (dB)',
  'sens.rate': 'Sample rate',
  'sens.rate.250': '250 kS/s',
  'sens.rate.1000': '1 MS/s (more sensors, more CPU)',
  'sens.start': 'Listen',
  'sens.stop': 'Stop',
  'sens.clear': 'Clear',
  'sens.csv': 'CSV',
  'sens.help': 'Receive-only. Decodes the radio protocols of cheap home sensors: Oregon, LaCrosse, Fine Offset, Bresser, Acurite, Nexus, Prologue, Hideki, Ambient, alarm contacts and remote controls. A sensor sends every 30 to 60 seconds, so give it a minute. One frequency at a time: 433.92 MHz for most, 868.3 MHz for the newer ones.',
  'sens.stats': '{0} bursts heard, {1} decoded',
  'sens.col.model': 'Model',
  'sens.col.id': 'ID',
  'sens.col.ch': 'Channel',
  'sens.col.temp': 'Temperature',
  'sens.col.hum': 'Humidity',
  'sens.col.other': 'Other',
  'sens.col.trend': 'Trend',
  'sens.col.bat': 'Battery',
  'sens.col.sig': 'Signal',
  'sens.col.n': 'Heard',
  'sens.col.last': 'Last seen',
  'sens.none': 'Nothing heard yet. Press Listen and wait a minute: most sensors send once every 30 to 60 seconds.',
  'sens.count': '{0} devices',
  'sens.bat.ok': 'OK',
  'sens.bat.low': 'low',
  'sens.ago': '{0} s ago',
  'sens.agoMin': '{0} min ago',
  'sens.agoHour': '{0} h ago',
  'sens.v.wind': 'wind',
  'sens.v.gust': 'gust',
  'sens.v.dir': 'direction',
  'sens.v.rain': 'rain',
  'sens.v.rainRate': 'rain rate',
  'sens.v.pressure': 'pressure',
  'sens.v.uv': 'UV index',
  'sens.v.light': 'light',
  'sens.v.moisture': 'moisture',
  'sens.sig.title': 'Signal {0} dB above the noise, burst power {1} dB',
  'sens.badFreq': 'Frequency must be between 300 and 1000 MHz.',
});

const SN = { devs: new Map(), timer: null, draw: null, stats: null };

// how a value is shown: [label key or null for the raw name, formatter]
const SN_FMT = {
  wind_avg_km_h: ['sens.v.wind', (v) => Units.speedKmh(v)],
  wind_max_km_h: ['sens.v.gust', (v) => Units.speedKmh(v)],
  wind_dir_deg: ['sens.v.dir', (v) => Math.round(v) + '°'],
  rain_mm: ['sens.v.rain', (v) => v.toFixed(1) + ' mm'],
  rain_rate_mm_h: ['sens.v.rainRate', (v) => v.toFixed(1) + ' mm/h'],
  pressure_kPa: ['sens.v.pressure', (v) => (v / 100).toFixed(2) + ' bar (' + v.toFixed(0) + ' kPa)'],
  uv_index: ['sens.v.uv', (v) => v.toFixed(0)],
  light_lux: ['sens.v.light', (v) => Math.round(v) + ' lx'],
  moisture: ['sens.v.moisture', (v) => Math.round(v) + ' %'],
};
// native values that the table already shows in another unit, and raw counters
const SN_HIDE = new Set(['temperature_C', 'humidity', 'temperature_F', 'rain_in', 'rain_rate_in_h', 'wind_avg_m_s', 'wind_max_m_s', 'pressure_hPa']);

function snAgo(iso) {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 90) return t('sens.ago', s);
  if (s < 5400) return t('sens.agoMin', Math.round(s / 60));
  return t('sens.agoHour', Math.round(s / 3600));
}

function snOther(d) {
  const parts = [];
  Object.keys(d.values || {}).sort().forEach((k) => {
    if (SN_HIDE.has(k) || /_raw$/.test(k)) return;
    const v = d.values[k];
    const f = SN_FMT[k];
    if (f) parts.push(t(f[0]) + ' ' + f[1](v));
    else parts.push(k + ' ' + (Number.isInteger(v) ? v : +v.toFixed(2)));
  });
  Object.keys(d.extra || {}).sort().forEach((k) => parts.push(k + ' ' + d.extra[k]));
  return parts.join(' · ');
}

// a small line of the last values of the main quantity
function snSpark(d) {
  const h = d.history || [];
  const c = document.createElement('canvas');
  c.width = 120; c.height = 32;
  c.style.width = '60px'; c.style.height = '16px';
  c.setAttribute('role', 'img');
  c.setAttribute('aria-label', d.history_key || '');
  if (h.length < 2) return c;
  const ctx = c.getContext('2d');
  let lo = Infinity, hi = -Infinity;
  h.forEach((p) => { lo = Math.min(lo, p.v); hi = Math.max(hi, p.v); });
  const span = hi - lo || 1;
  ctx.strokeStyle = '#6ec1ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  h.forEach((p, i) => {
    const x = 3 + (c.width - 6) * i / (h.length - 1);
    const y = c.height - 4 - (c.height - 8) * (p.v - lo) / span;
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  });
  ctx.stroke();
  return c;
}

function snRender() {
  const tb = $('#sn-tbl tbody');
  if (!tb) return;
  const list = [...SN.devs.values()].sort((a, b) => new Date(b.last_seen) - new Date(a.last_seen));
  tb.textContent = '';
  list.forEach((d) => {
    const tr = document.createElement('tr');
    const v = d.values || {};
    const cells = [
      d.model, d.id, d.channel || '–',
      Number.isFinite(v.temperature_C) ? v.temperature_C.toFixed(1) + ' °C' : '–',
      Number.isFinite(v.humidity) ? Math.round(v.humidity) + ' %' : '–',
      snOther(d) || '–',
      null,
      d.battery_ok === undefined || d.battery_ok === null ? '–' : t(d.battery_ok ? 'sens.bat.ok' : 'sens.bat.low'),
      Number.isFinite(d.snr_db) ? d.snr_db.toFixed(0) + ' dB' : '–',
      String(d.count), snAgo(d.last_seen),
    ];
    cells.forEach((c, i) => {
      const td = document.createElement('td');
      if (c === null) td.appendChild(snSpark(d)); else td.textContent = c;
      if (i === 8) td.title = t('sens.sig.title', Number.isFinite(d.snr_db) ? d.snr_db.toFixed(1) : '–', Number.isFinite(d.rssi_db) ? d.rssi_db.toFixed(1) : '–');
      if (i === 0 && d.raw) td.title = d.raw;
      tr.appendChild(td);
    });
    tb.appendChild(tr);
  });
  $('#sn-count').textContent = list.length ? t('sens.count', list.length) : '';
  $('#sn-none').hidden = list.length > 0;
  $('#btn-sens-csv').disabled = list.length === 0;
}

// events come in bursts (a sensor repeats its frame): draw at most every 150 ms
function snSchedule() {
  if (SN.draw) return;
  SN.draw = setTimeout(() => { SN.draw = null; snRender(); }, 150);
}

function snLoad() {
  api('sensors/devices').then((r) => {
    SN.devs.clear();
    (r.devices || []).forEach((d) => SN.devs.set(d.key, d));
    $('#sn-stats').textContent = r.bursts ? t('sens.stats', r.bursts, r.decoded) : '';
    snRender();
  }).catch(() => {});
}

ExtUI.card({
  tab: 'tpms', side: 'aside', id: 'sn-ctl', title: 'sens.h',
  html: `
    <div class="row2">
      <label><span data-i18n="sens.freq"></span>
        <select id="sn-freq" data-persist>
          <option value="433.92" data-i18n="sens.freq.433"></option>
          <option value="868.3" data-i18n="sens.freq.868"></option>
          <option value="other" data-i18n="sens.freq.other"></option>
        </select></label>
      <label><span data-i18n="sens.gain"></span><input id="sn-gain" data-persist type="number" inputmode="numeric" min="0" max="50" step="1" value="40"></label>
    </div>
    <div class="row2">
      <label id="sn-other-l" hidden><span data-i18n="sens.freqOther"></span><input id="sn-other" data-persist type="number" inputmode="decimal" step="any" value="315"></label>
      <label><span data-i18n="sens.rate"></span>
        <select id="sn-rate" data-persist>
          <option value="250000" data-i18n="sens.rate.250"></option>
          <option value="1000000" data-i18n="sens.rate.1000"></option>
        </select></label>
    </div>
    <div class="btns">
      <button id="btn-sens" class="primary" type="button" data-i18n="sens.start"></button>
      <button id="btn-sens-clear" type="button" data-i18n="sens.clear"></button>
      <button id="btn-sens-csv" type="button" data-i18n="sens.csv"></button>
    </div>
    <div class="hint" id="sn-stats"></div>
    <div class="hint" data-i18n="sens.help"></div>`,
});
ExtUI.card({
  tab: 'tpms', side: 'main', id: 'sn-list', title: 'sens.table.h',
  html: `
    <p id="sn-count" class="dim"></p>
    <div class="tbl-wrap tbl-cards"><table id="sn-tbl"><thead><tr>
      <th data-i18n="sens.col.model"></th><th data-i18n="sens.col.id"></th><th data-i18n="sens.col.ch"></th>
      <th data-i18n="sens.col.temp"></th><th data-i18n="sens.col.hum"></th><th data-i18n="sens.col.other"></th>
      <th data-i18n="sens.col.trend"></th><th data-i18n="sens.col.bat"></th><th data-i18n="sens.col.sig"></th>
      <th data-i18n="sens.col.n"></th><th data-i18n="sens.col.last"></th>
    </tr></thead><tbody></tbody></table></div>
    <p id="sn-none" class="dim" data-i18n="sens.none"></p>`,
});
Units.watch(snRender);
SDR.onEvent.sensors = (m) => { if (m && m.device) { SN.devs.set(m.device.key, m.device); snSchedule(); } };
SDR.onEvent.sensors_clear = () => { SN.devs.clear(); snRender(); };
SDR.onReconnect.push(snLoad);
SDR.onStatus.push((st) => {
  const b = $('#btn-sens');
  if (!b) return;
  b.textContent = t(st.state === 'sensors' ? 'sens.stop' : 'sens.start');
  b.classList.toggle('recording', st.state === 'sensors');
});

function snFreqHz() {
  const sel = $('#sn-freq').value;
  const mhz = sel === 'other' ? parseFloat($('#sn-other').value) : parseFloat(sel);
  return Number.isFinite(mhz) && mhz >= 300 && mhz <= 1000 ? mhz * MHZ : NaN;
}

SDR.onInit.push(() => {
  const syncOther = () => { $('#sn-other-l').hidden = $('#sn-freq').value !== 'other'; };
  $('#sn-freq').addEventListener('change', syncOther);
  syncOther();
  $('#btn-sens').addEventListener('click', async () => {
    try {
      if (S.status && S.status.state === 'sensors') { await api('stop', 'POST'); return; }
      const f = snFreqHz();
      if (!Number.isFinite(f)) { showBanner(t('sens.badFreq')); return; }
      const g = parseFloat($('#sn-gain').value);
      await api('sensors', 'POST', { freq_hz: f, rate: parseInt($('#sn-rate').value, 10), gain: Number.isFinite(g) ? g : undefined });
    } catch (e) { showBanner(e.message); }
  });
  $('#btn-sens-clear').addEventListener('click', () => api('sensors/clear', 'POST').catch((e) => showBanner(e.message)));
  $('#btn-sens-csv').addEventListener('click', async () => {
    try {
      const r = await fetch('/api/sensors/csv');
      if (!r.ok) throw new Error(t('sens.none'));
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement('a'); a.href = url; a.download = 'sensors.csv'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (e) { showBanner(e.message); }
  });
  snLoad();
  clearInterval(SN.timer);
  SN.timer = setInterval(() => { if (S.status && S.status.state === 'sensors') snLoad(); else snRender(); }, 5000); // keeps "x s ago" and the counts fresh
  snRender();
});
