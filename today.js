// today.js: the "Today" strip on Home (the next satellite passes that matter, each with a live countdown, a quality rating, an alert bell and
// an Arm button) and window.Alerts (alerts that reach the person: a toast with a beep, a browser notification, a push to the phone through
// ntfy), with its settings dialog. Docs: docs/TODAY.md. Server side: internal/server/alerts.go (/api/today, /api/alerts/*).
//
// The contract other files may use (feature-detect: `if (window.Alerts) ...`):
//   Alerts.push(title, body, opts)             raise an alert now; opts {tool: 'sat/passes', tag}. Returns a promise of {toast, sound, notify, push}.
//   Alerts.schedule(atMs, title, body, opts)   raise it at that time (ms since 1970); returns an id. The same opts.tag replaces the old one.
//                                              It is kept in this browser and, with the desktop program, on its server, so the phone push
//                                              still goes out when no tab is open.
//   Alerts.cancel(idOrTag)                     remove one alert (by id) or all with that tag.
//   Alerts.list()                              [{id, at, title, body, tool, tag}] sorted by time.
//   Alerts.config()                            {leadMin, sound, notify, auto, push, ntfy, native, permission}. Read only.
//   Alerts.open()                              open the settings dialog.
'use strict';

addStrings({
  // ---- the strip ----
  'today.h': 'Today',
  'today.aria': 'Next satellite passes',
  'today.loading': 'Looking up passes…',
  'today.none': 'No good passes in the next 24 hours.',
  'today.noorbit': 'No orbit data yet. Connect to the internet once.',
  'today.fail': 'Could not look up the passes: {0}',
  'today.here': 'Use my location',
  'today.here.wait': 'Finding you…',
  'today.here.note': 'Needed for the passes. Stays on your own computer, not sent online.',
  'today.geo.err': 'Could not get your location ({0}). Type it in the Pass planner.',
  'today.geo.none': 'This browser cannot tell your location. Type it in the Pass planner.',
  'today.planner': 'Pass planner',
  'today.in': 'in {0}',
  'today.now': 'NOW',
  'today.left': '{0} left',
  'today.d.s': '{0} s', 'today.d.m': '{0} min', 'today.d.hm': '{0} h {1} min', 'today.d.dh': '{0} d {1} h',
  'today.max': 'Highest point in the sky: {0}°',
  'today.fromto': '{0} → {1}',
  'today.dur': 'Above the horizon about {0} min',
  'today.q': 'Quality {0} of 3: {1}',
  'today.q.1': 'low', 'today.q.2': 'ok', 'today.q.3': 'good',
  'today.rule': 'The dots show how high the pass climbs. Weather satellites: 3 dots from {0}°, 2 dots from {1}°. ISS: 3 dots from {2}°, 2 dots from {3}°. Lower passes are not listed.',
  'today.bell': 'Alert me',
  'today.bell.off': 'Get an alert {0} min before this pass.',
  'today.bell.on': 'You get an alert {0} min before this pass. Press to stop.',
  'today.bell.auto': 'Alerts are on for every pass in the list. Press to change.',
  'today.arm': 'Arm',
  'today.armed': 'Armed',
  'today.arm.title': 'The radio starts by itself at this pass: {0}, {1} MHz. It replaces any pass armed before.',
  'today.arm.cancel': 'Armed: the radio starts by itself. Press to cancel.',
  'today.arm.blocked': 'An earlier, higher pass of this satellite comes first.',
  'today.arm.act.apt': 'weather picture (APT)', 'today.arm.act.lrpt': 'weather picture (LRPT)', 'today.arm.act.aprs': 'APRS packets',
  'today.arm.running': 'The radio is running for this pass.',
  'today.arm.failed': 'The radio could not start: {0}',
  'today.age': 'List from {0} ago',
  'today.offline': 'Offline. List from {0} ago.',
  'today.tle.old': 'Orbit data {0} days old: times may be off.',
  // the sentences of a pass alert (internal/server/alerts.go says the same)
  'today.alert.title': '{0} rises in {1} min',
  'today.alert.body': 'Highest point {0}° ({1}), from {2} to {3}, about {4} min.',
  // ---- alerts ----
  'alerts.h': 'Alerts',
  'alerts.open': 'Alert settings',
  'alerts.close': 'Close',
  'alerts.lead': 'Alert before a pass',
  'alerts.lead.n': '{0} min',
  'alerts.sound': 'Sound',
  'alerts.notify': 'Notifications on this device',
  'alerts.notify.denied': 'Blocked in the browser. Allow notifications for this site in its settings.',
  'alerts.notify.none': 'This browser cannot show notifications here (they need https or localhost).',
  'alerts.auto': 'Every pass in the list',
  'alerts.auto.place': 'The program keeps your place on its disk to work out passes with no tab open.',
  'alerts.push': 'Phone push (ntfy)',
  'alerts.push.url': 'ntfy topic address',
  'alerts.push.ph': 'https://ntfy.sh/your-long-random-topic',
  'alerts.sent': 'Sends only the alert title and text. Never your location.',
  'alerts.ntfysh.web': 'ntfy.sh refuses messages from web pages. Use the desktop program, or your own ntfy server.',
  'alerts.bad.empty': 'Type the topic address first.',
  'alerts.bad.shape': 'The address must look like https://ntfy.sh/your-topic',
  'alerts.bad.auth': 'No user name or password in the address.',
  'alerts.bad.topic': 'The last part is the topic: letters, digits, - and _.',
  'alerts.push.net': 'Could not reach the ntfy server from this page.',
  'alerts.test': 'Send test',
  'alerts.test.title': 'Test alert',
  'alerts.test.body': 'If you can read this, alerts reach you.',
  'alerts.r.toast': 'Screen', 'alerts.r.sound': 'Sound', 'alerts.r.notify': 'Notification', 'alerts.r.push': 'Phone',
  'alerts.r.ok': 'ok', 'alerts.r.off': 'off', 'alerts.r.denied': 'blocked', 'alerts.r.none': 'n/a', 'alerts.r.fail': 'failed',
  'alerts.scope.web': 'Alerts only while this tab is open.',
  'alerts.scope.native': 'The phone push also goes out with no tab open.',
  'alerts.help': 'ntfy is a free push service. Install its app on your phone, subscribe to a topic name that only you know, and paste its address above. Anyone who knows the topic name can read what is sent to it, so make it long and random. One message is sent per alert; a public server may limit how many it takes per day.',
  'alerts.push.err': 'Phone push failed: {0}',
  'alerts.dismiss': 'Dismiss',
});

// ---------- constants ----------
const TODAY_N = 3;                       // tiles in the strip
const TODAY_HOURS = 24;                  // how far ahead the list looks
const TODAY_MASK = 10;                   // elevation mask of the list in degrees (the Passes tab default)
const TODAY_REFRESH_MS = 15 * 60 * 1000;
const TODAY_RULE = { weather: { ok: 15, good: 30 }, iss: { ok: 10, good: 20 }, min_quality: 2 }; // the server answers with the same numbers
const ALERTS_LEADS = [5, 10, 30];
const ALERTS_GRACE_MS = 2 * 60 * 1000;   // an alert later than this is dropped
const ALERTS_SAME_PASS_MS = 30 * 60 * 1000;
const ALERTS_MAX_TITLE = 120, ALERTS_MAX_BODY = 600, ALERTS_MAX_ITEMS = 200;
const TODAY_SVG = {
  elev: '<path d="M3 19h18M5 19c0-7 3.5-11 7-11s7 4 7 11"/><circle cx="12" cy="8" r="1.6"/>',
  dir: '<path d="M4 12h15M14 7l5 5-5 5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
};

