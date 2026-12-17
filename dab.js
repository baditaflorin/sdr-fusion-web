// DAB / DAB+ digital radio (Band III, 174-240 MHz) in the 'rds' tab: scan the blocks, see the ensemble and its stations,
// play a DAB+ station. All radio decoding is done by the Go backend (internal/dab); this file starts the jobs, draws the
// tables and plays the audio. Names, labels and the dynamic label are radio data: textContent only, never innerHTML.
//
// Audio: the backend streams the raw AAC access units ("format=au": 4 byte length + unit) and tells the codec and the
// AudioSpecificConfig in response headers. The browser decodes them with WebCodecs (AudioDecoder) and plays them with
// WebAudio. Without WebCodecs the page falls back to an <audio> element on the ADTS stream, and always offers a
// 30 second .aac download.
'use strict';

addStrings({
  'dab.h': 'DAB / DAB+ digital radio',
  'dab.block': 'Block',
  'dab.gain': 'Gain (dB)',
  'dab.scan': 'Scan the band',
  'dab.scan.stop': 'Stop scan',
  'dab.listen': 'Open this block',
  'dab.stop': 'Stop',
  'dab.help': 'DAB+ stations are grouped in ensembles of 10 to 30, each on one block of Band III (174-240 MHz). The scan listens for 2-3 seconds on every block, and shows the ones where it found a station list that passes its checksums. Noise alone never does. A small whip antenna often hears nothing: DAB needs a fairly strong signal, and in some countries (Romania among them) few ensembles are on the air. Receive only.',
  'dab.idle': 'Not scanning.',
  'dab.scanning': 'Scanning block {0}: {1} of {2} done.',
  'dab.scanDone': 'Scan finished: {0} ensembles found in {1} blocks.',
  'dab.scan.h': 'Scan result',
  'dab.scan.none': 'No scan yet.',
  'dab.col.block': 'Block',
  'dab.col.mhz': 'MHz',
  'dab.col.power': 'Power (dB)',
  'dab.col.sync': 'Locked',
  'dab.col.ens': 'Ensemble',
  'dab.col.n': 'Stations',
  'dab.col.q': 'Quality',
  'dab.yes': 'yes',
  'dab.no': 'no',
  'dab.open': 'Open',
  'dab.ens.h': 'Ensemble and stations',
  'dab.ens.none': 'Nothing yet. Scan the band, or open a block that has an ensemble.',
  'dab.ens.line': '{0} (id {1}, {2}) — block {3}',
  'dab.ens.time': 'Ensemble clock: {0}',
  'dab.ens.sig': 'Signal: SNR about {0} dB, carrier offset {1} Hz, {2} frames; station list checks passed {3}%, failed {4}.',
  'dab.ens.nosync': 'No frame lock yet: the signal is too weak or this block has no ensemble.',
  'dab.col.name': 'Station',
  'dab.col.type': 'Type',
  'dab.col.rate': 'kbit/s',
  'dab.col.prot': 'Protection',
  'dab.col.sub': 'Sub-ch.',
  'dab.col.pty': 'Programme type',
  'dab.col.play': 'Play',
  'dab.play': 'Play',
  'dab.type.data': 'data',
  'dab.noplay': 'only DAB+ is played',
  'dab.player.h': 'Now playing',
  'dab.player.none': 'Nothing playing. Open an ensemble and press Play on a DAB+ station.',
  'dab.player.wait': 'Waiting for audio (this takes a few seconds)…',
  'dab.player.state.searching': 'Looking for the audio frame…',
  'dab.player.state.waiting': 'Waiting for the station list…',
  'dab.player.state.locked': 'Receiving audio',
  'dab.player.codec': '{0}; {1} access units, {2} damaged.',
  'dab.player.dls': 'Dynamic label',
  'dab.player.level': 'Level',
  'dab.player.stopbtn': 'Stop audio',
  'dab.player.save': 'Save 30 s as .aac',
  'dab.player.saving': 'Recording… {0} s',
  'dab.player.mode.wc': 'Played with WebCodecs.',
  'dab.player.mode.audio': 'This browser has no WebCodecs audio decoder; using the <audio> element on the ADTS stream. Real DAB+ stations use 960-sample AAC frames, which ADTS cannot say, so this may sound wrong. Use the 30 s download and a player such as VLC or ffmpeg-based tools instead.',
  'dab.player.mode.unsupported': 'This browser cannot decode {0}: {1}',
  'dab.player.err': 'Audio error: {0}',
  'dab.player.ended': 'The audio stream ended.',
  'dab.badblock': 'Choose a block between 5A and 13F.',
});

