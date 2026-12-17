// survey.js: More > Around me, the one-button survey of what can be received here, and the "What's around me?" button on Home.
// All measuring is in the Go backend (internal/survey, internal/server/survey.go: POST /api/around, GET /api/around, the SSE event "around");
// this file starts and stops it, shows the stepper and the result rows, and puts small labels ("14 heard") on the tools' tiles.
// Auto-survey (native desktop program only): a block above the rows switches the server's background survey on and off (GET/POST /api/around/auto)
// and a "Since you looked" list shows what changed between the saved surveys (GET /api/around/history); what counts as a change is worked out in
// internal/survey/history.go, this file only words it. "Seen" is kept in this browser (localStorage sdr.around.seen).
// Everything that comes from the server goes into the page with textContent only. Nothing here sends a position or calls an outside service.
// Docs: docs/AROUND_ME.md (what was verified and how), docs/LEARN_AROUND.md (the Learn rows). Pure logic: tests/web/survey.test.js.
'use strict';

addStrings({
  'more.around': 'Around me',
  'state.around': 'Around me scan',
  'around.h': 'Around me',
  'around.go': 'Scan around me',
  'around.stop': 'Stop',
  'around.eta': 'About {0} min. The radio is used the whole time.',
  'around.starting': 'Starting',
  'around.step': 'Step {0} of {1}',
  'around.measuring': 'Setting the gain',
  'around.left': '{0} s left',
  'around.left.min': 'up to {0} min left',
  'around.left.soon': 'under a minute left',
  'around.sofar': '{0} so far',
  'around.none': 'No scan yet. Press the button above.',
  'around.clear': 'Forget result',
  'around.open': 'Open',
  'around.open.of': 'Open {0}',
  'around.power': 'power only',
  'around.power.title': 'Only the signal strength was measured. Nothing was decoded or read.',
  'around.partial': 'partly looked at',
  'around.partial.title': 'The time ran out before every channel was looked at.',
  'around.meter': 'Strength {0} of 100',
  'around.v.busy': 'Busy',
  'around.v.some': 'Some',
  'around.v.quiet': 'Quiet',
  'around.v.unavailable': 'Not measured',
  'around.heard.one': '{0} thing heard',
  'around.heard.other': '{0} things heard',
  'around.heard.none': 'nothing heard',
  'around.sum.when': 'Scanned {0} ago',
  'around.sum.when.now': 'Scanned just now',
  'around.sum.stopped': 'Stopped early: {0} of {1} steps done',
  'around.err': 'The scan ended with an error: {0}',
  'around.ago.min': '{0} min',
  'around.ago.h': '{0} h',
  'around.ago.d': '{0} d',
  'around.home.title': 'What’s around me?',
  'around.home.none': 'Scan once, about 3 minutes: what can I receive here?',
  'around.home.running': 'Scanning: step {0} of {1}',
  'around.home.last': 'Scanned {0} ago, {1}',
  'around.home.last.now': 'Scanned just now, {0}',
  'around.home.stopped': ' (stopped early)',
  'around.badge.heard': '{0} heard',
  'around.badge.quiet': 'quiet',
  'around.u.station.one': 'station', 'around.u.station.other': 'stations',
  'around.u.ensemble.one': 'ensemble', 'around.u.ensemble.other': 'ensembles',
  'around.u.signal.one': 'signal', 'around.u.signal.other': 'signals',
  'around.u.aircraft.one': 'aircraft', 'around.u.aircraft.other': 'aircraft',
  'around.u.device.one': 'device', 'around.u.device.other': 'devices',
  'around.u.mux.one': 'mux', 'around.u.mux.other': 'muxes',
  'around.t.fm': 'FM radio',
  'around.t.dab': 'Digital radio (DAB)',
  'around.t.cells': 'Mobile cells',
  'around.t.adsb': 'Aircraft (ADS-B)',
  'around.t.iot433': '433 MHz devices',
  'around.t.iot868': '868 MHz devices',
  'around.t.airband': 'Airband voice',
  'around.t.tetra': 'TETRA radio',
  'around.t.sat137': 'Weather satellites',
  'around.t.iridium': 'Iridium satellites',
  'around.t.dvbt': 'Digital TV (DVB-T)',
  'around.help': 'One press runs short versions of the other tools one after the other, about three minutes in all: FM stations, digital radio, mobile cells, aircraft, devices on 433 and 868 MHz, and the signal strength of the airband, TETRA, satellites and digital TV. Each row says how much was heard and has a button that opens the tool for that signal. Stop ends the scan early and keeps the rows that are done. Nothing leaves your computer and no position is used.',
  'around.limits': 'Busy and Some say how much was heard in a short look. Quiet says nothing was heard in that look, not that nothing exists: a weak or rare signal can be missed, and satellites are only heard when they are overhead. Power only means the strength was measured and nothing was decoded or read (TETRA is never decoded). The bar is relative to the noise at this gain, not dBm. Mobile cells are looked for in GSM 900 and LTE band 20 only.',
  // ---- auto-survey
  'around.au.h': 'Auto-survey',
  'around.au.sub': 'Looks around by itself while nobody uses the radio.',
  'around.au.every': 'Scan every',
  'around.au.opt.off': 'Off', 'around.au.opt.15': '15 min', 'around.au.opt.30': '30 min', 'around.au.opt.60': '1 h', 'around.au.opt.180': '3 h',
  'around.au.type': 'Kind of scan',
  'around.au.mode.quick': 'Quick', 'around.au.mode.full': 'Full',
  'around.au.mode.quick.sub': 'Quick: FM, aircraft, mobile cells, 433 and 868 MHz. About 2 minutes.',
  'around.au.mode.full.sub': 'Full: all {0} looks. About {1} minutes.',
  'around.au.st.off': 'Off',
  'around.au.st.waiting': 'Waiting for the next scan',
  'around.au.st.retry': 'The last scan ended early. Waiting to try again',
  'around.au.st.running': 'Scanning now',
  'around.au.st.busy': 'Waiting: the radio is busy with another tool',
  'around.au.st.using': 'Waiting: you used the radio a moment ago',
  'around.au.st.pass': 'Waiting: a satellite pass is coming',
  'around.au.next': 'Next scan about {0} (in {1})',
  'around.au.next.due': 'Next scan: any moment now',
  'around.au.next.free': 'Starts when the radio is free',
  'around.au.next.wait': 'Tries again in about {0} min',
  'around.au.last': 'Last scan {0} ago',
  'around.au.last.now': 'Last scan just now',
  'around.au.in.soon': 'under a minute',
  'around.au.err.error': 'The last automatic scan failed: {0}. It will try again later.',
  'around.au.err.stopped': 'The last automatic scan was stopped early because the radio was needed. It will try again later.',
  'around.au.byauto': 'Started by the auto-survey.',
  'around.au.web': 'Auto-survey needs the desktop program: a page that runs on its own has no server that stays on.',
  'around.au.push': 'Tell me about unusual changes',
  'around.au.push.t': 'Around me: unusual change',
  'around.au.push.more': '{0} (+{1} more)',
  'around.au.help': 'It scans by itself only when you have not used the radio for 10 minutes, no satellite pass is about to start and the dongle is free. If a pass or you need the radio, it stops and tries again later. It decodes nothing beyond Around me (TETRA stays power only), keeps the last 200 scans on this computer and sends nothing out. The unusual-change message needs this page open; the phone push goes only through Alerts, and only if you switched it on there.',
  // ---- since you looked
  'around.since.h': 'Since you looked',
  'around.since.none': 'Nothing new since you looked.',
  'around.since.nohist': 'No history yet. Switch the auto-survey on, or scan once.',
  'around.seen': 'Mark as seen',
  'around.more': 'Show more',
  'around.cap': 'The newest {0} of {1} are shown.',
  'around.hclear': 'Forget history',
  'around.ch.unusual': 'unusual',
  'around.ch.ago': '{0} ago',
  'around.ch.now': 'just now',
  'around.ch.first.all.one': 'First survey: {0} kind of signal heard',
  'around.ch.first.all.other': 'First survey: {0} kinds of signal heard',
  'around.ch.first.step': 'First look at {0}: {1}',
  'around.ch.new': 'New: {0} {1}',
  'around.ch.gone': 'Gone: {0} {1}',
  'around.ch.count': '{0}: {1}, usually {2}',
  'around.s.fm': 'FM', 'around.s.dab': 'DAB', 'around.s.cells': 'Cells', 'around.s.adsb': 'ADS-B', 'around.s.iot433': '433 MHz', 'around.s.iot868': '868 MHz',
  'around.s.airband': 'Airband', 'around.s.tetra': 'TETRA', 'around.s.sat137': 'Weather sats', 'around.s.iridium': 'Iridium', 'around.s.dvbt': 'TV',
  'around.n.fm.one': 'FM station', 'around.n.fm.other': 'FM stations',
  'around.n.dab.one': 'DAB ensemble', 'around.n.dab.other': 'DAB ensembles',
  'around.n.iot433.one': '433 MHz device kind', 'around.n.iot433.other': '433 MHz device kinds',
  'around.n.iot868.one': '868 MHz device kind', 'around.n.iot868.other': '868 MHz device kinds',
  'around.n.dvbt.one': 'TV channel', 'around.n.dvbt.other': 'TV channels',
  'around.home.running.auto': 'Auto-survey: step {0} of {1}',
  'around.home.changes.one': '1 change since you looked',
  'around.home.changes.other': '{0} changes since you looked',
});