// ---------- pure logic (tested in tests/web/today.test.js) ----------

// "45 s", "12 min", "1 h 05 min", "2 d 3 h": a length of time in a few words
function todayDur(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 90) return t('today.d.s', s);
  const m = Math.round(s / 60);
  if (m < 60) return t('today.d.m', m);
  const h = Math.floor(m / 60), mm = m % 60;
  if (h < 48) return t('today.d.hm', h, String(mm).padStart(2, '0'));
  return t('today.d.dh', Math.floor(h / 24), h % 24);
}

// where a pass is: still to come, up now, or over
function todayCountdown(aosMs, losMs, nowMs) {
  if (nowMs >= losMs) return { state: 'past', ms: 0 };
  if (nowMs >= aosMs) return { state: 'now', ms: losMs - nowMs };
  return { state: 'soon', ms: aosMs - nowMs };
}

// the next n passes that matter (quality 2 or 3) and are not over, by start time
function todayPick(passes, nowMs, n) {
  return (passes || []).filter((p) => p && p.matters !== false && Date.parse(p.los) > nowMs)
    .sort((a, b) => Date.parse(a.aos) - Date.parse(b.aos)).slice(0, n);
}

function todayKey(p) { return p.norad_id + ':' + Date.parse(p.aos); }
function todayIcon(kind) { return kind === 'apt' ? 'sat/apt' : kind === 'lrpt' ? 'sat/lrpt' : 'sat/passes'; }

// The scheduler (/api/sat/auto) arms "the first pass of this satellite above min_el". To arm THIS pass, min_el must lie above the peak of every
// earlier pass of the same satellite that is still ahead, and at or below this pass's own peak. null: an earlier pass climbs as high or higher,
// so the scheduler would take that one; the tile then offers no Arm button. Peaks are rounded to 0.1, hence the margins.
function todayArmMinEl(pass, all, nowMs, mask) {
  const m = mask || TODAY_MASK, aos = Date.parse(pass.aos);
  let earlier = -1;
  for (const q of all || []) {
    if (q === pass || q.norad_id !== pass.norad_id || Date.parse(q.aos) >= aos || Date.parse(q.los) <= nowMs) continue;
    earlier = Math.max(earlier, q.max_el_deg);
  }
  if (earlier < 0) return m <= pass.max_el_deg ? m : null;
  if (earlier + 0.2 > pass.max_el_deg) return null;
  return Math.max(m, Math.round((earlier + 0.1) * 10) / 10);
}

function todayArmBody(pass, minEl, pos) {
  const b = { sat: pass.norad_id, action: pass.action, f_hz: Math.round(pass.f_hz), min_el: minEl, repeat: false, preempt: false };
  if (pos) { b.lat = pos.lat; b.lon = pos.lon; b.alt = pos.alt || 0; }
  return b;
}

// the scheduler's state for this pass: its state name, or null when it is about something else
function todayArmState(a, p) {
  if (!a || !a.state || a.state === 'idle' || a.state === 'cancelled' || a.state === 'done' || a.sat !== p.norad_id || !a.aos) return null;
  const a0 = Date.parse(a.aos), a1 = Date.parse(a.los || a.aos), p0 = Date.parse(p.aos), p1 = Date.parse(p.los);
  return a0 < p1 + 60000 && a1 > p0 - 60000 ? a.state : null;
}

// https://host[/prefix]/topic -> {ok, base, topic, host}; or {ok: false, why: 'empty'|'shape'|'auth'|'topic'} (the same rules as the server's)
function todayNtfyParse(raw) {
  raw = String(raw == null ? '' : raw).trim();
  const bad = (why) => ({ ok: false, why });
  if (!raw) return bad('empty');
  if (raw.length > 300 || /\s/.test(raw) || raw.includes('..')) return bad('shape');
  let u;
  try { u = new URL(raw); } catch (_) { return bad('shape'); }
  if ((u.protocol !== 'http:' && u.protocol !== 'https:') || !u.hostname) return bad('shape');
  if (u.username || u.password) return bad('auth');
  if (u.search || u.hash) return bad('shape');
  const p = u.pathname.replace(/^\/+|\/+$/g, ''), i = p.lastIndexOf('/');
  const prefix = i >= 0 ? p.slice(0, i) : '', topic = i >= 0 ? p.slice(i + 1) : p;
  if (!/^[-_A-Za-z0-9]{1,64}$/.test(topic)) return bad('topic');
  return { ok: true, base: u.origin + (prefix ? '/' + prefix : ''), topic, host: u.hostname };
}

// control characters out (a newline stays when keepNL), trimmed, cut to max characters
function alertsClean(s, max, keepNL) {
  let out = '';
  for (const ch of String(s == null ? '' : s)) {
    const c = ch.codePointAt(0);
    if (c < 32 || c === 127) { if (c === 10 && keepNL) out += ch; else if (c === 9 || c === 10 || c === 13) out += ' '; continue; }
    out += ch;
  }
  out = out.trim();
  const cps = Array.from(out);
  return cps.length > max ? cps.slice(0, max).join('') : out;
}

// split scheduled alerts into the ones to raise now (due, and not later than the grace time) and the ones to keep; the late ones are dropped
function alertsDue(items, nowMs) {
  const fire = [], keep = [];
  for (const it of items) {
    if (it.at > nowMs) keep.push(it);
    else if (nowMs - it.at <= ALERTS_GRACE_MS) fire.push(it);
  }
  return { fire, keep };
}

// add or replace: the same id, or the same non-empty tag, is the same alert
function alertsUpsert(items, it) {
  const out = items.filter((x) => x.id !== it.id && !(it.tag && x.tag === it.tag));
  out.push(it);
  return out;
}

// "pass:<norad>:<aos ms>" -> {norad, aos}
function alertsPassTag(tag) {
  const m = /^pass:(\d+):(\d+)$/.exec(tag || '');
  return m ? { norad: +m[1], aos: +m[2] } : null;
}
function alertsFiredHas(fired, norad, aosMs) {
  return (fired || []).some((f) => f.norad === norad && Math.abs(f.aos - aosMs) < ALERTS_SAME_PASS_MS);
}
function todayWatchFind(watch, norad, aosMs) {
  return (watch || []).find((w) => w.norad === norad && Math.abs(w.aos - aosMs) < ALERTS_SAME_PASS_MS) || null;
}

// the title and text of the alert for one pass, the same sentences as the server's
function alertsPassText(p, minutes) {
  const m = Math.max(1, minutes);
  return {
    title: t('today.alert.title', p.name, m),
    body: t('today.alert.body', Math.round(p.max_el_deg), t('today.q.' + p.quality), p.aos_dir, p.los_dir, Math.round(p.duration_s / 60)),
  };
}

