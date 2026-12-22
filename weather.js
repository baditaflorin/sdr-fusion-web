// weather.js: the Weather page. One place for the weather this radio can get by itself: pictures from the Meteor satellites (next passes,
// capture, what was captured), weather balloons (who launches near you and when) and the weather sensors around you.
// The only outside request is the SondeHub list of launch stations, and only after the person switches it on. It carries no location:
// distances are worked out here.
//
// Uses (all already on the page): api(), ExtUI, todayArmBody / todayArmState / todayArmMinEl / todayStoredPos (today.js), SD (sonde.js),
// Nav.open, Units, Store.
'use strict';

addStrings({
  'more.weather': 'Weather',
  'wx.pics.h': 'Pictures from space',
  'wx.pics.help': 'Two weather satellites, Meteor-M2 3 and M2 4, send real pictures of your part of the world while they fly over. The older NOAA satellites were switched off in 2025.',
  'wx.pics.capture': 'Capture this pass',
  'wx.pics.cancel': 'Cancel',
  'wx.pics.armed': 'Set. It starts by itself; keep this program running until the pass is over.',
  'wx.pics.running': 'Receiving now.',
  'wx.pics.none': 'No good pass in the next day and a half.',
  'wx.pics.place': 'Set your location on Home to see when the satellites pass over you.',
  'wx.pics.place.go': 'Go to Home',
  'wx.pics.day': 'daylight, so a colour picture',
  'wx.pics.low': 'low sun, so a dim picture',
  'wx.pics.night': 'night, so a heat picture only',
  'wx.pics.line': '{0}° up at most · {1}',
  'wx.pics.antenna': 'Put the antenna outdoors or at a window with open sky: these signals are weak indoors.',
  'wx.pics.mine': 'Your pictures',
  'wx.pics.nomine': 'Nothing captured yet.',
  'wx.bal.h': 'Weather balloons',
  'wx.bal.help': 'Weather services send balloons up, often twice a day. Each one radios back temperature and humidity on its way to about 30 km.',
  'wx.bal.ask': 'Find launch stations near me (asks SondeHub)',
  'wx.bal.place': 'Set your location on Home to see which stations are near you.',
  'wx.bal.ask.note': 'When on, the public list of launch stations is downloaded from api.v2.sondehub.org. Your location is not sent.',
  'wx.bal.station': '{0} · {1} away · {2} MHz',
  'wx.bal.now': 'In the air now (went up about {0}).',
  'wx.bal.next': 'Next one goes up about {0}.',
  'wx.bal.listen': 'Listen',
  'wx.bal.none': 'No station within 400 km sends a balloon this program can read.',
  'wx.bal.fail': 'Could not get the station list: {0}',
  'wx.bal.last': 'Last reading: {0} °C at {1} (balloon {2}).',
  'wx.bal.open': 'Open the balloon page',
  'wx.ground.h': 'Weather stations around you',
  'wx.ground.help': 'Outdoor thermometers and weather stations nearby radio their readings every minute or so. An indoor antenna is often enough.',
  'wx.ground.home': 'Home sensors',
  'wx.ground.davis': 'Davis stations',
});

const WX = {
  SITES: 'https://api.v2.sondehub.org/sites',
  MAX_KM: 400,
  LEAD_MS: 45 * 60 * 1000,   // balloons go up about 45 minutes before the listed (synoptic) time
  FLIGHT_MS: 2 * 3600 * 1000,
  REFRESH_MS: 60 * 1000,
  data: null, auto: null, pos: null, sites: null, siteErr: '', at: 0, busy: false, urls: new Map(), pics: '', note: '',
};

// height of the Sun above the horizon, in degrees (low-precision formula from the Astronomical Almanac, good to about 0.1°)
function wxSunElev(ms, lat, lon) {
  const d = ms / 86400000 - 10957.5, rad = Math.PI / 180; // days since 2000-01-01 12:00 UTC
  const g = (357.529 + 0.98560028 * d) * rad;
  const l = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
  const e = (23.439 - 0.00000036 * d) * rad;
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), dec = Math.asin(Math.sin(e) * Math.sin(l));
  const ha = (((18.697374558 + 24.06570982441908 * d) % 24) * 15 + lon) * rad - ra;
  return Math.asin(Math.sin(lat * rad) * Math.sin(dec) + Math.cos(lat * rad) * Math.cos(dec) * Math.cos(ha)) / rad;
}

