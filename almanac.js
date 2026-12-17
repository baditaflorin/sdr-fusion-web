// almanac.js: More > Almanac, the radio almanac ("when to listen"), in the person's own clock time. Docs: docs/ALMANAC.md.
//
// What is on the list: satellite passes that are high enough to receive (the program's own pass calculation, /api/sat/passes), meteor shower
// maxima (IMO table, worked out for any year), the Sporadic-E season (a calendar rule), and a link card for ISS slow-scan TV. Above the list: the
// Sun's rise and set, the phase of the Moon and the local hours that suit meteor echoes. Sun, Moon, showers and the Es season come from
// /api/almanac (internal/almanac, calculated on the program's own computer, nothing is asked online). The only outside request this file makes
// is the NOAA space weather badge, and only after the person switches it on.
//
// Contract with other files (all feature-detected, nothing is required):
//   Alerts.schedule(atMs, title, body, {tool, tag}), Alerts.cancel(tag), Alerts.list(), Alerts.config()   from today.js: the bell on a row
//   Nav.open(tab, sub)                                                                                    the "where" button on a row
// Alerts this file schedules carry the tag 'almanac:<event id>' and the tool id of the place to open ('sat/apt', 'more/nav' ...).
'use strict';

addStrings({
  'more.almanac': 'Almanac',
  'almanac.h': 'When to listen',
  'almanac.aria': 'Which days',
  'almanac.today': 'Today',
  'almanac.week': 'This week',
  'almanac.loading': 'Calculating…',
  'almanac.fail': 'Could not calculate: {0}',
  'almanac.help': 'Times are your device’s clock. Passes come from the orbit data of the Satellites tab. A meteor shower maximum is worked out from its solar longitude in the IMO table, so “peak around” is a guide to some hours. The Sporadic-E season and the best meteor hours are rules of thumb, marked typical, and not forecasts. Sun and Moon are calculated on this computer.',
  'almanac.tz': 'Times in your device’s clock ({0}).',
  // ---- place ----
  'almanac.here': 'Use my location',
  'almanac.here.wait': 'Finding you…',
  'almanac.here.note': 'Passes and sun times need your place. It stays on your own computer and is never sent online.',
  'almanac.geo.err': 'Could not get your location ({0}).',
  'almanac.geo.none': 'This browser cannot tell your location.',
  // ---- sky strip ----
  'almanac.sun.rise': 'Sunrise',
  'almanac.sun.set': 'Sunset',
  'almanac.sun.len': '{0} h {1} min of daylight',
  'almanac.sun.up': 'Sun up all day',
  'almanac.sun.down': 'Sun down all day',
  'almanac.moon.new': 'New Moon',
  'almanac.moon.waxing_crescent': 'Waxing crescent',
  'almanac.moon.first_quarter': 'First quarter',
  'almanac.moon.waxing_gibbous': 'Waxing gibbous',
  'almanac.moon.full': 'Full Moon',
  'almanac.moon.waning_gibbous': 'Waning gibbous',
  'almanac.moon.last_quarter': 'Last quarter',
  'almanac.moon.waning_crescent': 'Waning crescent',
  'almanac.moon.next': '{0}: {1}, {2}',
  'almanac.ms.label': 'Best for meteor echoes',
  'almanac.ms.note': 'typical, about 4 to 8 h by the Sun',
  'almanac.typical': 'typical',
  // ---- relative times ----
  'almanac.rel.now': 'now',
  'almanac.rel.nowuntil': 'now, until {0}',
  'almanac.rel.in': 'in {0}',
  'almanac.rel.ago': '{0} ago',
  'almanac.d.m': '{0} min', 'almanac.d.h': '{0} h', 'almanac.d.hm': '{0} h {1} min', 'almanac.d.d': '{0} d', 'almanac.d.dh': '{0} d {1} h',
  'almanac.day.today': 'Today',
  'almanac.day.tomorrow': 'Tomorrow',
  // ---- events ----
  'almanac.none': 'Nothing this day: no good pass and no shower maximum close by.',
  'almanac.pass.fail': 'Satellite passes are not available: {0}',
  'almanac.tle.old': 'Orbit data is {0} days old, so pass times may be off.',
  'almanac.q': 'Quality {0} of 3: {1}',
  'almanac.q.2': 'ok',
  'almanac.q.3': 'good',
  'almanac.peak': 'peak around',
  'almanac.zhr': 'ZHR {0}',
  'almanac.zhr.tip': 'Zenithal hourly rate: what a visual observer under ideal skies counts at the maximum (IMO). A radio receiver counts something else.',
  'almanac.daytime': 'daytime shower',
  'almanac.l.apt': 'Weather picture (APT), {0} MHz, {1} min',
  'almanac.l.lrpt': 'Digital weather picture (LRPT), {0} MHz, {1} min',
  'almanac.l.iss': 'ISS packets (APRS), {0} MHz, {1} min',
  'almanac.l.shower': 'Pings on {0} MHz, best around {1} to {2}',
  'almanac.l.shower.any': 'Pings on {0} MHz, best near dawn',
  'almanac.l.shower.day': 'Daytime shower, radio only: pings on {0} MHz',
  'almanac.es.season': 'Distant FM and TV can appear in short openings.',
  'almanac.es.peak': 'Peak weeks: distant FM and TV openings are most likely.',
  'almanac.es.minor': 'Small winter window: openings are short and rare.',
  'almanac.es.h': 'Sporadic-E season',
  'almanac.sonde.h': 'Radiosonde launches',
  'almanac.sonde': 'Balloons go up about {0} to {1} and {2} to {3}.',
  'almanac.go.title': 'Open: {0}',
  'almanac.go.apt': 'APT pictures',
  'almanac.go.lrpt': 'LRPT pictures',
  'almanac.go.passes': 'Pass planner',
  'almanac.go.nav': 'Meteor echoes',
  'almanac.go.band': 'Beacons',
  'almanac.go.sstv': 'SSTV',
  'almanac.go.sonde': 'Balloons',
  'almanac.bell': 'Alert me',
  'almanac.bell.off': 'Get an alert {0} min before.',
  'almanac.bell.on': 'Alert set for {0}. Press to cancel.',
  'almanac.alert.pass.title': '{0} rises in {1} min',
  'almanac.alert.pass.body': 'Highest point {0}°. {1}',
  'almanac.alert.shower.title': '{0}: peak around {1}',
  'almanac.alert.shower.body': 'Meteor pings on {0} MHz.',
  // ---- ISS SSTV ----
  'almanac.sstv.h': 'ISS slow-scan TV (ARISS)',
  'almanac.sstv.p': 'Event dates are announced as free text only, so none are listed here. Look at the ARISS SSTV page.',
  'almanac.sstv.link': 'ARISS SSTV page',
  // ---- space weather ----
  'almanac.sw.h': 'Space weather',
  'almanac.sw.switch': 'Show NOAA space weather',
  'almanac.sw.off': 'Off: nothing is requested from NOAA.',
  'almanac.sw.help': 'When on, this page asks services.swpc.noaa.gov (NOAA Space Weather Prediction Center) for two small public files: the NOAA scales and the 3-hour Kp index. What leaves your computer is only the request itself, with your network address, as for any web page. No position, no setting, no other data. At most one check every 15 minutes while the Almanac is open. Off by default.',
  'almanac.sw.wait': 'Asking NOAA…',
  'almanac.sw.fail': 'Could not read NOAA ({0}).',
  'almanac.sw.bad': 'the answer has no scales',
  'almanac.sw.quiet': 'Quiet',
  'almanac.sw.active': 'Active',
  'almanac.sw.storm': 'Storm',
  'almanac.sw.m.none': 'Nothing unusual for HF or GPS.',
  'almanac.sw.m.kp4': 'Unsettled field: HF may be noisy at high latitudes.',
  'almanac.sw.m.r1': 'Daylight-side HF may degrade or drop out for minutes.',
  'almanac.sw.m.g1': 'Weak storm: NOAA lists no HF or GPS effects at this level.',
  'almanac.sw.m.g2': 'HF can fade at higher latitudes. NOAA lists no GPS effects.',
  'almanac.sw.m.g3': 'HF may be intermittent and GPS may have problems.',
  'almanac.sw.m.r3': 'Sunlit-side HF may black out for about an hour or more.',
  'almanac.sw.m.s1': 'Polar HF paths may be degraded.',
  'almanac.sw.nums': 'Kp {0} · G{1} · R{2} · S{3}',
  'almanac.sw.nums.nokp': 'G{0} · R{1} · S{2}',
  'almanac.sw.kpat': 'Kp is the 3-hour value that began {0}.',
  'almanac.sw.checked': 'Read at {0}.',
  'almanac.sw.refresh': 'Check now',
  'almanac.sw.src': 'Source: NOAA SWPC, public domain.',
  'almanac.sw.badge': 'Space weather: {0}',
});

