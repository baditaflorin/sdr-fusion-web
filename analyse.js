// Unknown-signal toolbox (More > Unknown): burst logger, frame analyser, modulation classifier, LoRa census, Morse decoder.
// The maths is all in the Go backend (internal/unknown, modclass, lora, cw); this file calls /api/* and draws. Everything decoded from the
// air goes into the page with textContent only. See docs/ANALYSE.md.
'use strict';

addStrings({
  'more.unk': 'Unknown',
  // logger
  'unknown.h': 'Unknown signal logger',
  'unknown.freq': 'Frequency (MHz)',
  'unknown.rate': 'Sample rate',
  'unknown.rate.250000': '0.25 MS/s',
  'unknown.rate.1024000': '1.024 MS/s',
  'unknown.rate.2400000': '2.4 MS/s',
  'unknown.gain': 'Gain (dB)',
  'unknown.start': 'Start logging',
  'unknown.stop': 'Stop',
  'unknown.clear': 'Clear',
  'unknown.help': 'Listens at one frequency, cuts out every burst, measures it (bandwidth, modulation, bit rate, line code) and reads its bytes. Bursts that look alike are grouped. Use a rate that is a little above the width of the signal: 1.024 MS/s shows about 800 kHz around the frequency.',
  'unknown.view.h': 'Bursts heard',
  'unknown.state': '{0} s listened, noise {1} dBFS, {2} bursts logged{3}.',
  'unknown.weak': ', {0} too weak to read',
  'unknown.cont': 'A signal that never stops occupies the channel: its bursts are not logged (look for a quiet channel or a narrower rate).',
  'unknown.warm': 'Measuring the noise floor (about 2 s).',
  'unknown.none': 'No bursts yet.',
  'unknown.cl.h': 'Groups of bursts that look alike',
  'unknown.cl.n': 'Bursts',
  'unknown.cl.mod': 'Modulation',
  'unknown.cl.off': 'Offset (kHz)',
  'unknown.cl.bw': 'Width (kHz)',
  'unknown.cl.rate': 'Rate (baud)',
  'unknown.cl.dev': 'Deviation (kHz)',
  'unknown.cl.int': 'Every (ms)',
  'unknown.cl.dur': 'Length (ms)',
  'unknown.cl.diff': 'Bits that differ',
  'unknown.b.h': 'Last bursts',
  'unknown.b.id': '#',
  'unknown.b.t': 'Time',
  'unknown.b.f': 'Freq (MHz)',
  'unknown.b.dur': 'ms',
  'unknown.b.snr': 'SNR (dB)',
  'unknown.b.mod': 'Modulation',
  'unknown.b.rate': 'Baud',
  'unknown.b.cl': 'Group',
  'unknown.b.hex': 'Bytes',
  'unknown.sel.h': 'Selected burst',
  'unknown.sel.none': 'Click a burst in the table to see how it was read.',
  'unknown.sel.code': 'Line code',
  'unknown.sel.pre': 'Preamble',
  'unknown.sel.pre.v': '{0} bits',
  'unknown.sel.dev': 'Deviation',
  'unknown.sel.idx': 'Modulation index',
  'unknown.sel.raw': 'Rate measured / snapped',
  'unknown.sel.int': 'Since the one before',
  'unknown.sel.notes': 'Notes',
  'unknown.sel.alt': 'Other readings of the same chips',
  'unknown.dl': 'Download IQ (cu8)',
  'unknown.save': 'Save to recordings',
  'unknown.saved': 'Saved {0} (with a .json file next to it) in {1}.',
  'unknown.toframes': 'Send the bytes of this group to the frame analyser',
  'unknown.cleared': 'Cleared.',
  // frame analyser
  'frames.h': 'Frame analyser',
  'frames.help': 'Paste frames as hex, one per line (spaces, colons and 0x are fine). Give it at least 5 to 10 frames of the same kind: it looks for a checksum (68 known CRCs, sums, XOR, unknown polynomials), a line code (Manchester, NRZI) and whitening, and says which bytes are counters, constants or the checksum.',
  'frames.ph': 'AA AA 90 4E 08 2F 9D 25 ...',
  'frames.go': 'Analyse',
  'frames.out.h': 'What the frames look like',
  'frames.wait': 'Working. A few frames take seconds, hundreds of long frames up to a minute.',
  'frames.n': '{0} frames, {1} different, lengths: {2}',
  'frames.verdict': 'Verdict',
  'frames.transform': 'Read after',
  'frames.cand.h': 'Checksums that fit',
  'frames.cand.name': 'Name',
  'frames.cand.where': 'Data starts',
  'frames.cand.from': 'byte {0}',
  'frames.cand.chk': 'Check bytes',
  'frames.cand.fit': 'Fits',
  'frames.cand.p': 'Chance of a lucky fit',
  'frames.cand.detail': 'Detail',
  'frames.cand.none': 'No checksum was found below the 1 in 1000 limit.',
  'frames.fields.h': 'Field map',
  'frames.f.at': 'Byte',
  'frames.f.len': 'Bytes',
  'frames.f.kind': 'Kind',
  'frames.f.val': 'First frame',
  'frames.f.note': 'Note',
  'frames.dec.h': 'Frames after the transform',
  'frames.notes': 'Notes',
  'frames.few': 'Enter some hex first.',
  // classifier
  'modclass.h': 'Modulation classifier',
  'modclass.freq': 'Frequency (MHz)',
  'modclass.gain': 'Gain (dB)',
  'modclass.sec': 'Capture (s)',
  'modclass.go': 'Classify',
  'modclass.stop': 'Stop',
  'modclass.help': 'Records 1 to 3 seconds at 1.024 MS/s and gives the probability of each class: AM, narrow and wide FM, OOK, FSK, PSK/QAM, OFDM, LoRa, a plain carrier, pulses, noise. The probabilities are a guess from 18 measurements of the signal, made on synthetic signals and a few real captures. A signal outside the classes will still be put in one.',
  'modclass.out.h': 'Class probabilities',
  'modclass.none': 'No capture yet.',
  'modclass.best': 'Most likely: {0} ({1} % of the windows agree, {2} windows).',
  'modclass.working': 'Recording and measuring.',
  'modclass.feat': 'Measurements',
  // LoRa
  'lora.h': 'LoRa census',
  'lora.plan': 'Channel plan',
  'lora.plan.eu868': 'LoRaWAN EU868 (868.1, .3, .5 MHz)',
  'lora.plan.eu868-meshtastic': 'Meshtastic EU 868 (frequencies not checked)',
  'lora.plan.lora-aprs-433': 'LoRa APRS 433.775 MHz',
  'lora.plan.eu433-meshtastic': 'Meshtastic EU 433 (frequencies not checked)',
  'lora.plan.sigfox-868': '868 MHz band: LoRa and Sigfox-like bursts',
  'lora.freq': 'Centre frequency (MHz, empty = from the plan)',
  'lora.gain': 'Gain (dB)',
  'lora.sec': 'Listen for (s)',
  'lora.go': 'Listen',
  'lora.stop': 'Stop',
  'lora.help': 'Listens for a few seconds, finds LoRa preambles on the plan channels at every spreading factor, decodes the header and payload and counts other bursts (very narrow and long: Sigfox-like). Payloads are never decrypted. This receiver has been checked only against its own LoRa generator, not against a real node: see docs/ANALYSE.md.',
  'lora.out.h': 'LoRa on the air',
  'lora.none': 'Nothing listened yet.',
  'lora.prog': 'Recording: {0} of {1} s.',
  'lora.work': 'Reading the recording (a few seconds).',
  'lora.sum': '{0} s at {1} MHz: {2} LoRa frames, {3} Sigfox-like bursts, {4} other bursts.',
  'lora.rows.h': 'Channel and spreading factor',
  'lora.r.ch': 'Channel (MHz)',
  'lora.r.bw': 'BW (kHz)',
  'lora.r.sf': 'SF',
  'lora.r.heard': 'Preambles',
  'lora.r.dec': 'Header ok',
  'lora.r.crc': 'CRC ok',
  'lora.r.snr': 'SNR (dB)',
  'lora.fr.h': 'Frames',
  'lora.f.t': 'Time (s)',
  'lora.f.ch': 'Channel (MHz)',
  'lora.f.sf': 'SF / CR',
  'lora.f.sync': 'Sync',
  'lora.f.snr': 'SNR (dB)',
  'lora.f.cfo': 'Offset (kHz)',
  'lora.f.st': 'Header / CRC',
  'lora.f.what': 'What it is',
  'lora.f.hex': 'Payload (hex)',
  'lora.f.ok': 'ok',
  'lora.f.bad': 'failed',
  'lora.f.nocrc': 'none',
  'lora.fr.none': 'No LoRa frame decoded.',
  'lora.oth.h': 'Other bursts',
  'lora.o.f': 'Freq (MHz)',
  'lora.o.bw': 'Width (kHz)',
  'lora.o.t': 'Time (s)',
  'lora.o.dur': 'Length (s)',
  'lora.o.kind': 'Kind',
  'lora.missed': 'Outside the capture window: {0}.',
  'lora.notes': 'Notes',
  // Morse
  'morse.h': 'Morse decoder',
  'morse.freq': 'Frequency (MHz)',
  'morse.mode': 'Mode',
  'morse.mode.usb': 'Tone in an SSB receiver (USB)',
  'morse.mode.am': 'Keyed carrier (on-off)',
  'morse.mode.fm': 'Tone on an FM carrier',
  'morse.tone': 'Tone / carrier offset (Hz, empty = find it)',
  'morse.wpm': 'Speed (wpm, empty = measure it)',
  'morse.gain': 'Gain (dB)',
  'morse.start': 'Start',
  'morse.stop': 'Stop',
  'morse.help': 'Decodes any Morse signal, not only a navigation beacon. USB: the signal is a tone some hundreds of Hz above the frequency you enter. Keyed carrier: the carrier itself is switched on and off (offset from the frequency, up to ±4.5 kHz). FM: a tone keyed on an FM carrier. With the offset empty the first 1.4 s are used to find the strongest narrow peak. The dongle is tuned 25 kHz below the frequency to keep the carrier away from its centre spike.',
  'morse.out.h': 'Morse text',
  'morse.wait': 'Listening for a tone or carrier (first 1.4 s).',
  'morse.nokey': 'Locked, but no keying yet. A key-down level at least 12 dB over key-up is needed.',
  'morse.info': 'Tone {0} Hz{1}, {2} wpm, key contrast {3} dB, {4} s heard.',
  'morse.info.auto': ' (found)',
  'morse.empty': 'Nothing decoded yet.',
});