const DB = {
  blocks: [], scan: null, live: null, lastEns: null, playing: null, ctx: null, meterTimer: 0, saveTimer: 0,
};

function dbSidHex(s) { return s.sid_hex || s.sid.toString(16).toUpperCase(); }

function dbBlockMHz(name) {
  const b = DB.blocks.find((x) => x.block === name);
  return b ? (b.freq_hz / MHZ).toFixed(3) : '–';
}

// ---- cards ----------------------------------------------------------------------------------------------------

ExtUI.card({
  tab: 'rds', side: 'aside', id: 'dab-ctl', title: 'dab.h',
  html: `
    <div class="row2">
      <label><span data-i18n="dab.block"></span><select id="dab-block" data-persist></select></label>
      <label><span data-i18n="dab.gain"></span><input id="dab-gain" data-persist type="number" inputmode="numeric" min="0" max="50" step="1" value="40"></label>
    </div>
    <div class="btns">
      <button id="btn-dab-scan" class="primary" data-i18n="dab.scan"></button>
      <button id="btn-dab-open" data-i18n="dab.listen"></button>
    </div>
    <div class="hint" id="dab-state" data-i18n="dab.idle"></div>
    <div class="tbl-wrap tbl-cards" id="dab-scan-wrap" hidden>
      <table id="dab-scan-tbl">
        <thead><tr>
          <th class="l" data-i18n="dab.col.block"></th><th data-i18n="dab.col.mhz"></th><th data-i18n="dab.col.power"></th><th data-i18n="dab.col.sync"></th>
          <th class="l" data-i18n="dab.col.ens"></th><th data-i18n="dab.col.n"></th><th data-i18n="dab.col.q"></th><th data-i18n="dab.open"></th>
        </tr></thead>
        <tbody></tbody>
      </table>
    </div>
    <div class="hint" id="dab-scan-none" data-i18n="dab.scan.none"></div>
    <div class="hint" data-i18n="dab.help"></div>`,
});

ExtUI.card({
  tab: 'rds', side: 'main', id: 'dab-main', title: 'dab.ens.h',
  html: `
    <div id="dab-ens-head" class="hint" hidden></div>
    <div id="dab-ens-time" class="hint" hidden></div>
    <div id="dab-ens-sig" class="hint" hidden></div>
    <div id="dab-player" class="rds-box" hidden>
      <div class="rds-ps" id="dab-np">–</div>
      <div class="rds-rt" id="dab-dls"></div>
      <div class="hint" id="dab-codec"></div>
      <div class="meter"><div id="dab-meter-bar"></div></div>
      <div class="meter-txt"><span data-i18n="dab.player.level"></span><span id="dab-meter-db">–</span></div>
      <div class="btns">
        <button id="btn-dab-stopaudio" data-i18n="dab.player.stopbtn"></button>
        <button id="btn-dab-save" data-i18n="dab.player.save"></button>
      </div>
      <audio id="dab-audio" controls hidden></audio>
      <div class="hint" id="dab-mode"></div>
    </div>
    <div class="tbl-wrap tbl-cards">
      <table id="dab-ens-tbl">
        <thead><tr>
          <th class="l" data-i18n="dab.col.name"></th><th data-i18n="dab.col.type"></th><th data-i18n="dab.col.rate"></th><th data-i18n="dab.col.prot"></th>
          <th data-i18n="dab.col.sub"></th><th class="l" data-i18n="dab.col.pty"></th><th data-i18n="dab.col.q"></th><th data-i18n="dab.col.play"></th>
        </tr></thead>
        <tbody></tbody>
      </table>
    </div>
    <div class="hint" id="dab-ens-none" data-i18n="dab.ens.none"></div>`,
});

// ---- rendering ------------------------------------------------------------------------------------------------

function dbBtn(label, fn, disabled, title) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  b.disabled = !!disabled;
  if (title) b.title = title;
  b.addEventListener('click', fn);
  return b;
}

