// Airport weather by speech-to-text (ATIS / VOLMET): listens to a broadcast in AM, records some seconds of the audio, has a local
// recogniser (whisper.cpp on this computer) write it down and splits the text into fields. Desktop app only (the browser edition
// has no recogniser). The audio and the text stay on this computer unless the user set an HTTP recogniser address.
'use strict';

addStrings({
  'stt.h': 'Airport weather (ATIS / VOLMET)',
  'stt.log.h': 'Airport weather log',
  'stt.freq': 'Frequency (MHz)',
  'stt.gain': 'Gain (dB)',
  'stt.secs': 'Record',
  'stt.secs.60': '60 s (one ATIS loop)',
  'stt.secs.90': '90 s (safe)',
  'stt.secs.150': '150 s (long loops, VOLMET)',
  'stt.kind': 'Broadcast',
  'stt.kind.atis': 'ATIS (one airport)',
  'stt.kind.volmet': 'VOLMET (many airports)',
  'stt.repeat': 'Repeat',
  'stt.repeat.0': 'once',
  'stt.repeat.15': 'every 15 min',
  'stt.repeat.30': 'every 30 min',
  'stt.repeat.60': 'every hour',
  'stt.start': 'Listen and transcribe',
  'stt.stop': 'Stop',
  'stt.clear': 'Clear log',
  'stt.help': 'Most airports repeat a recorded weather message (ATIS) on a fixed airband frequency. This tunes it in AM, records the message and writes it down with a speech recogniser that runs on this computer, then picks out wind, visibility, clouds, temperature and pressure. Recognition can make mistakes: read the text before relying on a number, and never use it for flying. You need an airport within range of the antenna (airband is line of sight).',
  'stt.none': 'Nothing yet. Enter the ATIS frequency of an airport near you and press the button.',
  'stt.unavailable': 'No speech recogniser is installed. Install whisper.cpp (brew install whisper-cpp) and put a model file (for example ggml-base.en.bin) in ~/.cache/sdr-fusion. {0}',
  'stt.browser': 'Speech-to-text needs the desktop app: the browser edition cannot run a recogniser.',
  'stt.backend': 'Recogniser: {0}',
  'stt.state.recording': 'recording {0} %',
  'stt.state.transcribing': 'writing it down…',
  'stt.state.done': 'done',
  'stt.state.skipped': 'skipped',
  'stt.state.error': 'error',
  'stt.col.time': 'Time',
  'stt.col.freq': 'MHz',
  'stt.col.info': 'Info',
  'stt.col.rwy': 'Runway',
  'stt.col.wind': 'Wind',
  'stt.col.vis': 'Visibility',
  'stt.col.cloud': 'Clouds',
  'stt.col.temp': '°C / dew',
  'stt.col.qnh': 'Pressure',
  'stt.col.state': 'State',
  'stt.cavok': 'CAVOK',
  'stt.calm': 'calm',
  'stt.gust': 'gust {0}',
  'stt.variable': 'variable',
  'stt.found': '{0} of 5 items found',
  'stt.text': 'Text',
});

const ST = { entries: new Map(), avail: null };

function stFmtWind(a) {
  if (a.calm) return t('stt.calm');
  if (a.wind_kt === undefined) return '–';
  const dir = a.wind_variable ? t('stt.variable') : (a.wind_dir_deg === undefined ? '' : String(a.wind_dir_deg).padStart(3, '0') + '° ');
  return dir + Units.speed(a.wind_kt) + (a.gust_kt !== undefined ? ' · ' + t('stt.gust', Units.speed(a.gust_kt)) : '');
}

function stFmtClouds(a) {
  if (!a.clouds || !a.clouds.length) return a.cavok ? t('stt.cavok') : '–';
  return a.clouds.map((c) => c.cover + (c.base_ft === undefined ? '' : ' ' + Units.alt(c.base_ft))).join(', ');
}