const AN = { uk: null, sel: 0, selBurst: null, mc: null, lr: null, lrState: '', mo: null };

ExtUI.sub('more', 'unk', 'more.unk', 'unknown modclass lora morse');

// ---------- cards ----------
ExtUI.card({ tab: 'more', sub: 'unk', side: 'aside', id: 'uk-ctl', title: 'unknown.h', html: `
  <label><span data-i18n="unknown.freq"></span><input id="uk-freq" data-persist type="number" inputmode="decimal" min="24" max="1766" step="any" value="868.55"></label>
  <div class="row2">
    <label><span data-i18n="unknown.rate"></span>
      <select id="uk-rate" data-persist>
        <option value="250000" data-i18n="unknown.rate.250000"></option>
        <option value="1024000" data-i18n="unknown.rate.1024000" selected></option>
        <option value="2400000" data-i18n="unknown.rate.2400000"></option>
      </select></label>
    <label><span data-i18n="unknown.gain"></span><input id="uk-gain" data-persist type="number" inputmode="numeric" min="0" max="50" step="1" value="40"></label>
  </div>
  <div class="btns">
    <button id="btn-unknown" class="primary" data-i18n="unknown.start"></button>
    <button id="btn-unknown-clear" data-i18n="unknown.clear"></button>
  </div>
  <div class="hint" data-i18n="unknown.help"></div>` });