// The alerts the passes call for: a pass the person watches (the bell), or every pass in the list when auto is on; each at lead minutes before
// it rises. A pass that is closer than that gets its alert a few seconds from now (told with the minutes that are really left); a pass that
// starts in less than a minute gets none; a pass that was announced already gets none.
function alertsPlan(passes, watch, auto, leadMin, nowMs, fired) {
  const out = [];
  for (const p of passes || []) {
    if (p.matters === false) continue;
    const aos = Date.parse(p.aos);
    if (!(aos > nowMs + 60000)) continue;
    if (alertsFiredHas(fired, p.norad_id, aos)) continue;
    const w = todayWatchFind(watch, p.norad_id, aos);
    if (!auto && !w) continue;
    let at = aos - leadMin * 60000, minutes = leadMin;
    if (at < nowMs + 5000) { at = nowMs + 5000; minutes = Math.max(1, Math.round((aos - at) / 60000)); }
    const tx = alertsPassText(p, minutes);
    out.push({ tag: w ? w.tag : 'pass:' + p.norad_id + ':' + aos, at, title: tx.title, body: tx.body, norad: p.norad_id, aos });
  }
  return out;
}

// ---------- small DOM helpers ----------
function todayEl(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
function todaySvg(inner, cls) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
  if (cls) s.setAttribute('class', cls);
  s.innerHTML = inner; // the constants above, never page data
  return s;
}
function todayBtn(cls, label, icon) {
  const b = todayEl('button', cls);
  b.type = 'button';
  if (icon) b.appendChild(icon);
  if (label) b.appendChild(todayEl('span', null, label));
  return b;
}
function todayHM(ms) { return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }

// where this browser remembers the receiver position (the Passes and ADS-B tabs keep it in the same fields)
function todayStoredPos() {
  for (const [a, b] of [['v.sat-lat', 'v.sat-lon'], ['v.av-lat', 'v.av-lon']]) {
    const la = parseFloat(String(Store.get(a) || '').replace(',', '.')), lo = parseFloat(String(Store.get(b) || '').replace(',', '.'));
    if (Number.isFinite(la) && Number.isFinite(lo) && Math.abs(la) <= 90 && Math.abs(lo) <= 180) return { lat: la, lon: lo };
  }
  return null;
}
function todayStoredAlt() {
  const a = parseFloat(String(Store.get('v.sat-alt') || '').replace(',', '.'));
  return Number.isFinite(a) ? a : 0;
}
function todayRememberPos(lat, lon, alt) {
  const vals = [['sat-lat', lat], ['sat-lon', lon], ['av-lat', lat], ['av-lon', lon]];
  if (alt !== null && alt !== undefined) vals.push(['sat-alt', alt]);
  for (const [id, v] of vals) {
    const el = document.getElementById(id);
    if (el) el.value = String(v);
    Store.set('v.' + id, String(v));
  }
}
function todayJson(key, fallback) {
  try { const v = JSON.parse(Store.get(key) || 'null'); return v == null ? fallback : v; } catch (_) { return fallback; }
}

