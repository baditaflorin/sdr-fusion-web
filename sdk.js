// Decoder SDK, web side (docs/NEW_DECODERS.md). A decoder written with the Go SDK (internal/server/decoder.go) describes itself at
// GET /api/decoders; this file builds its whole card from that description: the form (one field per parameter), Start/Stop with
// in-flight disabling, Clear, CSV and JSON export, a status line, a summary, a sparkline and a results table, all in the existing
// card style (ExtUI cards in the More tab). A decoder that needs nothing special needs no JavaScript at all: autoCards() below
// makes a card for every decoder the server lists. One that needs its own number formats or its own drawing calls
//
//   SDK.decoderCard({name: 'mything', format: {freq_hz: (v) => (v / 1e6).toFixed(3)}, render: (state, box) => {...}})
//
// from its own web file (loaded after this one, before app.js). Everything shown is put in with textContent; every visible
// string goes through addStrings (the SDK registers the ones it derives from the spec: <name>.h, <name>.p.<param>, ...).
'use strict';

addStrings({
  'sdk.start': 'Start',
  'sdk.stop': 'Stop',
  'sdk.clear': 'Clear',
  'sdk.csv': 'Export CSV',
  'sdk.json': 'Export JSON',
  'sdk.results': '{0}: results',
  'sdk.loading': 'Loading the settings from the server.',
  'sdk.loadFail': 'Could not load the settings: {0}',
  'sdk.unknown': 'The server has no decoder called {0}.',
  'sdk.idle': 'Ready. Press Start.',
  'sdk.running': 'Running: {0} s, {1} rows.',
  'sdk.runningOf': 'Running: {0} of {1} s, {2} rows.',
  'sdk.runningNoRows': 'Running: {0} s.',
  'sdk.runningOfNoRows': 'Running: {0} of {1} s.',
  'sdk.done': 'Finished after {0} s, {1} rows.',
  'sdk.doneNoRows': 'Finished after {0} s.',
  'sdk.stopped': 'Stopped after {0} s, {1} rows.',
  'sdk.stoppedNoRows': 'Stopped after {0} s.',
  'sdk.error': 'Stopped by an error: {0}',
  'sdk.none': 'Nothing yet. Press Start.',
  'sdk.shown': 'Showing the newest {0} of {1} rows. The export has all of them.',
  'sdk.dropped': '{0} of the oldest rows were dropped to save memory.',
  'sdk.notes': 'Notes from the decoder',
  'sdk.yes': 'yes',
  'sdk.no': 'no',
  'sdk.rate': '{0} MS/s',
  'sdk.exportNone': 'Nothing to export yet.',
  'sdk.verified': 'How far this was checked',
  'sdk.verified.real': 'Checked against a real recording from the dongle.',
  'sdk.verified.vector': 'Checked against published test values.',
  'sdk.verified.synthetic': 'Checked only against our own simulator, not against real signals.',
  'sdk.verified.unchecked': 'Not checked yet.',
});