ExtUI.card({ tab: 'more', sub: 'unk', side: 'main', id: 'uk-view', title: 'unknown.view.h', html: `
  <div class="hint" id="uk-state"></div>
  <div class="hint warn" id="uk-warn" hidden></div>
  <h2 data-i18n="unknown.cl.h"></h2>
  <div class="tbl-wrap tbl-cards">
    <table id="uk-cl"><thead><tr>
      <th data-i18n="unknown.cl.n"></th><th class="l" data-i18n="unknown.cl.mod"></th><th data-i18n="unknown.cl.off"></th><th data-i18n="unknown.cl.bw"></th>
      <th data-i18n="unknown.cl.rate"></th><th data-i18n="unknown.cl.dev"></th><th data-i18n="unknown.cl.dur"></th><th data-i18n="unknown.cl.int"></th><th data-i18n="unknown.cl.diff"></th>
    </tr></thead><tbody></tbody></table>
  </div>
  <h2 data-i18n="unknown.b.h"></h2>
  <div class="tbl-wrap tbl-cards">
    <table id="uk-tbl"><thead><tr>
      <th data-i18n="unknown.b.id"></th><th data-i18n="unknown.b.t"></th><th data-i18n="unknown.b.f"></th><th data-i18n="unknown.b.dur"></th><th data-i18n="unknown.b.snr"></th>
      <th class="l" data-i18n="unknown.b.mod"></th><th data-i18n="unknown.b.rate"></th><th data-i18n="unknown.b.cl"></th><th class="l" data-i18n="unknown.b.hex"></th>
    </tr></thead><tbody></tbody></table>
  </div>
  <div class="hint" id="uk-none" data-i18n="unknown.none"></div>
  <h2 data-i18n="unknown.sel.h"></h2>
  <div class="hint" id="uk-selnone" data-i18n="unknown.sel.none"></div>
  <dl class="kv" id="uk-sel"></dl>
  <pre id="uk-selhex" class="hint" style="white-space:pre-wrap;word-break:break-all"></pre>
  <div class="btns" id="uk-selbtn" hidden>
    <button id="btn-uk-dl" data-i18n="unknown.dl"></button>
    <button id="btn-uk-save" data-i18n="unknown.save"></button>
    <button id="btn-uk-frames" data-i18n="unknown.toframes"></button>
  </div>` });

ExtUI.card({ tab: 'more', sub: 'unk', side: 'aside', id: 'fa-ctl', title: 'frames.h', html: `
  <textarea id="fa-in" rows="8" spellcheck="false" autocomplete="off" data-i18n-ph="frames.ph" style="width:100%;font-family:ui-monospace,monospace"></textarea>
  <div class="btns one"><button id="btn-fa" class="primary" data-i18n="frames.go"></button></div>
  <div class="hint" data-i18n="frames.help"></div>` });