// The learning texts of the two cards (docs/LEARN_ALMANAC.md lists them). Plain data, read by tests/web/learn-coverage.test.js.
(window.SDR_LEARN_QUEUE = window.SDR_LEARN_QUEUE || []).push({
  cards: {
    'almanac.h': 'almanac',
    'almanac.sw.h': 'spacewx',
  },
  topics: {
    almanac: {
      what: "The almanac lists, in your own clock time, the moments when something is worth listening for: satellite passes high enough to receive, meteor shower maxima, the season for distant FM and TV (sporadic E), and the Sun's rise and set and the phase of the Moon. Everything except the NOAA space weather is calculated on your own computer from your position.",
      mod: "Not a signal, so no modulation. Weather satellite pictures are near 137 MHz, the ISS packet downlink is at 145.825 MHz, and meteor echoes are listened for on the GRAVES radar at 143.050 MHz. Sporadic E shows on FM broadcast (87.5 to 108 MHz), TV band I and the 6 m and 4 m amateur bands.",
      tips: "Set your location first: passes and sun times need it, and it stays on your computer. The bell gives an alert before an item. A pass is rated by how high it climbs: 3 dots (good) from 30 degrees for weather satellites and 20 for the ISS, 2 dots (ok) from 15 and 10 degrees. Meteor pings are usually most frequent in the hours around sunrise. Times are your device's clock.",
      expect: "Pass times are good to about a minute while the orbit data is fresh and drift as it ages. A shower maximum is worked out from the IMO's solar longitude, so 'peak around' is a guide: the real maximum can come hours earlier or later. The sporadic-E season is a rule of thumb, not a forecast: openings come and go within minutes. Not compared with your own reception.",
    },
    spacewx: {
      what: "Space weather is the state of the Sun and of the Earth's magnetic field, which decide how well shortwave (HF) radio and GPS work. NOAA's Space Weather Prediction Center publishes simple scales: G for geomagnetic storms, R for radio blackouts after solar flares and S for radiation storms, each from 0 (none) to 5 (extreme), and the planetary K index (Kp), 0 to 9.",
      mod: "No signal. When you switch it on, this card asks one NOAA server for two small files (the scales and the 3-hour Kp values). Quiet means all scales at 0 and Kp under 4. Active means Kp 4 or a minor or moderate flare blackout (R1, R2). Storm means G1 or more, R3 or more, or S1 or more. The words are this program's grouping of NOAA's numbers.",
      tips: "Leave the switch off if you do not want this page to contact NOAA. When on, it checks at most every 15 minutes while the Almanac is open. A high Kp matters most for high-latitude HF paths and for aurora. A flare blackout (R) hits the sunlit side of the Earth for minutes to hours and then ends by itself.",
      expect: "Only the numbers NOAA publishes are shown, with the time they were measured. The one-line meaning is a short paraphrase of NOAA's own scale descriptions: general, not a forecast for your path, and it does not say how your whip antenna will do. Not compared with any real HF reception here.",
    },
  },
});

// ====================================================================== icons