const SDK = {
  cards: {}, // name -> card
  started: false, // true once the page is initialised (cards made after that bind their event by hand)
  specsPromise: null,
  rates: [250000, 1024000, 1920000, 2048000, 2400000, 2560000, 3200000], // the usual rates offered when a rate parameter lists none

  // ---------- small pure helpers (also used by the node tests) ----------

  // a DOM element: el('div', {className: 'hint', hidden: true}, child, 'text', ...)
  el(tag, props, ...kids) {
    const e = document.createElement(tag);
    Object.keys(props || {}).forEach((k) => {
      if (k === 'dataset') Object.assign(e.dataset, props[k]);
      else if (k === 'attrs') Object.keys(props[k]).forEach((a) => e.setAttribute(a, props[k][a]));
      else e[k] = props[k];
    });
    kids.forEach((c) => { if (c !== null && c !== undefined) e.append(typeof c === 'object' ? c : document.createTextNode(String(c))); });
    return e;
  },

  // "Level (dBFS)": a label with its unit
  withUnit(label, unit) { return unit ? label + ' (' + unit + ')' : label; },

  // the unit a person sees for a parameter: frequencies are typed in MHz although the server takes Hz
  shownUnit(p) { return p.type === 'freq' ? 'MHz' : p.type === 'rate' ? '' : p.type === 'gain' ? 'dB, -1 = auto' : p.unit || ''; },

  // every string the card of this spec uses, as {key: text}
  strings(spec, extra) {
    const n = spec.name, o = {};
    o[n + '.h'] = spec.title;
    o[n + '.out.h'] = t('sdk.results', spec.title);
    o[n + '.tab'] = spec.title;
    o[n + '.start'] = t('sdk.start');
    o[n + '.stop'] = t('sdk.stop');
    if (spec.help) o[n + '.help'] = spec.help;
    (spec.params || []).forEach((p) => {
      o[n + '.p.' + p.name] = SDK.withUnit(p.label || p.name, SDK.shownUnit(p));
      if (p.help) o[n + '.ph.' + p.name] = p.help;
      (p.options || []).forEach((v, i) => { o[n + '.o.' + p.name + '.' + v] = (p.option_labels && p.option_labels[i]) || v; });
    });
    (spec.columns || []).forEach((c) => { o[n + '.col.' + c.key] = SDK.withUnit(c.label || c.key, c.unit); });
    (spec.summary || []).forEach((c) => { o[n + '.sum.' + c.key] = c.label || c.key; });
    return Object.assign(o, extra || {});
  },

  // every key the card of this spec asks t() for: the test that none of them comes back unchanged uses this
  keys(spec) {
    const n = spec.name, ks = [n + '.h', n + '.out.h', n + '.tab', n + '.start', n + '.stop', 'sdk.verified.' + spec.verified];
    (spec.params || []).forEach((p) => { ks.push(n + '.p.' + p.name); (p.options || []).forEach((v) => ks.push(n + '.o.' + p.name + '.' + v)); });
    (spec.columns || []).forEach((c) => ks.push(n + '.col.' + c.key));
    (spec.summary || []).forEach((c) => ks.push(n + '.sum.' + c.key));
    return ks;
  },

  // a table cell or summary value as text
  fmt(col, v, custom) {
    if (custom && custom[col.key]) return String(custom[col.key](v));
    if (v === null || v === undefined) return '–';
    if (typeof v === 'number') return col.digits ? v.toFixed(col.digits) : Number.isInteger(v) ? String(v) : v.toFixed(2);
    if (typeof v === 'boolean') return t(v ? 'sdk.yes' : 'sdk.no');
    return String(v);
  },

  num1(v) { return Number.isFinite(v) ? v.toFixed(1) : '–'; },

  // the status line for a state from the server: {text, error}
  status(st) {
    const rows = st.row_count || 0, hasRows = rows > 0, el = SDK.num1(st.elapsed_s);
    switch (st.phase) {
      case 'running':
        if (st.seconds > 0) return { text: hasRows ? t('sdk.runningOf', el, SDK.num1(st.seconds), rows) : t('sdk.runningOfNoRows', el, SDK.num1(st.seconds)) };
        return { text: hasRows ? t('sdk.running', el, rows) : t('sdk.runningNoRows', el) };
      case 'done': return { text: hasRows ? t('sdk.done', el, rows) : t('sdk.doneNoRows', el) };
      case 'stopped': return { text: hasRows ? t('sdk.stopped', el, rows) : t('sdk.stoppedNoRows', el) };
      case 'error': return { text: '', error: t('sdk.error', st.error || '') };
      default: return { text: t('sdk.idle') };
    }
  },

  // the values of a form as the request body; fields left empty are left out (the server then uses its default)
  body(spec, read) {
    const b = {};
    (spec.params || []).forEach((p) => {
      const v = read(p);
      if (v !== undefined) b[p.name] = v;
    });
    return b;
  },

  // text typed into a field -> the value for the request
  parseField(p, raw) {
    if (p.type === 'bool') return !!raw;
    if (p.type === 'enum' || p.type === 'string') return raw === '' && p.type === 'string' ? undefined : String(raw);
    const s = String(raw).trim().replace(',', '.');
    if (s === '') return undefined;
    const v = Number(s);
    if (!Number.isFinite(v)) return s; // not a number: sent as typed, the server answers 400 and says which field
    return p.type === 'freq' ? Math.round(v * 1e6) : p.type === 'rate' || p.type === 'int' ? Math.round(v) : v;
  },

  // a parameter's value as the text of its field
  fieldText(p, v) {
    if (p.type === 'freq') return String(+(v / 1e6).toFixed(6));
    return String(v);
  },

  // ---------- cards ----------

  // opts: {name, spec?, title?, tab?='more', sub?=name, format?: {columnKey: fn(value) -> text}, render?: fn(state, box), strings?: {...}}
  decoderCard(opts) {
    const name = opts.name;
    if (!name) throw new Error('SDK.decoderCard needs a name');
    if (SDK.cards[name]) return SDK.cards[name];
    const tab = opts.tab || 'more';
    const sub = opts.sub || (tab === 'more' || tab === 'sat' ? name : undefined);
    const card = { name, opts, tab, sub, spec: opts.spec || null, state: null, pending: false, exporting: false, els: null };
    SDK.cards[name] = card;
    const title = opts.title || (opts.spec && opts.spec.title) || name;
    addStrings({ [name + '.h']: title, [name + '.out.h']: t('sdk.results', title), [name + '.tab']: title, [name + '.start']: t('sdk.start'), [name + '.stop']: t('sdk.stop') });
    if (sub) ExtUI.sub(tab, sub, name + '.tab', name);
    card.ctl = ExtUI.card({ tab, sub, side: 'aside', id: 'dc-' + name + '-ctl', title: name + '.h', html: '' });
    card.out = ExtUI.card({ tab, sub, side: 'main', id: 'dc-' + name + '-out', title: name + '.out.h', html: '' });
    card.loadHint = SDK.el('div', { className: 'hint', textContent: t('sdk.loading') });
    card.ctl.appendChild(card.loadHint);
    SDK.listen(name, (st) => SDK.apply(card, st));
    SDR.onReconnect.push(() => SDK.load(card));
    if (SDK.started) {
      SDK.load(card);
      if (tab === 'more' && typeof More !== 'undefined') More.set(Store.get('sub') === sub ? sub : More.cur); // show the new card on a phone
    } else SDR.onInit.push(() => SDK.load(card));
    return card;
  },

  // the page's handler for the SSE event <name>; an event stream that is open already gets the listener added by hand
  listen(name, handler) {
    SDR.onEvent[name] = handler;
    if (SDK.started && typeof Events !== 'undefined' && Events.es && Events.es.addEventListener) {
      Events.es.addEventListener(name, (e) => SDR.onEvent[name](JSON.parse(e.data)));
    }
  },

  fetchSpecs(force) {
    if (!SDK.specsPromise || force) {
      const p = SDK.specsPromise = api('decoders').then((r) => r.decoders || []);
      p.catch(() => { if (SDK.specsPromise === p) SDK.specsPromise = null; }); // a failed request is asked again by the next card
    }
    return SDK.specsPromise;
  },

  // spec (from the server if the card has none yet) -> form and results -> the last state
  async load(card) {
    try {
      if (!card.spec) {
        const found = (await SDK.fetchSpecs()).find((s) => s.name === card.name);
        if (!found) throw new Error(t('sdk.unknown', card.name));
        card.spec = found;
      }
      if (!card.els) SDK.build(card);
      SDK.apply(card, await api(card.name + '/state'));
    } catch (e) {
      if (!card.els) { card.loadHint.textContent = t('sdk.loadFail', e.message); card.loadHint.className = 'hint warn'; }
    }
  },

  // a card for every decoder the server lists that has none yet: a new decoder needs no JavaScript
  async autoCards() {
    try {
      (await SDK.fetchSpecs()).forEach((spec) => { if (!SDK.cards[spec.name]) SDK.decoderCard({ name: spec.name, spec }); });
    } catch (e) { /* the server is not there yet: the cards of the decoders that have their own file still load on reconnect */ }
  },

  // one form field for a parameter: {label, read()}
  field(card, p) {
    const n = card.name, id = 'dc-' + n + '-' + p.name, key = (k) => n + '.' + k + '.' + p.name;
    let input, label;
    const ranged = p.max > p.min;
    if (p.type === 'bool') {
      input = SDK.el('input', { id, type: 'checkbox', checked: p.default === true });
      label = SDK.el('label', { className: 'chk' }, input, SDK.el('span', { textContent: t(key('p')) }));
    } else {
      if (p.type === 'enum' || p.type === 'rate') {
        const vals = p.type === 'enum' ? p.options : (p.options && p.options.length ? p.options.map(Number) : SDK.rates.filter((r) => r >= p.min && r <= p.max));
        if (p.type === 'rate' && p.default !== undefined && !vals.includes(p.default)) vals.push(p.default);
        input = SDK.el('select', { id });
        vals.forEach((v) => {
          const o = SDK.el('option', { value: String(v) });
          o.textContent = p.type === 'enum' ? t(n + '.o.' + p.name + '.' + v) : t('sdk.rate', +(v / 1e6).toFixed(3));
          input.appendChild(o);
        });
      } else if (p.type === 'string') {
        input = SDK.el('input', { id, type: 'text', maxLength: p.max || 64, autocomplete: 'off', spellcheck: false });
        input.style.cssText = 'display:block;width:100%;min-height:var(--tap);margin-top:4px;padding:7px 9px;color:var(--text);background:var(--panel-2);border:1px solid var(--line);border-radius:7px;font:inherit';
      } else {
        const scale = p.type === 'freq' ? 1e6 : 1;
        input = SDK.el('input', { id, type: 'number', inputMode: p.type === 'int' || p.type === 'gain' ? 'numeric' : 'decimal' });
        input.step = p.type === 'int' || p.type === 'gain' ? '1' : 'any';
        if (ranged) { input.min = String(p.min / scale); input.max = String(p.max / scale); }
      }
      if (p.default !== undefined && p.default !== null) input.value = SDK.fieldText(p, p.default);
      label = SDK.el('label', {}, SDK.el('span', { textContent: t(key('p')) }), input);
      const help = p.help ? t(key('ph')) : '';
      if (help) { label.title = help; label.appendChild(SDK.el('div', { className: 'hint', textContent: help })); }
    }
    input.dataset.persist = '';
    const saved = typeof Store !== 'undefined' ? Store.get('v.' + id) : null; // restore the value of the last visit
    if (saved !== null) {
      if (p.type === 'bool') input.checked = saved === '1';
      else if (input.tagName !== 'SELECT' || [...input.options].some((o) => o.value === saved)) input.value = saved;
    }
    return { label, input, wide: p.type === 'string' || p.type === 'bool', read: () => SDK.parseField(p, p.type === 'bool' ? input.checked : input.value) };
  },

  // the form, the buttons and the result elements of a card, once its spec is known
  build(card) {
    const spec = card.spec, n = card.name, els = {};
    card.els = els;
    addStrings(SDK.strings(spec, card.opts.strings));
    [[card.ctl, n + '.h'], [card.out, n + '.out.h']].forEach(([sec, key]) => { const h = sec.querySelector('h2'); if (h) h.textContent = t(key); });
    card.loadHint.remove();
    // form: two small fields side by side, text fields and switches alone
    els.fields = (spec.params || []).map((p) => SDK.field(card, p));
    let pair = [];
    const flush = () => {
      if (pair.length === 2) card.ctl.appendChild(SDK.el('div', { className: 'row2' }, pair[0].label, pair[1].label));
      else pair.forEach((f) => card.ctl.appendChild(f.label));
      pair = [];
    };
    els.fields.forEach((f) => { if (f.wide) { flush(); card.ctl.appendChild(f.label); } else { pair.push(f); if (pair.length === 2) flush(); } });
    flush();
    // buttons
    els.toggle = SDK.el('button', { type: 'button', className: 'primary', textContent: t(n + '.start') });
    els.clear = SDK.el('button', { type: 'button', textContent: t('sdk.clear') });
    card.ctl.appendChild(SDK.el('div', { className: 'btns' }, els.toggle, els.clear));
    els.csv = spec.result_kind === 'table' ? SDK.el('button', { type: 'button', textContent: t('sdk.csv') }) : null;
    els.json = SDK.el('button', { type: 'button', textContent: t('sdk.json') });
    card.ctl.appendChild(SDK.el('div', { className: els.csv ? 'btns' : 'btns one' }, els.csv, els.json));
    if (spec.help) card.ctl.appendChild(SDK.el('div', { className: 'hint', textContent: t(n + '.help') }));
    card.ctl.appendChild(SDK.el('div', { className: 'hint', textContent: t('sdk.verified.' + spec.verified) }));
    els.toggle.addEventListener('click', () => SDK.toggle(card));
    els.clear.addEventListener('click', () => SDK.act(card, () => api(n + '/clear', 'POST')));
    if (els.csv) els.csv.addEventListener('click', () => SDK.exportAs(card, 'csv'));
    els.json.addEventListener('click', () => SDK.exportAs(card, 'json'));
    // results
    els.status = SDK.el('div', { className: 'hint' });
    els.error = SDK.el('div', { className: 'hint warn', hidden: true });
    els.summary = SDK.el('dl', { className: 'kv', hidden: true });
    els.spark = spec.spark ? SDK.el('canvas', { height: 80, attrs: { role: 'img' }, dataset: { h: '80', hm: '64' } }) : null;
    if (els.spark) els.spark.setAttribute('aria-label', t(n + '.col.' + spec.spark));
    els.custom = SDK.el('pre', { className: 'hint', hidden: true });
    els.custom.style.cssText = 'white-space:pre-wrap;word-break:break-all';
    els.head = SDK.el('tr');
    els.body = SDK.el('tbody');
    els.tbl = SDK.el('div', { className: 'tbl-wrap tbl-cards' }, SDK.el('table', { className: 'tbl-n' }, SDK.el('thead', {}, els.head), els.body));
    els.tbl.hidden = spec.result_kind !== 'table';
    els.note = SDK.el('div', { className: 'hint' });
    els.log = SDK.el('pre', { className: 'hint', hidden: true });
    els.log.style.cssText = 'white-space:pre-wrap;word-break:break-word';
    els.logTitle = SDK.el('div', { className: 'hint', hidden: true, textContent: t('sdk.notes') });
    card.out.append(els.status, els.error, els.summary);
    if (els.spark) card.out.appendChild(SDK.el('div', { className: 'canvas-wrap' }, els.spark));
    card.out.append(els.custom, els.tbl, els.note, els.logTitle, els.log);
    SDK.heads(card, []);
    SDK.sync(card);
  },

  // column headings; a column whose cells are text is left aligned
  heads(card, textCols) {
    const els = card.els;
    els.head.textContent = '';
    (card.spec.columns || []).forEach((c, i) => {
      els.head.appendChild(SDK.el('th', { className: textCols[i] ? 'l' : '', textContent: t(card.name + '.col.' + c.key) }));
    });
    els.textCols = textCols.join();
  },

  // ---------- showing a state ----------

  apply(card, st) {
    if (!st) return;
    card.state = st;
    if (!card.els) return; // the form is not built yet: load() applies the state when it is
    const els = card.els, spec = card.spec, n = card.name, rows = st.rows || [];
    const s = SDK.status(st);
    els.status.textContent = s.text;
    els.error.textContent = s.error || '';
    els.error.hidden = !s.error;
    // summary values
    els.summary.textContent = '';
    (spec.summary || []).forEach((c) => {
      if (!st.result || st.result[c.key] === undefined) return;
      els.summary.append(SDK.el('dt', { textContent: t(n + '.sum.' + c.key) }), SDK.el('dd', { textContent: SDK.fmt(c, st.result[c.key], card.opts.format) + (c.unit && st.result[c.key] !== null ? ' ' + c.unit : '') }));
    });
    els.summary.hidden = !els.summary.childNodes.length;
    // table, newest row first
    if (spec.result_kind === 'table') {
      const cols = spec.columns, textCols = cols.map((c, i) => rows.some((r) => typeof r[i] === 'string'));
      if (textCols.join() !== els.textCols) SDK.heads(card, textCols);
      els.body.textContent = '';
      for (let k = rows.length - 1; k >= 0; k--) {
        const tr = SDK.el('tr');
        cols.forEach((c, i) => tr.appendChild(SDK.el('td', { className: textCols[i] ? 'l' : '', textContent: SDK.fmt(c, rows[k][i], card.opts.format), dataset: { label: t(n + '.col.' + c.key) } })));
        els.body.appendChild(tr);
      }
      els.tbl.hidden = rows.length === 0;
    }
    const total = st.row_count || 0;
    els.note.textContent = spec.result_kind !== 'table' ? '' : total === 0 && st.phase === 'idle' ? t('sdk.none')
      : st.rows_dropped ? t('sdk.dropped', st.rows_dropped) : total > rows.length ? t('sdk.shown', rows.length, total) : '';
    // line chart
    if (els.spark) {
      els.spark.hidden = !(st.spark && st.spark.length > 1);
      if (!els.spark.hidden) SDK.drawSpark(els.spark, st.spark);
    }
    // anything else the decoder reports
    if (card.opts.render) { els.custom.hidden = true; card.opts.render(st, els.custom); }
    else if (spec.result_kind === 'custom') { els.custom.textContent = st.result === undefined ? '' : JSON.stringify(st.result, null, 2); els.custom.hidden = st.result === undefined; }
    els.log.textContent = (st.log || []).join('\n');
    els.log.hidden = els.logTitle.hidden = !(st.log && st.log.length);
    SDK.sync(card);
  },

  drawSpark(canvas, vals) {
    if (typeof fitCanvas !== 'function') return;
    const f = fitCanvas(canvas);
    if (!f || f.w < 20) return; // a hidden card has no width
    const { ctx, w, h } = f;
    let lo = Infinity, hi = -Infinity;
    vals.forEach((v) => { lo = Math.min(lo, v); hi = Math.max(hi, v); });
    const span = hi - lo || 1, pad = 14;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = '#6ec1ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    vals.forEach((v, i) => {
      const x = 4 + (w - 8) * i / (vals.length - 1), y = h - pad / 2 - (h - pad) * (v - lo) / span;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    });
    ctx.stroke();
    ctx.fillStyle = '#8a97a6';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(hi.toFixed(1), 4, 11);
    ctx.fillText(lo.toFixed(1), 4, h - 2);
  },

  // ---------- buttons ----------

  running(card) {
    if (typeof S !== 'undefined' && S.status && S.status.state) return S.status.state === card.name;
    return !!(card.state && card.state.running);
  },

  // button labels and enabled states from the job state, the last decoder state and the requests in flight
  sync(card) {
    const els = card.els;
    if (!els) return;
    const on = SDK.running(card), st = card.state || {};
    els.toggle.textContent = t(on ? card.name + '.stop' : card.name + '.start');
    els.toggle.classList.toggle('recording', on);
    els.toggle.disabled = card.pending;
    els.clear.disabled = card.pending || !card.state || (!(st.row_count > 0) && st.result === undefined && st.phase === 'idle');
    if (els.csv) els.csv.disabled = card.exporting || !(st.row_count > 0);
    els.json.disabled = card.exporting || (!(st.row_count > 0) && st.result === undefined);
  },

  // one request at a time per card: the buttons stay disabled until the answer is in
  async act(card, request) {
    if (card.pending) return;
    card.pending = true;
    SDK.sync(card);
    try {
      SDK.apply(card, await request());
    } catch (e) { showBanner(e.message); }
    card.pending = false;
    SDK.sync(card);
  },

  toggle(card) {
    return SDK.act(card, () => {
      if (SDK.running(card)) return api(card.name + '/stop', 'POST');
      return api(card.name, 'POST', SDK.body(card.spec, (p) => card.els.fields[card.spec.params.indexOf(p)].read()));
    });
  },

  async exportAs(card, format) {
    if (card.exporting) return;
    card.exporting = true;
    SDK.sync(card);
    try {
      const r = await fetch('/api/' + card.name + '/export?format=' + format);
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || t('sdk.exportNone'));
      const url = URL.createObjectURL(await r.blob());
      const m = /filename="([^"]+)"/.exec(r.headers.get('Content-Disposition') || '');
      const a = document.createElement('a');
      a.href = url; a.download = m ? m[1] : card.name + '.' + format;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (e) { showBanner(e.message); }
    card.exporting = false;
    SDK.sync(card);
  },

  redraw() {
    Object.keys(SDK.cards).forEach((k) => { const c = SDK.cards[k]; if (c.els && c.els.spark && !c.els.spark.hidden && c.state && c.state.spark) SDK.drawSpark(c.els.spark, c.state.spark); });
  },
};

SDR.onStatus.push(() => Object.keys(SDK.cards).forEach((k) => SDK.sync(SDK.cards[k])));
SDR.onInit.push(() => {
  SDK.started = true;
  SDK.autoCards();
  window.addEventListener('resize', SDK.redraw);
});