function dbRenderScan() {
  const sc = DB.scan;
  const rows = sc && sc.blocks ? sc.blocks.filter((r) => r.found || r.synced) : [];
  $('#dab-scan-wrap').hidden = rows.length === 0;
  $('#dab-scan-none').hidden = !!(sc && sc.blocks && sc.blocks.length);
  moreFill($('#dab-scan-tbl'), rows.map((r) => [
    r.block, (r.freq_hz / MHZ).toFixed(3), r.power_db.toFixed(1), t(r.synced ? 'dab.yes' : 'dab.no'),
    r.label || (r.found ? r.eid : '–'), r.found ? String(r.services) : '–', r.found ? r.quality_pct.toFixed(0) + ' %' : '–',
    dbBtn(t('dab.open'), () => dbOpen(r.block)),
  ]));
  const st = $('#dab-state');
  if (sc && sc.running) st.textContent = t('dab.scanning', sc.current || '…', sc.done, sc.total);
  else if (sc && sc.total) st.textContent = t('dab.scanDone', sc.blocks.filter((r) => r.found).length, sc.total);
  else st.textContent = t('dab.idle');
}

function dbPty(s) { return s.pty_name || ''; }

function dbRenderEnsemble() {
  const live = DB.live;
  let e = null, block = '';
  if (live && live.report && live.report.ensemble && live.report.ensemble.eid_hex) { e = live.report.ensemble; block = live.block; }
  const head = $('#dab-ens-head'), tm = $('#dab-ens-time'), sig = $('#dab-ens-sig');
  if (!e) {
    head.hidden = tm.hidden = true;
    if (live && live.report) { sig.hidden = false; sig.textContent = live.report.synced ? '' : t('dab.ens.nosync'); } else sig.hidden = true;
    moreFill($('#dab-ens-tbl'), []);
    $('#dab-ens-none').hidden = !!(live && live.report && live.report.synced);
    return;
  }
  $('#dab-ens-none').hidden = true;
  head.hidden = false;
  head.textContent = t('dab.ens.line', e.label || '…', e.eid_hex, e.country || '–',
    block ? block + ' (' + dbBlockMHz(block) + ' MHz)' : (live.freq_hz / MHZ).toFixed(3) + ' MHz');
  if (e.time) { tm.hidden = false; tm.textContent = t('dab.ens.time', new Date(e.time).toLocaleString()); } else tm.hidden = true;
  sig.hidden = false;
  const r = live.report;
  sig.textContent = t('dab.ens.sig', r.snr_db.toFixed(0), Math.round(r.freq_offset_hz), r.frames, e.quality_pct.toFixed(0), e.fib_bad);
  const playing = DB.playing && DB.playing.sid;
  moreFill($('#dab-ens-tbl'), (e.services || []).map((s) => {
    const plus = s.kind === 'DAB+';
    const play = dbBtn(playing === s.sid ? t('dab.stop') : t('dab.play'), () => (playing === s.sid ? dbStopAudio() : dbPlay(s)),
      !plus, plus ? '' : t('dab.noplay'));
    return [s.label || '(' + dbSidHex(s) + ')', s.data ? t('dab.type.data') : s.kind, s.bitrate_kbps ? String(s.bitrate_kbps) : '–',
      s.protection || '–', s.subchannel >= 0 ? String(s.subchannel) : '–', dbPty(s), s.quality_pct.toFixed(0) + ' %', play];
  }));
}

function dbRenderPlayer() {
  const p = DB.playing;
  const box = $('#dab-player');
  box.hidden = !p;
  if (!p) return;
  const live = DB.live && DB.live.report;
  const sv = live && live.service && live.service.sid === p.sid ? live.service : null;
  $('#dab-np').textContent = p.label || dbSidHex({ sid: p.sid });
  $('#dab-dls').textContent = sv && sv.dls ? sv.dls : '';
  let line = t('dab.player.wait');
  if (sv && sv.state === 'locked') {
    line = t('dab.player.codec', sv.describe || '', sv.access_units, sv.access_units_bad);
  } else if (sv) {
    line = t('dab.player.state.' + sv.state) === 'dab.player.state.' + sv.state ? (sv.note || sv.state) : t('dab.player.state.' + sv.state);
  }
  if (p.error) line = t('dab.player.err', p.error);
  $('#dab-codec').textContent = line;
  $('#dab-mode').textContent = p.mode || '';
}

function dbRenderAll() { dbRenderScan(); dbRenderEnsemble(); dbRenderPlayer(); }

// ---- events and data ------------------------------------------------------------------------------------------