ExtUI.card({ tab: 'more', sub: 'unk', side: 'main', id: 'fa-view', title: 'frames.out.h', html: `
  <div class="hint" id="fa-state"></div>
  <dl class="kv" id="fa-sum"></dl>
  <h2 data-i18n="frames.cand.h"></h2>
  <div class="tbl-wrap tbl-cards">
    <table id="fa-cand"><thead><tr>
      <th class="l" data-i18n="frames.cand.name"></th><th data-i18n="frames.cand.where"></th><th data-i18n="frames.cand.chk"></th><th data-i18n="frames.cand.fit"></th>
      <th data-i18n="frames.cand.p"></th><th class="l" data-i18n="frames.cand.detail"></th>
    </tr></thead><tbody></tbody></table>
  </div>
  <h2 data-i18n="frames.fields.h"></h2>
  <div class="tbl-wrap tbl-cards">
    <table id="fa-fld"><thead><tr>
      <th data-i18n="frames.f.at"></th><th data-i18n="frames.f.len"></th><th class="l" data-i18n="frames.f.kind"></th><th class="l" data-i18n="frames.f.val"></th><th class="l" data-i18n="frames.f.note"></th>
    </tr></thead><tbody></tbody></table>
  </div>
  <h2 data-i18n="frames.dec.h"></h2>
  <pre id="fa-dec" class="hint" style="white-space:pre-wrap;word-break:break-all"></pre>
  <div class="hint warn" id="fa-notes"></div>` });

ExtUI.card({ tab: 'more', sub: 'unk', side: 'aside', id: 'mc-ctl', title: 'modclass.h', html: `
  <label><span data-i18n="modclass.freq"></span><input id="mc-freq" data-persist type="number" inputmode="decimal" min="24" max="1766" step="any" value="868.55"></label>
  <div class="row2">
    <label><span data-i18n="modclass.gain"></span><input id="mc-gain" data-persist type="number" inputmode="numeric" min="0" max="50" step="1" value="40"></label>
    <label><span data-i18n="modclass.sec"></span><input id="mc-sec" data-persist type="number" inputmode="decimal" min="1" max="3" step="0.5" value="2"></label>
  </div>
  <div class="btns one"><button id="btn-modclass" class="primary" data-i18n="modclass.go"></button></div>
  <div class="hint" data-i18n="modclass.help"></div>` });

ExtUI.card({ tab: 'more', sub: 'unk', side: 'main', id: 'mc-view', title: 'modclass.out.h', html: `
  <div class="canvas-wrap"><canvas id="mc-bars" data-h="300" data-hm="260" height="300"></canvas></div>
  <div class="hint" id="mc-state" data-i18n="modclass.none"></div>
  <div class="hint warn" id="mc-notes"></div>
  <h2 data-i18n="modclass.feat"></h2>
  <dl class="kv" id="mc-feat"></dl>` });

ExtUI.card({ tab: 'more', sub: 'unk', side: 'aside', id: 'lr-ctl', title: 'lora.h', html: `
  <label><span data-i18n="lora.plan"></span>
    <select id="lr-plan" data-persist>
      <option value="eu868" data-i18n="lora.plan.eu868"></option>
      <option value="eu868-meshtastic" data-i18n="lora.plan.eu868-meshtastic"></option>
      <option value="lora-aprs-433" data-i18n="lora.plan.lora-aprs-433"></option>
      <option value="eu433-meshtastic" data-i18n="lora.plan.eu433-meshtastic"></option>
      <option value="sigfox-868" data-i18n="lora.plan.sigfox-868"></option>
    </select></label>
  <label><span data-i18n="lora.freq"></span><input id="lr-freq" data-persist type="number" inputmode="decimal" min="24" max="1766" step="any"></label>
  <div class="row2">
    <label><span data-i18n="lora.gain"></span><input id="lr-gain" data-persist type="number" inputmode="numeric" min="0" max="50" step="1" value="40"></label>
    <label><span data-i18n="lora.sec"></span><input id="lr-sec" data-persist type="number" inputmode="numeric" min="2" max="16" step="1" value="8"></label>
  </div>
  <div class="btns one"><button id="btn-lora" class="primary" data-i18n="lora.go"></button></div>
  <div class="hint warn" data-i18n="lora.help"></div>` });

