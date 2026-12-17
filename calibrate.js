// Frequency calibration (More > Calibration): measures the dongle's crystal error in ppm against FM stereo pilots (sample clock) and GSM
// frequency-correction bursts (tuner clock), and applies it only when the user presses Apply. The maths is in the Go backend
// (internal/calib, internal/server/calibrate.go); this file calls /api/calibrate* and draws. Everything that came from the air or from
// the server's own notes goes into the page with textContent only. See docs/CALIBRATION.md.
'use strict';

addStrings({
  'more.calib': 'Calibration',
  'calib.h': 'Frequency calibration',
  'calib.help': 'Every dongle has a small error in its crystal, written in ppm (parts per million): 1 ppm is 100 Hz at 100 MHz and 1 kHz at 1 GHz. Cheap dongles are off by 20 to 100 ppm. This card measures the error against two references that are very accurate: the 19 kHz stereo pilot of FM stations (it gives the error of the sample clock) and the frequency-correction burst of GSM base stations (it gives the error of the tuner). Nothing is changed until you press Apply.',
  'calib.warn': 'Starting a measurement stops whatever the radio is doing. A dongle can have two different crystals (sample clock and tuner): then the two numbers differ and one correction cannot fix both. The card says so and refuses to apply.',
  'calib.gain': 'Gain (dB)',
  'calib.fmfreq': 'FM station (MHz, empty = search the band)',
  'calib.gsmfreq': 'GSM frequency (MHz, empty = search 925 to 960 MHz)',
  'calib.fm': 'Measure (FM)',
  'calib.gsm': 'Measure (GSM)',
  'calib.stop': 'Stop',
  'calib.apply': 'Apply',
  'calib.reset': 'Reset to 0',
  'calib.check': 'Check: measure with the stored correction on (the answer should then be near 0)',
  'calib.set.l': 'Set by hand (ppm)',
  'calib.set': 'Set',
  'calib.stored.none': 'Stored correction: none (0 ppm). It is lost when the program restarts.',
  'calib.stored.measured': 'Stored correction: {0} ppm, from a measurement. It is applied every time the radio is opened, until the program restarts.',
  'calib.stored.manual': 'Stored correction: {0} ppm, set by hand. It is applied every time the radio is opened, until the program restarts.',
  'calib.out.h': 'Result',
  'calib.none': 'No measurement yet.',
  'calib.p.scan': 'Searching the band for strong signals.',
  'calib.p.station': 'Measuring station {0} of at most {1}.',
  'calib.p.capture': 'Recording and measuring.',
  'calib.p.gsm': 'Measuring GSM window {0} of {1}.',
  'calib.sample': 'Sample clock (FM pilots)',
  'calib.tuner': 'Tuner clock (GSM)',
  'calib.clocks': 'Do the two clocks agree?',
  'calib.clock.v': '{0} ppm ± {1} (from {2} of {3}; spread {4} ppm), {5}',
  'calib.reliable': 'reliable',
  'calib.unreliable': 'not reliable',
  'calib.notmeasured': 'not measured',
  'calib.clocks.same': 'Yes: one number fixes both',
  'calib.clocks.different': 'No: two different crystals, one number cannot fix both',
  'calib.clocks.unchecked': 'Not checked (only one of them was measured)',
  'calib.plan.have': 'Apply would set {0} ppm ({1}).',
  'calib.plan.refused': 'Apply is not allowed: {0}',
  'calib.plan.none': 'There is no number to apply: {0}',
  'calib.src.tuner': 'the tuner clock',
  'calib.src.sample': 'the sample clock',
  'calib.src.both': 'both clocks agree',
  'calib.applied': 'This measurement was applied.',
  'calib.during': 'Measured with {0} ppm already applied: the answer is what is left over.',
  'calib.fm.h': 'FM stations',
  'calib.gsm.h': 'GSM base stations',
  'calib.st.f': 'Frequency (MHz)',
  'calib.st.status': 'Result',
  'calib.st.pilot': 'Pilot (Hz)',
  'calib.st.ppm': 'ppm',
  'calib.st.sig': '± ppm',
  'calib.st.snr': 'Pilot over noise (dB)',
  'calib.st.q': 'Quality',
  'calib.st.note': 'Note',
  'calib.st.ok': 'measured',
  'calib.st.no_pilot': 'no pilot (mono or too weak)',
  'calib.st.unstable': 'pilot unstable',
  'calib.st.poor': 'too noisy',
  'calib.st.odd_pilot': 'odd 19 kHz tone',
  'calib.st.ambiguous': 'channel unclear',
  'calib.st.not_fcch': 'not a GSM signal',
  'calib.q.good': 'good',
  'calib.q.fair': 'fair',
  'calib.q.poor': 'poor',
  'calib.q.none': '–',
  'calib.outlier': 'differs from the others',
  'calib.fm.none': 'No FM station measured yet.',
  'calib.gsm.none': 'No GSM base station measured yet.',
  'calib.gc.f': 'Channel (MHz)',
  'calib.gc.bursts': 'Bursts (fitted / heard)',
  'calib.gc.scatter': 'Scatter (Hz)',
  'calib.gc.err': 'Tone error (Hz)',
  'calib.read': 'How to read this: the 19 kHz pilot of a station is made by the station itself, so it shows the dongle\'s sample clock; stations are not perfect, which is why at least two that agree within 3 ppm are required. A GSM base station is accurate to 0.05 ppm, so its correction burst shows the tuner clock; at least two base stations within 1 ppm of each other are required. The station carriers themselves are only good to about 2 kHz and are used only as a warning.',
});