// Drawn like web/icons.js: the inside of a 24x24 stroked SVG. Names that icons.js already has (bell, locate, sat/apt ...) are taken from there.
const AlmanacIcons = {
  shapes: {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>',
    sunrise: '<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 4v5M9.8 6.2L12 4l2.2 2.2"/>',
    sunset: '<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 9V4M9.8 6.8L12 9l2.2-2.2"/>',
    meteor: '<circle cx="17" cy="17" r="2.6"/><path d="M15.2 15.2L5 5M13.2 17L7.8 11.6M17 13.2L11.6 7.8"/>',
    wave: '<path d="M4 5h16M3 17c2.5 0 2.5-8 5-8s2.5 8 5 8 2.5-8 5-8"/>',
    link: '<path d="M14 4h6v6M20 4l-9 9M18 14v5H5V6h5"/>',
  },
  inner(name) {
    if (Object.prototype.hasOwnProperty.call(this.shapes, name)) return this.shapes[name];
    return typeof Icons !== 'undefined' && Icons.has(name) ? Icons.inner(name) : '';
  },
  // The Moon: the lit part is a half disc on the lit side closed by the terminator, an ellipse arc. Seen from the Southern Hemisphere the lit side
  // is the other one (flip). Numbers only: no text from outside goes into this markup.
  moonInner(illum, waxing, flip) {
    const k = Math.max(0, Math.min(1, +illum || 0));
    const outline = '<circle cx="12" cy="12" r="9"/>';
    if (k < 0.03) return outline;
    if (k > 0.97) return '<circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity=".85"/>';
    const rightLit = flip ? !waxing : waxing;
    const gibbous = k > 0.5;
    const rx = (9 * Math.abs(1 - 2 * k)).toFixed(2);
    const outer = rightLit ? 'M12 3A9 9 0 0 1 12 21' : 'M12 3A9 9 0 0 0 12 21';
    const sweep = rightLit ? (gibbous ? 1 : 0) : (gibbous ? 0 : 1);
    return outline + '<path fill="currentColor" fill-opacity=".85" stroke="none" d="' + outer + 'A' + rx + ' 9 0 0 ' + sweep + ' 12 3z"/>';
  },
  svg(name, cls, inner) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
    if (cls) s.setAttribute('class', cls);
    s.innerHTML = inner !== undefined ? inner : this.inner(name); // static markup from this table, or numbers made by moonInner: never page data
    return s;
  },
};

// ====================================================================== the almanac

