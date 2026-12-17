// Cell survey (More > Cells): which mobile operators and which GSM / LTE cells can be received here, by identity only. The maths is all in the
// Go backend (internal/cellsurvey; operator names and tower positions in internal/cellinfo and internal/server/cellsites.go); this file calls
// /api/cells* and draws. Everything that comes from the air or from an outside database goes into the page with textContent only.
// See docs/CELLS.md.
//
// Privacy, in one place: nothing leaves this page unless the "Ask an online database" switch is on (then the server sends the identities of
// the towers heard, never the user's position); the walk log is kept in this browser's localStorage and has no network call at all.
'use strict';

addStrings({
  'more.cells': 'Cells',
  'state.cells': 'Cell survey',
  'cells.h': 'Cell survey',
  'cells.plan': 'Band',
  'cells.plan.gsm900': 'GSM 900 (925-960 MHz)',
  'cells.plan.gsm850': 'GSM 850 (869-894 MHz)',
  'cells.plan.lte-b20': 'LTE band 20 (791-821 MHz)',
  'cells.plan.lte-b8': 'LTE band 8 (925-960 MHz)',
  'cells.plan.lte-b5': 'LTE band 5 (869-894 MHz)',
  'cells.plan.lte-b28': 'LTE band 28 (758-803 MHz)',
  'cells.plan.gsm1800': 'DCS 1800 (1805-1880 MHz): out of range',
  'cells.plan.lte-b3': 'LTE band 3 (1805-1880 MHz): out of range',
  'cells.plan.lte-b7': 'LTE band 7 (2620-2690 MHz): out of range',
  'cells.freq': 'One channel (MHz, empty = the whole band)',
  'cells.gain': 'Gain (dB)',
  'cells.dwell': 'Seconds per window (empty = automatic)',
  'cells.start': 'Start survey',
  'cells.stop': 'Stop',
  'cells.clear': 'Clear',
  'cells.export': 'Export CSV',
  'cells.legal': 'Identities only: the survey reads the identity a base station broadcasts about itself (GSM BSIC, location area and cell number; LTE physical cell id, frame timing and bandwidth). It does not read calls, messages, paging, subscriber identities or any user traffic, and nothing ciphered. The radio samples are analysed in memory and not stored. Check the law where you are before you use it.',
  'cells.range': 'DCS 1800 (1805-1880 MHz) and LTE bands 3 (1805-1880 MHz) and 7 (2620-2690 MHz) are above what this dongle can tune (about 1766 MHz). They are listed so you can see them, but they are not surveyed and nothing is simulated.',
  'cells.help': 'A sweep tunes to one window after another. GSM: a quick power check, then the windows with a signal are recorded for about a second to find the broadcast carrier (frequency burst, synchronisation burst, then the system information that carries the location area and cell number). LTE: each window is searched for the primary and secondary synchronisation signals. A band takes from half a minute to a few minutes; Stop ends it and keeps what was found.',
  'cells.view.h': 'Cells found',
  'cells.none': 'No survey yet.',
  'cells.run': 'Window {0} of {1} ({2}): {3} found so far.',
  'cells.run0': 'Starting the survey.',
  'cells.done': 'Finished: {0} found in {1} windows.',
  'cells.stopped': 'Stopped at window {0} of {1}: {2} found.',
  'cells.err': 'The survey ended with an error: {0}',
  'cells.cleared': 'Cleared.',
  'cells.bad.freq': 'Enter the channel frequency in MHz, or leave it empty to sweep the band.',
  'cells.ch': 'Channel',
  'cells.f': 'Freq (MHz)',
  'cells.err.khz': 'Error (kHz)',
  'cells.ppm': 'ppm',
  'cells.lvl': 'Level (dBFS)',
  'cells.bsic': 'BSIC (NCC/BCC)',
  'cells.plmn': 'MCC-MNC',
  'cells.lac': 'LAC',
  'cells.cid': 'Cell id',
  'cells.pci': 'PCI',
  'cells.cp': 'Prefix',
  'cells.frame': 'Frame start (ms)',
  'cells.bw': 'Bandwidth',
  'cells.ev': 'Evidence',
  'cells.note': 'Note',
  'cells.gsm.h': 'GSM broadcast carriers',
  'cells.lte.h': 'LTE cells',
  'cells.gsm.none': 'No GSM carriers yet.',
  'cells.lte.none': 'No LTE cells yet.',
  'cells.gsm.ev': 'sync {0}, blocks {1}/{2}',
  'cells.lte.ev': 'PSS {0} dB, SSS {1} (x{2})',
  'cells.bw.est': '{0} MHz (estimate)',
  'cells.bw.min': 'at least {0} MHz (estimate)',
  'cells.bw.none': 'not known',
  'cells.cp.normal': 'normal',
  'cells.cp.extended': 'extended',
  'cells.kind.power': 'power only',
  'cells.ppmline': 'The frequency error is the dongle\'s own: base stations keep their carriers within a fraction of a ppm. Median over {0} carriers: {1} ppm.',
  'cells.bw.hint': 'LTE bandwidth is a spectrum estimate, not read from the broadcast: the master information block is not decoded.',

  // ---- the readable view ----
  'cells.ops.h': 'Who is on the air',
  'cells.ops.none': 'No operator yet. Run a survey of a GSM band: the operator is read from the GSM broadcast.',
  'cells.ops.nogsm': 'No GSM cell with a network code yet. Only GSM names its network: for LTE this survey sees the cell id but not the operator.',
  'cells.best': 'Strongest here',
  'cells.rank': '#{0}',
  'cells.cells': 'cells',
  'cells.cell1': 'cell',
  'cells.strongest': 'strongest {0} dBFS',
  'cells.country.unknown': 'country not known',
  'cells.code.unknown': 'not in the list',
  'cells.chip.gsm': '2G still on air: {0}',
  'cells.chip.lte': '4G cells: {0}',
  'cells.chip.ops': 'Operators: {0}',
  'cells.chip.unusual': 'Unusual cells: {0}',
  'cells.chip.power': 'Channels with no identity: {0}',
  'cells.yes': 'yes',
  'cells.no': 'no',
  'cells.notlooked': 'not looked for',
  'cells.searching': 'still searching',
  'cells.far': 'Too far to be right',
  'cells.lte.card': '4G',
  'cells.lte.opnote': 'Operator not read: LTE names its network in a message this survey does not decode.',
  'cells.rank.hint': 'The order is by the strongest cell heard from each operator, as this dongle and antenna receive it. It says who is loudest at this spot, not whose network is best. The bars are relative to this dongle at this gain (dBFS), not dBm: compare them only within one survey.',
  'cells.view.sub': 'Every cell heard',
  'cells.list.none': 'No cell heard yet.',
  'cells.tech.2g': '2G',
  'cells.tech.4g': '4G',
  'cells.cell.unknownop': 'Operator not read',
  'cells.cell.noid': 'Identity not read',
  'cells.cell.gsm': 'channel {0}, {1} MHz',
  'cells.cell.gsm.id': 'area {0}, cell {1}',
  'cells.cell.lte': 'PCI {0}, {1} MHz',
  'cells.where': '{0} {1}',
  'cells.bars': 'Signal {0} of 5 bars ({1} dBFS)',
  'cells.details': 'Technical details',
  'cells.details.hint': 'The full tables: channel, frequency, error, level, BSIC, area code, cell id, evidence for every carrier and cell. Nothing is left out of the CSV either.',
  'cells.unusual': 'Unusual: can be a test network or a fake base station; a hint, not proof.',
  'cells.unusual.cellid': 'cell id 0 or 65535',
  'cells.unusual.lac': 'area code 0',
  'cells.unusual.test': 'test network code',
  'cells.unusual.country': 'network of another country',
  'cells.unusual.hint': 'How "unusual" is decided: a cell id of 0 or 65535, an area code of 0, a test network code (MCC 001 or 999), or a network of another country than the strongest cells (at least two cells of the main country are needed). Near a border, on a coast, at an airport or on a ferry a foreign network is normal, and a private or test network is not always a fake: this is only a hint.',
  'cells.credit.ocid': 'Tower positions: ',
  'cells.credit.ocid.link': 'OpenCellID',
  'cells.credit.ocid.sep': ', licensed under ',
  'cells.credit.ocid.lic': 'CC BY-SA 4.0',
  'cells.credit.beacon': 'beaconDB (public domain)',
  'cells.credit.sep': '. ',
  'cells.opsrc': 'Operator names: Wikipedia list of mobile network codes (CC BY-SA 4.0), retrieved {0}. A name can be out of date.',

  // ---- tower positions (opt-in) ----
  'cells.towers.h': 'Where are the towers?',
  'cells.lookup.switch': 'Ask an online database where these towers are. Sends the cell identities of the towers you heard (country, network, area, cell id), never your own position.',
  'cells.lookup.prov': 'Database',
  'cells.lookup.prov.beacon': 'beaconDB (no key)',
  'cells.lookup.prov.ocid': 'OpenCellID (your own key)',
  'cells.lookup.key': 'OpenCellID key (stays in this browser)',
  'cells.lookup.ask': 'Look up now',
  'cells.lookup.forget': 'Forget key',
  'cells.lookup.tclear': 'Forget tower positions',
  'cells.lookup.off': 'Off: nothing is sent anywhere. Distance and bearing need the switch on and your own position.',
  'cells.lookup.help': 'With the switch on, the program asks the database about each GSM tower once (one request per tower: radio type, country, network, area code, cell id) and remembers the answer. The database sees your internet address as any web site does. Your own position is never sent; it is only used here to work out distance and bearing. An LTE cell cannot be asked: the survey reads its physical id but not the tracking area and cell identity the databases are keyed by. Positions are the crowd\'s estimates and can be wrong.',
  'cells.lookup.nobeacon': 'This browser cannot ask beaconDB (its server blocks browser requests). Use the desktop program, or OpenCellID with your own key.',
  'cells.lookup.needkey': 'Type your OpenCellID key first (a free key from opencellid.org).',
  'cells.lookup.state.heard': 'Towers heard: {0}',
  'cells.lookup.state.found': 'Located: {0}',
  'cells.lookup.state.wait': 'Waiting: {0}',
  'cells.lookup.state.none': 'Not in the database: {0}',
  'cells.lookup.state.lte': '4G cells cannot be asked: {0}',
  'cells.lookup.state.far': 'Too far to be right: {0}',
  'cells.lookup.running': 'Asking the database ...',
  'cells.lookup.done': 'Done: {0} located, {1} not in the database.',
  'cells.lookup.stop.key': 'The service refused the key. Check it.',
  'cells.lookup.stop.limit': 'The service says its request limit is used up. Try again later.',
  'cells.lookup.stop.network': 'The service does not answer. Try again later.',
  'cells.lookup.err': 'Lookup failed: {0}',
  'cells.home.btn': 'Use my location',
  'cells.home.hint': 'Distance and bearing need your position. It stays on this device.',
  'cells.home.set': 'Your position is set.',
  'cells.home.none': 'Your position is not set.',
  'cells.geo.none': 'This browser has no location service.',
  'cells.geo.denied': 'The browser did not give a position (permission refused, or the page is not secure: use https or localhost).',
  'cells.geo.fail': 'No position fix yet: {0}',

  // ---- walk log (opt-in, local only) ----
  'cells.walk.h': 'Walk log',
  'cells.walk.switch': 'Log the signal of each cell together with my position while I walk. Stays in this browser, never sent anywhere.',
  'cells.walk.n': 'Points: {0}',
  'cells.walk.cells': 'Cells: {0}',
  'cells.walk.fix': 'Position: {0}',
  'cells.walk.fix.none': 'waiting',
  'cells.walk.fix.ok': 'ok, {0} m',
  'cells.walk.geojson': 'Export GeoJSON',
  'cells.walk.csv': 'Export walk CSV',
  'cells.walk.clear': 'Clear log',
  'cells.walk.help': 'Switch it on, allow the browser\'s location question, then run short one-channel surveys again and again while you walk: each finished survey adds a point for every cell it identified, with the position at that moment and the level in dBFS (relative to the dongle at this gain, not dBm). Points are kept in this browser only (up to 8000, the oldest go first) and leave it only when you export a file. Use the same gain all the way.',
  'cells.walk.off': 'Off: no position is read and nothing is logged.',
  'cells.walk.stored': 'The log is stored in this browser only.',
  'cells.walk.full': 'The browser storage is full: the oldest points were dropped.',
});