const CB = { res: null, stored: 0, storedSrc: '', busy: false, prog: null, part: null };

ExtUI.sub('more', 'calib', 'more.calib', 'calibrate');

ExtUI.card({ tab: 'more', sub: 'calib', side: 'aside', id: 'cb-ctl', title: 'calib.h', html: `
  <div class="hint" data-i18n="calib.help"></div>
  <div class="hint warn" data-i18n="calib.warn"></div>
  <div class="hint" id="cb-stored"></div>
  <label><span data-i18n="calib.gain"></span><input id="cb-gain" data-persist type="number" inputmode="numeric" min="0" max="50" step="1" value="35"></label>
  <label><span data-i18n="calib.fmfreq"></span><input id="cb-fmfreq" data-persist type="number" inputmode="decimal" min="24" max="1766" step="any"></label>
  <label><span data-i18n="calib.gsmfreq"></span><input id="cb-gsmfreq" data-persist type="number" inputmode="decimal" min="24" max="1766" step="any"></label>
  <label class="chk"><input id="cb-check" type="checkbox"> <span data-i18n="calib.check"></span></label>
  <div class="btns">
    <button id="btn-cb-fm" class="primary" data-i18n="calib.fm"></button>
    <button id="btn-cb-gsm" class="primary" data-i18n="calib.gsm"></button>
    <button id="btn-cb-stop" data-i18n="calib.stop"></button>
  </div>
  <div class="btns">
    <button id="btn-cb-apply" data-i18n="calib.apply"></button>
    <button id="btn-cb-reset" data-i18n="calib.reset"></button>
  </div>
  <div class="row2">
    <label><span data-i18n="calib.set.l"></span><input id="cb-set" type="number" inputmode="decimal" min="-300" max="300" step="1"></label>
    <div class="btns one"><button id="btn-cb-set" data-i18n="calib.set"></button></div>
  </div>` });

ExtUI.card({ tab: 'more', sub: 'calib', side: 'main', id: 'cb-view', title: 'calib.out.h', html: `
  <div class="hint" id="cb-state" data-i18n="calib.none"></div>
  <dl class="kv" id="cb-sum"></dl>
  <div class="hint" id="cb-plan"></div>
  <div class="hint warn" id="cb-flags"></div>
  <h2 data-i18n="calib.fm.h"></h2>
  <div class="tbl-wrap tbl-cards">
    <table id="cb-fmtbl"><thead><tr>
      <th data-i18n="calib.st.f"></th><th class="l" data-i18n="calib.st.status"></th><th data-i18n="calib.st.pilot"></th><th data-i18n="calib.st.ppm"></th><th data-i18n="calib.st.sig"></th>
      <th data-i18n="calib.st.snr"></th><th class="l" data-i18n="calib.st.q"></th><th class="l" data-i18n="calib.st.note"></th>
    </tr></thead><tbody></tbody></table>
  </div>
  <div class="hint" id="cb-fmnone" data-i18n="calib.fm.none"></div>
  <h2 data-i18n="calib.gsm.h"></h2>
  <div class="tbl-wrap tbl-cards">
    <table id="cb-gsmtbl"><thead><tr>
      <th data-i18n="calib.gc.f"></th><th class="l" data-i18n="calib.st.status"></th><th data-i18n="calib.st.ppm"></th><th data-i18n="calib.st.sig"></th><th data-i18n="calib.gc.bursts"></th>
      <th data-i18n="calib.gc.scatter"></th><th data-i18n="calib.gc.err"></th><th class="l" data-i18n="calib.st.note"></th>
    </tr></thead><tbody></tbody></table>
  </div>
  <div class="hint" id="cb-gsmnone" data-i18n="calib.gsm.none"></div>
  <div class="hint" data-i18n="calib.read"></div>` });