// ---------- the Today strip ----------
const Today = {
  root: null, parts: null,
  data: null,        // {homeSet, pos, at, passes, tle, rule, minEl, errors, stale}
  auto: null,        // the scheduler's state (/api/sat/auto)
  sig: '', busy: {}, notes: {},
  fetching: false, lastTry: 0, geoBusy: false, geoErr: '', err: '',
  timer: null, autoAt: 0,

  // The part of Home. Called again whenever Home is rebuilt, so it makes a fresh element each time.
  build() {
    const root = todayEl('section', 'today');
    root.dataset.g = 'now';
    root.setAttribute('aria-label', t('today.aria'));
    const head = todayEl('div', 'today-h');
    const ico = todayEl('span', 'chip-ico'); ico.appendChild(Icons.svg('sat/passes'));
    const title = todayEl('h3', 'today-title', t('today.h'));
    const chips = todayEl('div', 'today-chips');
    const bell = todayBtn('today-bellbtn', '', Icons.svg('bell'));
    bell.title = t('alerts.open'); bell.setAttribute('aria-label', t('alerts.open'));
    bell.addEventListener('click', () => Alerts.open());
    head.append(ico, title, chips, bell);
    const body = todayEl('div', 'today-body');
    root.append(head, body);
    this.root = root; this.parts = { chips, body, bell }; this.sig = '';
    this.render(true);
    return root;
  },

  init() {
    const cached = todayJson('today.last', null);
    if (cached && cached.homeSet && Array.isArray(cached.passes)) { this.data = Object.assign(cached, { stale: true }); this.render(true); }
    this.load(true);
    this.timer = setInterval(() => this.tick(), 1000);
    setInterval(() => { if (!document.hidden) this.load(true); }, TODAY_REFRESH_MS);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && this.data && Date.now() - this.data.at > 10 * 60 * 1000) this.load(); });
    // the scheduler and the receiver position are also used by other tabs: follow their events (wrapping the handler that is there already)
    const prevAuto = SDR.onEvent.satauto, prevHome = SDR.onEvent.home;
    SDR.onEvent.satauto = (m) => { if (prevAuto) prevAuto(m); this.onAuto(m); };
    SDR.onEvent.home = (m) => { if (prevHome) prevHome(m); this.load(true); };
    SDR.onReconnect.push(() => { this.loadAuto(); this.load(true); });
    this.loadAuto();
  },

  async loadAuto() {
    this.autoAt = Date.now();
    try { this.onAuto(await api('sat/auto')); } catch (_) { /* the banner shows connection problems */ }
  },
  onAuto(m) { this.auto = m; this.render(); },

  // the receiver position: the server's, else the one this browser remembers (which it then gives back to the server).
  // reachable is false when the server did not answer at all (then an old list is better than "set your location")
  async position() {
    let h = null, reachable = true, error = '';
    try { h = await api('home'); } catch (e) { reachable = false; error = e.message || ''; }
    const alt = todayStoredAlt();
    if (h && h.set) return { pos: { lat: h.lat, lon: h.lon, alt }, reachable, error };
    const loc = todayStoredPos();
    if (!loc) return { pos: null, reachable, error };
    if (h) api('home', 'POST', loc).catch(() => {});
    return { pos: { lat: loc.lat, lon: loc.lon, alt }, reachable, error };
  },

  async load(force) {
    const now = Date.now();
    if (this.fetching || (!force && now - this.lastTry < 60000)) return;
    this.fetching = true; this.lastTry = now;
    try {
      const { pos, reachable, error } = await this.position();
      if (!pos) {
        if (reachable) this.data = { homeSet: false, passes: [], at: now };
        else { this.err = error; if (this.data && this.data.homeSet) this.data.stale = true; } // not "use my location" when the server just did not answer
        return;
      }
      const r = await api('today?hours=' + TODAY_HOURS + '&minel=' + TODAY_MASK + '&lat=' + pos.lat + '&lon=' + pos.lon + '&alt=' + pos.alt);
      if (r.home_set === false) { this.data = { homeSet: false, passes: [], at: now }; return; }
      this.data = { homeSet: true, pos, at: Date.now(), passes: r.passes || [], tle: r.tle || null, rule: r.rule || TODAY_RULE, minEl: r.min_el_deg || TODAY_MASK, errors: r.errors || [], stale: false };
      this.err = '';
      Store.set('today.last', JSON.stringify(this.data));
      this.syncAlerts();
    } catch (e) {
      this.err = e.message || '';
      if (this.data && this.data.homeSet) this.data.stale = true;
    } finally {
      this.fetching = false;
      this.render();
    }
  },

  // make the scheduled alerts match the passes (after a new list, a new lead time, the bell, "every pass")
  syncAlerts() {
    const d = this.data;
    if (!d || !d.homeSet || d.stale || typeof Alerts === 'undefined') return;
    AlertsCore.syncPasses(d.passes, Date.now());
  },

  locate() {
    if (this.geoBusy) return;
    if (!navigator.geolocation) { this.geoErr = t('today.geo.none'); this.render(true); return; }
    this.geoBusy = true; this.geoErr = ''; this.render(true);
    navigator.geolocation.getCurrentPosition(async (p) => {
      const lat = +p.coords.latitude.toFixed(3), lon = +p.coords.longitude.toFixed(3); // 3 decimals: about 100 m
      const alt = Number.isFinite(p.coords.altitude) ? Math.round(p.coords.altitude) : null;
      try { await api('home', 'POST', { lat, lon }); } catch (e) { this.geoErr = e.message; }
      todayRememberPos(lat, lon, alt);
      this.geoBusy = false;
      this.data = null;
      await this.load(true);
      if (typeof satPos === 'function' && typeof satLoadPasses === 'function' && SAT.started && satPos()) satLoadPasses(); // the Passes tab shows the same place
    }, (e) => {
      this.geoBusy = false; this.geoErr = t('today.geo.err', (e && e.message) || ''); this.render(true);
    }, { enableHighAccuracy: false, timeout: 15000 });
  },

  async arm(p) {
    const key = todayKey(p);
    if (this.busy[key]) return;
    this.busy[key] = true; delete this.notes[key]; this.render(true);
    try {
      const st = todayArmState(this.auto, p);
      if (st === 'armed' || st === 'running') this.auto = await api('sat/auto/cancel', 'POST');
      else {
        const minEl = todayArmMinEl(p, this.data.passes, Date.now(), this.data.minEl);
        if (minEl === null) throw new Error(t('today.arm.blocked'));
        this.auto = await api('sat/auto', 'POST', todayArmBody(p, minEl, this.data.pos));
      }
    } catch (e) { this.notes[key] = e.message; }
    delete this.busy[key];
    this.render(true);
  },

  bell(p) {
    const cfg = AlertsCore.config();
    if (cfg.auto) { Alerts.open(); return; }
    AlertsCore.toggleWatch(p);
    this.syncAlerts();
    this.render(true);
  },

  // once a second: the countdown texts; a pass that is over rebuilds the tiles
  tick() {
    if (!this.root || !document.body.classList.contains('home-on') || document.hidden) return;
    const now = Date.now();
    if (this.data && this.data.homeSet) {
      let over = false;
      this.root.querySelectorAll('.today-tile').forEach((tile) => { this.paintTile(tile, now); if (tile.dataset.over === '1') over = true; });
      if (over) { this.render(true); if (this.shown(now).length < TODAY_N) this.load(); }
    }
    if (now - this.autoAt > 15000) this.loadAuto();
  },

  shown(now) { return this.data && this.data.homeSet ? todayPick(this.data.passes, now, TODAY_N) : []; },

  paintTile(tile, now) {
    const aos = +tile.dataset.aos, los = +tile.dataset.los;
    const c = todayCountdown(aos, los, now);
    tile.dataset.state = c.state;
    if (c.state === 'past') { tile.dataset.over = '1'; return; }
    const bell = tile.querySelector('.today-bell');
    if (bell) bell.hidden = c.state !== 'soon';
    const cd = tile.querySelector('.today-cd'), sub = tile.querySelector('.today-left');
    cd.textContent = c.state === 'now' ? t('today.now') : t('today.in', todayDur(c.ms));
    if (sub) sub.textContent = c.state === 'now' ? t('today.left', todayDur(c.ms)) : '';
  },

  render(force) {
    if (!this.root) return;
    const now = Date.now(), d = this.data, cfg = AlertsCore.config();
    this.parts.bell.dataset.on = cfg.auto || cfg.push || AlertsCore.watch.length ? '1' : '0';
    this.paintChips(now);
    const shown = this.shown(now);
    const sig = !d ? 'load|' + this.err : !d.homeSet ? 'home|' + this.geoBusy + '|' + this.geoErr
      : shown.map((p) => todayKey(p) + '|' + (this.busy[todayKey(p)] ? 'b' : '') + (this.notes[todayKey(p)] || '') + '|' + todayArmState(this.auto, p) + '|' + (todayWatchFind(AlertsCore.watch, p.norad_id, Date.parse(p.aos)) ? 'w' : '') + '|' + (todayArmMinEl(p, d.passes, now, d.minEl) === null ? 'x' : '') + '|' + (this.auto && this.auto.message || '')).join(';')
        + '|' + cfg.auto + '|' + cfg.leadMin + '|' + (d.errors && d.errors.length) + '|' + shown.length;
    if (!force && sig === this.sig) return;
    this.sig = sig;
    const body = this.parts.body;
    body.textContent = '';
    if (!d) { body.appendChild(todayEl('div', 'today-msg' + (this.err ? ' warn' : ''), this.err ? t('today.fail', this.err) : t('today.loading'))); return; }
    if (!d.homeSet) { this.renderNeedHome(body); return; }
    if (!shown.length) {
      const orbit = d.errors && d.errors.length && !(d.passes || []).length;
      body.appendChild(todayEl('div', 'today-msg', t(orbit ? 'today.noorbit' : 'today.none')));
      return;
    }
    const grid = todayEl('div', 'today-tiles');
    for (const p of shown) grid.appendChild(this.tile(p, now, cfg));
    body.appendChild(grid);
  },

  renderNeedHome(body) {
    const b = todayEl('button', 'today-locate');
    b.type = 'button'; b.disabled = this.geoBusy;
    const ico = todayEl('span', 'chip-ico big'); ico.appendChild(Icons.svg('locate'));
    b.append(ico, todayEl('span', 'today-locate-t', t(this.geoBusy ? 'today.here.wait' : 'today.here')));
    b.addEventListener('click', () => this.locate());
    body.appendChild(b);
    body.appendChild(todayEl('div', 'today-note', t('today.here.note')));
    if (this.geoErr) {
      const w = todayEl('div', 'today-note warn', this.geoErr);
      body.appendChild(w);
      const pl = todayBtn('today-link', t('today.planner'));
      pl.addEventListener('click', () => Nav.open('sat', 'passes'));
      body.appendChild(pl);
    }
  },

  paintChips(now) {
    const box = this.parts.chips, d = this.data;
    box.textContent = '';
    const chip = (txt, kind) => { const c = todayEl('span', 'chip' + (kind ? ' ' + kind : ''), txt); c.title = txt; box.appendChild(c); };
    if (!d || !d.homeSet) return;
    const age = now - d.at;
    if (d.stale) chip(t('today.offline', todayDur(age)), 'bad');
    else if (age > 30 * 60 * 1000) chip(t('today.age', todayDur(age)));
    if (d.tle && d.tle.warn) chip(t('today.tle.old', Math.round(d.tle.age_hours / 24)), 'bad');
  },

  tile(p, now, cfg) {
    const aos = Date.parse(p.aos), los = Date.parse(p.los), key = todayKey(p);
    const tile = todayEl('article', 'today-tile');
    tile.dataset.kind = p.kind; tile.dataset.aos = String(aos); tile.dataset.los = String(los);
    // top: icon, name, quality dots
    const top = todayEl('div', 'today-top');
    const ico = todayEl('span', 'chip-ico'); ico.appendChild(Icons.svg(todayIcon(p.kind)));
    const name = todayEl('div', 'today-name', p.name);
    const dots = todayEl('span', 'today-dots');
    dots.setAttribute('role', 'img');
    const q = Math.max(1, Math.min(3, p.quality | 0));
    const rule = (this.data && this.data.rule) || TODAY_RULE;
    dots.setAttribute('aria-label', t('today.q', q, t('today.q.' + q)));
    dots.title = t('today.q', q, t('today.q.' + q)) + '. ' + t('today.rule', rule.weather.good, rule.weather.ok, rule.iss.good, rule.iss.ok);
    for (let i = 1; i <= 3; i++) dots.appendChild(todayEl('i', i <= q ? 'on' : ''));
    top.append(ico, name, dots);
    // the countdown
    const cdw = todayEl('div', 'today-cdw');
    cdw.append(todayEl('div', 'today-cd'), todayEl('div', 'today-left'));
    // facts: highest point, direction, start time
    const facts = todayEl('div', 'today-facts');
    const f1 = todayEl('span', 'today-fact'); f1.title = t('today.max', Math.round(p.max_el_deg));
    f1.append(todaySvg(TODAY_SVG.elev), todayEl('b', null, Math.round(p.max_el_deg) + '°'));
    const f2 = todayEl('span', 'today-fact'); f2.title = t('today.dur', Math.round(p.duration_s / 60));
    f2.append(todayEl('span', null, t('today.fromto', p.aos_dir, p.los_dir)));
    const f3 = todayEl('span', 'today-fact', todayHM(aos));
    facts.append(f1, f2, f3);
    tile.append(top, cdw, facts);
    // actions
    const acts = todayEl('div', 'today-acts');
    const up = now >= aos;
    const w = todayWatchFind(AlertsCore.watch, p.norad_id, aos);
    if (!up) {
      const on = cfg.auto || !!w;
      const bell = todayBtn('today-act today-bell', t('today.bell'), Icons.svg('bell'));
      bell.setAttribute('aria-pressed', on ? 'true' : 'false');
      bell.title = cfg.auto ? t('today.bell.auto') : t(on ? 'today.bell.on' : 'today.bell.off', cfg.leadMin);
      bell.addEventListener('click', () => this.bell(p));
      acts.appendChild(bell);
    }
    const st = todayArmState(this.auto, p);
    let note = this.notes[key] || '';
    if (p.action) {
      const live = st === 'armed' || st === 'running';
      const blocked = !live && todayArmMinEl(p, this.data.passes, now, this.data.minEl) === null;
      const arm = todayBtn('today-act today-arm' + (live ? ' on' : ''), t(live ? 'today.armed' : 'today.arm'), Icons.svg(live ? 'check' : 'play'));
      arm.setAttribute('aria-pressed', live ? 'true' : 'false');
      arm.title = live ? t('today.arm.cancel') : t('today.arm.title', t('today.arm.act.' + p.action), (p.f_hz / 1e6).toFixed(3));
      arm.disabled = !!this.busy[key] || blocked;
      arm.addEventListener('click', () => this.arm(p));
      acts.appendChild(arm);
      if (blocked && !note) note = t('today.arm.blocked');
    }
    if (st === 'running') note = t('today.arm.running');
    else if ((st === 'failed' || st === 'missed' || st === 'released') && this.auto && this.auto.message) note = t('today.arm.failed', this.auto.message);
    tile.appendChild(acts);
    if (note) tile.appendChild(todayEl('div', 'today-note' + (st === 'failed' || st === 'missed' ? ' warn' : ''), note));
    this.paintTile(tile, now);
    return tile;
  },
};