(window.SDR_LEARN_QUEUE = window.SDR_LEARN_QUEUE || []).push({
  cards: { 'around.h': 'around' },
  topics: {
    around: {
      what: "Around me is a survey, not a tool of its own. One press runs short versions of the other tools on your dongle, one after the other: FM stations, digital radio, mobile cells, aircraft, devices on 433 and 868 MHz, and a look at the strength of the airband, TETRA, weather satellites, Iridium and digital TV. In about three minutes it tells you what can be received where you sit and which tool is worth opening.",
      mod: "No modulation of its own. It tunes to 87.5 to 108 MHz (FM), DAB band III, GSM 900 and LTE band 20, 1090 MHz, 433.92 MHz and 868 MHz, and for signal strength only to 118 to 137 MHz (airband), 380 to 400 MHz (TETRA), the 137 MHz weather satellites, the Iridium band and UHF TV. Airband, TETRA, satellites and TV are measured as power only: nothing is listened to, decoded or read.",
      tips: "Put the antenna where you will really use it, near a window and away from the computer and chargers, and keep the dongle free: the survey will not start while another tool runs, so press Stop there first. Run it again at another time of day, because aircraft, sensors and satellites come and go. Quiet means nothing was heard in that short look, not that nothing exists. Press Open on a row to go deeper with that tool.",
      expect: "Not run on a real dongle yet: it was tested with simulated signals only, and what it shows depends on your antenna and your place. By this project's own documents, FM with RDS, ADS-B and UHF TV channels were heard on air indoors (Arad, 2026-12-16); DAB, LTE, 433 and 868 MHz sensors, TETRA and Iridium were not heard on air so far.",
    },
  },
});