const Almanac = {
  DAYS: 7,                       // days asked from /api/almanac and /api/sat/passes
  NEAR_MS: 3 * 86400000,         // a shower is "near" within 3 days of its maximum
  SHOWER_ALERT_MIN: 60,          // the bell on a shower rings this long before the maximum
  REFRESH_MS: 15 * 60000,
  GRAVES_MHZ: '143.050',
  TH: { apt: [15, 30], lrpt: [15, 30], iss: [10, 20] }, // {ok from, good from} in degrees of elevation; the rule of the Today strip (docs/TODAY.md)
  TOOL: { apt: 'sat/apt', lrpt: 'sat/lrpt', iss: 'sat/passes', shower: 'more/nav', es: 'more/band', sstv: 'more/sstv', sonde: 'more/sonde' },
  TOOL_LABEL: { 'sat/apt': 'almanac.go.apt', 'sat/lrpt': 'almanac.go.lrpt', 'sat/passes': 'almanac.go.passes', 'more/nav': 'almanac.go.nav', 'more/band': 'almanac.go.band', 'more/sstv': 'almanac.go.sstv', 'more/sonde': 'almanac.go.sonde' },
  SWPC: { scales: 'https://services.swpc.noaa.gov/products/noaa-scales.json', kp: 'https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json' },

  // state
  view: 'today', home: null, alm: null, passes: [], passErr: '', tle: [], err: '', loading: false, loadedAt: 0, loadedDay: 0,
  geoBusy: false, geoErr: '',
  sw: { on: false, busy: false, data: null, err: '', at: 0, tried: 0 },
  relEls: [], card: null, swCard: null, ready: false,

  // ------------------------------------------------------------------ pure logic (tests/web/almanac.test.js)

  pad2(n) { return (n < 10 ? '0' : '') + n; },
  // HH:MM in the device's clock, to the nearest minute (the way almanacs print Sun times), or to the nearest `step` minutes
  clock(ms, step) { const q = (step || 1) * 60000, d = new Date(Math.round(ms / q) * q); return this.pad2(d.getHours()) + ':' + this.pad2(d.getMinutes()); },
  dayKey(ms) { const d = new Date(ms); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); },
  dayLabel(ms) { return new Date(ms).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }); },
  weekday(ms) { return new Date(ms).toLocaleDateString(undefined, { weekday: 'short' }); },
  tzLabel(ms) {
    const off = -new Date(ms).getTimezoneOffset(), a = Math.abs(off);
    return 'UTC' + (off < 0 ? '-' : '+') + Math.floor(a / 60) + (a % 60 ? ':' + this.pad2(a % 60) : '');
  },
  // the local midnights that start n days and end the last one, as Unix seconds: a day with a clock change is 23 or 25 hours, and the server
  // needs no time zone database
  starts(now, n) {
    const d = new Date(now), out = [];
    for (let i = 0; i <= n; i++) out.push(Math.round(new Date(d.getFullYear(), d.getMonth(), d.getDate() + i, 0, 0, 0, 0).getTime() / 1000));
    return out;
  },
  // "in 2 h 10 min", "12 min ago", "now"
  span(ms) {
    const m = Math.max(1, Math.round(ms / 60000));
    if (m < 60) return t('almanac.d.m', m);
    if (m < 1440) { const h = Math.floor(m / 60), r = m % 60; return r ? t('almanac.d.hm', h, r) : t('almanac.d.h', h); }
    const d = Math.floor(m / 1440), h = Math.round((m % 1440) / 60);
    return h && h < 24 ? t('almanac.d.dh', d, h) : t('almanac.d.d', d + (h >= 24 ? 1 : 0));
  },
  rel(at, now, end) {
    if (end && at <= now && now < end) return t('almanac.rel.nowuntil', this.clock(end));
    const d = at - now;
    if (Math.abs(d) < 45000) return t('almanac.rel.now');
    return d > 0 ? t('almanac.rel.in', this.span(d)) : t('almanac.rel.ago', this.span(-d));
  },
  // 1 to 3 by how high the pass climbs
  quality(kind, maxEl) {
    const th = this.TH[kind] || this.TH.apt;
    return maxEl >= th[1] ? 3 : maxEl >= th[0] ? 2 : 1;
  },
  // /api/almanac "watch" -> norad -> {kind, name, mhz}
  watchMap(watch) {
    const o = {};
    for (const w of watch || []) if (w && w.norad_id > 0 && this.TOOL[w.kind] && w.kind !== 'shower') o[w.norad_id] = { kind: w.kind, name: w.name, mhz: w.mhz };
    return o;
  },
  // the dawn window of the first day that has one ending after `at` (the day of a maximum, or the next day)
  meteorWindow(alm, at) {
    for (const d of (alm && alm.days) || []) {
      const w = d.sun && d.sun.meteor_best;
      if (!w) continue;
      const from = Date.parse(w.from), to = Date.parse(w.to);
      if (to > at) return { from, to };
    }
    return null;
  },
  // every event the data holds, before the view chooses
  events(m, now) {
    const out = [], kinds = this.watchMap(m.alm && m.alm.watch);
    for (const p of m.passes || []) {
      const s = kinds[p.norad_id];
      if (!s) continue;
      const q = this.quality(s.kind, p.max_el_deg);
      if (q < 2) continue;
      const aos = Date.parse(p.aos), los = Date.parse(p.los);
      if (!(aos < los) || los <= now) continue;
      out.push({ id: 'pass:' + p.norad_id + ':' + aos, kind: 'pass', sat: s.kind, name: s.name || p.name, at: aos, end: los, maxEl: Math.round(p.max_el_deg), q, mhz: s.mhz, min: Math.max(1, Math.round((p.duration_s || (los - aos) / 1000) / 60)), tool: this.TOOL[s.kind], hl: false });
    }
    for (const sp of (m.alm && m.alm.showers) || []) {
      const at = Date.parse(sp.peak);
      if (!Number.isFinite(at)) continue;
      out.push({ id: 'shower:' + sp.id + ':' + at, kind: 'shower', shower: sp.id, name: sp.name, at, end: at, zhr: sp.zhr, plus: !!sp.zhr_plus, daytime: !!sp.daytime, best: this.meteorWindow(m.alm, at), tool: this.TOOL.shower, hl: Math.abs(at - now) <= this.NEAR_MS });
    }
    return out;
  },
  // does the view list it? today: a pass that is up or comes before midnight, a shower within 3 days; week: the same to the end of the 7th day
  shown(e, view, now, to) {
    if (e.kind === 'pass') return e.at < to && e.end > now;
    return view === 'today' ? Math.abs(e.at - now) <= this.NEAR_MS : e.at >= now - this.NEAR_MS && e.at < to;
  },
  // {groups: [{day, i, start, end, events}], sky, notes}; null while there is no answer yet
  layout(m, view, now) {
    const days = (m.alm && m.alm.days) || [];
    if (!days.length) return null;
    const n = view === 'week' ? days.length : 1;
    const starts = days.slice(0, n).map((d) => Date.parse(d.start)), ends = days.slice(0, n).map((d) => Date.parse(d.end));
    const from = starts[0], to = ends[n - 1];
    const evs = this.events(m, now).filter((e) => this.shown(e, view, now, to));
    for (const e of evs) {
      e.sortAt = Math.min(Math.max(e.at, from), to - 1); // a shower that peaked yesterday sits at the top, one that peaks tomorrow at the bottom
      e.group = 0;
      for (let i = 0; i < n; i++) if (e.sortAt >= starts[i]) e.group = i;
      e.isNow = e.kind === 'pass' && e.at <= now && now < e.end;
    }
    evs.sort((a, b) => a.sortAt - b.sortAt || a.at - b.at);
    const groups = [];
    for (let i = 0; i < n; i++) groups.push({ day: days[i], i, start: starts[i], end: ends[i], events: evs.filter((e) => e.group === i) });
    return { groups, sky: this.sky(m, now), es: this.esFor(days.slice(0, n)) };
  },
  // today's Sun, Moon and meteor hours
  sky(m, now) {
    const d = m.alm.days[0], sun = d.sun || null, o = { moon: d.moon, flip: !!(m.home && m.home.lat < 0), place: !!m.alm.place };
    if (sun) {
      const f = (k) => { const e = (sun.events || []).find((x) => x.kind === k); return e ? Date.parse(e.time) : null; };
      o.rise = f('sunrise'); o.set = f('sunset'); o.polar = sun.polar || '';
      o.len = o.rise !== null && o.set !== null && o.set > o.rise ? Math.round((o.set - o.rise) / 60000) : null;
      o.best = sun.meteor_best ? { from: Date.parse(sun.meteor_best.from), to: Date.parse(sun.meteor_best.to) } : null;
    }
    const nx = (m.alm.moon_phases || []).find((p) => Date.parse(p.time) > now);
    o.next = nx ? { phase: nx.phase, at: Date.parse(nx.time) } : null;
    return o;
  },
  // the Es window to mention: today's, or the strongest of the week
  esFor(days) {
    const rank = { '': 0, minor: 1, season: 2, peak: 3 };
    let best = '';
    for (const d of days) if ((rank[d.es || ''] || 0) > rank[best]) best = d.es;
    return best;
  },
  // Weather balloons: the NWS says all soundings are taken "up to an hour before 00:00 and/or 12:00 UTC" (https://www.weather.gov/upperair/factsheet).
  // The two windows of the UTC day of `now`, as texts in the device's clock: [[from, to], [from, to]]
  sondeWindows(now) {
    const d = new Date(now), base = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    const w = (h) => [this.clock(base + h * 3600000), this.clock(base + (h + 1) * 3600000)];
    return [w(11), w(23)];
  },
  // NOAA: the current G, R and S scales and the newest Kp, in the words quiet / active / storm and the reason that decides the one-line meaning.
  // The grouping is this program's own: storm = G1 or more, R3 or more, S1 or more; active = Kp 4 or R1/R2; else quiet (docs/ALMANAC.md).
  classify(scales, kp) {
    const cur = scales && typeof scales === 'object' ? scales['0'] : null;
    const lvl = (x) => { const v = parseInt(x && x.Scale, 10); return Number.isFinite(v) ? v : null; };
    const g = lvl(cur && cur.G), r = lvl(cur && cur.R), s = lvl(cur && cur.S);
    const last = Array.isArray(kp) && kp.length ? kp[kp.length - 1] : null;
    const k = last && last.Kp !== null && last.Kp !== '' && Number.isFinite(+last.Kp) ? +last.Kp : null;
    if (g === null && r === null && s === null && k === null) return null;
    const G = g || 0, R = r || 0, S = s || 0, K = k === null ? 0 : k;
    let why = 'none', level = 'quiet';
    if (G >= 3) { why = 'g3'; level = 'storm'; }
    else if (R >= 3) { why = 'r3'; level = 'storm'; }
    else if (G === 2) { why = 'g2'; level = 'storm'; }
    else if (S >= 1) { why = 's1'; level = 'storm'; }
    else if (G === 1 || K >= 5) { why = 'g1'; level = 'storm'; }
    else if (K >= 4) { why = 'kp4'; level = 'active'; }
    else if (R >= 1) { why = 'r1'; level = 'active'; }
    const stamp = (cur && cur.DateStamp && cur.TimeStamp) ? Date.parse(cur.DateStamp + 'T' + cur.TimeStamp + 'Z') : NaN; // NOAA times are UTC
    const kat = last && last.time_tag ? Date.parse(String(last.time_tag).replace(/Z?$/, 'Z')) : NaN;
    return { level, why, g, r, s, kp: k, kpAt: Number.isFinite(kat) ? kat : null, at: Number.isFinite(stamp) ? stamp : null };
  },
  // title, tags, the "what to listen for" line and the alert of one event; all through t()
  text(ev) {
    if (ev.kind === 'pass') {
      const mhz = (+ev.mhz).toFixed(3);
      return {
        title: ev.name,
        listen: t('almanac.l.' + ev.sat, mhz, ev.min),
        alertTitle: (lead) => t('almanac.alert.pass.title', ev.name, lead),
        alertBody: () => t('almanac.alert.pass.body', ev.maxEl, t('almanac.l.' + ev.sat, mhz, ev.min)),
      };
    }
    let listen;
    if (ev.daytime) listen = t('almanac.l.shower.day', this.GRAVES_MHZ);
    else if (ev.best) listen = t('almanac.l.shower', this.GRAVES_MHZ, this.clock(ev.best.from, 5), this.clock(ev.best.to, 5));
    else listen = t('almanac.l.shower.any', this.GRAVES_MHZ);
    return {
      title: ev.name, listen,
      alertTitle: () => t('almanac.alert.shower.title', ev.name, this.clock(ev.at)),
      alertBody: () => t('almanac.alert.shower.body', this.GRAVES_MHZ),
    };
  },
  // when the alert for an event rings (ms), or null when that time has passed
  alertAt(ev, now, leadMin) {
    const lead = ev.kind === 'pass' ? leadMin : this.SHOWER_ALERT_MIN;
    const at = ev.at - lead * 60000;
    return at > now + 5000 ? at : null;
  },
  leadMin() {
    try { const c = typeof Alerts !== 'undefined' && Alerts.config ? Alerts.config() : null; const v = c && +c.leadMin; return v >= 1 && v <= 120 ? Math.round(v) : 10; } catch (_) { return 10; }
  },

  // ------------------------------------------------------------------ loading

  async load(force) {
    const now = Date.now();
    if (this.loading) return;
    if (!force && now - this.loadedAt < this.REFRESH_MS && this.loadedDay === this.dayKey(now)) return;
    this.loading = true;
    this.renderLoading();
    try {
      let home = null;
      try { const h = await api('home'); if (h && h.set) home = { lat: h.lat, lon: h.lon }; } catch (_) { /* the page's banner says the server is gone */ }
      let q = 'almanac?starts=' + this.starts(now, this.DAYS).join(',');
      if (home) q += '&lat=' + home.lat + '&lon=' + home.lon;
      this.alm = await api(q);
      this.home = home; this.err = '';
      this.loadedAt = now; this.loadedDay = this.dayKey(now);
      this.render();
      await this.loadPasses(home, now);
    } catch (e) {
      this.err = (e && e.message) || String(e);
    } finally {
      this.loading = false;
      this.render();
    }
  },
  async loadPasses(home, now) {
    this.passes = []; this.tle = []; this.passErr = '';
    if (!home) return;
    const ids = Object.keys(this.watchMap(this.alm && this.alm.watch));
    if (!ids.length) return;
    try {
      const r = await api('sat/passes?lat=' + home.lat + '&lon=' + home.lon + '&hours=' + (this.DAYS * 24) + '&minel=10&sats=' + ids.join(','));
      this.passes = r.passes || []; this.tle = r.tle || [];
    } catch (e) { this.passErr = (e && e.message) || String(e); }
  },
  locate() {
    if (this.geoBusy) return;
    if (!navigator.geolocation) { this.geoErr = t('almanac.geo.none'); this.render(); return; }
    this.geoBusy = true; this.geoErr = ''; this.render();
    navigator.geolocation.getCurrentPosition(async (p) => {
      const lat = +p.coords.latitude.toFixed(3), lon = +p.coords.longitude.toFixed(3); // 3 decimals: about 100 m
      try { await api('home', 'POST', { lat, lon }); } catch (e) { this.geoErr = e.message; }
      this.geoBusy = false;
      await this.load(true);
    }, (e) => {
      this.geoBusy = false; this.geoErr = t('almanac.geo.err', (e && e.message) || ''); this.render();
    }, { enableHighAccuracy: false, timeout: 15000 });
  },

  // NOAA, only after the switch. Plain GET, no credentials, no referrer: the request carries nothing but the address of the computer.
  async swLoad(force) {
    const sw = this.sw, now = Date.now();
    if (!sw.on || sw.busy) return;
    if (!force && now - sw.tried < this.REFRESH_MS) return;
    sw.busy = true; sw.tried = now;
    this.renderSw();
    try {
      const opt = { credentials: 'omit', referrerPolicy: 'no-referrer' };
      const [a, b] = await Promise.all([fetch(this.SWPC.scales, opt), fetch(this.SWPC.kp, opt)]);
      if (!a.ok || !b.ok) throw new Error('HTTP ' + (a.ok ? b.status : a.status));
      const c = this.classify(await a.json(), await b.json());
      if (!c) throw new Error(t('almanac.sw.bad'));
      sw.data = c; sw.err = ''; sw.at = Date.now();
    } catch (e) {
      sw.err = (e && e.message) || String(e);
      if (sw.at && now - sw.at > 3 * 3600000) sw.data = null; // an old answer is better than none, but not for hours
    } finally {
      sw.busy = false;
      this.render();
    }
  },
  swSet(on) {
    this.sw.on = !!on;
    Store.set('almanac.sw', on ? '1' : '0');
    if (!on) { this.sw.data = null; this.sw.err = ''; this.sw.at = 0; this.sw.tried = 0; this.render(); } else this.swLoad(true);
  },

  // ------------------------------------------------------------------ actions

  open(toolId) {
    if (typeof Nav === 'undefined' || !Nav.open) return;
    const [tab, sub] = toolId.split('/');
    Nav.open(tab, sub || null);
  },
  bellTag(ev) { return 'almanac:' + ev.id; },
  // a pass the Today strip already watches has the alert 'pass:<norad>:<aos ms>' (the same id as the event): the bell shows as on and a second
  // alert is not made, or the person would be told twice
  todayTag(ev) { return ev.kind === 'pass' ? ev.id : null; },
  bellOn(ev) {
    try {
      if (typeof Alerts === 'undefined') return false;
      const tags = Alerts.list().map((a) => a.tag);
      return tags.includes(this.bellTag(ev)) || (!!this.todayTag(ev) && tags.includes(this.todayTag(ev)));
    } catch (_) { return false; }
  },
  bell(ev) {
    if (typeof Alerts === 'undefined') return;
    const tag = this.bellTag(ev);
    let mine = false;
    try { mine = Alerts.list().some((a) => a.tag === tag); } catch (_) { /* no list */ }
    if (mine) Alerts.cancel(tag);
    else if (this.bellOn(ev)) return; // set from the Today strip: turn it off there
    else {
      const lead = this.leadMin(), at = this.alertAt(ev, Date.now(), lead), tx = this.text(ev);
      if (at !== null) Alerts.schedule(at, tx.alertTitle(lead), tx.alertBody(), { tool: ev.tool, tag });
    }
    this.render();
  },

  // ------------------------------------------------------------------ drawing

  h(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  },
  els() {
    const g = (id) => document.getElementById(id);
    return { seg: g('alm-seg'), loc: g('alm-loc'), sky: g('alm-sky'), notes: g('alm-notes'), list: g('alm-list'), tz: g('alm-tz') };
  },
  clear(e) { if (e) e.textContent = ''; },

  goBtn(toolId) {
    const label = t(this.TOOL_LABEL[toolId] || 'almanac.go.passes');
    const b = this.h('button', 'small alm-go');
    b.type = 'button';
    b.appendChild(AlmanacIcons.svg(toolId, 'alm-ico'));
    b.appendChild(this.h('span', 'alm-go-l', label));
    b.title = t('almanac.go.title', label);
    b.setAttribute('aria-label', b.title);
    b.addEventListener('click', () => this.open(toolId));
    return b;
  },
  bellBtn(ev, now) {
    if (typeof Alerts === 'undefined') return null; // no alert system on this page: no bell
    const lead = this.leadMin(), at = this.alertAt(ev, now, lead), on = this.bellOn(ev);
    if (at === null && !on) return null;
    const b = this.h('button', 'small alm-bell' + (on ? ' on' : ''));
    b.type = 'button';
    b.appendChild(AlmanacIcons.svg('bell', 'alm-ico'));
    b.title = on ? t('almanac.bell.on', this.clock(at !== null ? at : ev.at)) : t('almanac.bell.off', ev.kind === 'pass' ? lead : this.SHOWER_ALERT_MIN);
    b.setAttribute('aria-label', t('almanac.bell') + ': ' + b.title);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.addEventListener('click', () => this.bell(ev));
    return b;
  },
  tag(text, cls, title) {
    const s = this.h('span', 'alm-tag' + (cls ? ' ' + cls : ''), text);
    if (title) s.title = title;
    return s;
  },
  row(ev, g, now) {
    const tx = this.text(ev);
    const li = this.h('li', 'alm-row alm-' + ev.kind + (ev.hl ? ' hl' : '') + (ev.isNow ? ' now' : ''));
    const when = this.h('div', 'alm-when');
    const sameDay = ev.at >= g.start && ev.at < g.end;
    when.appendChild(this.h('b', 'alm-time', (sameDay ? '' : this.weekday(ev.at) + ' ') + this.clock(ev.at)));
    const rel = this.h('span', 'alm-rel', this.rel(ev.at, now, ev.kind === 'pass' ? ev.end : 0));
    this.relEls.push({ el: rel, ev });
    when.appendChild(rel);
    const body = this.h('div', 'alm-main');
    const l1 = this.h('div', 'alm-l1');
    l1.appendChild(AlmanacIcons.svg(ev.kind === 'pass' ? this.TOOL[ev.sat] : 'meteor', 'alm-ico'));
    l1.appendChild(this.h('span', 'alm-name', tx.title));
    if (ev.kind === 'pass') {
      const q = this.tag('●●●'.slice(0, ev.q) + '○○○'.slice(ev.q), 'alm-q q' + ev.q);
      q.setAttribute('role', 'img'); q.setAttribute('aria-label', t('almanac.q', ev.q, t('almanac.q.' + ev.q)));
      l1.appendChild(q);
      l1.appendChild(this.tag(ev.maxEl + '°'));
    } else {
      l1.appendChild(this.tag(t('almanac.peak'), 'alm-peak'));
      if (ev.zhr) l1.appendChild(this.tag(t('almanac.zhr', ev.zhr + (ev.plus ? '+' : '')), '', t('almanac.zhr.tip')));
      if (ev.daytime) l1.appendChild(this.tag(t('almanac.daytime')));
    }
    body.appendChild(l1);
    body.appendChild(this.h('div', 'alm-l2', tx.listen));
    li.appendChild(when); li.appendChild(body);
    const act = this.h('div', 'alm-act');
    act.appendChild(this.goBtn(ev.tool));
    const bell = this.bellBtn(ev, now);
    if (bell) act.appendChild(bell);
    li.appendChild(act);
    return li;
  },
  dayTitle(g, view, now) {
    const k = this.dayKey(g.start), today = this.dayKey(now);
    if (k === today) return t('almanac.day.today') + ', ' + this.dayLabel(g.start);
    if (k === this.dayKey(now + 86400000)) return t('almanac.day.tomorrow') + ', ' + this.dayLabel(g.start);
    return this.dayLabel(g.start);
  },
  groupHead(g, view, now, lay) {
    const head = this.h('div', 'alm-dayh');
    head.appendChild(this.h('h3', 'alm-day', this.dayTitle(g, view, now)));
    if (view === 'week') {
      const d = g.day, sun = d.sun;
      const bits = this.h('span', 'alm-daysun');
      if (sun) {
        const ev = (k) => (sun.events || []).find((x) => x.kind === k);
        const r = ev('sunrise'), s = ev('sunset');
        let txt = '';
        if (sun.polar === 'day') txt = t('almanac.sun.up'); else if (sun.polar === 'night') txt = t('almanac.sun.down');
        else txt = (r ? this.clock(Date.parse(r.time)) : '–') + ' – ' + (s ? this.clock(Date.parse(s.time)) : '–');
        bits.appendChild(AlmanacIcons.svg('sun', 'alm-ico'));
        bits.appendChild(this.h('span', '', txt));
      }
      if (d.moon) {
        bits.appendChild(AlmanacIcons.svg('', 'alm-ico', AlmanacIcons.moonInner(d.moon.illum, d.moon.waxing, !!(this.home && this.home.lat < 0))));
        bits.appendChild(this.h('span', '', Math.round(d.moon.illum * 100) + '%'));
      }
      head.appendChild(bits);
    }
    return head;
  },
  tile(icon, big, label, sub, inner, cls) {
    const c = this.h('div', 'alm-tile' + (cls ? ' ' + cls : ''));
    c.appendChild(AlmanacIcons.svg(icon, 'alm-ico', inner));
    const x = this.h('div', 'alm-tx');
    x.appendChild(this.h('b', 'alm-big', big));
    x.appendChild(this.h('span', 'alm-lab', label));
    if (sub) x.appendChild(this.h('span', 'alm-sub', sub));
    c.appendChild(x);
    return c;
  },
  renderSky(E, lay, now) {
    this.clear(E.sky);
    if (!lay) return;
    const s = lay.sky;
    if (s.place) {
      if (s.polar === 'day') E.sky.appendChild(this.tile('sun', '☀', t('almanac.sun.up'), ''));
      else if (s.polar === 'night') E.sky.appendChild(this.tile('sun', '–', t('almanac.sun.down'), ''));
      else {
        E.sky.appendChild(this.tile('sunrise', s.rise !== null ? this.clock(s.rise) : '–', t('almanac.sun.rise'), s.len !== null ? t('almanac.sun.len', Math.floor(s.len / 60), s.len % 60) : ''));
        E.sky.appendChild(this.tile('sunset', s.set !== null ? this.clock(s.set) : '–', t('almanac.sun.set'), ''));
      }
    }
    const m = s.moon;
    E.sky.appendChild(this.tile('', Math.round(m.illum * 100) + '%', t('almanac.moon.' + m.phase_name),
      s.next ? t('almanac.moon.next', t('almanac.moon.' + s.next.phase), this.dayLabel(s.next.at), this.clock(s.next.at)) : '',
      AlmanacIcons.moonInner(m.illum, m.waxing, s.flip), 'wide'));
    if (s.place && s.best) {
      E.sky.appendChild(this.tile('meteor', this.clock(s.best.from, 5) + '–' + this.clock(s.best.to, 5), t('almanac.ms.label'), t('almanac.ms.note'), undefined, 'wide'));
    }
  },
  note(icon, head, text, tag, toolId, tone) {
    const li = this.h('li', 'alm-note' + (tone ? ' ' + tone : ''));
    li.appendChild(AlmanacIcons.svg(icon, 'alm-ico'));
    const x = this.h('div', 'alm-notetx');
    const l1 = this.h('div', 'alm-l1');
    l1.appendChild(this.h('span', 'alm-name', head));
    if (tag) l1.appendChild(this.tag(tag));
    x.appendChild(l1);
    if (text) x.appendChild(this.h('div', 'alm-l2', text));
    li.appendChild(x);
    if (toolId) { const a = this.h('div', 'alm-act'); a.appendChild(this.goBtn(toolId)); li.appendChild(a); }
    return li;
  },
  swBadgeNote() {
    const d = this.sw.data;
    if (!this.sw.on || !d) return null;
    const icon = d.level === 'quiet' ? 'check' : 'sat/burst';
    return this.note(icon, t('almanac.sw.badge', t('almanac.sw.' + d.level)), t('almanac.sw.m.' + d.why), '', '', 'sw-' + d.level);
  },
  renderNotes(E, lay) {
    this.clear(E.notes);
    if (!lay) return;
    const ul = this.h('ul', 'alm-notelist');
    if (lay.es) ul.appendChild(this.note('wave', t('almanac.es.h'), t('almanac.es.' + lay.es), t('almanac.typical'), this.TOOL.es));
    const [a, b] = this.sondeWindows(Date.now());
    ul.appendChild(this.note('more/sonde', t('almanac.sonde.h'), t('almanac.sonde', a[0], a[1], b[0], b[1]), t('almanac.typical'), this.TOOL.sonde));
    const sw = this.swBadgeNote();
    if (sw) ul.appendChild(sw);
    const old = (this.tle || []).reduce((mx, x) => Math.max(mx, x.warn ? (x.age_hours || 0) : 0), 0);
    if (old > 0) ul.appendChild(this.note('refresh', t('almanac.tle.old', Math.max(1, Math.round(old / 24))), '', '', '', 'warn'));
    if (ul.children.length) E.notes.appendChild(ul);
  },
  renderList(E, lay, now) {
    this.clear(E.list);
    this.relEls = [];
    if (!lay) return;
    for (const g of lay.groups) {
      const sec = this.h('div', 'alm-group');
      sec.appendChild(this.groupHead(g, this.view, now, lay));
      if (g.events.length) {
        const ol = this.h('ol', 'alm-rows');
        for (const ev of g.events) ol.appendChild(this.row(ev, g, now));
        sec.appendChild(ol);
      } else if (this.view === 'today') sec.appendChild(this.h('div', 'alm-empty', t('almanac.none')));
      E.list.appendChild(sec);
    }
    if (this.passErr) E.list.appendChild(this.h('div', 'hint warn', t('almanac.pass.fail', this.passErr)));
    // ISS slow-scan TV: no dated machine-readable source, so a link card and nothing invented
    const sstv = this.h('div', 'alm-sstv');
    const l1 = this.h('div', 'alm-l1');
    l1.appendChild(AlmanacIcons.svg('more/sstv', 'alm-ico'));
    l1.appendChild(this.h('span', 'alm-name', t('almanac.sstv.h')));
    sstv.appendChild(l1);
    sstv.appendChild(this.h('div', 'alm-l2', t('almanac.sstv.p')));
    const act = this.h('div', 'alm-links');
    act.appendChild(this.goBtn(this.TOOL.sstv));
    const a = this.h('a', 'btnlink alm-ext', t('almanac.sstv.link'));
    a.href = 'https://ariss-sstv.blogspot.com/'; a.target = '_blank'; a.rel = 'noopener noreferrer';
    act.appendChild(a);
    sstv.appendChild(act);
    E.list.appendChild(sstv);
  },
  renderLoc(E) {
    this.clear(E.loc);
    const need = !this.home && !!this.alm;
    E.loc.hidden = !need;
    if (!need) return;
    E.loc.appendChild(this.h('div', 'alm-l2', t('almanac.here.note')));
    const b = this.h('button', 'primary alm-here', t(this.geoBusy ? 'almanac.here.wait' : 'almanac.here'));
    b.type = 'button'; b.disabled = this.geoBusy; b.dataset.ico = 'locate';
    b.addEventListener('click', () => this.locate());
    E.loc.appendChild(b);
    if (this.geoErr) E.loc.appendChild(this.h('div', 'hint warn', this.geoErr));
  },
  renderLoading() {
    const E = this.els();
    if (!E.list || this.alm) return;
    this.clear(E.list);
    E.list.appendChild(this.h('div', 'alm-empty', t('almanac.loading')));
  },
  render() {
    const E = this.els();
    if (!E.list) return;
    const now = Date.now();
    if (E.seg) for (const b of E.seg.children) { const on = b.dataset.almView === this.view; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; }
    this.renderLoc(E);
    const lay = this.layout({ alm: this.alm, home: this.home, passes: this.passes }, this.view, now);
    this.renderSky(E, lay, now);
    this.renderNotes(E, lay);
    this.renderList(E, lay, now);
    if (!lay) {
      this.clear(E.list);
      E.list.appendChild(this.h('div', this.err ? 'hint warn' : 'alm-empty', this.err ? t('almanac.fail', this.err) : t('almanac.loading')));
    }
    if (E.tz) E.tz.textContent = t('almanac.tz', this.tzLabel(now));
    this.renderSw();
  },
  renderSw() {
    const box = document.getElementById('alm-swbody');
    if (!box) return;
    const sw = this.sw;
    this.clear(box);
    const sel = document.getElementById('alm-sw-on');
    if (sel) sel.checked = sw.on;
    if (!sw.on) { box.appendChild(this.h('div', 'alm-l2', t('almanac.sw.off'))); return; }
    if (sw.busy && !sw.data) box.appendChild(this.h('div', 'alm-l2', t('almanac.sw.wait')));
    const d = sw.data;
    if (d) {
      const head = this.h('div', 'alm-swhead sw-' + d.level);
      head.appendChild(AlmanacIcons.svg(d.level === 'quiet' ? 'check' : 'sat/burst', 'alm-ico'));
      head.appendChild(this.h('b', 'alm-big', t('almanac.sw.' + d.level)));
      box.appendChild(head);
      box.appendChild(this.h('div', 'alm-l2', t('almanac.sw.m.' + d.why)));
      box.appendChild(this.h('div', 'alm-sub', d.kp === null ? t('almanac.sw.nums.nokp', d.g === null ? '?' : d.g, d.r === null ? '?' : d.r, d.s === null ? '?' : d.s)
        : t('almanac.sw.nums', (Math.round(d.kp * 10) / 10), d.g === null ? '?' : d.g, d.r === null ? '?' : d.r, d.s === null ? '?' : d.s)));
      if (d.kpAt) box.appendChild(this.h('div', 'alm-sub', t('almanac.sw.kpat', this.dayLabel(d.kpAt) + ' ' + this.clock(d.kpAt))));
      box.appendChild(this.h('div', 'alm-sub', t('almanac.sw.checked', this.clock(sw.at)) + ' ' + t('almanac.sw.src')));
    }
    if (sw.err) box.appendChild(this.h('div', 'hint warn', t('almanac.sw.fail', sw.err)));
    const b = this.h('button', 'small', t('almanac.sw.refresh'));
    b.type = 'button'; b.disabled = sw.busy; b.dataset.ico = 'refresh';
    b.addEventListener('click', () => this.swLoad(true));
    box.appendChild(b);
  },
  // once in a while: the countdown texts, a new day, an old list
  visible() { return !!this.card && this.card.offsetParent !== null && !(typeof document !== 'undefined' && document.hidden); },
  tick() {
    if (!this.ready || !this.visible()) return;
    const now = Date.now();
    if (this.relEls.some((r) => r.ev.kind === 'pass' && r.ev.end < now - 60000)) this.render(); // a pass is over: the list is made again
    else for (const r of this.relEls) r.el.textContent = this.rel(r.ev.at, now, r.ev.kind === 'pass' ? r.ev.end : 0);
    this.load(false);
    this.swLoad(false);
  },
  show() { if (this.ready) { this.render(); this.load(false); this.swLoad(false); } },
  init() {
    const E = this.els();
    if (!E.list) return;
    this.ready = true;
    this.view = Store.get('almanac.view') === 'week' ? 'week' : 'today';
    this.sw.on = Store.get('almanac.sw') === '1';
    if (E.seg) {
      E.seg.setAttribute('aria-label', t('almanac.aria'));
      E.seg.addEventListener('click', (e) => {
        const b = e.target && e.target.closest ? e.target.closest('[data-alm-view]') : null;
        if (!b) return;
        this.view = b.dataset.almView === 'week' ? 'week' : 'today';
        Store.set('almanac.view', this.view);
        this.render();
      });
    }
    const sw = document.getElementById('alm-sw-on');
    if (sw) sw.addEventListener('change', () => this.swSet(sw.checked));
    const prevHome = SDR.onEvent.home;
    SDR.onEvent.home = (m) => { if (prevHome) prevHome(m); if (this.visible()) this.load(true); else this.loadedAt = 0; };
    SDR.onReconnect.push(() => { this.loadedAt = 0; if (this.visible()) this.load(true); });
    if (typeof IntersectionObserver !== 'undefined' && this.card) new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) this.show(); }).observe(this.card);
    setInterval(() => this.tick(), 30000);
    this.render();
    setTimeout(() => { if (this.visible()) this.show(); }, 800);
  },
};