function cbRunning() { return !!(S.status && S.status.state === 'calibrate'); }
function cbNum(sel) { const v = parseFloat($(sel).value); return Number.isFinite(v) ? v : undefined; }
function cbMHz(sel) { const v = cbNum(sel); return v === undefined ? undefined : Math.round(v * 1e6); }
function cbFix(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v.toFixed(d) : '–'; }
function cbPPM(v, d) { return typeof v === 'number' && Number.isFinite(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d) : '–'; }
// two significant digits for an uncertainty
function cbSig(v) { return typeof v === 'number' && Number.isFinite(v) ? (v >= 10 ? v.toFixed(0) : v >= 1 ? v.toFixed(1) : v >= 0.1 ? v.toFixed(2) : v.toFixed(3)) : '–'; }
function cbWord(prefix, key) { const k = prefix + key; const s = t(k); return s === k ? String(key) : s; }

// The buttons follow one rule: nothing that starts or changes something is enabled while a request is on its way or a measurement runs.
function cbBtns() {
  const run = cbRunning(), lock = CB.busy || run;
  const a = CB.res && CB.res.apply;
  const dis = (id, v) => { const b = $(id); if (b) b.disabled = !!v; };
  dis('#btn-cb-fm', lock);
  dis('#btn-cb-gsm', lock);
  dis('#btn-cb-stop', !run);
  dis('#btn-cb-apply', lock || !(a && a.have && a.ok) || (a && a.ppm === CB.stored && CB.storedSrc === 'measured'));
  dis('#btn-cb-reset', lock);
  dis('#btn-cb-set', lock || !Number.isFinite(parseFloat($('#cb-set').value)));
  ['fm', 'gsm'].forEach((k) => { const b = $('#btn-cb-' + k); if (b) b.classList.toggle('recording', run); });
}
SDR.onStatus.push(cbBtns);

function cbClockText(c) {
  if (!c) return t('calib.notmeasured');
  return t('calib.clock.v', cbPPM(c.ppm, 2), cbSig(c.sigma_ppm), c.used, c.n, cbFix(c.spread_ppm, 2), t(c.reliable ? 'calib.reliable' : 'calib.unreliable'));
}

function cbFMRows(list, outlierWord) {
  return (list || []).map((s) => {
    const note = [s.note || '', s.outlier ? outlierWord : ''].filter(Boolean).join(' ');
    return [cbFix(s.freq_hz / 1e6, 3), cbWord('calib.st.', s.status), s.pilot_hz ? cbFix(s.pilot_hz, 3) : '–',
      s.ppm === null || s.ppm === undefined ? '–' : cbPPM(s.ppm, 2), s.ppm === null || s.ppm === undefined ? '–' : cbSig(s.sigma_ppm),
      s.pilot_hz || s.pilot_snr_db ? cbFix(s.pilot_snr_db, 0) : '–', cbWord('calib.q.', s.quality || 'none'), note];
  });
}

function cbGSMRows(list, outlierWord) {
  return (list || []).map((c) => {
    const has = c.ppm !== null && c.ppm !== undefined;
    const note = [c.note || '', c.outlier ? outlierWord : ''].filter(Boolean).join(' ');
    return [c.carrier_hz ? cbFix(c.carrier_hz / 1e6, 1) : cbFix((c.tone_hz || 0) / 1e6, 3), cbWord('calib.st.', c.status), has ? cbPPM(c.ppm, 3) : '–', has ? cbSig(c.sigma_ppm) : '–',
      (c.used || 0) + ' / ' + (c.bursts || 0), cbFix(c.scatter_hz, 0), c.carrier_hz ? cbFix(c.err_hz, 0) : '–', note];
  });
}

function cbStoredText() {
  const k = CB.stored === 0 ? 'calib.stored.none' : CB.storedSrc === 'manual' ? 'calib.stored.manual' : 'calib.stored.measured';
  return t(k, CB.stored);
}