const Around = {
  VERDICTS: ['busy', 'some', 'quiet', 'unavailable'],
  RANK: { busy: 0, some: 1, quiet: 2, unavailable: 3 },
  STALE_MS: 6 * 3600 * 1000, // after this the badges on the tiles are taken off: the air has changed
  DEFAULT_TOTAL_S: 196,
  run: null,      // the last snapshot: what GET /api/around and the "around" event carry (see clean())
  plan: [],       // [{id, tool, title, unit, budget_s, power_only}] from GET /api/around
  total: 0,       // total_budget_s of that plan
  live: null,     // {id, count}: the count of the step in progress
  busy: false,    // a start or stop request is in flight
  tickTimer: 0, slowTimer: 0,
  stepKey: '', seenAt: 0, // which step is showing, and when this page first saw it (a fallback clock, see elapsedMs)
  icoFor: '',
  badged: [],     // the tools this file put a badge on
  homeEl: null,   // the parts of the Home button, replaced each time Home is rebuilt
  q: null,        // the elements of the card
  done: null,     // the latest completed scan (the labels on the tiles come from it, also while an automatic scan runs)

  // auto-survey and history
  INTERVALS: [15, 30, 60, 180],            // minutes; the server accepts only these
  STATES: ['off', 'waiting', 'running', 'blocked'],
  REASONS: ['busy', 'using', 'pass', 'retry'],
  KINDS: ['first', 'new', 'gone', 'more', 'less'],
  SHOW_FIRST: 5, SHOW_MAX: 20,             // rows of "Since you looked": at first, and after "Show more"
  PUSH_AGE_MS: 5 * 60000,                  // an unusual change is passed to Alerts only when its survey ended less than this long ago
  SEEN_KEY: 'around.seen', PUSHED_KEY: 'around.pushed', NOTIFY_KEY: 'around.notify', // Store keys: localStorage sdr.around.*
  au: null,       // GET /api/around/auto, made safe (see cleanAuto); null until the server has answered
  srv: null,      // {now, at}: the server's clock at the last answer and this page's clock then (see serverNow)
  hist: null,     // GET /api/around/history, made safe (see cleanHistory), with the changes after the "seen" mark
  seen: 0,        // the server time (ms) of the newest survey the person has looked at
  expanded: false, auBusy: false, auIcoFor: '', segBtns: [], modeBtns: [],

  // ------------------------------------------------------------------ pure logic (tested in tests/web/survey.test.js)

  str(x, n) { return typeof x === 'string' ? x.slice(0, n) : ''; },
  num(x, lo, hi, d) { const v = typeof x === 'number' && Number.isFinite(x) ? x : d; return Math.min(hi, Math.max(lo, v)); },

  // one result as the server sends it, made safe: strings cut, numbers in range, an unknown verdict becomes "unavailable"
  cleanResult(r) {
    if (!r || typeof r !== 'object') return null;
    return {
      id: this.str(r.id, 24), tool: this.str(r.tool, 24), title: this.str(r.title, 40), unit: this.str(r.unit, 16), detail: this.str(r.detail, 240),
      count: Math.round(this.num(r.count, 0, 1e9, 0)), strength: this.num(r.strength, 0, 1, 0),
      verdict: this.VERDICTS.includes(r.verdict) ? r.verdict : 'unavailable', power_only: r.power_only === true, partial: r.partial === true,
    };
  },
  heard(results) { return results.filter((r) => r.verdict === 'busy' || r.verdict === 'some').length; },
  // a snapshot (GET /api/around "run", or an "around" event) made safe; null when there is none
  clean(m) {
    if (!m || typeof m !== 'object') return null;
    const results = (Array.isArray(m.results) ? m.results : []).slice(0, 64).map((r) => this.cleanResult(r)).filter(Boolean);
    return {
      at_ms: this.num(m.at_ms, 0, 1e15, 0), end_ms: this.num(m.end_ms, 0, 1e15, 0), running: m.running === true,
      step: Math.round(this.num(m.step, 0, 64, 0)), steps: Math.round(this.num(m.steps, 0, 64, 0)), current: this.str(m.current, 24),
      step_budget_s: this.num(m.step_budget_s, 0, 3600, 0), step_started_ms: this.num(m.step_started_ms, 0, 1e15, 0),
      done_budget_s: this.num(m.done_budget_s, 0, 36000, 0), total_budget_s: this.num(m.total_budget_s, 0, 36000, 0),
      results, heard: this.heard(results), stopped: m.stopped === true, error: this.str(m.error, 200),
      source: m.source === 'auto' ? 'auto' : '', // who started it: the auto-survey, or a person
    };
  },
  // busy first, then some, quiet and not measured; the stronger one first within a verdict, then the order of the plan
  sort(results) {
    return results.map((r, i) => ({ r, i })).sort((a, b) => this.RANK[a.r.verdict] - this.RANK[b.r.verdict] || b.r.strength - a.r.strength || a.i - b.i).map((x) => x.r);
  },
  has(key) { return Object.prototype.hasOwnProperty.call(T, key); },
  unitText(n, unit) {
    const k = 'around.u.' + unit + (n === 1 ? '.one' : '.other');
    return this.has(k) ? t(k) : unit;
  },
  countText(n, unit) { return n + ' ' + this.unitText(n, unit); },
  titleOf(r) {
    if (r.title && this.has(r.title)) return t(r.title);
    return this.has('around.t.' + r.id) ? t('around.t.' + r.id) : (r.id || '?');
  },
  heardText(n) { return n <= 0 ? t('around.heard.none') : t(n === 1 ? 'around.heard.one' : 'around.heard.other', n); },
  // "5 min", "2 h", "3 d"; '' for less than a minute
  ago(ms, now) {
    const min = Math.floor(Math.max(0, now - ms) / 60000);
    if (min < 1) return '';
    if (min < 60) return t('around.ago.min', min);
    const h = Math.floor(min / 60);
    return h < 48 ? t('around.ago.h', h) : t('around.ago.d', Math.floor(h / 24));
  },
  // the line under "What's around me?" on Home
  homeLine(run, now) {
    if (!run) return t('around.home.none');
    if (run.running) return t(run.source === 'auto' ? 'around.home.running.auto' : 'around.home.running', Math.max(1, run.step), run.steps);
    const a = this.ago(run.end_ms || run.at_ms, now);
    const h = this.heardText(run.heard) + (run.stopped ? t('around.home.stopped') : '');
    return a ? t('around.home.last', a, h) : t('around.home.last.now', h);
  },
  // the labels for the tiles: {tool: {text, kind}}; text is at most 10 characters; tools with nothing heard and nothing measured get none
  badges(results) {
    const by = {};
    for (const r of results) {
      if (!r.tool) continue;
      const b = by[r.tool] || (by[r.tool] = { heard: 0, n: 0, quiet: 0 });
      if (r.verdict === 'busy' || r.verdict === 'some') { b.heard += r.count; b.n++; } else if (r.verdict === 'quiet') b.quiet++;
    }
    const out = {};
    for (const tool of Object.keys(by)) {
      const b = by[tool];
      if (b.n) out[tool] = { text: t('around.badge.heard', b.heard > 999 ? '999+' : String(b.heard)).slice(0, 10), kind: 'ok' };
      else if (b.quiet) out[tool] = { text: t('around.badge.quiet').slice(0, 10), kind: 'quiet' };
    }
    return out;
  },
  // how long the step in progress has been listening, in ms; -1 while its gain is still being measured. The server's clock is used when it
  // agrees with this page's clock (same machine); when it does not (another device), the time this page first saw the step is used.
  elapsedMs(run, now, seenAt) {
    if (!run || !run.running || !run.step_started_ms) return -1;
    const e = now - run.step_started_ms, lim = run.step_budget_s * 1000;
    return e >= -2000 && e <= lim + 30000 ? Math.max(0, e) : Math.max(0, now - seenAt);
  },
  stepFrac(run, now, seenAt) {
    const e = this.elapsedMs(run, now, seenAt);
    return e < 0 || !run.step_budget_s ? 0 : Math.min(1, e / (run.step_budget_s * 1000));
  },
  doneS(run, now, seenAt) { return run.done_budget_s + this.stepFrac(run, now, seenAt) * run.step_budget_s; },
  totalFrac(run, now, seenAt) {
    if (!run || !run.total_budget_s) return 0;
    return Math.min(1, Math.max(0, this.doneS(run, now, seenAt) / run.total_budget_s));
  },
  leftText(run, now, seenAt) {
    const left = Math.max(0, run.total_budget_s - this.doneS(run, now, seenAt));
    return left < 60 ? t('around.left.soon') : t('around.left.min', Math.ceil(left / 60));
  },
  etaMin() { return Math.max(1, Math.round((this.total || this.DEFAULT_TOTAL_S) / 60)); },
  running() { return !!((this.run && this.run.running) || (typeof S !== 'undefined' && S.status && S.status.state === 'around')); },
  planStep(id) { return this.plan.find((p) => p.id === id) || null; },
  toolOf(id) {
    const p = this.planStep(id);
    if (p) return p.tool;
    const r = this.run && this.run.results.find((x) => x.id === id);
    return r ? r.tool : '';
  },
  // a scan that counts for the labels on the tiles: finished or stopped by a person, but not an automatic one that was cut short
  completed(run) { return !!run && !run.running && run.results.length > 0 && !(run.source === 'auto' && (run.stopped || !!run.error)); },

  // ------------------------------------------------------------------ auto-survey and history (pure, tested too)

  // GET /api/around/auto made safe
  cleanAuto(m) {
    if (!m || typeof m !== 'object') return null;
    const c = m.config && typeof m.config === 'object' ? m.config : {};
    return {
      native: m.native === true,
      config: { enabled: c.enabled === true, interval_min: this.INTERVALS.includes(c.interval_min) ? c.interval_min : 60, quick: c.quick !== false },
      state: this.STATES.includes(m.state) ? m.state : 'off', reason: this.REASONS.includes(m.reason) ? m.reason : '',
      next_at: this.num(m.next_at, 0, 1e15, 0), last_at: this.num(m.last_at, 0, 1e15, 0), now: this.num(m.now, 0, 1e15, 0),
      last: ['complete', 'stopped', 'error'].includes(m.last) ? m.last : '', error: this.str(m.error, 200),
      fails: Math.round(this.num(m.fails, 0, 1e6, 0)), wait_s: Math.round(this.num(m.wait_s, 0, 86400, 0)), runs: Math.round(this.num(m.runs, 0, 1e6, 0)),
    };
  },
  // one change of GET /api/around/history; null when it is not one this page can word
  cleanChange(c) {
    if (!c || typeof c !== 'object' || !this.KINDS.includes(c.kind)) return null;
    const at = this.num(c.at_ms, 0, 1e15, 0);
    if (!at) return null;
    return {
      at_ms: at, step: this.str(c.step, 24), tool: this.str(c.tool, 24), unit: this.str(c.unit, 16), kind: c.kind,
      count: Math.round(this.num(c.count, 0, 1e9, 0)), usual: this.num(c.usual, 0, 1e9, 0), unusual: c.unusual === true,
      items: (Array.isArray(c.items) ? c.items : []).slice(0, 20).map((x) => this.str(x, 24)).filter(Boolean).slice(0, 5),
    };
  },
  // the whole answer: the changes, how many surveys are kept, and what the page needs of the snapshots (the newest time, whether one was automatic)
  cleanHistory(m) {
    if (!m || typeof m !== 'object') return null;
    let newest = 0, end = 0, auto = false;
    for (const s of (Array.isArray(m.snapshots) ? m.snapshots : []).slice(0, 50)) {
      if (!s || typeof s !== 'object') continue;
      const at = this.num(s.at_ms, 0, 1e15, 0);
      if (at > newest) { newest = at; end = this.num(s.end_ms, 0, 1e15, 0) || at; }
      if (s.source === 'auto') auto = true;
    }
    return {
      native: m.native === true, now: this.num(m.now, 0, 1e15, 0), total: Math.round(this.num(m.total, 0, 1e6, 0)),
      changes: (Array.isArray(m.changes) ? m.changes : []).slice(0, 400).map((c) => this.cleanChange(c)).filter(Boolean),
      newest, newestEnd: end, hasAuto: auto, loaded: true,
    };
  },
  emptyHist() { return { native: true, now: 0, total: 0, changes: [], newest: 0, newestEnd: 0, hasAuto: false, loaded: false }; },
  // the server's clock now, from its clock at the last answer (the clocks of two devices can differ; ages of server times use this one)
  serverNow(srv, now) { return srv && srv.now ? srv.now + Math.max(0, now - srv.at) : now; },
  shortName(id) {
    if (this.has('around.s.' + id)) return t('around.s.' + id);
    return this.has('around.t.' + id) ? t('around.t.' + id) : (id || '?');
  },
  nounText(id, n) {
    const k = 'around.n.' + id + (n === 1 ? '.one' : '.other');
    return this.has(k) ? t(k) : this.shortName(id);
  },
  numText(x) { return Number.isInteger(x) ? String(x) : x.toFixed(1); },
  // "12 min", "2 h" for a time ahead; "under a minute" when it is close
  spanText(ms) {
    if (ms < 60000) return t('around.au.in.soon');
    const min = Math.ceil(ms / 60000);
    return min < 60 ? t('around.ago.min', min) : t('around.ago.h', Math.round(min / 60));
  },
  clockText(ms) {
    try { return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; }
  },
  // the words of one change: "New: DAB ensemble 12B", "ADS-B: 11 aircraft, usually 3"
  changeText(ch) {
    const nm = this.shortName(ch.step), list = ch.items.join(', ');
    switch (ch.kind) {
      case 'first':
        return ch.step ? t('around.ch.first.step', nm, this.countText(ch.count, ch.unit).trim()) : t(ch.count === 1 ? 'around.ch.first.all.one' : 'around.ch.first.all.other', ch.count);
      case 'new': return t('around.ch.new', this.nounText(ch.step, ch.items.length), list).trim();
      case 'gone': return t('around.ch.gone', this.nounText(ch.step, ch.items.length), list).trim();
      default: return t('around.ch.count', nm, this.countText(ch.count, ch.unit).trim(), this.numText(ch.usual));
    }
  },
  // the tool a change opens and takes its icon from
  changeTool(ch) { return ch.tool || this.toolOf(ch.step) || ''; },
  agoText(ms, sNow) { const a = this.ago(ms, sNow); return a ? t('around.ch.ago', a) : t('around.ch.now'); },
  // the rows that show: the newest 5, or up to 20 after "Show more"
  shown(list, expanded) { return list.slice(0, expanded ? this.SHOW_MAX : this.SHOW_FIRST); },
  // icon, state and words of the status line
  autoStatus(au) {
    if (!au.config.enabled || au.state === 'off') return { s: 'off', ico: 'more/around', key: 'around.au.st.off' };
    if (au.state === 'running') return { s: 'running', ico: 'play', key: 'around.au.st.running' };
    if (au.state === 'blocked') {
      const why = au.reason === 'pass' || au.reason === 'using' ? au.reason : 'busy';
      return { s: 'blocked', ico: why === 'pass' ? 'sat/passes' : 'listen', key: 'around.au.st.' + why };
    }
    return { s: 'waiting', ico: 'refresh', key: au.reason === 'retry' ? 'around.au.st.retry' : 'around.au.st.waiting' };
  },
  // the small lines under the status: when it last ran and when it runs next (sNow: the server's clock now, now: this page's clock)
  autoLines(au, sNow, now) {
    const out = [];
    if (au.last_at) out.push(this.ago(au.last_at, sNow) ? t('around.au.last', this.ago(au.last_at, sNow)) : t('around.au.last.now'));
    if (au.config.enabled && au.state !== 'running' && au.state !== 'off') {
      if (au.state === 'blocked') {
        const left = au.wait_s - Math.max(0, sNow - au.now) / 1000;
        out.push(au.reason === 'using' && left > 0 ? t('around.au.next.wait', Math.max(1, Math.ceil(left / 60))) : t('around.au.next.free'));
      } else if (au.next_at > sNow) out.push(t('around.au.next', this.clockText(now + (au.next_at - sNow)), this.spanText(au.next_at - sNow)));
      else out.push(t('around.au.next.due'));
    }
    return out;
  },
  // what to say when the last automatic scan did not finish ('' for none)
  autoProblem(au) {
    if (!au.config.enabled || au.state === 'running') return '';
    if (au.last === 'error') return t('around.au.err.error', au.error || '?');
    return au.last === 'stopped' ? t('around.au.err.stopped') : '';
  },
  // the unusual changes of one survey, and the words for Alerts
  unusualAt(changes, atMs) { return changes.filter((c) => c.unusual && c.at_ms === atMs); },
  pushText(list) {
    const first = this.changeText(list[0]);
    return { title: t('around.au.push.t'), body: (list.length > 1 ? t('around.au.push.more', first, list.length - 1) : first).slice(0, 160) };
  },
  homeChanges() {
    const n = this.au && this.au.native && this.hist && this.hist.hasAuto ? this.hist.changes.length : 0;
    return n > 0 ? t(n === 1 ? 'around.home.changes.one' : 'around.home.changes.other', n) : '';
  },

  // ------------------------------------------------------------------ page

  mk(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  },
  groupOf(tool) {
    if (typeof Nav === 'undefined' || !tool) return 'other';
    const g = Nav.groupOf(tool);
    return g ? Nav.groupName(g.key) : 'other';
  },

  // one result row: tool icon, name (and what the number is), big number with its unit, strength bar, verdict chip, Open button
  row(r) {
    const li = this.mk('li', 'ar-row');
    li.dataset.v = r.verdict; li.dataset.g = this.groupOf(r.tool);
    const ico = this.mk('span', 'chip-ico'); ico.appendChild(Icons.svg(r.tool));
    const main = this.mk('div', 'ar-main');
    const name = this.mk('div', 'ar-name');
    name.appendChild(this.mk('span', 'ar-name-t', this.titleOf(r)));
    if (r.power_only) { const g = this.mk('span', 'ar-tag', t('around.power')); g.title = t('around.power.title'); name.appendChild(g); }
    if (r.partial) { const g = this.mk('span', 'ar-tag', t('around.partial')); g.title = t('around.partial.title'); name.appendChild(g); }
    main.appendChild(name);
    if (r.detail) { const d = this.mk('div', 'ar-detail', r.detail); d.title = r.detail; main.appendChild(d); }
    const num = this.mk('div', 'ar-num');
    const none = r.verdict === 'unavailable';
    num.append(this.mk('b', 'ar-n', none ? '–' : String(r.count)), this.mk('span', 'ar-u', none ? '' : this.unitText(r.count, r.unit)));
    const meter = this.mk('div', 'ar-meter');
    const pct = Math.round(r.strength * 100);
    meter.setAttribute('role', 'img'); meter.setAttribute('aria-label', t('around.meter', pct));
    const fill = this.mk('i'); fill.style.width = pct + '%';
    meter.appendChild(fill);
    const chip = this.mk('span', 'ar-v', t('around.v.' + r.verdict));
    li.append(ico, main, num, meter, chip);
    const ob = this.openButton(r.tool);
    if (ob) li.appendChild(ob);
    return li;
  },
  // the Open button of a tool; null when this page has no such tool
  openButton(tool) {
    const it = typeof Nav !== 'undefined' && tool ? Nav.parse(tool) : null;
    if (!it || !Nav.exists(it)) return null;
    const b = this.mk('button', 'small ar-open', t('around.open'));
    b.type = 'button';
    b.setAttribute('aria-label', t('around.open.of', Nav.label(it)));
    b.title = t('around.open.of', Nav.label(it));
    b.addEventListener('click', () => Nav.open(it.tab, it.sub));
    return b;
  },

  renderButtons() {
    const q = this.q;
    if (!q) return;
    const run = this.running();
    q.go.textContent = t(run ? 'around.stop' : 'around.go');
    q.go.classList.toggle('recording', run);
    q.go.classList.toggle('primary', !run);
    q.go.disabled = this.busy;
    q.eta.textContent = run ? (this.run && this.run.running && this.run.source === 'auto' ? t('around.au.byauto') : '') : t('around.eta', this.etaMin());
    q.clear.hidden = run || !(this.run && this.run.results.length);
    q.clear.disabled = this.busy;
  },

  renderStepper() {
    const q = this.q, run = this.run, on = !!(run && run.running);
    if (!q) return;
    q.stepper.hidden = !on;
    if (!on) { this.icoFor = ''; return; }
    const now = Date.now(), id = run.current;
    if (id !== this.icoFor) {
      this.icoFor = id;
      const tool = this.toolOf(id);
      q.stIco.replaceChildren(Icons.svg(tool || 'more/around'));
      q.stepper.dataset.g = q.stIco.dataset.g = this.groupOf(tool); // the group colour of the tool being looked at: icon and bar
    }
    const p = this.planStep(id);
    q.stName.textContent = id ? this.titleOf({ id, title: p ? p.title : '' }) : t('around.starting');
    q.stN.textContent = run.step ? t('around.step', run.step, run.steps) : '';
    const e = this.elapsedMs(run, now, this.seenAt);
    q.stSub.textContent = !id ? '' : e < 0 ? t('around.measuring') : t('around.left', Math.max(0, Math.ceil(run.step_budget_s - e / 1000)));
    q.barStep.style.width = Math.round(this.stepFrac(run, now, this.seenAt) * 100) + '%';
    q.barStep.parentNode.classList.toggle('ar-indet', !!id && e < 0);
    const all = Math.round(this.totalFrac(run, now, this.seenAt) * 100);
    q.barAll.style.width = all + '%';
    q.barAll.parentNode.setAttribute('aria-valuenow', String(all));
    q.stLive.textContent = this.live && this.live.id === id && p ? t('around.sofar', this.countText(this.live.count, p.unit)) : '';
    q.stLeft.textContent = run.total_budget_s ? this.leftText(run, now, this.seenAt) : '';
  },

  renderSummary() {
    const q = this.q, run = this.run;
    if (!q) return;
    const show = !!(run && !run.running && run.results.length);
    q.sum.hidden = !show;
    if (!show) { q.sum.replaceChildren(); return; }
    const a = this.ago(run.end_ms || run.at_ms, Date.now());
    const big = this.mk('span', 'ar-sum-big', this.heardText(run.heard));
    big.dataset.v = run.heard ? 'busy' : 'quiet';
    const kids = [big, this.mk('span', 'ar-sum-when', a ? t('around.sum.when', a) : t('around.sum.when.now'))];
    if (run.stopped) kids.push(this.mk('span', 'ar-sum-stop', t('around.sum.stopped', run.results.length, run.steps)));
    q.sum.replaceChildren(...kids);
  },

  renderList() {
    const q = this.q, run = this.run;
    if (!q) return;
    const rows = run ? (run.running ? run.results : this.sort(run.results)) : []; // while it runs, rows stay where they arrive
    q.list.replaceChildren(...rows.map((r) => this.row(r)));
    q.empty.hidden = rows.length > 0 || !!(run && run.running);
    q.err.hidden = !(run && run.error);
    q.err.textContent = run && run.error ? t('around.err', run.error) : '';
  },

  render() {
    this.renderButtons();
    this.renderStepper();
    this.renderSummary();
    this.renderList();
    this.renderSince(); // "Forget history" is hidden while a scan runs
    this.paintHome();
  },

  // ---- the auto-survey block: Off | 15 min | 30 min | 1 h | 3 h, quick or full, one status line with one icon
  buildAuto() {
    const q = this.q;
    q.auSeg.setAttribute('aria-label', t('around.au.every'));
    q.auMode.setAttribute('aria-label', t('around.au.type'));
    const btn = (label, onClick, data) => {
      const b = this.mk('button', null, label);
      b.type = 'button'; b.setAttribute('aria-pressed', 'false');
      Object.assign(b.dataset, data);
      b.addEventListener('click', onClick);
      return b;
    };
    this.segBtns = [0, ...this.INTERVALS].map((min) => btn(t('around.au.opt.' + (min ? String(min) : 'off')),
      () => this.setCfg(min ? { enabled: true, interval_min: min } : { enabled: false }), { min: String(min) }));
    this.modeBtns = ['quick', 'full'].map((mode) => btn(t('around.au.mode.' + mode), () => this.setCfg({ quick: mode === 'quick' }), { mode }));
    q.auSeg.replaceChildren(...this.segBtns);
    q.auMode.replaceChildren(...this.modeBtns);
  },
  renderAuto() {
    const q = this.q, au = this.au;
    if (!q) return;
    q.au.hidden = !au;
    if (!au) return;
    q.auWeb.hidden = au.native;   // the browser edition has no server that stays on: one line says so, nothing else shows
    q.auBody.hidden = !au.native;
    if (!au.native) return;
    const cfg = au.config;
    for (const b of this.segBtns) { b.setAttribute('aria-pressed', String(cfg.enabled ? +b.dataset.min === cfg.interval_min : b.dataset.min === '0')); b.disabled = this.auBusy; }
    for (const b of this.modeBtns) { b.setAttribute('aria-pressed', String((b.dataset.mode === 'quick') === cfg.quick)); b.disabled = this.auBusy; }
    q.auModeSub.textContent = cfg.quick ? t('around.au.mode.quick.sub') : t('around.au.mode.full.sub', this.plan.length || 11, this.etaMin());
    const st = this.autoStatus(au);
    q.auSt.dataset.s = st.s;
    if (st.ico !== this.auIcoFor) { this.auIcoFor = st.ico; q.auIco.replaceChildren(Icons.svg(st.ico)); }
    q.auStx.textContent = t(st.key);
    const now = Date.now();
    q.auNext.textContent = this.autoLines(au, this.serverNow(this.srv, now), now).join(' · ');
    const bad = this.autoProblem(au);
    q.auErr.hidden = !bad; q.auErr.textContent = bad;
    q.auErr.classList.toggle('warn', au.last === 'error');
    const alerts = typeof window !== 'undefined' && !!window.Alerts && typeof window.Alerts.push === 'function';
    q.auPushRow.hidden = !alerts;
    q.auPush.checked = this.notifyOn();
  },

  // ---- "Since you looked": what changed between the saved surveys
  changeRow(ch) {
    const li = this.mk('li', 'ar-ch-row');
    const tool = this.changeTool(ch);
    li.dataset.k = ch.kind; li.dataset.g = this.groupOf(tool);
    const ico = this.mk('span', 'chip-ico'); ico.appendChild(Icons.svg(tool || 'more/around'));
    const main = this.mk('div', 'ar-ch-main');
    main.appendChild(this.mk('div', 'ar-ch-t', this.changeText(ch)));
    const meta = this.mk('div', 'ar-ch-m');
    meta.appendChild(this.mk('span', 'ar-ch-when', this.agoText(ch.at_ms, this.serverNow(this.srv, Date.now()))));
    if (ch.unusual) meta.appendChild(this.mk('span', 'ar-tag', t('around.ch.unusual')));
    main.appendChild(meta);
    li.append(ico, main);
    const ob = this.openButton(tool);
    if (ob) li.appendChild(ob);
    return li;
  },
  renderSince() {
    const q = this.q;
    if (!q) return;
    const native = !!(this.au && this.au.native), h = this.hist || this.emptyHist();
    q.since.hidden = !native;
    if (!native) return;
    const list = h.changes, rows = this.shown(list, this.expanded);
    q.ch.replaceChildren(...rows.map((c) => this.changeRow(c)));
    q.chEmpty.hidden = list.length > 0 || !h.loaded;
    q.chEmpty.textContent = h.total ? t('around.since.none') : t('around.since.nohist');
    q.seen.hidden = list.length === 0;
    q.chMore.hidden = this.expanded || list.length <= this.SHOW_FIRST;
    q.chCap.hidden = !(this.expanded && list.length > this.SHOW_MAX);
    q.chCap.textContent = q.chCap.hidden ? '' : t('around.cap', this.SHOW_MAX, list.length);
    q.hclear.hidden = !h.total || this.running();
    q.hclear.disabled = this.busy;
  },

  // the big button on Home: opens the tool; shows the age of the last scan and what it found, or the progress of one that runs now
  homePart() {
    const wrap = this.mk('div', 'ar-homewrap');
    const b = this.mk('button', 'ar-home');
    b.type = 'button'; b.dataset.g = 'now';
    const ico = this.mk('span', 'chip-ico big'); ico.appendChild(Icons.svg('more/around'));
    const txt = this.mk('span', 'ar-home-t');
    const sub = this.mk('span', 'ar-home-s');
    const bar = this.mk('span', 'ar-home-bar'); const fill = this.mk('i'); bar.appendChild(fill);
    const chg = this.mk('span', 'ar-home-c');
    txt.append(this.mk('b', 'ar-home-h', t('around.home.title')), sub, chg, bar);
    b.append(ico, txt);
    b.addEventListener('click', () => Nav.open('more', 'around'));
    wrap.appendChild(b);
    this.homeEl = { wrap, btn: b, sub, chg, bar, fill };
    this.paintHome();
    return wrap;
  },
  paintHome() {
    const h = this.homeEl;
    if (!h) return;
    const run = this.run, now = Date.now(), on = !!(run && run.running);
    h.sub.textContent = this.homeLine(run, now);
    const c = on ? '' : this.homeChanges(); // "3 changes since you looked", once the auto-survey has run
    h.chg.textContent = c; h.chg.hidden = !c;
    h.bar.hidden = !on;
    h.btn.classList.toggle('ar-on', on);
    if (on) h.fill.style.width = Math.round(this.totalFrac(run, now, this.seenAt) * 100) + '%';
  },

  clearBadges() {
    if (typeof Nav === 'undefined') return;
    for (const tool of this.badged) Nav.setBadge(tool, null);
    this.badged = [];
  },
  // "14 heard" or "quiet" on the tiles of the tools the latest completed scan looked at; not one older than 6 hours. A scan that a person starts takes
  // the labels off while it runs; one the auto-survey starts does not (the labels still come from the last completed scan).
  applyBadges() {
    this.clearBadges();
    const run = this.done;
    if (typeof Nav === 'undefined' || !run) return;
    if (Date.now() - (run.end_ms || run.at_ms) > this.STALE_MS) return;
    const b = this.badges(run.results);
    for (const tool of Object.keys(b)) { Nav.setBadge(tool, b[tool].text, b[tool].kind); this.badged.push(tool); }
  },

  setRun(run) {
    const was = !!(this.run && this.run.running);
    this.run = run;
    if (this.completed(run)) this.done = run; else if (!run) this.done = null;
    if (run && run.running) {
      if (!was) { if (run.source !== 'auto') this.clearBadges(); this.live = null; }
      const key = run.step + ':' + run.current + ':' + run.step_started_ms;
      if (key !== this.stepKey) { this.stepKey = key; this.seenAt = Date.now(); }
      if (!this.tickTimer) this.tickTimer = setInterval(() => this.tick(), 250);
    } else {
      if (this.tickTimer) { clearInterval(this.tickTimer); this.tickTimer = 0; }
      this.live = null; this.stepKey = '';
      this.applyBadges();
    }
    this.render();
  },
  tick() { this.renderStepper(); this.paintHome(); },
  slowTick() { this.renderSummary(); this.renderAuto(); this.renderSince(); this.paintHome(); if (this.badged.length) this.applyBadges(); },

  onEvent(m) {
    if (!m || typeof m !== 'object') return;
    if (m.live && typeof m.live === 'object') { // a count while a step listens: only the live line changes
      const live = { id: this.str(m.live.id, 24), count: Math.round(this.num(m.live.count, 0, 1e9, 0)) };
      if (this.run && this.run.current && live.id !== this.run.current) return; // a late count of the step before
      this.live = live;
      this.renderStepper();
      return;
    }
    this.setRun(this.clean(m));
  },

  async restore() {
    try {
      const r = await api('around');
      this.plan = Array.isArray(r.plan) ? r.plan.map((p) => ({ id: this.str(p.id, 24), tool: this.str(p.tool, 24), title: this.str(p.title, 40), unit: this.str(p.unit, 16) })) : [];
      this.total = this.num(r.total_budget_s, 0, 36000, 0);
      this.setRun(this.clean(r.run));
    } catch (_) { /* no server yet: nothing to restore */ }
  },

  async start() {
    if (this.busy) return;
    this.busy = true; this.renderButtons();
    try {
      if (this.running()) await api('stop', 'POST');
      else { showBanner(''); await api('around', 'POST', {}); }
      await this.restore();
    } catch (e) { showBanner(e.message); } finally { this.busy = false; this.renderButtons(); }
  },
  async forget() {
    if (this.busy) return;
    this.busy = true; this.renderButtons();
    try { await api('around/clear', 'POST', {}); showBanner(''); this.setRun(null); } catch (e) { showBanner(e.message); } finally { this.busy = false; this.renderButtons(); }
  },

  // ---- the auto-survey and its history: ask the server, keep what it says, word it
  setAuto(au) {
    this.au = au;
    if (au && au.now) this.srv = { now: au.now, at: Date.now() };
    this.renderAuto(); this.renderSince(); this.paintHome();
  },
  async restoreAuto() {
    try {
      const au = this.cleanAuto(await api('around/auto'));
      this.setAuto(au);
      if (au && au.native) await this.loadHistory();
    } catch (_) { /* no server yet, or one that does not know the auto-survey: the block stays hidden */ }
  },
  // the changes after the "seen" mark; the 20 newest snapshots are enough for what the page needs of them
  async loadHistory(again) {
    try {
      const h = this.cleanHistory(await api('around/history?since=' + Math.ceil(this.seen / 1000) + '&limit=20'));
      if (!h) return null;
      if (h.now) this.srv = { now: h.now, at: Date.now() };
      if (this.seen && h.now && this.seen > h.now + 3600000 && !again) { // a mark from the future: the server's clock was set back; start again
        this.seen = 0; Store.set(this.SEEN_KEY, '0');
        return this.loadHistory(true);
      }
      h.changes = h.changes.filter((c) => c.at_ms > this.seen);
      this.hist = h;
      this.renderSince(); this.renderAuto(); this.paintHome();
      return h;
    } catch (_) { return null; }
  },
  async setCfg(patch) {
    if (this.auBusy) return;
    this.auBusy = true; this.renderAuto();
    try { showBanner(''); this.setAuto(this.cleanAuto(await api('around/auto', 'POST', patch))); } catch (e) { showBanner(e.message); } finally { this.auBusy = false; this.renderAuto(); }
  },
  notifyOn() { return Store.get(this.NOTIFY_KEY) === '1'; },
  markSeen() {
    const h = this.hist;
    if (!h || !h.newest) return;
    this.seen = Math.max(this.seen, h.newest);
    Store.set(this.SEEN_KEY, String(this.seen));
    h.changes = []; h.hasAuto = false; this.expanded = false;
    this.renderSince(); this.paintHome();
  },
  async forgetHistory() {
    if (this.busy) return;
    this.busy = true; this.renderButtons(); this.renderSince();
    try {
      await api('around/history/clear', 'POST', {});
      showBanner('');
      this.seen = 0; Store.set(this.SEEN_KEY, '0'); this.expanded = false;
      this.hist = Object.assign(this.emptyHist(), { loaded: true });
      if (this.au) this.au.runs = 0;
      this.renderSince(); this.paintHome();
    } catch (e) { showBanner(e.message); } finally { this.busy = false; this.renderButtons(); this.renderSince(); }
  },
  // a survey was added to the history (or the history was cleared): ask again; an unusual change of an automatic one may go to Alerts, once
  async onHistoryEvent(m) {
    if (!m || typeof m !== 'object') return;
    if (m.cleared === true) {
      this.hist = Object.assign(this.emptyHist(), { loaded: true });
      this.renderSince(); this.paintHome();
      return;
    }
    const h = await this.loadHistory();
    const at = this.num(m.at_ms, 0, 1e15, 0);
    if (h && at && m.source === 'auto' && m.partial !== true) this.maybePush(at);
  },
  // Alerts.push once per survey, only when the person switched "Tell me about unusual changes" on, the survey ended less than 5 minutes ago and
  // this page was open to see it end (the server does not push by itself); the mark in the Store keeps a second tab from pushing it again
  maybePush(at) {
    const a = typeof window !== 'undefined' ? window.Alerts : null, h = this.hist;
    if (!a || typeof a.push !== 'function' || !this.notifyOn() || !h) return false;
    const end = h.newest === at ? h.newestEnd : at;
    if (this.serverNow(this.srv, Date.now()) - end > this.PUSH_AGE_MS) return false;
    const list = this.unusualAt(h.changes, at);
    if (!list.length || this.num(Number(Store.get(this.PUSHED_KEY)), 0, 1e15, 0) >= at) return false;
    Store.set(this.PUSHED_KEY, String(at));
    const p = this.pushText(list);
    try { Promise.resolve(a.push(p.title, p.body, { tool: 'more/around', tag: 'around:unusual' })).catch(() => {}); } catch (_) { /* no alert system */ }
    return true;
  },

  onStatus(st) {
    this.renderButtons();
    // the job ended without the final event reaching this page (the stream dropped): ask again
    if (this.q && st.state !== 'around' && this.run && this.run.running) this.restore();
  },

  init() {
    const el = (id) => document.getElementById(id);
    const q = {
      go: el('ar-go'), eta: el('ar-eta'), stepper: el('ar-stepper'), stIco: el('ar-st-ico'), stName: el('ar-st-name'), stSub: el('ar-st-sub'), stN: el('ar-st-n'),
      barStep: el('ar-bar-step'), barAll: el('ar-bar-all'), stLive: el('ar-live'), stLeft: el('ar-left'), sum: el('ar-sum'), err: el('ar-err'),
      list: el('ar-list'), empty: el('ar-empty'), clear: el('ar-clear'),
      au: el('ar-au'), auWeb: el('ar-au-web'), auBody: el('ar-au-body'), auSeg: el('ar-au-seg'), auMode: el('ar-au-mode'), auModeSub: el('ar-au-mode-sub'),
      auSt: el('ar-au-st'), auIco: el('ar-au-ico'), auStx: el('ar-au-stx'), auNext: el('ar-au-next'), auErr: el('ar-au-err'),
      auPushRow: el('ar-au-pushrow'), auPush: el('ar-au-push'),
      since: el('ar-since'), ch: el('ar-ch'), chEmpty: el('ar-ch-empty'), chMore: el('ar-ch-more'), chCap: el('ar-ch-cap'), seen: el('ar-seen'), hclear: el('ar-hclear'),
    };
    if (Object.values(q).some((x) => !x)) return;
    this.q = q;
    this.seen = this.num(Number(Store.get(this.SEEN_KEY)), 0, 1e15, 0);
    this.hist = this.emptyHist();
    q.go.addEventListener('click', () => this.start());
    q.clear.addEventListener('click', () => this.forget());
    q.seen.addEventListener('click', () => this.markSeen());
    q.chMore.addEventListener('click', () => { this.expanded = true; this.renderSince(); });
    q.hclear.addEventListener('click', () => this.forgetHistory());
    q.auPush.addEventListener('change', () => { Store.set(this.NOTIFY_KEY, q.auPush.checked ? '1' : '0'); });
    this.buildAuto();
    this.render();
    this.restore();
    this.restoreAuto();
    this.slowTimer = setInterval(() => this.slowTick(), 30000);
  },
};