SDR.onEvent.dabscan = (m) => { DB.scan = m.scan; dbRenderScan(); };
SDR.onEvent.dab = (m) => { DB.live = { block: m.block, freq_hz: m.freq_hz, report: m.report }; dbRenderEnsemble(); dbRenderPlayer(); };
SDR.onEvent.dab_clear = () => { DB.scan = null; DB.live = null; dbRenderAll(); };

function dbLoad() {
  return api('dab/ensembles').then((r) => {
    DB.scan = r.scan && r.scan.total ? r.scan : null;
    if (r.live) DB.live = { block: r.live.block, freq_hz: r.live.freq_hz, report: r.live.report };
    dbRenderAll();
  }).catch(() => {});
}
SDR.onReconnect.push(dbLoad);

SDR.onStatus.push((st) => {
  const scanning = st.state === 'dabscan';
  const b = $('#btn-dab-scan');
  if (b) {
    b.textContent = t(scanning ? 'dab.scan.stop' : 'dab.scan');
    b.classList.toggle('recording', scanning);
  }
  const o = $('#btn-dab-open');
  if (o) { o.textContent = t(st.state === 'dab' ? 'dab.stop' : 'dab.listen'); o.classList.toggle('recording', st.state === 'dab'); }
  if (st.state !== 'dab' && DB.playing && !DB.playing.starting) dbStopAudio(t('dab.player.ended'));
  if (st.state !== 'dab' && st.state !== 'dabscan') { /* keep the last tables on screen */ }
});

// ---- starting jobs --------------------------------------------------------------------------------------------

function dbGain() { return parseFloat($('#dab-gain').value); }

async function dbOpen(block, sid) {
  const body = { gain: dbGain() };
  body.block = block || $('#dab-block').value;
  if (!body.block) { showBanner(t('dab.badblock')); return; }
  if (sid) body.service = sid;
  try {
    await api('dab', 'POST', body);
    $('#dab-block').value = body.block;
  } catch (e) { showBanner(e.message); }
}

// ---- audio ----------------------------------------------------------------------------------------------------