function wxKm(lat1, lon1, lat2, lon2) {
  const rad = Math.PI / 180, a = Math.sin((lat2 - lat1) * rad / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin((lon2 - lon1) * rad / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(a)));
}

// The stations that launch an RS41 within MAX_KM of pos, nearest first. A station record is {station_name, position: [lon, lat],
// rs_types: [["41", "402.3"]], times: ["0:12:00"]}; anything that does not look like that is skipped.
function wxStations(sites, pos) {
  const out = [];
  Object.values(sites || {}).forEach((s) => {
    if (!s || !Array.isArray(s.position) || !Array.isArray(s.rs_types)) return;
    const rs = s.rs_types.map((r) => (Array.isArray(r) ? r : [r])).find((r) => r[0] === '41');
    if (!rs) return;
    const km = wxKm(pos.lat, pos.lon, +s.position[1], +s.position[0]);
    if (!(km <= WX.MAX_KM)) return;
    const mhz = parseFloat(rs[1]);
    out.push({ name: String(s.station_name || ''), km, mhz: mhz >= 400 && mhz <= 406 ? mhz : null, times: Array.isArray(s.times) ? s.times : [] });
  });
  return out.sort((a, b) => a.km - b.km);
}

// The flight that is in the air, else the next one. times are "day:hour:minute" in UTC; day 0 is every day, 1 to 7 Monday to Sunday.
// -> {at: launch time in ms, now: true when it is up} or null
function wxFlight(times, nowMs) {
  let best = null;
  const midnight = Math.floor(nowMs / 86400000) * 86400000;
  (times || []).forEach((s) => {
    const m = /^(\d):(\d{1,2}):(\d{2})$/.exec(String(s));
    if (!m) return;
    for (let d = -1; d <= 8; d++) {
      const day = midnight + d * 86400000, wd = new Date(day).getUTCDay() || 7;
      if (+m[1] !== 0 && +m[1] !== wd) continue;
      const at = day + (+m[2]) * 3600000 + (+m[3]) * 60000 - WX.LEAD_MS;
      if (at + WX.FLIGHT_MS < nowMs) continue;
      if (!best || at < best.at) best = { at, now: at <= nowMs };
      break;
    }
  });
  return best;
}

