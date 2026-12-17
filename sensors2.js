// 868 MHz short-range receivers, second group (More > IoT): EnOcean switches and sensors, Honeywell Evohome heating, FLARM / OGN
// glider traffic, Davis weather stations and an RC controller link spotter. One card per decoder: frequency, gain, start / stop and
// the table of what was heard. The Go backend decodes (internal/enocean, evohome, flarm, davis, rclink); this file starts and
// stops the job, keeps the table up to date from the SSE event named like the decoder and draws it. Decoded text goes in with
// textContent only. Backend API: POST /api/<name> {freq_hz, gain}, GET /api/<name>/devices, POST /api/<name>/clear.
'use strict';

addStrings({
  'more.iot': 'IoT 868',
  's2.freq': 'Frequency (MHz)',
  's2.gain': 'Gain (dB)',
  's2.start': 'Listen',
  's2.stop': 'Stop',
  's2.clear': 'Clear',
  's2.none': 'Nothing heard yet. Press Listen and wait.',
  's2.stats': '{0} bursts heard, {1} decoded, {2} refused (wrong checksum)',
  's2.ago': '{0} s ago',
  's2.agoMin': '{0} min ago',
  's2.badFreq': 'Frequency must be between 860 and 876 MHz.',
  's2.count': '{0} entries',
  's2.col.id': 'ID',
  's2.col.type': 'Type',
  's2.col.last': 'Last heard',
  's2.col.level': 'Signal',
  's2.col.n': 'Heard',
  's2.col.latest': 'Latest',
  's2.sig.title': 'Burst power {0} dB re full scale (relative, not dBm)',
  's2.hop': 'hop table: {0} of {1}',

  's2.enocean.h': 'EnOcean (868.3 MHz)',
  's2.enocean.help': 'Receive-only. Self-powered switches and sensors (rocker switches, window contacts, temperature and light sensors). A device sends only when it is used, usually three copies in a row: press a switch to see it. The kind of sensor is shown only when the sender has announced it (teach-in) or its data fits one profile.',
  's2.enocean.col.tel': 'Telegrams (copies)',
  's2.enocean.rep': ' · via repeater',

  's2.evohome.h': 'Evohome heating (868.3 MHz)',
  's2.evohome.help': 'Receive-only. Honeywell Evohome / ramses-II radiators valves, room sensors, controller and boiler relay. Messages are sent every few minutes, a changed setpoint at once. Temperatures, setpoints, heat demand and battery are decoded; other messages are listed by their code.',
  's2.evohome.col.class': 'Device',
  's2.evohome.col.temp': 'Temperature',
  's2.evohome.col.set': 'Setpoint',
  's2.evohome.col.bat': 'Battery',
  's2.evohome.bat.low': 'low',

  's2.flarm.h': 'FLARM / OGN gliders (868.2 and 868.4 MHz)',
  's2.flarm.help': 'Receive-only. Glider and light-aircraft position beacons, sent about once a second. A small antenna hears only a few kilometres. Positions are shown only for packets in the older format (used until March 2024) from aircraft that allow tracking; the 2024 format is encrypted and is only counted. Set your home position (Aircraft tab) to see distance and bearing.',
  's2.flarm.col.proto': 'Format',
  's2.flarm.col.type': 'Aircraft',
  's2.flarm.col.pos': 'Position',
  's2.flarm.col.alt': 'Altitude',
  's2.flarm.col.speed': 'Speed',
  's2.flarm.col.track': 'Track',
  's2.flarm.col.from': 'From home',
  's2.flarm.old': 'old (readable)',
  's2.flarm.new': '2024 (encrypted)',
  's2.flarm.other': 'other message',
  's2.flarm.nopos': 'no position',
  's2.flarm.nohome': 'home not set',

  's2.davis.h': 'Davis weather stations (868 MHz)',
  's2.davis.help': 'Receive-only. Davis Vantage and similar stations send one packet about every 2.5 seconds on one of five channels, hopping through them. A station is listed by its ID; the table shows the missed-packet count and whether the hop order was followed. Temperature, humidity, wind and rain appear as their packets arrive.',
  's2.davis.col.temp': 'Temp / humidity',
  's2.davis.col.wind': 'Wind',
  's2.davis.col.rain': 'Rain / sun',
  's2.davis.col.packets': 'Packets (missed)',
  's2.davis.col.hop': 'Hopping',
  's2.davis.bat.low': 'battery low',
  's2.davis.chan': 'Channels: {0}',

  's2.rclink.h': 'RC controller link spotter (868 MHz)',
  's2.rclink.help': 'Receive-only, statistics only: nothing is decoded. Looks for the signature of a radio-control link (ExpressLRS, Crossfire): short wide bursts on a strict fast clock while hopping between channels. Another transmitter with bursts on a fixed fast clock would look the same. The receiver sees only about 1 MHz of the band, so most of the hops are missed.',
  's2.rclink.verdict': 'Verdict',
  's2.rclink.conf': 'Confidence',
  's2.rclink.rate': 'Packet rate',
  's2.rclink.chan': 'Channels in window',
  's2.rclink.width': 'Burst width',
  's2.rclink.level': 'Level (relative)',
  's2.rclink.grid': 'Bursts on the clock / other',
  's2.rclink.note': 'Note',
});