function dbHexBytes(h) {
  const out = new Uint8Array(h.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(h.substr(2 * i, 2), 16);
  return out;
}

function dbStopAudio(msg) {
  const p = DB.playing;
  if (!p) return;
  DB.playing = null;
  try { p.abort.abort(); } catch (e) { /* already closed */ }
  try { if (p.decoder && p.decoder.state !== 'closed') p.decoder.close(); } catch (e) { /* ignore */ }
  try { if (p.node) p.node.disconnect(); } catch (e) { /* ignore */ }
  if (p.audioEl) { p.audioEl.pause(); p.audioEl.removeAttribute('src'); p.audioEl.load(); p.audioEl.hidden = true; }
  clearInterval(DB.meterTimer);
  $('#dab-meter-bar').style.width = '0%';
  $('#dab-meter-db').textContent = '–';
  if (p.sources) p.sources.forEach((s) => { try { s.stop(); } catch (e) { /* ended */ } });
  if (msg) { DB.playing = null; $('#dab-player').hidden = false; $('#dab-codec').textContent = msg; $('#dab-np').textContent = p.label || ''; }
  else $('#dab-player').hidden = true;
  dbRenderEnsemble();
}

function dbStartMeter(p, analyser) {
  const buf = new Float32Array(analyser.fftSize);
  clearInterval(DB.meterTimer);
  DB.meterTimer = setInterval(() => {
    analyser.getFloatTimeDomainData(buf);
    let s = 0;
    for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
    const db = 10 * Math.log10(s / buf.length + 1e-12);
    $('#dab-meter-bar').style.width = Math.max(0, Math.min(100, (db + 60) / 60 * 100)).toFixed(0) + '%';
    $('#dab-meter-db').textContent = db > -90 ? db.toFixed(0) + ' dB' : '–';
  }, 100);
}

async function dbReadRecords(res, onUnit, signal) {
  const rd = res.body.getReader();
  let buf = new Uint8Array(0);
  for (;;) {
    const { value, done } = await rd.read();
    if (done) return;
    const nb = new Uint8Array(buf.length + value.length);
    nb.set(buf); nb.set(value, buf.length);
    buf = nb;
    let pos = 0;
    while (buf.length - pos >= 4) {
      const len = new DataView(buf.buffer, buf.byteOffset + pos, 4).getUint32(0);
      if (len === 0 || len > 4000) throw new Error('bad record');
      if (buf.length - pos - 4 < len) break;
      onUnit(buf.slice(pos + 4, pos + 4 + len));
      pos += 4 + len;
    }
    buf = buf.slice(pos);
    if (signal.aborted) return;
  }
}

// The audio endpoint answers 409 until the job has opened the dongle: ask again for a few seconds.
async function dbFetchAudio(hex, fmt, signal) {
  for (let i = 0; i < 20; i++) {
    const res = await fetch('/api/dab/audio?service=' + hex + fmt, { signal });
    if (res.status !== 409) return res;
    await new Promise((ok) => setTimeout(ok, 400));
  }
  throw new Error(t('dab.player.err', 'no DAB job'));
}

async function dbPlay(s) {
  dbStopAudio();
  const p = { sid: s.sid, label: s.label, abort: new AbortController(), starting: true, sources: [], mode: '' };
  DB.playing = p;
  dbRenderEnsemble(); dbRenderPlayer();
  const AC = window.AudioContext || window.webkitAudioContext;
  const hex = dbSidHex(s);
  try {
    let ctx = DB.ctx;
    if (!ctx && AC) ctx = DB.ctx = new AC();
    if (ctx && ctx.state === 'suspended') await ctx.resume();
    // the job must be running: start it on the block of the ensemble that is shown
    if (!(S.status && S.status.state === 'dab')) await dbOpen(DB.live && DB.live.block, hex);
    const wc = typeof AudioDecoder === 'function' && typeof EncodedAudioChunk === 'function' && !!ctx;
    const res = await dbFetchAudio(hex, wc ? '&format=au' : '', p.abort.signal);
    if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.error || res.statusText); }
    if (DB.playing !== p) return;
    p.starting = false;
    if (!wc) return dbFallback(p, hex, res);
    const codec = res.headers.get('X-DAB-Codec'), asc = res.headers.get('X-DAB-ASC');
    const rate = +res.headers.get('X-DAB-Rate'), ch = +res.headers.get('X-DAB-Channels'), auMs = +res.headers.get('X-DAB-AU-Ms');
    const cfg = { codec, sampleRate: rate, numberOfChannels: ch, description: dbHexBytes(asc) };
    let sup = null;
    try { sup = await AudioDecoder.isConfigSupported(cfg); } catch (e) { sup = null; }
    if (!sup || !sup.supported) {
      p.mode = t('dab.player.mode.unsupported', codec, 'AudioDecoder.isConfigSupported') + ' ';
      return dbFallback(p, hex, res);
    }
    const gain = ctx.createGain();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    gain.connect(analyser); analyser.connect(ctx.destination);
    p.node = gain;
    let nextT = 0, n = 0;
    p.decoder = new AudioDecoder({
      output: (ad) => {
        try {
          const frames = ad.numberOfFrames, chs = ad.numberOfChannels;
          const buf = ctx.createBuffer(chs, frames, ad.sampleRate);
          for (let c = 0; c < chs; c++) {
            const a = new Float32Array(frames);
            ad.copyTo(a, { planeIndex: c, format: 'f32-planar' });
            buf.copyToChannel(a, c);
          }
          const src = ctx.createBufferSource();
          src.buffer = buf; src.connect(gain);
          const now = ctx.currentTime;
          if (nextT < now + 0.05) nextT = now + 0.35; // start, or recover from an underrun
          if (nextT - now > 4) return; // far ahead of the clock: drop rather than build up delay
          src.start(nextT); nextT += buf.duration;
          p.sources.push(src);
          if (p.sources.length > 40) p.sources.shift();
          p.frames = frames; p.rateOut = ad.sampleRate;
        } finally { ad.close(); }
      },
      error: (e) => { if (DB.playing === p) { p.error = e.message; dbRenderPlayer(); } },
    });
    p.decoder.configure(cfg);
    p.mode = t('dab.player.mode.wc');
    dbStartMeter(p, analyser);
    dbRenderEnsemble(); dbRenderPlayer();
    await dbReadRecords(res, (au) => {
      if (DB.playing !== p || p.decoder.state !== 'configured') return;
      p.decoder.decode(new EncodedAudioChunk({ type: 'key', timestamp: Math.round(n++ * auMs * 1000), data: au }));
    }, p.abort.signal);
    if (DB.playing === p) dbStopAudio(t('dab.player.ended'));
  } catch (e) {
    if (e.name === 'AbortError' || DB.playing !== p) return;
    p.starting = false;
    p.error = e.message;
    dbRenderPlayer();
  }
}