function wxWhen(ms) { return new Date(ms).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' }); }

function wxButton(text, fn, primary) {
  const b = todayEl('button', primary ? 'primary' : null, text);
  b.type = 'button';
  b.addEventListener('click', fn);
  return b;
}

function wxOpen(tab, sub) { if (typeof Nav !== 'undefined' && Nav.open) Nav.open(tab, sub || null); }

// ---------- pictures from space ----------

async function wxArm(p) {
  try {
    const st = todayArmState(WX.auto, p);
    if (st === 'armed' || st === 'running') WX.auto = await api('sat/auto/cancel', 'POST');
    else {
      const minEl = todayArmMinEl(p, WX.data.passes, Date.now(), WX.data.min_el_deg);
      if (minEl === null) throw new Error(t('today.arm.blocked'));
      WX.auto = await api('sat/auto', 'POST', todayArmBody(p, minEl, WX.pos));
    }
    WX.note = '';
  } catch (e) { WX.note = e.message; }
  wxRenderPasses();
}

function wxRenderPasses() {
  const box = $('#wx-passes');
  if (!box) return;
  box.textContent = '';
  if (!WX.pos) {
    box.append(todayEl('div', 'hint wx-say', t('wx.pics.place')), wxButton(t('wx.pics.place.go'), () => wxOpen('home')));
    return;
  }
  const list = ((WX.data && WX.data.passes) || []).filter((p) => p.action === 'lrpt' && Date.parse(p.los) > Date.now()).slice(0, 4);
  if (!list.length) box.appendChild(todayEl('div', 'hint wx-say', t('wx.pics.none')));
  list.forEach((p) => {
    const sun = wxSunElev(Date.parse(p.tca), WX.pos.lat, WX.pos.lon);
    const light = t(sun > 8 ? 'wx.pics.day' : sun > -6 ? 'wx.pics.low' : 'wx.pics.night');
    const row = todayEl('div', 'wx-row');
    const what = todayEl('div', 'wx-what');
    what.append(todayEl('b', null, wxWhen(Date.parse(p.aos)) + ' · ' + p.name), todayEl('div', 'dim', t('wx.pics.line', Math.round(p.max_el_deg), light)));
    const st = todayArmState(WX.auto, p);
    const on = st === 'armed' || st === 'running';
    if (on) what.appendChild(todayEl('div', 'wx-on', t(st === 'running' ? 'wx.pics.running' : 'wx.pics.armed')));
    row.append(what, wxButton(t(on ? 'wx.pics.cancel' : 'wx.pics.capture'), () => wxArm(p), !on));
    box.appendChild(row);
  });
  if (WX.note) box.appendChild(todayEl('div', 'hint wx-say', WX.note));
}

// the newest pictures the decoder saved, fetched as blobs so this works in the browser edition too
async function wxLoadPictures() {
  const box = $('#wx-mine');
  if (!box) return;
  let names = [];
  try {
    const r = await api('recordings');
    names = (r.recordings || []).map((e) => e.name).filter((n) => /^lrpt-.*\.png$/.test(n)).sort().reverse().slice(0, 4);
  } catch (_) { return; }
  const key = names.join('|');
  if (key === WX.pics && box.childNodes.length) return;
  WX.pics = key;
  box.textContent = '';
  if (!names.length) { box.appendChild(todayEl('div', 'hint wx-say', t('wx.pics.nomine'))); return; }
  for (const name of names) {
    let url = WX.urls.get(name);
    if (!url) {
      try {
        const res = await fetch('/rec/' + encodeURIComponent(name));
        if (!res.ok) continue;
        url = URL.createObjectURL(await res.blob());
        WX.urls.set(name, url);
      } catch (_) { continue; }
    }
    if (WX.pics !== key) return; // a newer list has taken over
    const a = todayEl('a', 'wx-pic');
    a.href = url; a.download = name;
    const img = todayEl('img');
    img.src = url; img.alt = name; img.loading = 'lazy';
    a.appendChild(img);
    box.appendChild(a);
  }
}

// ---------- balloons ----------

function wxRenderBalloons() {
  const box = $('#wx-stations');
  if (!box) return;
  box.textContent = '';
  const heard = [...SD.list.values()].filter((s) => typeof s.temp_c === 'number' && typeof s.alt_m === 'number').sort((a, b) => new Date(b.last) - new Date(a.last))[0];
  if (heard) box.appendChild(todayEl('div', 'wx-on', t('wx.bal.last', heard.temp_c.toFixed(1), Units.altM(heard.alt_m), heard.serial)));
  if (!$('#wx-ask').checked) return;
  if (WX.siteErr) { box.appendChild(todayEl('div', 'hint wx-say', t('wx.bal.fail', WX.siteErr))); return; }
  if (!WX.pos) { box.appendChild(todayEl('div', 'hint wx-say', t('wx.bal.place'))); return; }
  if (!WX.sites) return;
  const list = wxStations(WX.sites, WX.pos).slice(0, 3);
  if (!list.length) box.appendChild(todayEl('div', 'hint wx-say', t('wx.bal.none')));
  list.forEach((s) => {
    const row = todayEl('div', 'wx-row');
    const what = todayEl('div', 'wx-what');
    what.appendChild(todayEl('b', null, t('wx.bal.station', s.name, Units.dist(s.km), s.mhz === null ? '400–406' : s.mhz.toFixed(3))));
    const f = wxFlight(s.times, Date.now());
    if (f) what.appendChild(todayEl('div', f.now ? 'wx-on' : 'dim', t(f.now ? 'wx.bal.now' : 'wx.bal.next', wxWhen(f.at))));
    row.appendChild(what);
    row.appendChild(wxButton(t('wx.bal.listen'), async () => {
      try {
        await api('sonde', 'POST', s.mhz === null ? { scan: true, gain: 49, dwell_s: 3 } : { freq_hz: Math.round(s.mhz * MHZ), gain: 49 });
        wxOpen('more', 'sonde');
      } catch (e) { showBanner(e.message); }
    }, !!(f && f.now)));
    box.appendChild(row);
  });
}

async function wxLoadSites() {
  if (!$('#wx-ask').checked || WX.sites) return;
  try {
    const res = await fetch(WX.SITES);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    WX.sites = await res.json();
    WX.siteErr = '';
  } catch (e) { WX.siteErr = e.message; }
}

// ---------- the page ----------

function wxVisible() { const el = $('#wx-pics'); return !!el && el.offsetParent !== null; }

async function wxLoad() {
  if (WX.busy) return;
  WX.busy = true;
  try {
    let h = null;
    try { h = await api('home'); } catch (_) { /* the page's banner says the server is gone */ }
    WX.pos = h && h.set ? { lat: h.lat, lon: h.lon, alt: 0 } : todayStoredPos();
    if (WX.pos) {
      try { WX.data = await api('today?hours=36&minel=15&lat=' + WX.pos.lat + '&lon=' + WX.pos.lon); } catch (e) { WX.note = e.message; }
      try { WX.auto = await api('sat/auto'); } catch (_) { /* as above */ }
    }
    WX.at = Date.now();
    wxRenderPasses();
    await wxLoadPictures();
    await wxLoadSites();
    wxRenderBalloons();
  } finally { WX.busy = false; }
}

ExtUI.sub('more', 'weather', 'more.weather', '');

ExtUI.card({
  tab: 'more', sub: 'weather', side: 'main', id: 'wx-pics', title: 'wx.pics.h', html: `
  <div class="hint wx-say" data-i18n="wx.pics.help"></div>
  <div id="wx-passes"></div>
  <div class="hint" data-i18n="wx.pics.antenna"></div>
  <h3 class="wx-h3" data-i18n="wx.pics.mine"></h3>
  <div id="wx-mine" class="wx-mine"></div>`,
});

ExtUI.card({
  tab: 'more', sub: 'weather', side: 'main', id: 'wx-bal', title: 'wx.bal.h', html: `
  <div class="hint wx-say" data-i18n="wx.bal.help"></div>
  <label class="chk"><input type="checkbox" id="wx-ask"><span data-i18n="wx.bal.ask"></span></label>
  <div class="hint" data-i18n="wx.bal.ask.note"></div>
  <div id="wx-stations"></div>
  <div class="btns"><button type="button" id="wx-bal-open" data-i18n="wx.bal.open"></button></div>`,
});

ExtUI.card({
  tab: 'more', sub: 'weather', side: 'main', id: 'wx-ground', title: 'wx.ground.h', html: `
  <div class="hint wx-say" data-i18n="wx.ground.help"></div>
  <div class="btns">
    <button type="button" id="wx-home" data-i18n="wx.ground.home"></button>
    <button type="button" id="wx-davis" data-i18n="wx.ground.davis"></button>
  </div>`,
});

SDR.onInit.push(() => {
  const ask = $('#wx-ask');
  ask.checked = Store.get('weather.sondehub') === '1';
  ask.addEventListener('change', async () => {
    Store.set('weather.sondehub', ask.checked ? '1' : '0');
    WX.siteErr = '';
    await wxLoadSites();
    wxRenderBalloons();
  });
  $('#wx-bal-open').addEventListener('click', () => wxOpen('more', 'sonde'));
  $('#wx-home').addEventListener('click', () => wxOpen('tpms'));
  $('#wx-davis').addEventListener('click', () => wxOpen('more', 'iot'));
  const prevAuto = SDR.onEvent.satauto;
  SDR.onEvent.satauto = (m) => { if (prevAuto) prevAuto(m); WX.auto = m; if (wxVisible()) wxRenderPasses(); };
  SDR.onReconnect.push(() => { WX.at = 0; });
  Units.watch(() => wxRenderBalloons());
  setInterval(() => { if (!document.hidden && wxVisible() && Date.now() - WX.at > WX.REFRESH_MS) wxLoad(); }, 1000);
});