// per decoder: the report holder, the table columns, how a row is read
const S2 = {
  kinds: ['enocean', 'evohome', 'flarm', 'davis', 'rclink'],
  items: {}, report: {}, draw: {}, home: null,
};

function s2Ago(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '–';
  if (sec < 90) return t('s2.ago', Math.round(sec));
  return t('s2.agoMin', Math.round(sec / 60));
}

function s2Num(v, d, unit) { return Number.isFinite(v) ? v.toFixed(d) + (unit || '') : '–'; }

// distance (km) and bearing (degrees) from home to a point
function s2FromHome(lat, lon) {
  const h = S2.home;
  if (!h || !h.set) return t('s2.flarm.nohome');
  const r = Math.PI / 180;
  const dLat = (lat - h.lat) * r, dLon = (lon - h.lon) * r;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(h.lat * r) * Math.cos(lat * r) * Math.sin(dLon / 2) ** 2;
  const km = 12742 * Math.asin(Math.min(1, Math.sqrt(a)));
  const y = Math.sin(dLon) * Math.cos(lat * r);
  const x = Math.cos(h.lat * r) * Math.sin(lat * r) - Math.sin(h.lat * r) * Math.cos(lat * r) * Math.cos(dLon);
  const brg = (Math.atan2(y, x) / r + 360) % 360;
  return Units.dist(km) + ' · ' + Math.round(brg) + '°';
}

function s2Rep(k) {
  const r = S2.report[k] || {};
  return k === 'flarm' ? r.report || {} : r;
}

const S2_COLS = {
  enocean: [
    ['s2.col.id', (d) => d.id],
    ['s2.col.type', (d) => (d.eep ? d.eep + ' · ' : '') + (d.type || '–')],
    ['s2.col.latest', (d) => d.text || '–'],
    ['s2.enocean.col.tel', (d) => d.telegrams + ' (' + d.copies + ')' + (d.repeated ? t('s2.enocean.rep') : '')],
    ['s2.col.level', (d) => s2Num(d.level_db, 0, ' dB'), (d) => t('s2.sig.title', s2Num(d.level_db, 1))],
    ['s2.col.last', (d) => s2Ago(s2Rep('enocean').seconds - d.last_s)],
  ],
  evohome: [
    ['s2.col.id', (d) => d.id],
    ['s2.evohome.col.class', (d) => d.class || '–'],
    ['s2.col.latest', (d) => (d.last_code ? d.last_code + ': ' : '') + (d.text || '–')],
    ['s2.evohome.col.temp', (d) => (d.temp_c === undefined ? '–' : d.temp_c.toFixed(1) + ' °C')],
    ['s2.evohome.col.set', (d) => (d.setpoint_c === undefined ? '–' : d.setpoint_c.toFixed(1) + ' °C')],
    ['s2.evohome.col.bat', (d) => (d.battery_low ? t('s2.evohome.bat.low') : d.battery_pct === undefined ? '–' : Math.round(d.battery_pct) + ' %')],
    ['s2.col.n', (d) => String(d.messages)],
    ['s2.col.level', (d) => s2Num(d.level_db, 0, ' dB'), (d) => t('s2.sig.title', s2Num(d.level_db, 1))],
    ['s2.col.last', (d) => s2Ago(s2Rep('evohome').seconds - d.last_s)],
  ],
  flarm: [
    ['s2.col.id', (d) => d.address],
    ['s2.flarm.col.proto', (d) => t(d.protocol === 'old' ? 's2.flarm.old' : d.protocol === '2024' ? 's2.flarm.new' : 's2.flarm.other')],
    ['s2.flarm.col.type', (d) => (d.position ? d.position.aircraft_type : '–')],
    ['s2.flarm.col.pos', (d) => (d.position ? d.position.lat.toFixed(5) + ', ' + d.position.lon.toFixed(5) : t('s2.flarm.nopos'))],
    ['s2.flarm.col.alt', (d) => (d.position ? Units.altM(d.position.alt_m) : '–')],
    ['s2.flarm.col.speed', (d) => (d.position ? Units.speedKmh(d.position.speed_ms * 3.6) : '–')],
    ['s2.flarm.col.track', (d) => (d.position ? Math.round(d.position.track_deg) + '°' : '–')],
    ['s2.flarm.col.from', (d) => (d.position ? s2FromHome(d.position.lat, d.position.lon) : '–')],
    ['s2.col.n', (d) => String(d.frames)],
    ['s2.col.level', (d) => s2Num(d.level_db, 0, ' dB'), (d) => t('s2.sig.title', s2Num(d.level_db, 1))],
    ['s2.col.last', (d) => s2Ago(s2Rep('flarm').seconds - d.last_time_s)],
  ],
  davis: [
    ['s2.col.id', (d) => String(d.id)],
    ['s2.davis.col.temp', (d) => (d.temp_c === undefined ? '–' : d.temp_c.toFixed(1) + ' °C') + ' / ' + (d.humidity_pct === undefined ? '–' : Math.round(d.humidity_pct) + ' %')],
    ['s2.davis.col.wind', (d) => (d.wind_kmh === undefined ? '–' : Units.speedKmh(d.wind_kmh) + (d.wind_dir_deg === undefined ? '' : ' · ' + Math.round(d.wind_dir_deg) + '°'))],
    ['s2.davis.col.rain', (d) => [d.rain_since_mm === undefined ? '' : d.rain_since_mm.toFixed(1) + ' mm', d.solar_wm2 === undefined ? '' : Math.round(d.solar_wm2) + ' W/m²', d.uv_index === undefined ? '' : 'UV ' + d.uv_index.toFixed(1)].filter(Boolean).join(' · ') || '–'],
    ['s2.davis.col.packets', (d) => d.packets + ' (' + d.missed + ')' + (d.low_battery ? ' · ' + t('s2.davis.bat.low') : '')],
    ['s2.davis.col.hop', (d) => (d.hop_checked ? t('s2.hop', d.hop_followed, d.hop_checked) : '–')],
    ['s2.col.level', (d) => s2Num(d.level_db, 0, ' dB'), (d) => t('s2.sig.title', s2Num(d.level_db, 1))],
    ['s2.col.last', (d) => s2Ago(s2Rep('davis').seconds - d.last_time_s)],
  ],
};