ExtUI.card({ tab: 'more', sub: 'unk', side: 'main', id: 'lr-view', title: 'lora.out.h', html: `
  <div class="hint" id="lr-state" data-i18n="lora.none"></div>
  <h2 data-i18n="lora.rows.h"></h2>
  <div class="tbl-wrap tbl-cards">
    <table id="lr-rows"><thead><tr>
      <th data-i18n="lora.r.ch"></th><th data-i18n="lora.r.bw"></th><th data-i18n="lora.r.sf"></th><th data-i18n="lora.r.heard"></th><th data-i18n="lora.r.dec"></th><th data-i18n="lora.r.crc"></th><th data-i18n="lora.r.snr"></th>
    </tr></thead><tbody></tbody></table>
  </div>
  <h2 data-i18n="lora.fr.h"></h2>
  <div class="tbl-wrap tbl-cards">
    <table id="lr-fr"><thead><tr>
      <th data-i18n="lora.f.t"></th><th data-i18n="lora.f.ch"></th><th data-i18n="lora.f.sf"></th><th data-i18n="lora.f.sync"></th><th data-i18n="lora.f.snr"></th><th data-i18n="lora.f.cfo"></th>
      <th class="l" data-i18n="lora.f.st"></th><th class="l" data-i18n="lora.f.what"></th><th class="l" data-i18n="lora.f.hex"></th>
    </tr></thead><tbody></tbody></table>
  </div>
  <div class="hint" id="lr-frnone" data-i18n="lora.fr.none" hidden></div>
  <h2 data-i18n="lora.oth.h"></h2>
  <div class="tbl-wrap tbl-cards">
    <table id="lr-oth"><thead><tr>
      <th data-i18n="lora.o.f"></th><th data-i18n="lora.o.bw"></th><th data-i18n="lora.o.t"></th><th data-i18n="lora.o.dur"></th><th class="l" data-i18n="lora.o.kind"></th>
    </tr></thead><tbody></tbody></table>
  </div>
  <div class="hint warn" id="lr-notes"></div>` });

ExtUI.card({ tab: 'more', sub: 'unk', side: 'aside', id: 'mo-ctl', title: 'morse.h', html: `
  <label><span data-i18n="morse.freq"></span><input id="mo-freq" data-persist type="number" inputmode="decimal" min="24.1" max="1766" step="any" value="144.05"></label>
  <label><span data-i18n="morse.mode"></span>
    <select id="mo-mode" data-persist>
      <option value="usb" data-i18n="morse.mode.usb"></option>
      <option value="am" data-i18n="morse.mode.am"></option>
      <option value="fm" data-i18n="morse.mode.fm"></option>
    </select></label>
  <div class="row2">
    <label><span data-i18n="morse.tone"></span><input id="mo-tone" data-persist type="number" inputmode="decimal" step="any"></label>
    <label><span data-i18n="morse.wpm"></span><input id="mo-wpm" data-persist type="number" inputmode="decimal" min="5" max="60" step="any"></label>
  </div>
  <label><span data-i18n="morse.gain"></span><input id="mo-gain" data-persist type="number" inputmode="numeric" min="0" max="50" step="1" value="40"></label>
  <div class="btns one"><button id="btn-morse" class="primary" data-i18n="morse.start"></button></div>
  <div class="hint" data-i18n="morse.help"></div>` });

ExtUI.card({ tab: 'more', sub: 'unk', side: 'main', id: 'mo-view', title: 'morse.out.h', html: `
  <pre id="mo-text" style="white-space:pre-wrap;word-break:break-word;font-size:1.3em;min-height:4em;margin:0 0 .5em"></pre>
  <div class="hint" id="mo-state" data-i18n="morse.empty"></div>` });

// ---------- helpers ----------
function anNum(sel) { const v = parseFloat($(sel).value); return Number.isFinite(v) ? v : undefined; }
function anMHz(sel) { const v = anNum(sel); return v === undefined ? undefined : Math.round(v * 1e6); }
function anFix(v, d) { return typeof v === 'number' && Number.isFinite(v) ? v.toFixed(d) : '–'; }
function anKV(dl, pairs) {
  dl.textContent = '';
  pairs.forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return;
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = k; dd.textContent = String(v);
    dl.append(dt, dd);
  });
}
function anRunning(kind) { return !!(S.status && S.status.state === kind); }
function anTime(s) { return new Date(s).toLocaleTimeString(); }
async function anDownload(path, name) {
  const r = await fetch('/api/' + path);
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || r.statusText); }
  const url = URL.createObjectURL(await r.blob());
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// ---------- unknown signal logger ----------
function anUkRender() {
  const r = AN.uk;
  const none = !r || !(r.bursts && r.bursts.length);
  $('#uk-none').hidden = !none;
  if (!r || r.none) { $('#uk-state').textContent = ''; moreFill($('#uk-tbl'), []); moreFill($('#uk-cl'), []); anUkSelect(0); return; }
  $('#uk-state').textContent = r.warming ? t('unknown.warm')
    : t('unknown.state', anFix(r.seconds, 0), anFix(r.noise_dbfs, 0), r.total, r.weak_ignored ? t('unknown.weak', r.weak_ignored) : '');
  const w = $('#uk-warn');
  w.hidden = !r.continuous; w.textContent = r.continuous ? t('unknown.cont') : '';
  moreFill($('#uk-cl'), (r.clusters || []).map((c) => [String(c.count), c.modulation, anFix(c.offset_hz / 1e3, 1), anFix(c.bw_hz / 1e3, 1), c.rate_baud ? String(c.rate_baud) : '–',
    c.deviation_hz ? anFix(c.deviation_hz / 1e3, 1) : '–', anFix(c.duration_ms, 1), c.interval_ms ? anFix(c.interval_ms, 0) : '–', anFix(c.diff_bits, 1)]));
  const rows = (r.bursts || []).slice().reverse().map((b) => {
    const hex = b.hex ? (b.hex.length > 40 ? b.hex.slice(0, 40) + '…' : b.hex) : '';
    return [String(b.id), anTime(b.time), b.freq_hz ? (b.freq_hz / 1e6).toFixed(4) : anFix(b.offset_hz / 1e3, 1) + ' kHz', anFix(b.duration_ms, 1), anFix(b.snr_db, 0),
      b.modulation, b.rate_baud ? String(b.rate_baud) : '–', b.cluster ? String(b.cluster) : '–', hex];
  });
  moreFill($('#uk-tbl'), rows);
  [...$('#uk-tbl tbody').rows].forEach((tr, i) => {
    const b = r.bursts[r.bursts.length - 1 - i];
    tr.style.cursor = 'pointer';
    if (b.id === AN.sel) tr.classList.add('sel');
    tr.addEventListener('click', () => anUkSelect(b.id));
  });
  if (AN.sel) anUkSelect(AN.sel, true);
}