(window.SDR_LEARN_QUEUE = window.SDR_LEARN_QUEUE || []).push({
  cards: {
    'cells.ops.h': ['cells', "This card: who is on the air. One block per operator whose network code was read from a GSM cell, best signal first, with its country, how many of its cells were heard and the strongest one as signal bars. LTE cells are only counted: their operator is not read."],
    'cells.towers.h': 'celltowers',
    'cells.walk.h': 'cellwalk',
  },
  topics: {
    celltowers: {
      what: "A base station broadcasts who it is, not where it stands. Volunteers record where they saw each tower, and databases such as beaconDB (public domain) and OpenCellID (a free key, CC BY-SA) publish it. With the switch on, the program asks one of them about each GSM tower you heard and works out how far away it is and in which direction. It sends the identity of the tower only (country, network, area, cell number), never your own position.",
      mod: "Only GSM towers can be asked: the survey reads their country, network, area code and cell number. For an LTE cell it reads the physical id only, while the databases are keyed by the tracking area and the full cell identity, so 4G cells are not looked up and no position is invented for them.",
      tips: "Set your position first (Use my location) to get distance and bearing. A tower can be missing from a database: that is common where few people mapped; try the other one. A position is an estimate and can be wrong by hundreds of metres, rarely by far more: answers farther than 120 km from your position are marked and left out of the map.",
      expect: "Not yet tried on a real tower of this project: the real recording was deliberately not sent to any service, so lookups were tested against a stand-in server and with curl. In a browser beaconDB cannot be asked (its server does not allow it); the desktop program can, and OpenCellID works in both with your own key.",
    },
    cellwalk: {
      what: "A walk log writes down, with the position of your phone or computer, how strong each cell was at that spot, so afterwards you can see where a cell is loud or fades. The positions come from the browser's own location service, are kept only in this browser, and are never sent anywhere. You get them out by exporting a GeoJSON or CSV file.",
      mod: "One point per cell per moment: time, latitude, longitude, the accuracy of the fix, the cell identity, 2G or 4G, the operator when known and the level in dBFS (relative to the dongle's full scale at the gain you used, not dBm). GeoJSON points open in any map program.",
      tips: "Switch it on, allow the browser's location question, then run short one-channel surveys again and again while you walk; each finished survey adds a point for every cell it identified. Use the same gain all the way, so the levels can be compared. A phone gets a better fix outdoors. Clear log deletes everything.",
      expect: "The browser gives a position only on a secure page (https, or localhost) and with your permission; on a plain address on your network it refuses. Indoors the fix can be off by tens of metres. This was tested with invented position fixes only, not on a real walk.",
    },
  },
});

const CELLUI = { run: null, busy: false, plans: [], sites: [], home: null, attribution: [], lookup: null, ask: { busy: false, msg: '', tally: null }, opsrc: '' };

// ======================================================================== pure logic (tested in tests/web/cells.test.js)