// ---------- window.Alerts ----------
const AlertsCore = {
  version: 1,
  s: { lead: 10, sound: true, notify: false, auto: false, push: false, ntfy: '' },
  native: null,          // true: the desktop program's server is there (it keeps and sends alerts); false: browser edition; null: not known yet
  srv: null,             // the server's last answer for /api/alerts/config
  items: [], fired: [], watch: [],
  ctx: null, timer: null, dlg: null, syncTimer: null, syncWaiters: [], lastErr: '', ready: null,

  load() {
    const g = (k) => Store.get('alerts.' + k);
    const lead = parseInt(g('lead'), 10);
    this.s = {
      lead: lead >= 1 && lead <= 120 ? lead : 10,
      sound: g('sound') !== '0',
      notify: g('notify') === '1',
      auto: g('auto') === '1',
      push: g('push') === '1',
      ntfy: g('ntfy') || '',
    };
    const now = Date.now();
    this.items = todayJson('alerts.items', []).filter((x) => x && typeof x.at === 'number' && x.at > now - ALERTS_GRACE_MS && typeof x.title === 'string');
    this.fired = todayJson('alerts.fired', []).filter((x) => x && now - x.at < 2 * 86400000);
    this.watch = todayJson('alerts.watch', []).filter((x) => x && x.aos > now - 3600000);
  },
  save() {
    const s = this.s, set = (k, v) => Store.set('alerts.' + k, v);
    set('lead', String(s.lead)); set('sound', s.sound ? '1' : '0'); set('notify', s.notify ? '1' : '0');
    set('auto', s.auto ? '1' : '0'); set('push', s.push ? '1' : '0'); set('ntfy', s.ntfy);
  },
  saveLists() {
    Store.set('alerts.items', JSON.stringify(this.items));
    Store.set('alerts.fired', JSON.stringify(this.fired));
    Store.set('alerts.watch', JSON.stringify(this.watch));
  },

  init() {
    this.load();
    this.timer = setInterval(() => this.tick(), 5000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.tick(); });
    window.addEventListener('online', () => this.tick());
    // a browser lets a page make sound only after a tap: the first tap or key press wakes the audio
    const wake = () => this.wakeAudio();
    ['pointerdown', 'keydown', 'touchend'].forEach((ev) => document.addEventListener(ev, wake, { once: true, passive: true }));
    SDR.onEvent.alerts_push = (m) => this.onPush(m);
    SDR.onReconnect.push(() => this.pull());
    this.ready = this.pull();
  },

  config() {
    const s = this.s;
    return {
      leadMin: s.lead, sound: s.sound, notify: s.notify, auto: s.auto, push: s.push, ntfy: s.ntfy,
      native: this.native === true, permission: this.permission(),
    };
  },
  permission() { return typeof Notification === 'undefined' ? 'unsupported' : Notification.permission; },

  // ---- the server (desktop program): it keeps the settings and the scheduled alerts and sends the push when no tab is open ----
  async pull() {
    try {
      const r = await api('alerts/config');
      this.srv = r;
      this.native = !!r.native;
      if (r.native && r.config) {
        const c = r.config;
        this.s.lead = c.lead_min; this.s.auto = !!c.auto; this.s.push = !!c.enabled; this.s.ntfy = c.ntfy_url || '';
        this.save();
        const have = new Set((r.items || []).map((x) => x.id));
        this.items.filter((x) => !have.has(x.id)).forEach((x) => this.mirror(x)); // alerts made while the server was away
        this.syncPlace();
      }
    } catch (_) { /* no server answer: keep what is known */ }
    if (typeof Today !== 'undefined') { Today.syncAlerts(); Today.render(true); }
  },
  mirror(it) {
    if (this.native !== true) return;
    api('alerts/schedule', 'POST', { id: it.id, at_ms: it.at, title: it.title, body: it.body, tool: it.tool || '', tag: it.tag || '' }).catch(() => {});
  },
  // tell the server the settings (after a change; several changes in a row make one request). Resolves to '' or the server's complaint.
  syncServer() {
    if (this.native !== true) return Promise.resolve('');
    clearTimeout(this.syncTimer);
    return new Promise((resolve) => {
      this.syncWaiters.push(resolve);
      this.syncTimer = setTimeout(async () => {
        const waiters = this.syncWaiters; this.syncWaiters = [];
        const body = { enabled: this.s.push && !!this.s.ntfy, ntfy_url: this.s.ntfy, lead_min: this.s.lead, auto: this.s.auto, place: this.place() };
        let err = '';
        try { this.srv = await api('alerts/config', 'POST', body); } catch (e) { err = e.message; }
        waiters.forEach((w) => w(err));
      }, 300);
    });
  },
  // where the server works the passes out from when no tab is open: only while "every pass" is on, and only on its own disk
  place() {
    if (!this.s.auto) return null;
    const d = typeof Today !== 'undefined' ? Today.data : null, p = d && d.homeSet ? d.pos : todayStoredPos();
    return p ? { lat: p.lat, lon: p.lon, alt: p.alt || todayStoredAlt() } : null;
  },
  syncPlace() {
    if (this.native !== true || !this.s.auto) return;
    const c = this.srv && this.srv.config, p = this.place();
    if (p && (!c || !c.place || Math.abs(c.place.lat - p.lat) > 0.0005 || Math.abs(c.place.lon - p.lon) > 0.0005)) this.syncServer();
  },
  onPush(m) { // the server tried a push: only a failure is news
    if (!m) return;
    if (m.ok) { this.lastErr = ''; return; }
    if (m.error === this.lastErr) return; // the same failure again and again is one piece of news
    this.lastErr = m.error || '';
    this.toast(t('alerts.push.err', m.error || ''), '', {});
  },

  // ---- passes: the alerts the pass list calls for ----
  toggleWatch(p) {
    const aos = Date.parse(p.aos), w = todayWatchFind(this.watch, p.norad_id, aos);
    if (w) { this.watch = this.watch.filter((x) => x !== w); this.cancel(w.tag); }
    else this.watch.push({ norad: p.norad_id, aos, tag: 'pass:' + p.norad_id + ':' + aos, name: p.name });
    this.saveLists();
  },
  syncPasses(passes, nowMs) {
    const plan = alertsPlan(passes, this.watch, this.s.auto, this.s.lead, nowMs, this.fired);
    const want = new Set(plan.map((x) => x.tag));
    for (const p of passes || []) { // the prediction moved a little: keep the watch entry near it
      const w = todayWatchFind(this.watch, p.norad_id, Date.parse(p.aos));
      if (w) w.aos = Date.parse(p.aos);
    }
    this.watch = this.watch.filter((w) => w.aos > nowMs - 3600000);
    for (const it of this.items.slice()) if (alertsPassTag(it.tag) && !want.has(it.tag)) this.cancel(it.id);
    for (const x of plan) this.schedule(x.at, x.title, x.body, { tool: 'sat/passes', tag: x.tag });
    this.saveLists();
  },

  // ---- the public calls ----
  schedule(atMs, title, body, opts) {
    opts = opts || {};
    const n = { title: alertsClean(title, ALERTS_MAX_TITLE, false), body: alertsClean(body, ALERTS_MAX_BODY, true) };
    if (!n.title || !Number.isFinite(atMs)) return null;
    const tag = alertsClean(opts.tag, 80, false), tool = alertsClean(opts.tool, 40, false);
    const same = tag && this.items.find((x) => x.tag === tag);
    if (same && Math.abs(same.at - atMs) < 2000 && same.title === n.title && same.body === n.body) return same.id; // nothing changed: no new request
    if (!same && this.items.length >= ALERTS_MAX_ITEMS) return null;
    const id = same ? same.id : 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    const it = { id, at: Math.round(atMs), title: n.title, body: n.body, tool, tag };
    this.items = alertsUpsert(this.items, it);
    this.saveLists();
    this.mirror(it);
    return id;
  },
  cancel(idOrTag) {
    if (!idOrTag) return 0;
    const hit = this.items.filter((x) => x.id === idOrTag || (x.tag && x.tag === idOrTag));
    this.items = this.items.filter((x) => !hit.includes(x));
    this.saveLists();
    if (this.native === true) {
      const byTag = hit.some((x) => x.tag === idOrTag);
      api('alerts/cancel', 'POST', byTag ? { tag: idOrTag } : { id: idOrTag }).catch(() => {});
    }
    return hit.length;
  },
  list() { return this.items.slice().sort((a, b) => a.at - b.at).map((x) => Object.assign({}, x)); },

  async push(title, body, opts) {
    const n = { title: alertsClean(title, ALERTS_MAX_TITLE, false), body: alertsClean(body, ALERTS_MAX_BODY, true) };
    if (!n.title) return null;
    if (this.ready) await this.ready;
    return this.raise(n, opts || {}, true);
  },
  // toast, sound, notification, and (when asked) the push. Scheduled alerts do not push from here when the server does it.
  async raise(n, opts, withPush) {
    const res = { toast: true, sound: false, notify: 'off', push: 'off' };
    this.toast(n.title, n.body, opts);
    if (this.s.sound) res.sound = this.beep();
    res.notify = this.notify(n.title, n.body, opts);
    if (withPush) res.push = await this.pushOut(n.title, n.body);
    return res;
  },
  async test() { return this.push(t('alerts.test.title'), t('alerts.test.body'), { test: true }); },

  tick() {
    const { fire, keep } = alertsDue(this.items, Date.now());
    if (!fire.length && keep.length === this.items.length) return;
    this.items = keep;
    for (const it of fire) {
      const pt = alertsPassTag(it.tag);
      if (pt) this.fired.push({ norad: pt.norad, aos: pt.aos, at: Date.now() });
    }
    this.saveLists();
    // with the desktop program its server sends the push; in the browser edition this page does
    fire.forEach((it) => this.raise({ title: it.title, body: it.body }, { tool: it.tool, tag: it.tag }, this.native === false));
    if (typeof Today !== 'undefined') Today.render(true);
  },

  // ---- the channels ----
  openTool(tool) {
    const m = /^([a-z]+)(?:\/([a-z0-9]+))?$/.exec(tool || '');
    if (m && typeof Nav !== 'undefined') Nav.open(m[1], m[2] || null);
  },
  toast(title, body, opts) {
    let box = document.getElementById('alerts-toasts');
    if (!box) {
      box = todayEl('div', 'alerts-toasts'); box.id = 'alerts-toasts';
      box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite');
      document.body.appendChild(box);
    }
    const n = todayEl('div', 'alerts-toast');
    const ico = todayEl('span', 'chip-ico'); ico.appendChild(Icons.svg('bell'));
    const txt = todayEl('div', 'alerts-toast-t');
    txt.appendChild(todayEl('b', null, title));
    if (body) txt.appendChild(todayEl('span', null, body));
    const x = todayBtn('alerts-btn', '', todaySvg(TODAY_SVG.x));
    x.title = t('alerts.dismiss'); x.setAttribute('aria-label', t('alerts.dismiss'));
    x.addEventListener('click', (e) => { if (e.stopPropagation) e.stopPropagation(); n.remove(); });
    n.append(ico, txt, x);
    if (opts && opts.tool) { n.dataset.tool = opts.tool; n.addEventListener('click', () => { this.openTool(opts.tool); n.remove(); }); }
    box.appendChild(n);
    while (box.children.length > 3) box.children[0].remove();
    setTimeout(() => n.remove(), 20000);
  },
  wakeAudio() {
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      if (!this.ctx) this.ctx = new C();
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch (_) { /* no audio */ }
  },
  beep() {
    try {
      this.wakeAudio();
      const c = this.ctx;
      if (!c) return false;
      const t0 = c.currentTime;
      [[880, 0], [660, 0.24]].forEach(([f, dt]) => {
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0 + dt);
        g.gain.exponentialRampToValueAtTime(0.18, t0 + dt + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.22);
        o.connect(g); g.connect(c.destination);
        o.start(t0 + dt); o.stop(t0 + dt + 0.24);
      });
      return c.state !== 'suspended';
    } catch (_) { return false; }
  },
  notify(title, body, opts) {
    if (!this.s.notify) return 'off';
    const p = this.permission();
    if (p === 'unsupported') return 'none';
    if (p !== 'granted') return 'denied';
    const tag = (opts && opts.tag) || undefined;
    try {
      const n = new Notification(title, { body, tag });
      n.onclick = () => { try { window.focus(); } catch (_) { /* ignore */ } this.openTool(opts && opts.tool); n.close(); };
      return 'ok';
    } catch (_) { // some browsers (Chrome on Android) only allow it from a service worker
      try {
        navigator.serviceWorker.getRegistration().then((r) => { if (r) r.showNotification(title, { body, tag }); });
        return 'ok';
      } catch (_2) { return 'fail'; }
    }
  },
  // the phone push: the server sends it (desktop program), or this page does (browser edition, a server that accepts web pages)
  async pushOut(title, body) {
    if (!this.s.push) return 'off';
    if (this.native === true) {
      try { await api('alerts/send', 'POST', { title, body }); return 'ok'; } catch (e) { return 'fail:' + e.message; }
    }
    if (this.native === null) return 'fail:' + t('alerts.push.net');
    const p = todayNtfyParse(this.s.ntfy);
    if (!p.ok) return 'fail:' + t('alerts.bad.' + p.why);
    try {
      // plain-text content type: no preflight request; the JSON form of ntfy keeps any character of the title
      const r = await fetch(p.base + '/', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ topic: p.topic, title, message: body }) });
      return r.ok ? 'ok' : 'fail:ntfy ' + r.status;
    } catch (_) { return 'fail:' + t('alerts.push.net'); }
  },

  // ---- the settings dialog ----
  open() {
    if (!this.dlg) this.buildDialog();
    this.fillDialog();
    if (typeof this.dlg.showModal === 'function') { if (!this.dlg.open) this.dlg.showModal(); } else this.dlg.setAttribute('open', '');
    this.pull().then(() => this.fillDialog());
  },
  buildDialog() {
    const dlg = todayEl('dialog', 'alerts-dlg');
    dlg.setAttribute('aria-labelledby', 'alerts-dlg-h');
    const box = todayEl('div', 'alerts-box');
    const q = {}; // the controls, by name
    const row = (icon, label, ctl, cls) => {
      const r = todayEl(ctl && ctl.tagName === 'INPUT' ? 'label' : 'div', 'alerts-row' + (cls ? ' ' + cls : ''));
      const ic = todayEl('span', 'chip-ico'); ic.appendChild(icon);
      r.append(ic, todayEl('span', 'alerts-lbl', label));
      if (ctl) r.appendChild(ctl);
      return r;
    };
    const sw = () => { const i = todayEl('input'); i.type = 'checkbox'; return i; };

    // head
    const hd = todayEl('div', 'alerts-dh');
    const hic = todayEl('span', 'chip-ico big'); hic.appendChild(Icons.svg('bell'));
    const h = todayEl('h2', null, t('alerts.h')); h.id = 'alerts-dlg-h';
    const help = todayBtn('alerts-btn', '', Icons.svg('question'));
    help.title = t('fold.show'); help.setAttribute('aria-label', t('fold.show')); help.setAttribute('aria-expanded', 'false');
    help.addEventListener('click', () => { const on = dlg.classList.toggle('help-on'); help.setAttribute('aria-expanded', on ? 'true' : 'false'); help.title = t(on ? 'fold.hide' : 'fold.show'); });
    const close = todayBtn('alerts-btn', '', todaySvg(TODAY_SVG.x));
    close.title = t('alerts.close'); close.setAttribute('aria-label', t('alerts.close'));
    close.addEventListener('click', () => this.close());
    hd.append(hic, h, help, close);

    // lead time
    const seg = todayEl('div', 'alerts-seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', t('alerts.lead'));
    q.lead = ALERTS_LEADS.map((m) => {
      const b = todayBtn('', t('alerts.lead.n', m)); b.dataset.min = String(m);
      b.addEventListener('click', () => { this.s.lead = m; this.save(); this.syncServer(); this.fillDialog(); Today.syncAlerts(); Today.render(true); });
      seg.appendChild(b);
      return b;
    });
    const leadRow = row(todaySvg(TODAY_SVG.clock), t('alerts.lead'), null, 'alerts-lead');
    box.append(hd, leadRow, seg);

    // switches
    q.sound = sw(); q.notify = sw(); q.auto = sw(); q.push = sw();
    q.sound.addEventListener('change', () => { this.s.sound = q.sound.checked; this.save(); if (this.s.sound) this.beep(); });
    q.notify.addEventListener('change', async () => { // the browser asks only here, from this tap
      if (!q.notify.checked) { this.s.notify = false; this.save(); this.fillDialog(); return; }
      let p = this.permission();
      if (p === 'default') { try { p = await Notification.requestPermission(); } catch (_) { p = this.permission(); } }
      this.s.notify = p === 'granted'; this.save(); this.fillDialog();
    });
    q.auto.addEventListener('change', () => { this.s.auto = q.auto.checked; this.save(); this.syncServer(); Today.syncAlerts(); Today.render(true); this.fillDialog(); });
    q.push.addEventListener('change', () => this.setPush(q.push.checked));
    box.appendChild(row(Icons.svg('listen'), t('alerts.sound'), q.sound));
    box.appendChild(row(Icons.svg('bell'), t('alerts.notify'), q.notify));
    q.notifyNote = todayEl('div', 'today-note warn'); box.appendChild(q.notifyNote);
    box.appendChild(row(Icons.svg('sat/passes'), t('alerts.auto'), q.auto));
    q.autoNote = todayEl('div', 'today-note', t('alerts.auto.place')); box.appendChild(q.autoNote);

    // phone push
    box.appendChild(row(Icons.svg('more/cells'), t('alerts.push'), q.push));
    q.url = todayEl('input'); q.url.type = 'text'; q.url.id = 'alerts-ntfy';
    q.url.setAttribute('inputmode', 'url'); q.url.setAttribute('autocomplete', 'off'); q.url.setAttribute('autocapitalize', 'off'); q.url.setAttribute('spellcheck', 'false');
    q.url.placeholder = t('alerts.push.ph'); q.url.setAttribute('aria-label', t('alerts.push.url'));
    q.url.addEventListener('change', () => this.setUrl(q.url.value));
    box.appendChild(q.url);
    box.appendChild(todayEl('div', 'alerts-sent', t('alerts.sent')));
    q.urlNote = todayEl('div', 'today-note warn'); box.appendChild(q.urlNote);

    // test
    const tr = todayEl('div', 'alerts-test');
    q.test = todayBtn('primary', t('alerts.test'), Icons.svg('play'));
    q.test.addEventListener('click', async () => {
      q.test.disabled = true; q.res.textContent = '';
      const r = await this.test();
      q.test.disabled = false;
      this.showResult(r);
    });
    q.res = todayEl('div', 'alerts-res');
    tr.append(q.test, q.res);
    box.appendChild(tr);
    q.resNote = todayEl('div', 'today-note warn'); box.appendChild(q.resNote);

    // where alerts reach you (one line), and the folded help
    q.scope = todayEl('div', 'alerts-scope');
    box.appendChild(q.scope);
    box.appendChild(todayEl('div', 'hint fold', t('alerts.help')));
    q.rule = todayEl('div', 'hint fold'); box.appendChild(q.rule);

    dlg.appendChild(box);
    dlg.addEventListener('click', (e) => { if (e.target === dlg) this.close(); }); // a tap on the backdrop
    document.body.appendChild(dlg);
    this.dlg = dlg; this.q = q;
  },
  close() { if (this.dlg && typeof this.dlg.close === 'function') this.dlg.close(); else if (this.dlg) this.dlg.removeAttribute('open'); },
  fillDialog() {
    const q = this.q, s = this.s, p = this.permission();
    q.lead.forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.min === s.lead)));
    q.sound.checked = s.sound;
    q.notify.checked = s.notify && p === 'granted';
    q.notifyNote.textContent = p === 'denied' ? t('alerts.notify.denied') : p === 'unsupported' ? t('alerts.notify.none') : '';
    q.notifyNote.hidden = !q.notifyNote.textContent;
    q.auto.checked = s.auto;
    q.autoNote.hidden = !(s.auto && this.native === true);
    q.push.checked = s.push;
    if (document.activeElement !== q.url) q.url.value = s.ntfy;
    const pp = todayNtfyParse(s.ntfy);
    q.urlNote.textContent = this.native !== true && pp.ok && pp.host === 'ntfy.sh' ? t('alerts.ntfysh.web') : '';
    q.urlNote.hidden = !q.urlNote.textContent;
    q.scope.textContent = '';
    q.scope.append(Icons.svg(this.native === true ? 'check' : 'bell'), todayEl('span', null, t(this.native === true ? 'alerts.scope.native' : 'alerts.scope.web')));
    const r = (Today.data && Today.data.rule) || TODAY_RULE;
    q.rule.textContent = t('today.rule', r.weather.good, r.weather.ok, r.iss.good, r.iss.ok);
  },
  showResult(r) {
    const q = this.q, box = q.res;
    box.textContent = '';
    q.resNote.textContent = '';
    if (!r) return;
    const word = (v) => (v === true || v === 'ok') ? 'ok' : v === false || v === 'off' ? 'off' : v === 'denied' ? 'denied' : v === 'none' ? 'none' : 'fail';
    const add = (key, v) => {
      const w = word(v), c = todayEl('span', 'chip' + (w === 'ok' ? ' ok' : w === 'fail' || w === 'denied' ? ' bad' : ''), t('alerts.r.' + key) + ': ' + t('alerts.r.' + w));
      box.appendChild(c);
    };
    add('toast', r.toast); add('sound', r.sound); add('notify', r.notify); add('push', r.push);
    if (typeof r.push === 'string' && r.push.startsWith('fail:')) q.resNote.textContent = r.push.slice(5);
  },
  async setPush(on) {
    const q = this.q;
    if (on) {
      const p = todayNtfyParse(q.url.value); // the field is what the person sees, so it is what counts
      if (!p.ok) { q.push.checked = false; q.urlNote.textContent = t('alerts.bad.' + p.why); q.urlNote.hidden = false; return; }
      this.s.ntfy = q.url.value.trim();
    }
    this.s.push = on; this.save();
    const err = await this.syncServer();
    if (err) { this.s.push = !on; this.save(); }
    this.fillDialog();
    if (err) { q.urlNote.textContent = err; q.urlNote.hidden = false; }
  },
  async setUrl(v) {
    const q = this.q;
    v = v.trim();
    if (v) {
      const p = todayNtfyParse(v);
      if (!p.ok) { q.urlNote.textContent = t('alerts.bad.' + p.why); q.urlNote.hidden = false; return; }
    } else this.s.push = false;
    this.s.ntfy = v; this.save();
    const err = await this.syncServer();
    this.fillDialog();
    if (err) { q.urlNote.textContent = err; q.urlNote.hidden = false; }
  },
};

window.Alerts = {
  version: 1,
  push: (title, body, opts) => AlertsCore.push(title, body, opts),
  schedule: (atMs, title, body, opts) => AlertsCore.schedule(atMs, title, body, opts),
  cancel: (idOrTag) => AlertsCore.cancel(idOrTag),
  list: () => AlertsCore.list(),
  config: () => AlertsCore.config(),
  open: () => AlertsCore.open(),
};

if (typeof Nav !== 'undefined' && Nav.addHomePart) Nav.addHomePart(() => Today.build());
SDR.onInit.push(() => { AlertsCore.init(); Today.init(); });