async function anUkSelect(id, quiet) {
  AN.sel = id;
  const none = !id;
  $('#uk-selnone').hidden = !none; $('#uk-selbtn').hidden = none;
  if (none) { AN.selBurst = null; anKV($('#uk-sel'), []); $('#uk-selhex').textContent = ''; return; }
  if (!quiet) [...$('#uk-tbl tbody').rows].forEach((tr) => tr.classList.toggle('sel', tr.cells[0].textContent === String(id)));
  let b = AN.uk && (AN.uk.bursts || []).find((x) => x.id === id);
  try {
    const full = await api('unknown/bursts'); // the live report has no alternative readings; the full one does
    b = (full.bursts || []).find((x) => x.id === id) || b;
  } catch (_) { /* keep the short one */ }
  if (!b || AN.sel !== id) return;
  AN.selBurst = b;
  anKV($('#uk-sel'), [
    [t('unknown.b.mod'), b.modulation], [t('unknown.b.f'), b.freq_hz ? (b.freq_hz / 1e6).toFixed(5) : ''], [t('unknown.cl.bw'), anFix(b.bw_hz / 1e3, 1) + ' kHz'],
    [t('unknown.b.snr'), anFix(b.snr_db, 1)], [t('unknown.b.dur'), anFix(b.duration_ms, 2)],
    [t('unknown.sel.dev'), b.deviation_hz ? anFix(b.deviation_hz / 1e3, 1) + ' kHz' : ''], [t('unknown.sel.idx'), b.mod_index ? anFix(b.mod_index, 2) : ''],
    [t('unknown.sel.raw'), b.rate_raw_baud ? anFix(b.rate_raw_baud, 0) + ' / ' + (b.rate_baud || '–') + (b.rate_snapped ? '' : ' (not a standard rate)') : ''],
    [t('unknown.sel.code'), b.line_code], [t('unknown.sel.pre'), b.preamble_bits ? t('unknown.sel.pre.v', b.preamble_bits) : ''],
    [t('unknown.sel.int'), b.interval_ms ? anFix(b.interval_ms, 0) + ' ms' : ''], [t('unknown.sel.notes'), (b.notes || []).join(' ')],
  ]);
  const alt = (b.interps || []).map((i) => (i.name || i.line_code || '') + ': ' + (i.hex || ''));
  $('#uk-selhex').textContent = (b.hex || '') + (alt.length ? '\n\n' + t('unknown.sel.alt') + '\n' + alt.join('\n') : '');
}

SDR.onEvent.unknown = (m) => {
  if (m.cleared) { AN.uk = null; AN.sel = 0; anUkRender(); return; }
  AN.uk = m.report; anUkRender();
};

// ---------- frame analyser ----------
function anFaRender(a) {
  const dl = $('#fa-sum');
  const lens = Object.keys(a.lengths || {}).map((k) => k + ' B × ' + a.lengths[k]).join(', ');
  $('#fa-state').textContent = t('frames.n', a.frames, a.distinct, lens);
  anKV(dl, [[t('frames.verdict'), a.verdict], [t('frames.transform'), a.transform ? [a.transform.line_code, a.transform.bit_order, a.transform.whitening ? 'whitening ' + a.transform.whitening : ''].filter(Boolean).join(', ') : '']]);
  const cands = (a.candidates || []).map((c) => [c.name, t('frames.cand.from', c.data_from), String(c.check_bytes) + (c.trailer ? ' + ' + c.trailer + ' after' : ''),
    c.matched + ' / ' + c.of, c.p_false < 1e-12 ? '< 1e-12' : c.p_false.toExponential(1), c.detail || '']);
  moreFill($('#fa-cand'), cands);
  if (!cands.length) $('#fa-state').textContent += ' ' + t('frames.cand.none');
  moreFill($('#fa-fld'), (a.fields || []).map((f) => [String(f.offset), String(f.len), f.kind, f.hex, f.note || '']));
  $('#fa-dec').textContent = (a.decoded || []).join('\n');
  $('#fa-notes').textContent = (a.notes || []).join(' ');
}