// Fallback without WebCodecs: the <audio> element plays the ADTS stream.
function dbFallback(p, hex, res) {
  if (res) { try { p.abort.abort(); } catch (e) { /* ok */ } p.abort = new AbortController(); } // the probe request is not needed any more
  const a = $('#dab-audio');
  p.audioEl = a;
  p.starting = false;
  p.mode = (p.mode ? p.mode + ' ' : '') + t('dab.player.mode.audio');
  a.hidden = false;
  a.src = '/api/dab/audio?service=' + hex;
  a.play().catch((e) => { p.error = e.message; dbRenderPlayer(); });
  dbRenderEnsemble(); dbRenderPlayer();
}

// 30 seconds of the ADTS stream as a download.
async function dbSave() {
  const p = DB.playing;
  if (!p) return;
  const b = $('#btn-dab-save');
  const ab = new AbortController();
  const hex = dbSidHex({ sid: p.sid });
  const chunks = [];
  let sec = 0;
  b.disabled = true;
  clearInterval(DB.saveTimer);
  DB.saveTimer = setInterval(() => { sec++; b.textContent = t('dab.player.saving', sec); if (sec >= 30) ab.abort(); }, 1000);
  try {
    const res = await fetch('/api/dab/audio?service=' + hex, { signal: ab.signal });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || res.statusText);
    const rd = res.body.getReader();
    for (;;) { const { value, done } = await rd.read(); if (done) break; chunks.push(value); }
  } catch (e) {
    if (e.name !== 'AbortError') showBanner(e.message);
  }
  clearInterval(DB.saveTimer);
  b.disabled = false;
  b.textContent = t('dab.player.save');
  if (!chunks.length) return;
  const url = URL.createObjectURL(new Blob(chunks, { type: 'audio/aac' }));
  const a = document.createElement('a');
  a.href = url; a.download = (p.label || 'dab').replace(/[^\w.-]+/g, '_') + '.aac';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

// ---- init -----------------------------------------------------------------------------------------------------

SDR.onInit.push(() => {
  // the main level bar is styled by its id in style.css; this one is styled here
  Object.assign($('#dab-meter-bar').style, { height: '100%', width: '0', transition: 'width .15s', background: 'linear-gradient(90deg, var(--ok), var(--accent-2), var(--bad))' });
  const tb = document.querySelector('[data-tab-btn="rds"]');
  if (tb && !(tb.dataset.job || '').includes('dab')) tb.dataset.job = ((tb.dataset.job || '') + ' dab dabscan').trim();
  const sel = $('#dab-block');
  const fill = (blocks) => {
    const keep = sel.value || '11D';
    sel.textContent = '';
    blocks.forEach((b) => {
      const o = document.createElement('option');
      o.value = b.block;
      o.textContent = b.freq_hz ? b.block + ' · ' + (b.freq_hz / MHZ).toFixed(3) + ' MHz' : b.block;
      sel.appendChild(o);
    });
    sel.value = blocks.some((b) => b.block === keep) ? keep : '11D';
  };
  // until the list arrives, the common blocks are there so the selector is never empty
  fill(['5A', '5B', '5C', '5D', '6A', '6B', '6C', '6D', '7A', '7B', '7C', '7D', '8A', '8B', '8C', '8D', '9A', '9B', '9C', '9D', '10A', '10B', '10C', '10D',
    '11A', '11B', '11C', '11D', '12A', '12B', '12C', '12D', '13A', '13B', '13C', '13D', '13E', '13F'].map((b) => ({ block: b, freq_hz: 0 })));
  api('dab/blocks').then((r) => { DB.blocks = r.blocks || []; fill(DB.blocks); dbRenderScan(); }).catch(() => {});
  $('#btn-dab-scan').addEventListener('click', async () => {
    try {
      if (S.status && S.status.state === 'dabscan') await api('stop', 'POST');
      else await api('dab/scan', 'POST', { gain: dbGain() });
    } catch (e) { showBanner(e.message); }
  });
  $('#btn-dab-open').addEventListener('click', async () => {
    try {
      if (S.status && S.status.state === 'dab') await api('stop', 'POST');
      else await dbOpen();
    } catch (e) { showBanner(e.message); }
  });
  $('#btn-dab-stopaudio').addEventListener('click', () => dbStopAudio());
  $('#btn-dab-save').addEventListener('click', dbSave);
  dbLoad();
  dbRenderAll();
});