const CellLogic = {
  BAR_STEPS: [-70, -60, -50, -40, -30], // dBFS thresholds of bars 1..5 (relative to the dongle and its gain, not dBm)
  MAX_WALK: 8000,

  bars(level) {
    if (typeof level !== 'number' || !Number.isFinite(level)) return 0;
    let n = 0;
    for (const s of this.BAR_STEPS) if (level >= s) n++;
    return n;
  },

  flag(iso) {
    if (typeof iso !== 'string' || !/^[A-Z]{2}$/.test(iso)) return '';
    return String.fromCodePoint(0x1F1E6 + iso.charCodeAt(0) - 65, 0x1F1E6 + iso.charCodeAt(1) - 65);
  },

  // The identity a database is asked about, the same string the server uses ("226-05-55700-47462"); '' when the row has no complete GSM identity.
  towerId(r) {
    if (!r || r.tech !== 'GSM' || !r.has_lai || !r.has_cell || !r.plmn) return '';
    return r.plmn + '-' + r.lac + '-' + r.cell_id;
  },

  rowKey(r) {
    const id = this.towerId(r);
    if (id) return id;
    if (r.tech === 'LTE') return 'lte-' + r.pci + '-' + Math.round((r.freq_hz || 0) / 1e5);
    return 'gsm-' + (r.channel >= 0 ? r.channel : Math.round((r.freq_hz || 0) / 1e5)) + '-' + (r.bsic >= 0 ? r.bsic : 'x');
  },

  // rows worth a line in the list: an identified cell or a GSM carrier with part of its identity; "power only" rows are only counted
  listable(r) { return r && (r.kind === 'cell' || r.kind === 'carrier'); },

  // One entry per operator (PLMN) among the GSM cells, strongest first. An unknown network code is its own entry named by the code.
  operators(rows) {
    const by = new Map();
    for (const r of rows || []) {
      if (r.tech !== 'GSM' || !r.plmn || r.kind === 'power') continue;
      let o = by.get(r.plmn);
      if (!o) {
        o = { plmn: r.plmn, name: r.operator || r.plmn, legal: r.operator_legal || '', country: r.country || '', iso: r.iso || '', flag: this.flag(r.iso), known: !!r.operator, ids: new Set(), best: -Infinity };
        by.set(r.plmn, o);
      }
      o.ids.add(r.has_cell ? this.towerId(r) : 'ch' + r.channel + '-' + Math.round((r.freq_hz || 0) / 1e5));
      if (Number.isFinite(r.level_dbfs) && r.level_dbfs > o.best) o.best = r.level_dbfs;
    }
    const out = [...by.values()].map((o) => ({ plmn: o.plmn, name: o.name, legal: o.legal, country: o.country, iso: o.iso, flag: o.flag, known: o.known, cells: o.ids.size, best: o.best }));
    out.sort((a, b) => (b.best - a.best) || a.plmn.localeCompare(b.plmn));
    out.forEach((o, i) => { o.rank = i + 1; });
    return out;
  },

  // "2G still on air": true when a GSM carrier was found; false when a GSM band was surveyed to the end and none was found; 'wait' while a
  // GSM survey still runs; null when no GSM band was looked at
  gsmOnAir(run, rows) {
    rows = rows || [];
    if (rows.some((r) => r.tech === 'GSM' && (r.kind === 'cell' || r.kind === 'carrier'))) return true;
    const looked = !!run && (run.tech === 'GSM' || rows.some((r) => r.tech === 'GSM'));
    if (!looked) return null;
    return run.running ? 'wait' : false;
  },

  insights(run, rows) {
    rows = rows || [];
    const lte = rows.filter((r) => r.tech === 'LTE' && r.kind === 'cell').length;
    const power = rows.filter((r) => r.kind === 'power').length;
    return { gsmOnAir: this.gsmOnAir(run, rows), lte, power, operators: this.operators(rows).length };
  },

  // The "unusual cell" hint. Returns a Map rowKey -> list of reasons ('cellid', 'lac', 'test', 'country'). Only GSM cells can be judged: LTE rows
  // carry no network code. A hint, never proof: see docs/CELLS.md (false positives at borders, coasts, airports; private networks).
  unusual(rows) {
    const out = new Map();
    const add = (r, why) => { const k = this.rowKey(r); const l = out.get(k) || []; if (!l.includes(why)) l.push(why); out.set(k, l); };
    const gsm = (rows || []).filter((r) => r.tech === 'GSM' && (r.kind === 'cell' || r.kind === 'carrier'));
    for (const r of gsm) {
      if (r.has_cell && (r.cell_id === 0 || r.cell_id === 65535)) add(r, 'cellid');
      if (r.has_lai && r.lac === 0) add(r, 'lac');
      if (r.has_lai && (r.mcc === 1 || r.mcc === 999)) add(r, 'test');
    }
    // country of the strongest cells: the country with the most received power among cells with a reliable single country; judged only when
    // at least two cells belong to it
    const power = new Map(), count = new Map();
    for (const r of gsm) {
      if (!r.iso || !Number.isFinite(r.level_dbfs)) continue;
      power.set(r.iso, (power.get(r.iso) || 0) + Math.pow(10, r.level_dbfs / 10));
      const ids = count.get(r.iso) || new Set(); ids.add(this.rowKey(r)); count.set(r.iso, ids);
    }
    let main = '', best = -1;
    for (const [iso, p] of power) if (p > best) { best = p; main = iso; }
    if (main && count.get(main).size >= 2) {
      for (const r of gsm) if (r.iso && r.iso !== main) add(r, 'country');
    }
    return out;
  },

  compass(deg) {
    if (typeof deg !== 'number' || !Number.isFinite(deg)) return '';
    return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round((((deg % 360) + 360) % 360) / 45) % 8];
  },

  distance(km) {
    if (typeof km !== 'number' || !Number.isFinite(km)) return '';
    if (km < 1) return Math.round(km * 1000) + ' m';
    return km.toFixed(km < 10 ? 1 : 0) + ' km';
  },

  // ---- walk log ----
  // A logged point of one cell at one fix; null when there is nothing to log (no fix, stale fix, no level, no identity).
  walkPoint(r, fix, nowMs) {
    if (!r || !fix || !Number.isFinite(fix.lat) || !Number.isFinite(fix.lon)) return null;
    if (!Number.isFinite(nowMs) || nowMs - fix.at > 90000) return null;
    if (!(r.kind === 'cell') || !Number.isFinite(r.level_dbfs)) return null;
    return {
      t: new Date(nowMs).toISOString(), lat: Math.round(fix.lat * 1e6) / 1e6, lon: Math.round(fix.lon * 1e6) / 1e6, acc: Number.isFinite(fix.acc) ? Math.round(fix.acc) : null,
      k: this.rowKey(r), tech: r.tech, plmn: r.plmn || '', op: r.operator || '', lvl: Math.round(r.level_dbfs * 10) / 10,
      ch: r.channel >= 0 ? r.channel : null, pci: r.tech === 'LTE' ? r.pci : null,
    };
  },

  // log a cell again only after 10 s or after the position moved at least 10 m
  shouldLog(prev, pt) {
    if (!pt) return false;
    if (!prev) return true;
    const dt = Date.parse(pt.t) - Date.parse(prev.t);
    if (dt >= 10000) return true;
    const dy = (pt.lat - prev.lat) * 111320, dx = (pt.lon - prev.lon) * 111320 * Math.cos(pt.lat * Math.PI / 180);
    return Math.hypot(dx, dy) >= 10;
  },

  // a stored point is trusted only if its fields have the right types (the log lives in localStorage, which anything on this origin can write)
  cleanPoint(p) {
    if (!p || typeof p !== 'object') return null;
    if (typeof p.t !== 'string' || !Number.isFinite(Date.parse(p.t)) || !Number.isFinite(p.lat) || !Number.isFinite(p.lon) || Math.abs(p.lat) > 90 || Math.abs(p.lon) > 180 || !Number.isFinite(p.lvl)) return null;
    const s = (v) => (typeof v === 'string' ? v.slice(0, 80) : '');
    return { t: p.t, lat: p.lat, lon: p.lon, acc: Number.isFinite(p.acc) ? p.acc : null, k: s(p.k), tech: p.tech === 'LTE' ? 'LTE' : 'GSM', plmn: s(p.plmn), op: s(p.op), lvl: p.lvl,
      ch: Number.isFinite(p.ch) ? p.ch : null, pci: Number.isFinite(p.pci) ? p.pci : null };
  },

  toGeoJSON(points) {
    return {
      type: 'FeatureCollection',
      features: points.map((p) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [p.lon, p.lat] },
        properties: { time: p.t, cell: p.k, tech: p.tech, plmn: p.plmn, operator: p.op, level_dbfs: p.lvl, accuracy_m: p.acc, channel: p.ch, pci: p.pci },
      })),
    };
  },

  // a spreadsheet runs a cell that starts with = + - @ as a formula: an operator name comes from an outside list, so it is neutralised
  csvCell(v) {
    let s = v === null || v === undefined ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  },

  toCSV(points) {
    const head = ['time', 'lat', 'lon', 'accuracy_m', 'cell', 'tech', 'plmn', 'operator', 'level_dbfs', 'channel', 'pci'];
    const lines = [head.join(',')];
    for (const p of points) lines.push([p.t, p.lat, p.lon, p.acc, p.k, p.tech, p.plmn, p.op, p.lvl, p.ch, p.pci].map((v) => this.csvCell(v)).join(','));
    return lines.join('\n') + '\n';
  },
};