function cbRender() {
  const r = CB.res;
  $('#cb-stored').textContent = cbStoredText();
  const ow = t('calib.outlier');
  const part = !r && CB.part;
  moreFill($('#cb-fmtbl'), cbFMRows(r ? r.stations : part && part.stations, ow));
  moreFill($('#cb-gsmtbl'), cbGSMRows(r ? r.carriers : part && part.carriers, ow));
  $('#cb-fmnone').hidden = $('#cb-fmtbl tbody').rows.length > 0;
  $('#cb-gsmnone').hidden = $('#cb-gsmtbl tbody').rows.length > 0;
  const dl = $('#cb-sum');
  dl.textContent = '';
  const kv = (k, v) => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v; dl.appendChild(dt); dl.appendChild(dd); };
  let state = t('calib.none');
  if (CB.prog && cbRunning()) {
    const p = CB.prog;
    state = p.step === 'scan' ? t('calib.p.scan') : p.step === 'station' ? t('calib.p.station', p.done, p.of) : p.step === 'gsm' ? t('calib.p.gsm', p.done, p.of) : t('calib.p.capture');
  } else if (cbRunning()) state = t('calib.p.capture');
  else if (r) state = new Date(r.at).toLocaleTimeString() + ' · ' + r.method.toUpperCase() + ' · ' + r.seconds + ' s';
  $('#cb-state').textContent = state;
  if (r) {
    kv(t('calib.sample'), cbClockText(r.sample));
    kv(t('calib.tuner'), cbClockText(r.tuner));
    kv(t('calib.clocks'), t('calib.clocks.' + (r.clocks || 'unchecked')));
    if (r.ppm_during) kv('', t('calib.during', r.ppm_during));
    if (r.applied) kv('', t('calib.applied'));
  }
  const a = r && r.apply;
  const plan = $('#cb-plan');
  if (!a) plan.textContent = '';
  else if (a.have && a.ok) plan.textContent = t('calib.plan.have', a.ppm, cbWord('calib.src.', a.source));
  else if (a.have) plan.textContent = t('calib.plan.refused', a.why || '');
  else plan.textContent = t('calib.plan.none', a.why || '');
  $('#cb-flags').textContent = r && r.flags ? r.flags.join(' ') : '';
  cbBtns();
}

function cbState(s) {
  if (!s) return;
  CB.stored = s.stored_ppm || 0;
  CB.storedSrc = (s.stored && s.stored.source) || '';
}

SDR.onEvent.calibrate = (m) => {
  if (m.state) cbState(m.state);
  if (m.cleared) { CB.res = null; CB.part = null; CB.prog = null; }
  else if (m.result) { CB.res = m.result; CB.prog = null; CB.part = null; }
  else if (m.progress) { CB.prog = m.progress; CB.res = null; CB.part = { stations: m.stations, carriers: m.carriers }; }
  cbRender();
};

async function cbRefresh() {
  try {
    const r = await api('calibrate');
    cbState(r);
    if (r.last) { CB.res = r.last; CB.part = null; } else if (!cbRunning()) CB.res = null;
  } catch (_) { return; }
  cbRender();
}
SDR.onReconnect.push(cbRefresh);

async function cbStart(method) {
  if (CB.busy || cbRunning()) return;
  const body = { method, corrected: $('#cb-check').checked };
  const g = cbNum('#cb-gain');
  if (g !== undefined) body.gain = g;
  const f = cbMHz(method === 'gsm' ? '#cb-gsmfreq' : '#cb-fmfreq');
  if (f !== undefined) body.freq_hz = f;
  CB.busy = true; CB.res = null; CB.part = null; CB.prog = null;
  cbRender();
  try { await api('calibrate', 'POST', body); } catch (e) { showBanner(e.message); } finally { CB.busy = false; cbBtns(); }
}

async function cbCall(path, body) {
  if (CB.busy) return;
  CB.busy = true; cbBtns();
  try { cbState(await api('calibrate/' + path, 'POST', body || {})); } catch (e) { showBanner(e.message); } finally { CB.busy = false; }
  if (path === 'clear') { CB.res = null; CB.part = null; }
  cbRender();
}

SDR.onInit.push(() => {
  $('#btn-cb-fm').addEventListener('click', () => cbStart('fm'));
  $('#btn-cb-gsm').addEventListener('click', () => cbStart('gsm'));
  $('#btn-cb-stop').addEventListener('click', () => api('stop', 'POST').catch((e) => showBanner(e.message)));
  $('#btn-cb-apply').addEventListener('click', () => cbCall('apply'));
  $('#btn-cb-reset').addEventListener('click', () => cbCall('clear'));
  $('#btn-cb-set').addEventListener('click', () => { const v = cbNum('#cb-set'); if (v !== undefined) cbCall('set', { ppm: v }); });
  $('#cb-set').addEventListener('input', cbBtns);
  cbRefresh();
});