// ---------- classifier ----------
function anMcRender() {
  const c = $('#mc-bars');
  const { ctx, w, h } = fitCanvas(c);
  const css = (n, d) => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || d;
  const dim = css('--dim', '#8b94a7'), acc = css('--accent', '#4da3ff'), line = css('--line', '#2a3242'), fg = css('--fg', '#e6e9ef');
  ctx.clearRect(0, 0, w, h);
  const r = AN.mc;
  if (!r) { ctx.fillStyle = dim; ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(t('modclass.none'), w / 2, h / 2); return; }
  const rows = r.probs || [];
  const padL = 96, padR = 46, padT = 6, rowH = Math.max(14, Math.min(26, (h - padT - 6) / Math.max(rows.length, 1)));
  ctx.font = '12px system-ui, sans-serif';
  rows.forEach((p, i) => {
    const y = padT + i * rowH, bw = Math.max(0, (w - padL - padR) * p.prob);
    ctx.fillStyle = dim; ctx.textAlign = 'right'; ctx.fillText(p.class, padL - 6, y + rowH * 0.68);
    ctx.fillStyle = i === 0 ? acc : line; ctx.fillRect(padL, y + 2, bw, rowH - 5);
    ctx.fillStyle = i === 0 ? fg : dim; ctx.textAlign = 'left'; ctx.fillText((p.prob * 100).toFixed(p.prob < 0.1 ? 1 : 0) + ' %', padL + bw + 5, y + rowH * 0.68);
  });
}
function anMcShow(res) {
  AN.mc = res; anMcRender();
  $('#mc-state').textContent = t('modclass.best', res.best, anFix(res.agree * 100, 0), res.windows);
  $('#mc-notes').textContent = (res.notes || []).join(' ');
  anKV($('#mc-feat'), Object.keys(res.features || {}).sort().map((k) => [k, anFix(res.features[k], 3)]));
}
SDR.onEvent.modclass = (m) => { if (m.report) anMcShow(m.report); };

// ---------- LoRa ----------
function anLrWhat(f) {
  if (!f.kind) return '';
  const fields = (f.fields || []).map((x) => x.name + ' ' + x.value).join(', ');
  return f.kind + (fields ? ': ' + fields : '') + (f.text ? ' "' + f.text + '"' : '');
}
function anLrRender(rep, freq) {
  AN.lr = rep;
  $('#lr-state').textContent = t('lora.sum', anFix(rep.seconds, 1), anFix((freq || (rep.window && rep.window.center_hz) || 0) / 1e6, 3), (rep.frames || []).length, rep.sigfox_like || 0, rep.other_bursts || 0)
    + ((rep.missed || []).length ? ' ' + t('lora.missed', rep.missed.map((c) => (c.freq_hz / 1e6).toFixed(3)).join(', ')) : '');
  moreFill($('#lr-rows'), (rep.rows || []).map((r) => [(r.channel_hz / 1e6).toFixed(3), String(r.bw_hz / 1e3), String(r.sf), String(r.heard), String(r.decoded), String(r.crc_ok), anFix(r.mean_snr_db, 1)]));
  const frames = rep.frames || [];
  $('#lr-frnone').hidden = frames.length > 0;
  moreFill($('#lr-fr'), frames.map((f) => [anFix(f.t, 2), (f.channel_hz / 1e6).toFixed(3), 'SF' + f.sf + ' / 4/' + (4 + (f.cr || 1)), f.sync ? '0x' + f.sync.toString(16).toUpperCase().padStart(2, '0') : '–',
    anFix(f.snr_db, 1), anFix(f.cfo_hz / 1e3, 1), (f.header_ok ? t('lora.f.ok') : t('lora.f.bad')) + ' / ' + (!f.crc_present ? t('lora.f.nocrc') : f.crc_ok ? t('lora.f.ok') : t('lora.f.bad')),
    anLrWhat(f), f.payload_hex || '']));
  moreFill($('#lr-oth'), (rep.others || []).map((o) => [(o.freq_hz / 1e6).toFixed(4), anFix(o.bw_hz / 1e3, 1), anFix(o.t, 2), anFix(o.dur_s, 3), o.kind]));
  $('#lr-notes').textContent = (rep.notes || []).join(' ');
}
SDR.onEvent.lora = (m) => {
  if (m.progress) $('#lr-state').textContent = t('lora.prog', anFix(m.progress.got, 1), anFix(m.progress.of, 0));
  else if (m.working) $('#lr-state').textContent = t('lora.work');
  else if (m.report) anLrRender(m.report, m.freq_hz);
};

// ---------- Morse ----------
function anMoRender(r) {
  AN.mo = r;
  $('#mo-text').textContent = r.text || '';
  if (!r.locked) { $('#mo-state').textContent = t('morse.wait'); return; }
  $('#mo-state').textContent = r.text ? t('morse.info', anFix(r.tone_hz, 0), r.auto ? t('morse.info.auto') : '', r.wpm ? anFix(r.wpm, 1) : '–', anFix(r.contrast_db, 0), anFix(r.seconds, 0)) : t('morse.nokey');
}
SDR.onEvent.morse = (m) => { if (m.report) anMoRender(m.report); };