// ======================================================================== the contract for the map: window.CellSites.fetch()
// Resolves to {home: {lat, lon} | null, sites: [{id, tech, plmn, operator, country, lat, lon, distance_km?, bearing_deg?, level_dbfs, last_seen, source, ...}],
// attribution: [text]}: only towers whose position is known (from the online lookup, when the user switched it on). See docs/CELLS.md.
window.CellSites = {
  listeners: [],
  async fetch() {
    const j = await api('cells/sites');
    return { home: j.home || null, sites: Array.isArray(j.sites) ? j.sites : [], attribution: Array.isArray(j.attribution) ? j.attribution : [] };
  },
  // optional: called after the list of sites changed (a lookup finished, the positions were forgotten)
  onChange(fn) { if (typeof fn === 'function') this.listeners.push(fn); },
  changed() { this.listeners.forEach((f) => { try { f(); } catch (_) { /* a listener's problem */ } }); },
};

// ======================================================================== cards

ExtUI.sub('more', 'cells', 'more.cells', 'cells');

ExtUI.card({ tab: 'more', sub: 'cells', side: 'aside', id: 'cellui-ctl', title: 'cells.h', html: `
  <label><span data-i18n="cells.plan"></span>
    <select id="cellui-plan" data-persist>
      <option value="gsm900" data-i18n="cells.plan.gsm900" selected></option>
      <option value="gsm850" data-i18n="cells.plan.gsm850"></option>
      <option value="lte-b20" data-i18n="cells.plan.lte-b20"></option>
      <option value="lte-b8" data-i18n="cells.plan.lte-b8"></option>
      <option value="lte-b5" data-i18n="cells.plan.lte-b5"></option>
      <option value="lte-b28" data-i18n="cells.plan.lte-b28"></option>
      <option value="gsm1800" data-i18n="cells.plan.gsm1800" disabled></option>
      <option value="lte-b3" data-i18n="cells.plan.lte-b3" disabled></option>
      <option value="lte-b7" data-i18n="cells.plan.lte-b7" disabled></option>
    </select></label>
  <label><span data-i18n="cells.freq"></span><input id="cellui-freq" data-persist type="number" inputmode="decimal" min="24" max="1766" step="any"></label>
  <div class="row2">
    <label><span data-i18n="cells.gain"></span><input id="cellui-gain" data-persist type="number" inputmode="numeric" min="0" max="50" step="1" value="40"></label>
    <label><span data-i18n="cells.dwell"></span><input id="cellui-dwell" data-persist type="number" inputmode="decimal" min="0.05" max="3" step="any"></label>
  </div>
  <div class="btns">
    <button id="btn-cells" class="primary" data-i18n="cells.start"></button>
    <button id="btn-cells-clear" data-i18n="cells.clear"></button>
    <button id="btn-cells-export" data-i18n="cells.export"></button>
  </div>
  <div class="hint warn" data-i18n="cells.legal"></div>
  <div class="hint" data-i18n="cells.range"></div>
  <div class="hint" data-i18n="cells.help"></div>` });

ExtUI.card({ tab: 'more', sub: 'cells', side: 'aside', id: 'cellui-towers', title: 'cells.towers.h', html: `
  <label class="cellx-switch"><input type="checkbox" id="cellui-lookup" data-persist><span data-i18n="cells.lookup.switch"></span></label>
  <div id="cellui-lookup-opts" hidden>
    <label><span data-i18n="cells.lookup.prov"></span>
      <select id="cellui-prov" data-persist>
        <option value="beacondb" data-i18n="cells.lookup.prov.beacon"></option>
        <option value="opencellid" data-i18n="cells.lookup.prov.ocid"></option>
      </select></label>
    <label id="cellui-key-wrap" hidden><span data-i18n="cells.lookup.key"></span>
      <input id="cellui-key" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="200"></label>
    <div class="btns">
      <button id="btn-cells-ask" class="primary" data-i18n="cells.lookup.ask"></button>
      <button id="btn-cells-forgetkey" data-i18n="cells.lookup.forget"></button>
    </div>
    <div class="btns one"><button id="btn-cells-tclear" data-i18n="cells.lookup.tclear"></button></div>
  </div>
  <div class="cellx-chips" id="cellui-lchips"></div>
  <div class="hint" id="cellui-lmsg"></div>
  <div class="hint" data-i18n="cells.lookup.help"></div>
  <div class="cellx-sep"></div>
  <div class="btns one"><button id="btn-cells-home" data-i18n="cells.home.btn"></button></div>
  <div class="hint" id="cellui-hmsg"></div>` });

ExtUI.card({ tab: 'more', sub: 'cells', side: 'aside', id: 'cellui-walk', title: 'cells.walk.h', html: `
  <label class="cellx-switch"><input type="checkbox" id="cellui-walkon"><span data-i18n="cells.walk.switch"></span></label>
  <div class="cellx-chips" id="cellui-wchips"></div>
  <div class="btns">
    <button id="btn-cells-wgeo" data-i18n="cells.walk.geojson"></button>
    <button id="btn-cells-wcsv" data-i18n="cells.walk.csv"></button>
  </div>
  <div class="btns one"><button id="btn-cells-wclear" data-i18n="cells.walk.clear"></button></div>
  <div class="hint" id="cellui-wmsg"></div>
  <div class="hint" data-i18n="cells.walk.help"></div>` });

ExtUI.card({ tab: 'more', sub: 'cells', side: 'main', id: 'cellui-ops', title: 'cells.ops.h', html: `
  <div class="hint" id="cellui-state" data-i18n="cells.none"></div>
  <div class="cellx-prog" id="cellui-prog" hidden><i></i></div>
  <div class="cellx-chips" id="cellui-chips"></div>
  <div class="cellx-ops" id="cellui-opsgrid"></div>
  <div class="cellx-note" id="cellui-opsnone" data-i18n="cells.ops.none"></div>
  <div class="hint" data-i18n="cells.rank.hint"></div>
  <div class="hint" id="cellui-opsrc"></div>` });