function s2Stats(k) {
  if (k === 'rclink' || !S2.report[k]) return '';
  const r = s2Rep(k);
  const bad = r.bad_hash !== undefined ? r.bad_hash : r.bad_checksum !== undefined ? r.bad_checksum : r.bad_crc || 0;
  const ok = r.telegrams !== undefined ? r.telegrams : r.messages !== undefined ? r.messages : r.frames !== undefined ? r.frames : r.packets || 0;
  let s = t('s2.stats', r.bursts || 0, ok, bad);
  if (k === 'davis' && r.channels) s += ' · ' + t('s2.davis.chan', r.channels.map((c) => (c.freq_hz / 1e6).toFixed(1) + (c.covered ? '' : '*') + ':' + c.packets).join(' '));
  if (k === 'flarm' && r.note) s += ' · ' + r.note;
  return s;
}

function s2RenderRclink() {
  const r = S2.report.rclink;
  const box = $('#s2-rclink-box');
  if (!box) return;
  box.textContent = '';
  if (!r) { $('#s2-rclink-none').hidden = false; return; }
  $('#s2-rclink-none').hidden = true;
  const rows = [
    ['s2.rclink.verdict', r.verdict],
    ['s2.rclink.conf', r.confidence + ' %'],
    ['s2.rclink.rate', r.rate_hz ? r.rate_hz.toFixed(1) + ' Hz (' + r.period_ms.toFixed(2) + ' ms)' : '–'],
    ['s2.rclink.chan', r.channels ? r.channels + ' (' + (r.channels_mhz || []).join(', ') + ' MHz)' : '–'],
    ['s2.rclink.width', r.width_khz ? r.width_khz + ' kHz' : '–'],
    ['s2.rclink.level', r.level_db ? r.level_db + ' dB' : '–'],
    ['s2.rclink.grid', r.on_grid + ' / ' + r.off_grid],
    ['s2.rclink.note', r.note],
  ];
  rows.forEach(([k, v]) => {
    const p = document.createElement('p');
    const b = document.createElement('strong');
    b.textContent = t(k) + ': ';
    const s = document.createElement('span');
    s.textContent = v;
    p.append(b, s);
    box.appendChild(p);
  });
}

function s2Render(k) {
  if (k === 'rclink') { s2RenderRclink(); return; }
  const tb = $('#s2-' + k + '-tbl tbody');
  if (!tb) return;
  const list = S2.items[k] || [];
  tb.textContent = '';
  list.forEach((d) => {
    const tr = document.createElement('tr');
    S2_COLS[k].forEach((c) => {
      const td = document.createElement('td');
      td.textContent = c[1](d);
      if (c[2]) td.title = c[2](d);
      tr.appendChild(td);
    });
    tb.appendChild(tr);
  });
  $('#s2-' + k + '-count').textContent = list.length ? t('s2.count', list.length) : '';
  $('#s2-' + k + '-none').hidden = list.length > 0;
  $('#s2-' + k + '-stats').textContent = s2Stats(k);
}