ExtUI.sub('more', 'around', 'more.around', 'around');

ExtUI.card({ tab: 'more', sub: 'around', side: 'main', id: 'around-card', title: 'around.h', html: `
  <button id="ar-go" type="button" class="primary ar-hero" data-i18n="around.go"></button>
  <div class="ar-eta" id="ar-eta"></div>
  <div class="ar-stepper" id="ar-stepper" hidden>
    <div class="ar-st-row">
      <span class="chip-ico big" id="ar-st-ico"></span>
      <div class="ar-st-txt"><div class="ar-st-name" id="ar-st-name" aria-live="polite"></div><div class="ar-st-sub" id="ar-st-sub"></div></div>
      <div class="ar-st-n" id="ar-st-n"></div>
    </div>
    <div class="ar-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i id="ar-bar-step"></i></div>
    <div class="ar-bar ar-bar-all" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i id="ar-bar-all"></i></div>
    <div class="ar-st-foot"><span id="ar-live"></span><span id="ar-left"></span></div>
  </div>
  <section class="ar-au" id="ar-au" aria-labelledby="ar-au-h" hidden>
    <div class="ar-sec-h"><b id="ar-au-h" data-i18n="around.au.h"></b><span class="ar-sec-s" data-i18n="around.au.sub"></span></div>
    <div class="hint" id="ar-au-web" data-i18n="around.au.web" data-nofold="1" hidden></div>
    <div id="ar-au-body">
      <div class="seg ar-seg" id="ar-au-seg" role="group"></div>
      <div class="seg ar-seg ar-seg2" id="ar-au-mode" role="group"></div>
      <div class="ar-au-modesub" id="ar-au-mode-sub"></div>
      <div class="ar-au-st" id="ar-au-st" data-s="off">
        <span class="chip-ico" id="ar-au-ico"></span>
        <div class="ar-au-txt"><div class="ar-au-stx" id="ar-au-stx" aria-live="polite"></div><div class="ar-au-next" id="ar-au-next"></div></div>
      </div>
      <div class="hint" id="ar-au-err" hidden></div>
      <label class="chk ar-au-push" id="ar-au-pushrow" hidden><input type="checkbox" id="ar-au-push"><span data-i18n="around.au.push"></span></label>
      <div class="hint fold" data-i18n="around.au.help"></div>
    </div>
  </section>
  <section class="ar-since" id="ar-since" aria-labelledby="ar-since-h" hidden>
    <div class="ar-sec-h"><b id="ar-since-h" data-i18n="around.since.h"></b><button id="ar-seen" type="button" class="small" data-i18n="around.seen" hidden></button></div>
    <ul class="ar-ch" id="ar-ch"></ul>
    <div class="ar-ch-empty" id="ar-ch-empty" hidden></div>
    <div class="ar-ch-foot">
      <button id="ar-ch-more" type="button" class="small" data-i18n="around.more" hidden></button>
      <span class="ar-ch-cap" id="ar-ch-cap" hidden></span>
      <button id="ar-hclear" type="button" class="small" data-i18n="around.hclear" hidden></button>
    </div>
  </section>
  <div class="ar-sum" id="ar-sum" hidden></div>
  <div class="hint warn" id="ar-err" hidden></div>
  <ul class="ar-list" id="ar-list"></ul>
  <div class="ar-empty" id="ar-empty" data-i18n="around.none"></div>
  <div class="btns one"><button id="ar-clear" type="button" data-i18n="around.clear" hidden></button></div>
  <div class="hint" data-i18n="around.help"></div>
  <div class="hint" data-i18n="around.limits"></div>` });

if (typeof Nav !== 'undefined' && Nav.addHomePart) Nav.addHomePart(() => Around.homePart());

SDR.onEvent.around = (m) => Around.onEvent(m);
SDR.onEvent.around_clear = () => Around.setRun(null);
SDR.onEvent.around_auto = (m) => Around.setAuto(Around.cleanAuto(m));
SDR.onEvent.around_history = (m) => Around.onHistoryEvent(m);
SDR.onReconnect.push(() => { Around.restore(); Around.restoreAuto(); });
SDR.onStatus.push((st) => Around.onStatus(st));
SDR.onInit.push(() => Around.init());
