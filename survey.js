// survey.js: More > Around me, the one-button survey of what can be received here, and the "What's around me?" button on Home.
// All measuring is in the Go backend (internal/survey, internal/server/survey.go: POST /api/around, GET /api/around, the SSE event "around");
// this file starts and stops it, shows the stepper and the result rows, and puts small labels ("14 heard") on the tools' tiles.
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
    if (run.running) return t('around.home.running', Math.max(1, run.step), run.steps);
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
    const it = typeof Nav !== 'undefined' && r.tool ? Nav.parse(r.tool) : null;
    if (it && Nav.exists(it)) {
      const b = this.mk('button', 'small ar-open', t('around.open'));
      b.type = 'button';
      b.setAttribute('aria-label', t('around.open.of', Nav.label(it)));
      b.title = t('around.open.of', Nav.label(it));
      b.addEventListener('click', () => Nav.open(it.tab, it.sub));
      li.appendChild(b);
    }
    return li;
  },

  renderButtons() {
    const q = this.q;
    if (!q) return;
    const run = this.running();
    q.go.textContent = t(run ? 'around.stop' : 'around.go');
    q.go.classList.toggle('recording', run);
    q.go.classList.toggle('primary', !run);
    q.go.disabled = this.busy;
    q.eta.textContent = run ? '' : t('around.eta', this.etaMin());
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
    this.paintHome();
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
    txt.append(this.mk('b', 'ar-home-h', t('around.home.title')), sub, bar);
    b.append(ico, txt);
    b.addEventListener('click', () => Nav.open('more', 'around'));
    wrap.appendChild(b);
    this.homeEl = { wrap, btn: b, sub, bar, fill };
    this.paintHome();
    return wrap;
  },
  paintHome() {
    const h = this.homeEl;
    if (!h) return;
    const run = this.run, now = Date.now(), on = !!(run && run.running);
    h.sub.textContent = this.homeLine(run, now);
    h.bar.hidden = !on;
    h.btn.classList.toggle('ar-on', on);
    if (on) h.fill.style.width = Math.round(this.totalFrac(run, now, this.seenAt) * 100) + '%';
  },

  clearBadges() {
    if (typeof Nav === 'undefined') return;
    for (const tool of this.badged) Nav.setBadge(tool, null);
    this.badged = [];
  },
  // after a scan: "14 heard" or "quiet" on the tiles of the tools it looked at; not for a scan that runs, nor one older than 6 hours
  applyBadges() {
    this.clearBadges();
    const run = this.run;
    if (typeof Nav === 'undefined' || !run || run.running || !run.results.length) return;
    if (Date.now() - (run.end_ms || run.at_ms) > this.STALE_MS) return;
    const b = this.badges(run.results);
    for (const tool of Object.keys(b)) { Nav.setBadge(tool, b[tool].text, b[tool].kind); this.badged.push(tool); }
  },

  setRun(run) {
    const was = !!(this.run && this.run.running);
    this.run = run;
    if (run && run.running) {
      if (!was) { this.clearBadges(); this.live = null; }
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
  slowTick() { this.renderSummary(); this.paintHome(); if (this.badged.length) this.applyBadges(); },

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
    };
    if (Object.values(q).some((x) => !x)) return;
    this.q = q;
    q.go.addEventListener('click', () => this.start());
    q.clear.addEventListener('click', () => this.forget());
    this.render();
    this.restore();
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
SDR.onReconnect.push(() => Around.restore());
SDR.onStatus.push((st) => Around.onStatus(st));
SDR.onInit.push(() => Around.init());