ExtUI.card({ tab: 'more', sub: 'cells', side: 'main', id: 'cellui-view', title: 'cells.view.h', html: `
  <div class="cellx-list" id="cellui-list"></div>
  <div class="hint" id="cellui-listnone" data-i18n="cells.list.none"></div>
  <div class="hint cellx-credit" id="cellui-credit"></div>
  <div class="hint" data-i18n="cells.unusual.hint"></div>
  <details class="cellx-details">
    <summary data-i18n="cells.details"></summary>
    <div class="hint" data-i18n="cells.details.hint"></div>
    <h2 data-i18n="cells.gsm.h"></h2>
    <div class="tbl-wrap tbl-cards">
      <table id="cellui-gsm"><thead><tr>
        <th data-i18n="cells.ch"></th><th data-i18n="cells.f"></th><th data-i18n="cells.err.khz"></th><th data-i18n="cells.ppm"></th><th data-i18n="cells.lvl"></th>
        <th class="l" data-i18n="cells.bsic"></th><th class="l" data-i18n="cells.plmn"></th><th data-i18n="cells.lac"></th><th data-i18n="cells.cid"></th>
        <th class="l" data-i18n="cells.ev"></th><th class="l" data-i18n="cells.note"></th>
      </tr></thead><tbody></tbody></table>
    </div>
    <div class="hint" id="cellui-gsm-none" data-i18n="cells.gsm.none"></div>
    <h2 data-i18n="cells.lte.h"></h2>
    <div class="tbl-wrap tbl-cards">
      <table id="cellui-lte"><thead><tr>
        <th data-i18n="cells.ch"></th><th data-i18n="cells.f"></th><th data-i18n="cells.err.khz"></th><th data-i18n="cells.ppm"></th><th data-i18n="cells.lvl"></th>
        <th data-i18n="cells.pci"></th><th class="l" data-i18n="cells.cp"></th><th data-i18n="cells.frame"></th><th class="l" data-i18n="cells.bw"></th>
        <th class="l" data-i18n="cells.ev"></th><th class="l" data-i18n="cells.note"></th>
      </tr></thead><tbody></tbody></table>
    </div>
    <div class="hint" id="cellui-lte-none" data-i18n="cells.lte.none"></div>
    <div class="hint" id="cellui-ppm"></div>
    <div class="hint" data-i18n="cells.bw.hint"></div>
  </details>` });

// ======================================================================== drawing helpers

function cellEl(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined && text !== null) e.textContent = text;
  return e;
}

function cellBars(level) {
  const n = CellLogic.bars(level);
  const b = cellEl('span', 'cellx-bars');
  b.setAttribute('role', 'img');
  const label = Number.isFinite(level) ? t('cells.bars', n, level.toFixed(1)) : '';
  b.setAttribute('aria-label', label); b.title = label;
  for (let i = 1; i <= 5; i++) b.appendChild(cellEl('i', i <= n ? 'on' : ''));
  return b;
}

function cellChip(text, kind) {
  return cellEl('span', 'cellx-chip' + (kind ? ' ' + kind : ''), text);
}

function cellUiFix(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v.toFixed(d) : '–'; }
function cellUiRunning() { return !!(S.status && S.status.state === 'cells'); }