function stRender() {
  const rows = [...ST.entries.values()].sort((a, b) => b.id - a.id);
  const tb = $('#st-tbl tbody');
  tb.textContent = '';
  rows.forEach((e) => {
    const a = e.atis || {};
    const state = e.state === 'recording' ? t('stt.state.recording', e.percent) : t('stt.state.' + e.state);
    const cells = [
      new Date(e.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      (e.freq_hz / MHZ).toFixed(3),
      a.letter || '–',
      (a.runways || []).join(' / ') || '–',
      e.atis ? stFmtWind(a) : '–',
      e.atis ? (a.cavok && a.vis_m === undefined ? t('stt.cavok') : Units.vis(a.vis_m)) : '–',
      e.atis ? stFmtClouds(a) : '–',
      e.atis && a.temp_c !== undefined ? a.temp_c + ' / ' + (a.dew_c === undefined ? '–' : a.dew_c) : '–',
      e.atis && a.qnh_hpa !== undefined ? Units.pressure(a.qnh_hpa) : '–',
      state,
    ];
    const tr = document.createElement('tr');
    cells.forEach((c) => { const td = document.createElement('td'); td.textContent = c; tr.appendChild(td); });
    tb.appendChild(tr);
    const detail = e.text || e.error || '';
    if (detail) {
      const d = document.createElement('tr'); d.className = 'st-text';
      const td = document.createElement('td'); td.colSpan = cells.length; td.className = 'l dim';
      td.textContent = (e.state === 'done' ? t('stt.found', a.found === undefined ? 0 : a.found) + ' · ' : '') + detail; // decoded text
      d.appendChild(td); tb.appendChild(d);
    }
  });
  $('#st-none').hidden = rows.length > 0;
}

function stStatusLine() {
  const el = $('#st-backend');
  if (stBrowser()) { el.textContent = t('stt.browser'); return; }
  api('stt/status').then((r) => {
    ST.avail = r.available;
    el.textContent = r.available ? t('stt.backend', r.backend) : t('stt.unavailable', r.reason ? '(' + r.reason + ')' : '');
  }).catch(() => {});
}

function stBrowser() { return window.SDR_MODE === 'browser'; }

ExtUI.card({
  tab: 'adsb', side: 'aside', id: 'st-ctl', title: 'stt.h',
  html: `
    <div class="row2">
      <label><span data-i18n="stt.freq"></span><input id="st-freq" type="text" inputmode="decimal" value="128.550" data-persist></label>
      <label><span data-i18n="stt.gain"></span><input id="st-gain" type="number" value="40" min="0" max="50" step="1" data-persist></label>
    </div>
    <div class="row2">
      <label><span data-i18n="stt.kind"></span><select id="st-kind" data-persist><option value="atis" data-i18n="stt.kind.atis"></option><option value="volmet" data-i18n="stt.kind.volmet"></option></select></label>
      <label><span data-i18n="stt.secs"></span><select id="st-secs" data-persist><option value="60" data-i18n="stt.secs.60"></option><option value="90" selected data-i18n="stt.secs.90"></option><option value="150" data-i18n="stt.secs.150"></option></select></label>
    </div>
    <label><span data-i18n="stt.repeat"></span><select id="st-repeat" data-persist><option value="0" data-i18n="stt.repeat.0"></option><option value="15" data-i18n="stt.repeat.15"></option><option value="30" data-i18n="stt.repeat.30"></option><option value="60" data-i18n="stt.repeat.60"></option></select></label>
    <div class="btns"><button id="btn-stt" type="button" data-i18n="stt.start"></button><button id="btn-stt-clear" type="button" data-i18n="stt.clear"></button></div>
    <div class="hint" id="st-backend"></div>
    <div class="hint" data-i18n="stt.help"></div>`,
});
ExtUI.card({
  tab: 'adsb', side: 'main', id: 'st-log', title: 'stt.log.h',
  html: `
    <div class="tbl-wrap tbl-cards"><table id="st-tbl"><thead><tr>
      <th data-i18n="stt.col.time"></th><th data-i18n="stt.col.freq"></th><th data-i18n="stt.col.info"></th><th data-i18n="stt.col.rwy"></th><th data-i18n="stt.col.wind"></th>
      <th data-i18n="stt.col.vis"></th><th data-i18n="stt.col.cloud"></th><th data-i18n="stt.col.temp"></th><th data-i18n="stt.col.qnh"></th><th data-i18n="stt.col.state"></th>
    </tr></thead><tbody></tbody></table></div>
    <p id="st-none" class="dim" data-i18n="stt.none"></p>`,
});

Units.watch(stRender);
SDR.onEvent.stt = (e) => { ST.entries.set(e.id, e); stRender(); };
function stLoadLog() {
  api('stt/log').then((r) => { (r.entries || []).forEach((e) => ST.entries.set(e.id, e)); stRender(); }).catch(() => {});
}
SDR.onReconnect.push(stLoadLog);
SDR.onStatus.push((st) => {
  const b = $('#btn-stt');
  if (!b) return;
  const armed = [...ST.entries.values()].some((e) => e.state === 'recording' || e.state === 'transcribing');
  b.textContent = t(armed ? 'stt.stop' : 'stt.start');
  b.classList.toggle('recording', armed);
});

SDR.onInit.push(() => {
  stStatusLine();
  stLoadLog();
  $('#btn-stt').addEventListener('click', async () => {
    try {
      const armed = [...ST.entries.values()].some((e) => e.state === 'recording' || e.state === 'transcribing');
      if (armed) { await api('stt/stop', 'POST'); return; }
      const f = parseFloat($('#st-freq').value.replace(',', '.'));
      if (!(f >= 108 && f <= 137)) throw new Error('Airband is 118-137 MHz');
      await api('listen', 'POST', { freq_hz: Math.round(f * MHZ), mode: 'am', gain: parseFloat($('#st-gain').value) || 40 });
      await new Promise((r) => setTimeout(r, 1500));
      await api('stt', 'POST', { seconds: parseInt($('#st-secs').value, 10), kind: $('#st-kind').value, repeat_min: parseInt($('#st-repeat').value, 10) });
    } catch (e) { showBanner(e.message); }
  });
  $('#btn-stt-clear').addEventListener('click', () => api('stt/clear', 'POST').then(() => { ST.entries.clear(); stRender(); }).catch((e) => showBanner(e.message)));
  stRender();
});