ExtUI.sub('more', 'almanac', 'more.almanac', '');

Almanac.card = ExtUI.card({
  tab: 'more', sub: 'almanac', side: 'main', id: 'alm-main', title: 'almanac.h', html: `
  <div class="seg alm-seg" id="alm-seg" role="tablist">
    <button type="button" role="tab" data-alm-view="today" data-i18n="almanac.today"></button>
    <button type="button" role="tab" data-alm-view="week" data-i18n="almanac.week"></button>
  </div>
  <div class="alm-loc" id="alm-loc" hidden></div>
  <div class="alm-sky" id="alm-sky"></div>
  <div class="alm-notes" id="alm-notes"></div>
  <div class="alm-list" id="alm-list"></div>
  <div class="alm-tz" id="alm-tz"></div>
  <div class="hint" data-i18n="almanac.help"></div>`,
});

Almanac.swCard = ExtUI.card({
  tab: 'more', sub: 'almanac', side: 'main', id: 'alm-sw', title: 'almanac.sw.h', html: `
  <label class="chk"><input type="checkbox" id="alm-sw-on"><span data-i18n="almanac.sw.switch"></span></label>
  <div class="hint" data-i18n="almanac.sw.help"></div>
  <div class="alm-swbody" id="alm-swbody"></div>`,
});

SDR.onInit.push(() => Almanac.init());