function cellUiMedian(v) {
  const a = v.filter((x) => Number.isFinite(x)).sort((x, y) => x - y);
  if (!a.length) return NaN;
  const m = a.length >> 1;
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

function cellUiRowGSM(r) {
  const bsic = r.bsic >= 0 ? r.bsic + ' (' + r.ncc + '/' + r.bcc + ')' : '–';
  const ev = r.kind === 'power' ? t('cells.kind.power') : t('cells.gsm.ev', r.sch_ok || 0, r.bcch_ok || 0, r.bcch_total || 0);
  const plmn = r.plmn ? r.plmn + (r.operator ? ' (' + r.operator + ')' : '') : '–';
  return [r.channel >= 0 ? String(r.channel) : '–', cellUiFix(r.freq_hz / 1e6, 3), cellUiFix(r.err_hz / 1e3, 1), cellUiFix(r.ppm, 1), cellUiFix(r.level_dbfs, 1), bsic,
    plmn, r.has_lai ? String(r.lac) : '–', r.has_cell ? String(r.cell_id) : '–', ev, r.note || ''];
}

function cellUiRowLTE(r) {
  const bw = r.bw_mhz ? t('cells.bw.est', r.bw_mhz) : r.bw_min_mhz ? t('cells.bw.min', r.bw_min_mhz) : t('cells.bw.none');
  return [r.channel >= 0 ? String(r.channel) : '–', cellUiFix(r.freq_hz / 1e6, 3), cellUiFix(r.err_hz / 1e3, 1), cellUiFix(r.ppm, 1), cellUiFix(r.level_dbfs, 1), String(r.pci),
    t('cells.cp.' + r.cp) === 'cells.cp.' + r.cp ? String(r.cp) : t('cells.cp.' + r.cp), cellUiFix(r.frame_ms, 2), bw,
    t('cells.lte.ev', cellUiFix(r.pss_ratio_db, 1), cellUiFix(r.sss_score, 2), cellUiFix(r.sss_margin, 1)), r.bw_note || ''];
}

// ---- who is on the air ----
function cellUiRenderOps(run, rows) {
  const ops = CellLogic.operators(rows);
  const ins = CellLogic.insights(run, rows);
  const unusual = CellLogic.unusual(rows);
  const chips = $('#cellui-chips');
  chips.textContent = '';
  if (rows.length || (run && run.plan)) {
    const g = ins.gsmOnAir;
    chips.appendChild(cellChip(t('cells.chip.gsm', g === true ? t('cells.yes') : g === false ? t('cells.no') : g === 'wait' ? t('cells.searching') : t('cells.notlooked')), g === true ? 'ok' : 'dim'));
    chips.appendChild(cellChip(t('cells.chip.lte', ins.lte), ins.lte ? 'ok' : 'dim'));
    chips.appendChild(cellChip(t('cells.chip.ops', ins.operators), ins.operators ? 'ok' : 'dim'));
    if (unusual.size) chips.appendChild(cellChip(t('cells.chip.unusual', unusual.size), 'warn'));
    if (ins.power) chips.appendChild(cellChip(t('cells.chip.power', ins.power), 'dim'));
  }
  const grid = $('#cellui-opsgrid');
  grid.textContent = '';
  ops.forEach((o) => {
    const c = cellEl('article', 'cellx-op' + (o.rank === 1 ? ' best' : ''));
    const top = cellEl('div', 'cellx-optop');
    top.appendChild(cellEl('span', 'cellx-rank', t('cells.rank', o.rank)));
    if (o.flag) top.appendChild(cellEl('span', 'cellx-flag', o.flag));
    top.appendChild(cellEl('span', 'cellx-opname', o.name));
    c.appendChild(top);
    if (o.rank === 1) c.appendChild(cellEl('div', 'cellx-bestlbl', t('cells.best')));
    const sub = [o.country || t('cells.country.unknown'), o.plmn];
    if (!o.known) sub.push(t('cells.code.unknown'));
    c.appendChild(cellEl('div', 'cellx-opsub', sub.join(' · ')));
    const row = cellEl('div', 'cellx-oprow');
    const n = cellEl('div', 'cellx-count');
    n.appendChild(cellEl('span', 'cellx-big', String(o.cells)));
    n.appendChild(cellEl('span', 'cellx-unit', t(o.cells === 1 ? 'cells.cell1' : 'cells.cells')));
    row.appendChild(n);
    row.appendChild(cellBars(o.best));
    c.appendChild(row);
    if (Number.isFinite(o.best)) c.appendChild(cellEl('div', 'cellx-opsub', t('cells.strongest', o.best.toFixed(1))));
    grid.appendChild(c);
  });
  if (ins.lte > 0) {
    const c = cellEl('article', 'cellx-op cellx-lte');
    const top = cellEl('div', 'cellx-optop');
    top.appendChild(cellEl('span', 'cellx-tech t4', t('cells.lte.card')));
    top.appendChild(cellEl('span', 'cellx-opname', t('cells.chip.lte', ins.lte)));
    c.appendChild(top);
    c.appendChild(cellEl('div', 'cellx-opsub', t('cells.lte.opnote')));
    grid.appendChild(c);
  }
  const none = $('#cellui-opsnone');
  none.hidden = ops.length > 0;
  none.textContent = t(rows.some((r) => r.tech === 'GSM' && r.kind !== 'power') ? 'cells.ops.nogsm' : 'cells.ops.none');
  if (!rows.length && (!run || !run.plan)) none.textContent = t('cells.ops.none');
  const src = $('#cellui-opsrc');
  src.textContent = CELLUI.opsrc ? t('cells.opsrc', CELLUI.opsrc) : '';
  src.hidden = !ops.length;
}

// ---- every cell heard ----
function cellUiRenderList(rows) {
  const unusual = CellLogic.unusual(rows);
  const sites = new Map(CELLUI.sites.map((s) => [s.id, s]));
  const list = $('#cellui-list');
  list.textContent = '';
  const shown = rows.filter((r) => CellLogic.listable(r)).sort((a, b) => (b.level_dbfs || -999) - (a.level_dbfs || -999));
  shown.forEach((r) => {
    const gsm = r.tech === 'GSM';
    const c = cellEl('div', 'cellx-cell');
    c.appendChild(cellEl('span', 'cellx-tech ' + (gsm ? 't2' : 't4'), t(gsm ? 'cells.tech.2g' : 'cells.tech.4g')));
    const main = cellEl('div', 'cellx-cellmain');
    const nm = cellEl('div', 'cellx-cellname');
    if (gsm && r.iso) nm.appendChild(cellEl('span', 'cellx-flag', CellLogic.flag(r.iso)));
    nm.appendChild(cellEl('span', 'cellx-opname', gsm ? (r.operator || r.plmn || t('cells.cell.noid')) : t('cells.cell.unknownop')));
    main.appendChild(nm);
    const sub = gsm
      ? [t('cells.cell.gsm', r.channel >= 0 ? r.channel : '–', cellUiFix(r.freq_hz / 1e6, 1))].concat(r.has_cell && r.has_lai ? [t('cells.cell.gsm.id', r.lac, r.cell_id)] : [])
      : [t('cells.cell.lte', r.pci, cellUiFix(r.freq_hz / 1e6, 1))];
    if (gsm && r.country) sub.unshift(r.country);
    main.appendChild(cellEl('div', 'cellx-cellsub', sub.join(' · ')));
    c.appendChild(main);
    const sig = cellEl('div', 'cellx-sig');
    sig.appendChild(cellBars(r.level_dbfs));
    sig.appendChild(cellEl('span', 'cellx-db', cellUiFix(r.level_dbfs, 0)));
    c.appendChild(sig);
    const extra = cellEl('div', 'cellx-where');
    const site = sites.get(CellLogic.towerId(r));
    if (site) {
      if (Number.isFinite(site.distance_km)) {
        const w = CellLogic.distance(site.distance_km) + ' ' + CellLogic.compass(site.bearing_deg);
        extra.appendChild(cellChip(w.trim(), site.suspect ? 'warn' : 'ok'));
      } else extra.appendChild(cellChip(site.lat.toFixed(4) + ', ' + site.lon.toFixed(4), 'ok'));
      if (site.suspect) extra.appendChild(cellChip(t('cells.far'), 'warn'));
    }
    const why = unusual.get(CellLogic.rowKey(r));
    if (why) {
      const u = cellEl('div', 'cellx-unusual');
      u.appendChild(cellEl('span', 'cellx-chip warn', t('cells.unusual')));
      why.forEach((w) => u.appendChild(cellEl('span', 'cellx-chip warn', t('cells.unusual.' + w))));
      c.appendChild(u);
    }
    if (extra.firstChild) c.appendChild(extra);
    list.appendChild(c);
  });
  $('#cellui-listnone').hidden = shown.length > 0;
  cellUiRenderCredit();
}

function cellUiRenderCredit() {
  const el = $('#cellui-credit');
  el.textContent = '';
  const used = new Set(CELLUI.sites.map((s) => s.provider));
  el.hidden = used.size === 0;
  if (used.has('opencellid')) {
    el.appendChild(document.createTextNode(t('cells.credit.ocid')));
    const a = cellEl('a', '', t('cells.credit.ocid.link')); a.href = 'https://opencellid.org'; a.target = '_blank'; a.rel = 'noopener noreferrer';
    el.appendChild(a);
    el.appendChild(document.createTextNode(t('cells.credit.ocid.sep')));
    const b = cellEl('a', '', t('cells.credit.ocid.lic')); b.href = 'https://creativecommons.org/licenses/by-sa/4.0/'; b.target = '_blank'; b.rel = 'noopener noreferrer';
    el.appendChild(b);
    el.appendChild(document.createTextNode(t('cells.credit.sep')));
  }
  if (used.has('beacondb')) el.appendChild(document.createTextNode(t('cells.credit.beacon') + t('cells.credit.sep')));
}

function cellUiRender() {
  const run = CELLUI.run;
  const rows = run && Array.isArray(run.rows) ? run.rows : [];
  const gsm = rows.filter((r) => r.tech === 'GSM'), lte = rows.filter((r) => r.tech === 'LTE');
  moreFill($('#cellui-gsm'), gsm.map(cellUiRowGSM));
  moreFill($('#cellui-lte'), lte.map(cellUiRowLTE));
  $('#cellui-gsm-none').hidden = gsm.length > 0;
  $('#cellui-lte-none').hidden = lte.length > 0;
  const st = $('#cellui-state');
  if (!run || !run.plan) st.textContent = t('cells.none');
  else if (run.running) st.textContent = run.total ? t('cells.run', Math.min(run.done + 1, run.total), run.total, run.current || '', rows.length) : t('cells.run0');
  else if (run.stopped) st.textContent = t('cells.stopped', run.done + 1, run.total, rows.length);
  else if (run.error) st.textContent = t('cells.err', run.error);
  else st.textContent = t('cells.done', rows.length, run.total);
  const prog = $('#cellui-prog');
  prog.hidden = !(run && run.running && run.total);
  if (!prog.hidden) prog.firstChild.style.width = Math.max(2, Math.min(100, Math.round(100 * (run.done || 0) / run.total))) + '%';
  const ppm = cellUiMedian(rows.filter((r) => r.kind !== 'power' && r.channel >= 0).map((r) => r.ppm));
  const n = rows.filter((r) => r.kind !== 'power' && r.channel >= 0).length;
  $('#cellui-ppm').textContent = Number.isFinite(ppm) ? t('cells.ppmline', n, ppm.toFixed(1)) : '';
  cellUiRenderOps(run, rows);
  cellUiRenderList(rows);
  const heard = rows.filter((r) => CellLogic.listable(r)).length;
  if (typeof Nav !== 'undefined' && Nav.setBadge) Nav.setBadge('more/cells', heard ? heard + ' ' + t(heard === 1 ? 'cells.cell1' : 'cells.cells') : null, 'ok');
  cellUiButtons();
  cellUiRenderLookup();
}
const cellUiRenderSoon = moreThrottle(cellUiRender, 400);

function cellUiButtons() {
  const run = cellUiRunning() || !!(CELLUI.run && CELLUI.run.running);
  const b = document.getElementById('btn-cells');
  if (!b) return;
  b.textContent = t(run ? 'cells.stop' : 'cells.start');
  b.classList.toggle('recording', run);
  b.disabled = CELLUI.busy;
  $('#btn-cells-clear').disabled = CELLUI.busy || run;
  $('#btn-cells-export').disabled = CELLUI.busy || !(CELLUI.run && CELLUI.run.rows && CELLUI.run.rows.length);
}
SDR.onStatus.push(cellUiButtons);

// ======================================================================== tower positions (opt-in)

function cellUiMsg(id, text) { const e = $(id); if (e) e.textContent = text || ''; }

function cellUiLookupOn() { const c = document.getElementById('cellui-lookup'); return !!(c && c.checked); }

function cellUiProvider() { const s = document.getElementById('cellui-prov'); return s ? s.value : 'beacondb'; }

function cellUiKey() { try { return localStorage.getItem('sdr.cells.ocidkey') || ''; } catch (_) { return ''; } }

function cellUiRenderLookup() {
  const on = cellUiLookupOn();
  const opts = $('#cellui-lookup-opts');
  if (!opts) return;
  opts.hidden = !on;
  const lk = CELLUI.lookup;
  // a provider the edition cannot reach is shown but cannot be chosen
  const sel = $('#cellui-prov');
  if (lk && Array.isArray(lk.providers)) {
    lk.providers.forEach((p) => {
      const o = [...sel.options].find((x) => x.value === p.id);
      if (o) o.disabled = !p.available;
    });
    const cur = lk.providers.find((p) => p.id === sel.value);
    if (cur && !cur.available) { const alt = lk.providers.find((p) => p.available); if (alt) sel.value = alt.id; }
  }
  const prov = cellUiProvider();
  $('#cellui-key-wrap').hidden = prov !== 'opencellid';
  const chips = $('#cellui-lchips');
  chips.textContent = '';
  const lines = $('#cellui-lmsg');
  if (!on) {
    lines.textContent = t('cells.lookup.off');
  } else {
    const heard = lk ? lk.towers : 0, lte = lk ? lk.lte_cells : 0;
    const sites = CELLUI.sites;
    const near = sites.filter((s) => !s.suspect).length, far = sites.length - near;
    const wait = lk && lk.pending ? (lk.pending[prov] || 0) : 0;
    const none = Math.max(0, heard - sites.length - wait);
    chips.appendChild(cellChip(t('cells.lookup.state.heard', heard), 'dim'));
    chips.appendChild(cellChip(t('cells.lookup.state.found', near), near ? 'ok' : 'dim'));
    if (wait) chips.appendChild(cellChip(t('cells.lookup.state.wait', wait), 'dim'));
    if (none) chips.appendChild(cellChip(t('cells.lookup.state.none', none), 'dim'));
    if (far) chips.appendChild(cellChip(t('cells.lookup.state.far', far), 'warn'));
    if (lte) chips.appendChild(cellChip(t('cells.lookup.state.lte', lte), 'dim'));
    const bad = lk && lk.providers && lk.providers.find((p) => p.id === 'beacondb' && !p.available);
    lines.textContent = CELLUI.ask.busy ? t('cells.lookup.running') : CELLUI.ask.msg || (bad ? t('cells.lookup.nobeacon') : '');
  }
  const ask = $('#btn-cells-ask');
  ask.disabled = CELLUI.ask.busy || !on;
  const hm = $('#cellui-hmsg');
  hm.textContent = CELLUI.home ? t('cells.home.set') : t('cells.home.hint');
}

async function cellUiRefreshLookup() {
  try { CELLUI.lookup = await api('cells/lookup'); } catch (_) { /* no server yet */ }
}

async function cellUiRefreshSites() {
  try {
    const j = await api('cells/sites?suspect=1');
    CELLUI.sites = Array.isArray(j.sites) ? j.sites : [];
    CELLUI.home = j.home || null;
    CELLUI.attribution = j.attribution || [];
    CellSites.changed();
  } catch (_) { /* keep what is shown */ }
}

// Ask the database about every heard GSM tower that has no answer yet, a batch at a time. Only runs while the switch is on; the request
// says consent:true, which is what makes the server open a connection at all.
async function cellUiAsk() {
  if (CELLUI.ask.busy || !cellUiLookupOn()) return;
  const prov = cellUiProvider();
  const key = prov === 'opencellid' ? ($('#cellui-key').value.trim() || cellUiKey()) : '';
  if (prov === 'opencellid' && !key) { CELLUI.ask.msg = t('cells.lookup.needkey'); cellUiRenderLookup(); return; }
  CELLUI.ask.busy = true; CELLUI.ask.msg = ''; cellUiRenderLookup();
  let found = 0, notFound = 0, stop = '';
  try {
    for (let i = 0; i < 12 && cellUiLookupOn(); i++) {
      const body = { provider: prov, consent: true };
      if (key) body.key = key;
      const r = await api('cells/lookup', 'POST', body);
      found += r.found || 0; notFound += r.not_found || 0;
      if (r.stopped) { stop = r.stopped; break; }
      if (!r.asked || !r.remaining || (r.failed && !r.found && !r.not_found)) break;
    }
    CELLUI.ask.msg = stop === 'key' ? t('cells.lookup.stop.key') : stop === 'limit' ? t('cells.lookup.stop.limit') : stop === 'network' ? t('cells.lookup.stop.network') : t('cells.lookup.done', found, notFound);
  } catch (e) {
    CELLUI.ask.msg = t('cells.lookup.err', e.message);
  } finally {
    CELLUI.ask.busy = false;
    await cellUiRefreshLookup();
    await cellUiRefreshSites();
    cellUiRender();
  }
}

// ======================================================================== walk log (opt-in, this browser only: there is no network call in this block)

const CELLWALK = { on: false, watch: null, fix: null, last: new Map(), points: [], timer: null, err: '' };
const CELLWALK_KEY = 'sdr.cells.walk';

function cellWalkLoad() {
  try {
    const a = JSON.parse(localStorage.getItem(CELLWALK_KEY) || '[]');
    CELLWALK.points = Array.isArray(a) ? a.map((p) => CellLogic.cleanPoint(p)).filter(Boolean).slice(-CellLogic.MAX_WALK) : [];
  } catch (_) { CELLWALK.points = []; }
}

function cellWalkSave() {
  clearTimeout(CELLWALK.timer); CELLWALK.timer = null;
  for (let tries = 0; tries < 4; tries++) {
    try { localStorage.setItem(CELLWALK_KEY, JSON.stringify(CELLWALK.points)); return; } catch (_) {
      CELLWALK.points = CELLWALK.points.slice(Math.ceil(CELLWALK.points.length / 4)); // the storage is full: drop the oldest quarter
      cellUiMsg('#cellui-wmsg', t('cells.walk.full'));
    }
  }
}
function cellWalkSaveSoon() { if (!CELLWALK.timer) CELLWALK.timer = setTimeout(cellWalkSave, 4000); }

function cellWalkRender() {
  const on = CELLWALK.on;
  const chips = $('#cellui-wchips');
  chips.textContent = '';
  chips.appendChild(cellChip(t('cells.walk.n', CELLWALK.points.length), CELLWALK.points.length ? 'ok' : 'dim'));
  chips.appendChild(cellChip(t('cells.walk.cells', new Set(CELLWALK.points.map((p) => p.k)).size), 'dim'));
  if (on) chips.appendChild(cellChip(t('cells.walk.fix', CELLWALK.fix ? t('cells.walk.fix.ok', Number.isFinite(CELLWALK.fix.acc) ? Math.round(CELLWALK.fix.acc) : '?') : t('cells.walk.fix.none')), CELLWALK.fix ? 'ok' : 'warn'));
  $('#btn-cells-wgeo').disabled = !CELLWALK.points.length;
  $('#btn-cells-wcsv').disabled = !CELLWALK.points.length;
  $('#btn-cells-wclear').disabled = !CELLWALK.points.length;
  const m = $('#cellui-wmsg');
  if (!on && !m.textContent) m.textContent = t('cells.walk.off');
}

function cellWalkGeoErr(e) {
  return e && e.code === 1 ? t('cells.geo.denied') : t('cells.geo.fail', (e && e.message) || '');
}

function cellWalkStart() {
  if (!navigator.geolocation) { cellUiMsg('#cellui-wmsg', t('cells.geo.none')); $('#cellui-walkon').checked = false; return; }
  CELLWALK.on = true; CELLWALK.fix = null; CELLWALK.last.clear();
  cellUiMsg('#cellui-wmsg', t('cells.walk.stored'));
  CELLWALK.watch = navigator.geolocation.watchPosition((p) => {
    CELLWALK.fix = { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy, at: Date.now() };
    cellWalkRender();
  }, (e) => { CELLWALK.fix = null; cellUiMsg('#cellui-wmsg', cellWalkGeoErr(e)); cellWalkRender(); }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 });
  cellWalkRender();
}