// events arrive about once a second; a reading event only adds to the count, the table comes with the report event
function s2Schedule(k) {
  if (S2.draw[k]) return;
  S2.draw[k] = setTimeout(() => { S2.draw[k] = null; s2Render(k); }, 150);
}

function s2Set(k, m) {
  if (!m || !m.report) return;
  S2.report[k] = m.report;
  S2.items[k] = Array.isArray(m.items) ? m.items : [];
  s2Schedule(k);
}

function s2Load(k) {
  api(k + '/devices').then((r) => {
    if (r && r.report) s2Set(k, r); else { S2.items[k] = []; S2.report[k] = null; s2Render(k); }
  }).catch(() => {});
}

function s2Card(k, withTable) {
  const table = withTable
    ? `<p id="s2-${k}-count" class="dim"></p>
    <div class="tbl-wrap tbl-cards"><table id="s2-${k}-tbl"><thead><tr>${S2_COLS[k].map((c) => `<th data-i18n="${c[0]}"></th>`).join('')}</tr></thead><tbody></tbody></table></div>
    <p id="s2-${k}-none" class="dim" data-i18n="s2.none"></p>`
    : `<div id="s2-${k}-box"></div><p id="s2-${k}-none" class="dim" data-i18n="s2.none"></p>`;
  ExtUI.card({
    tab: 'more', sub: 'iot', side: 'main', id: 's2-' + k, title: 's2.' + k + '.h',
    html: `
    <div class="row2">
      <label><span data-i18n="s2.freq"></span><input id="s2-${k}-freq" data-persist type="number" inputmode="decimal" step="any" min="860" max="876" value="868.3"></label>
      <label><span data-i18n="s2.gain"></span><input id="s2-${k}-gain" data-persist type="number" inputmode="numeric" min="0" max="50" step="1" value="40"></label>
    </div>
    <div class="btns">
      <button id="s2-${k}-btn" class="primary" type="button" data-i18n="s2.start"></button>
      <button id="s2-${k}-clear" type="button" data-i18n="s2.clear"></button>
    </div>
    <div class="hint" id="s2-${k}-stats"></div>
    ${table}
    <div class="hint" data-i18n="s2.${k}.help"></div>`,
  });
}

ExtUI.sub('more', 'iot', 'more.iot', S2.kinds.join(' '));
S2.kinds.forEach((k) => s2Card(k, k !== 'rclink'));

Units.watch(() => s2Render('flarm'));
S2.kinds.forEach((k) => {
  SDR.onEvent[k] = (m) => { if (m && m.report) s2Set(k, m); };
  SDR.onEvent[k + '_clear'] = () => { S2.items[k] = []; S2.report[k] = null; s2Render(k); };
  SDR.onReconnect.push(() => s2Load(k));
  SDR.onStatus.push((st) => {
    const b = $('#s2-' + k + '-btn');
    if (!b) return;
    b.textContent = t(st.state === k ? 's2.stop' : 's2.start');
    b.classList.toggle('recording', st.state === k);
  });
});

function s2LoadHome() {
  api('home').then((h) => { S2.home = h; s2Render('flarm'); }).catch(() => {});
}
SDR.onReconnect.push(s2LoadHome);

SDR.onInit.push(() => {
  S2.kinds.forEach((k) => {
    $('#s2-' + k + '-btn').addEventListener('click', async () => {
      try {
        if (S.status && S.status.state === k) { await api('stop', 'POST'); return; }
        const mhz = parseFloat($('#s2-' + k + '-freq').value);
        if (!(mhz >= 860 && mhz <= 876)) { showBanner(t('s2.badFreq')); return; }
        const g = parseFloat($('#s2-' + k + '-gain').value);
        await api(k, 'POST', { freq_hz: Math.round(mhz * MHZ), gain: Number.isFinite(g) ? g : undefined });
        if (k === 'flarm') s2LoadHome();
      } catch (e) { showBanner(e.message); }
    });
    $('#s2-' + k + '-clear').addEventListener('click', () => api(k + '/clear', 'POST').catch((e) => showBanner(e.message)));
    s2Load(k);
    s2Render(k);
  });
  s2LoadHome();
  // keeps the "x s ago" texts fresh between reports
  setInterval(s2LoadHome, 30000); // the home position is shared with the Aircraft tab (its 'home' event belongs to avstat.js)
  setInterval(() => S2.kinds.forEach((k) => { if (S.status && S.status.state === k) return; s2Render(k); }), 10000);
});