// ---------- status, restore, buttons ----------
const AN_JOBS = [['unknown', 'btn-unknown', 'unknown'], ['modclass', 'btn-modclass', 'modclass'], ['lora', 'btn-lora', 'lora'], ['morse', 'btn-morse', 'morse']];
function anLabels() {
  AN_JOBS.forEach(([kind, id, key]) => {
    const b = document.getElementById(id);
    if (!b) return;
    const on = anRunning(kind);
    b.textContent = t(key + (on ? '.stop' : (kind === 'modclass' || kind === 'lora' ? '.go' : '.start')));
    b.classList.toggle('recording', on);
  });
}
SDR.onStatus.push(anLabels);

async function anRestore() {
  try {
    const u = await api('live?kind=unknown'); if (u.report) { AN.uk = u.report; anUkRender(); }
    const m = await api('live?kind=modclass'); if (m.report) anMcShow(m.report);
    const l = await api('live?kind=lora'); if (l.report) anLrRender(l.report, l.freq_hz);
    const o = await api('live?kind=morse'); if (o.report) anMoRender(o.report);
  } catch (_) { /* the dongle may not be attached: nothing to restore */ }
}
SDR.onReconnect.push(anRestore);

async function anToggle(kind, body) {
  try {
    if (anRunning(kind)) { await api('stop', 'POST'); return; }
    await api(kind, 'POST', body);
  } catch (e) { showBanner(e.message); }
}

SDR.onInit.push(() => {
  $('#btn-unknown').addEventListener('click', () => {
    const f = anMHz('#uk-freq');
    if (f === undefined) { showBanner(t('unknown.freq')); return; }
    anToggle('unknown', { freq_hz: f, rate: parseInt($('#uk-rate').value, 10), gain: anNum('#uk-gain') });
  });
  $('#btn-unknown-clear').addEventListener('click', () => api('unknown/clear', 'POST').then(() => showBanner('')).catch((e) => showBanner(e.message)));
  $('#btn-uk-dl').addEventListener('click', () => {
    const b = AN.selBurst;
    if (b) anDownload('unknown/burst?id=' + b.id, 'unknown_burst' + b.id + '.cu8').catch((e) => showBanner(e.message));
  });
  $('#btn-uk-save').addEventListener('click', async () => {
    const b = AN.selBurst;
    if (!b) return;
    try { const r = await api('unknown/burst?id=' + b.id + '&save=1'); showBanner(t('unknown.saved', r.saved, r.where)); } catch (e) { showBanner(e.message); }
  });
  $('#btn-uk-frames').addEventListener('click', () => {
    const b = AN.selBurst;
    if (!b || !AN.uk) return;
    const same = (AN.uk.bursts || []).filter((x) => x.hex && (b.cluster ? x.cluster === b.cluster : x.id === b.id));
    $('#fa-in').value = same.map((x) => x.hex).join('\n');
    $('#fa-in').scrollIntoView({ block: 'center' });
  });

  $('#btn-fa').addEventListener('click', async () => {
    const lines = $('#fa-in').value.split('\n').map((s) => s.trim()).filter(Boolean);
    if (!lines.length) { showBanner(t('frames.few')); return; }
    $('#fa-state').textContent = t('frames.wait');
    try { anFaRender(await api('frames/analyse', 'POST', { frames: lines })); } catch (e) { $('#fa-state').textContent = ''; showBanner(e.message); }
  });

  $('#btn-modclass').addEventListener('click', () => {
    const f = anMHz('#mc-freq');
    if (f === undefined) { showBanner(t('modclass.freq')); return; }
    if (!anRunning('modclass')) $('#mc-state').textContent = t('modclass.working');
    anToggle('modclass', { freq_hz: f, gain: anNum('#mc-gain'), seconds: anNum('#mc-sec') });
  });

  $('#btn-lora').addEventListener('click', () => {
    const body = { plan: $('#lr-plan').value, gain: anNum('#lr-gain'), seconds: anNum('#lr-sec') };
    const f = anMHz('#lr-freq');
    if (f !== undefined) body.freq_hz = f;
    anToggle('lora', body);
  });

  $('#btn-morse').addEventListener('click', () => {
    const f = anMHz('#mo-freq');
    if (f === undefined) { showBanner(t('morse.freq')); return; }
    const body = { freq_hz: f, mode: $('#mo-mode').value, gain: anNum('#mo-gain'), tone_offset_hz: anNum('#mo-tone') ?? 'auto', wpm: anNum('#mo-wpm') ?? 'auto' };
    $('#mo-text').textContent = '';
    anToggle('morse', body);
  });

  window.addEventListener('resize', () => { if (AN.mc) anMcRender(); });
  // the bars are drawn when their card is shown (a hidden canvas has no width)
  if (typeof IntersectionObserver === 'function') new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) anMcRender(); }).observe($('#mc-bars'));
  anMcRender();
  anRestore();
});