function cellWalkStop() {
  CELLWALK.on = false;
  if (CELLWALK.watch !== null && navigator.geolocation) navigator.geolocation.clearWatch(CELLWALK.watch);
  CELLWALK.watch = null; CELLWALK.fix = null;
  cellWalkSave();
  cellUiMsg('#cellui-wmsg', '');
  cellWalkRender();
}

// log the identified cells of `rows` at the current position (called for every row that arrives and for the rows of a finished survey)
function cellWalkLog(rows) {
  if (!CELLWALK.on) return;
  const now = Date.now();
  let added = 0;
  for (const r of rows) {
    const pt = CellLogic.walkPoint(r, CELLWALK.fix, now);
    if (!pt || !CellLogic.shouldLog(CELLWALK.last.get(pt.k), pt)) continue;
    CELLWALK.last.set(pt.k, pt);
    CELLWALK.points.push(pt);
    added++;
  }
  if (!added) return;
  if (CELLWALK.points.length > CellLogic.MAX_WALK) CELLWALK.points.splice(0, CELLWALK.points.length - CellLogic.MAX_WALK);
  cellWalkSaveSoon();
  cellWalkRender();
}

function cellWalkDownload(name, mime, text) {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
function cellWalkStamp() { return new Date().toISOString().replace(/[-:]/g, '').replace(/\..*$/, '').replace('T', '-'); }

// ======================================================================== events and buttons

SDR.onEvent.cells = (m) => {
  if (!CELLUI.run) CELLUI.run = { plan: '', rows: [] };
  const run = CELLUI.run;
  run.running = !!m.running;
  if (typeof m.done === 'number') run.done = m.done;
  if (typeof m.total === 'number') run.total = m.total;
  if (m.current !== undefined) run.current = m.current;
  if (m.row) {
    const i = run.rows.findIndex((r) => r.tech === m.row.tech && r.band === m.row.band && (r.tech === 'LTE' ? r.pci === m.row.pci && Math.abs(r.freq_hz - m.row.freq_hz) < 1e5 : Math.abs(r.freq_hz - m.row.freq_hz) < 6e4));
    if (i >= 0) run.rows[i] = m.row; else run.rows.push(m.row);
    cellWalkLog([m.row]);
  }
  if (m.final) { cellUiAfterSurvey(); return; }
  cellUiRenderSoon();
};
SDR.onEvent.cells_clear = () => { CELLUI.run = null; CELLUI.sites = []; cellUiRender(); };
SDR.onEvent.cells_sites = () => { cellUiRefreshSites().then(cellUiRender); };

// a survey ended: reload the rows, log them (walk), and ask the database about new towers when the switch is on
async function cellUiAfterSurvey() {
  await cellUiRestore();
  const rows = CELLUI.run && Array.isArray(CELLUI.run.rows) ? CELLUI.run.rows : [];
  cellWalkLog(rows);
  if (cellUiLookupOn()) await cellUiAsk();
}

async function cellUiRestore() {
  try {
    const r = await api('cells');
    CELLUI.run = r.run;
    CELLUI.plans = r.plans || [];
    await Promise.all([cellUiRefreshLookup(), cellUiRefreshSites()]);
    cellUiRender();
  } catch (_) { /* no server yet: nothing to restore */ }
}
SDR.onReconnect.push(cellUiRestore);

async function cellUiLoadSource() {
  try { const j = await api('cells/plmn?codes=001-01'); CELLUI.opsrc = (j.data && j.data.retrieved) || ''; } catch (_) { /* optional */ }
}

SDR.onInit.push(() => {
  cellWalkLoad();
  cellUiLoadSource();
  cellUiRestore();
  const key = $('#cellui-key');
  key.value = cellUiKey();
  key.addEventListener('change', () => { try { localStorage.setItem('sdr.cells.ocidkey', key.value.trim()); } catch (_) { /* private mode */ } });
  $('#btn-cells-forgetkey').addEventListener('click', () => { key.value = ''; try { localStorage.removeItem('sdr.cells.ocidkey'); } catch (_) { /* nothing to forget */ } });
  $('#cellui-lookup').addEventListener('change', () => { cellUiMsg('#cellui-lmsg', ''); CELLUI.ask.msg = ''; cellUiRenderLookup(); if (cellUiLookupOn()) cellUiAsk(); });
  $('#cellui-prov').addEventListener('change', () => { CELLUI.ask.msg = ''; cellUiRenderLookup(); });
  $('#btn-cells-ask').addEventListener('click', () => { key.dispatchEvent(new Event('change')); cellUiAsk(); });
  $('#btn-cells-tclear').addEventListener('click', async () => {
    try { await api('cells/lookup/clear', 'POST', {}); CELLUI.sites = []; CELLUI.ask.msg = ''; await cellUiRefreshLookup(); CellSites.changed(); cellUiRender(); } catch (e) { cellUiMsg('#cellui-lmsg', e.message); }
  });
  $('#btn-cells-home').addEventListener('click', () => {
    if (!navigator.geolocation) { cellUiMsg('#cellui-hmsg', t('cells.geo.none')); return; }
    navigator.geolocation.getCurrentPosition(async (p) => {
      try { await api('home', 'POST', { lat: p.coords.latitude, lon: p.coords.longitude }); await cellUiRefreshSites(); cellUiRender(); } catch (e) { cellUiMsg('#cellui-hmsg', e.message); }
    }, (e) => cellUiMsg('#cellui-hmsg', cellWalkGeoErr(e)), { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 });
  });
  $('#cellui-walkon').addEventListener('change', (e) => { if (e.target.checked) cellWalkStart(); else cellWalkStop(); });
  $('#btn-cells-wgeo').addEventListener('click', () => cellWalkDownload('cells-walk-' + cellWalkStamp() + '.geojson', 'application/geo+json', JSON.stringify(CellLogic.toGeoJSON(CELLWALK.points)) + '\n'));
  $('#btn-cells-wcsv').addEventListener('click', () => cellWalkDownload('cells-walk-' + cellWalkStamp() + '.csv', 'text/csv', CellLogic.toCSV(CELLWALK.points)));
  $('#btn-cells-wclear').addEventListener('click', () => { CELLWALK.points = []; CELLWALK.last.clear(); cellWalkSave(); cellUiMsg('#cellui-wmsg', ''); cellWalkRender(); });
  cellWalkRender();

  $('#btn-cells').addEventListener('click', async () => {
    if (CELLUI.busy) return;
    CELLUI.busy = true; cellUiButtons();
    try {
      if (cellUiRunning() || (CELLUI.run && CELLUI.run.running)) {
        await api('stop', 'POST');
      } else {
        const body = { plan: $('#cellui-plan').value };
        const g = parseFloat($('#cellui-gain').value); if (Number.isFinite(g)) body.gain = g;
        const d = parseFloat($('#cellui-dwell').value); if (Number.isFinite(d)) body.dwell_s = d;
        const fs = $('#cellui-freq').value.trim();
        if (fs !== '') {
          const f = parseFloat(fs);
          if (!Number.isFinite(f)) { showBanner(t('cells.bad.freq')); return; }
          body.freq_hz = Math.round(f * 1e6);
        }
        showBanner('');
        await api('cells', 'POST', body);
        await cellUiRestore();
      }
    } catch (e) { showBanner(e.message); } finally { CELLUI.busy = false; cellUiButtons(); }
  });
  $('#btn-cells-clear').addEventListener('click', async () => {
    if (CELLUI.busy) return;
    CELLUI.busy = true; cellUiButtons();
    try { await api('cells/clear', 'POST', {}); showBanner(''); CELLUI.run = null; cellUiRender(); } catch (e) { showBanner(e.message); } finally { CELLUI.busy = false; cellUiButtons(); }
  });
  $('#btn-cells-export').addEventListener('click', async () => {
    if (CELLUI.busy) return;
    CELLUI.busy = true; cellUiButtons();
    try {
      const r = await fetch('/api/cells/export', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || r.statusText); }
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement('a'); a.href = url; a.download = 'cells.csv'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (e) { showBanner(e.message); } finally { CELLUI.busy = false; cellUiButtons(); }
  });
  cellUiRender();
});
