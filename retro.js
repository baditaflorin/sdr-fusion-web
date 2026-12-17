// Retro-record (More > Retro): keeps the newest seconds of raw radio data in memory so that a burst you only notice afterwards
// can still be saved ("save what just happened") as a normal IQ recording in the Files tab, and can save clips by itself when
// the signal jumps up. The buffer, the level meter and the trigger are in the Go backend (internal/server/retro.go); this file
// calls /api/retro* and draws. Everything that comes from the server goes into the page with textContent or canvas drawing.
// See docs/RETRO.md.
'use strict';

addStrings({
  'more.retro': 'Retro',
  'state.retro': 'Retro buffer',
  'retro.h': 'Retro-record',
  'retro.freq': 'Frequency (MHz)',
  'retro.gain': 'Gain (dB)',
  'retro.rate': 'Sample rate',
  'retro.rate.250000': '0.25 MS/s',
  'retro.rate.1024000': '1.024 MS/s',
  'retro.rate.2400000': '2.4 MS/s',
  'retro.len': 'Buffer length',
  'retro.len.10': '10 s',
  'retro.len.30': '30 s',
  'retro.len.60': '60 s',
  'retro.start': 'Start buffer',
  'retro.stop': 'Stop buffer',
  'retro.help': 'Keeps the newest seconds of raw radio data in memory, all the time. When you notice a burst, press Save: the last seconds are written as a recording that you can open in the Files tab and in the analysis tools. Nothing is written to disk until you save.',
  'retro.warn': 'Starting anything else (a scan, listening, a decoder) ends the buffer. What is in it stays here for a few minutes after that, so save first.',
  'retro.confirm': 'The buffer that is kept from before still holds {0} s of data that has not been saved. Start a new buffer and throw it away?',
  'retro.auto.h': 'Save by itself',
  'retro.auto.on': 'Save a clip when the signal jumps up',
  'retro.auto.thr': 'Jump over the noise (dB)',
  'retro.auto.pre': 'Seconds before',
  'retro.auto.post': 'Seconds after',
  'retro.auto.max': 'Keep at most (files)',
  'retro.auto.help': 'For leaving it running overnight. A clip is saved when a 5 ms piece of the signal is that many dB above the noise; it holds the chosen seconds before and after. Clips are named retro_auto_...; above the limit the oldest of them are deleted. Other files are never deleted.',
  'retro.view.h': 'Buffer',
  'retro.state.off': 'Not running. Start the buffer, then save a burst after you have noticed it.',
  'retro.state.on': 'Buffering {0} MHz at {1} MS/s. {2} MB of memory in use.',
  'retro.state.kept': 'The buffer is stopped, but its {0} s are still here for about {1} min. Save now if you want them.',
  'retro.state.other': 'Another job is running, so the buffer stopped. Its {0} s are still here for about {1} min. Save now if you want them.',
  'retro.fill': '{0} of {1} s buffered',
  'retro.spark.h': 'Signal level, last 60 s',
  'retro.spark.note': 'Highest level in every half second, in dB below full scale. Dashed line: the noise floor.',
  'retro.spark.aria': 'Signal level of the last 60 seconds',
  'retro.spark.empty': 'No data yet.',
  'retro.level': 'Now {0} dBFS, noise floor {1} dBFS.',
  'retro.gaps': 'The radio stream stalled {0} time(s): the data has holes where it stalled.',
  'retro.save.len': 'Save the last',
  'retro.save.5': '5 s',
  'retro.save.10': '10 s',
  'retro.save.20': '20 s',
  'retro.save.all': 'everything buffered',
  'retro.save.btn': 'Save what just happened',
  'retro.saving': 'Saving {0} ({1} s) ...',
  'retro.saved.msg': 'Saved {0}.',
  'retro.clamped': 'Only {0} s were buffered, so the clip is shorter than asked.',
  'retro.saved.h': 'Saved clips',
  'retro.saved.none': 'Nothing saved yet.',
  'retro.saved.row': '{0} s, {1}',
  'retro.saved.auto': 'automatic',
  'retro.saved.manual': 'by you',
  'retro.dl': 'Download',
  'retro.files': 'Show in Files',
  'retro.trig.none': 'No automatic clip yet.',
  'retro.trig.last': 'Last automatic clip: {0}, {1} dB over the noise, {2}.',
  'retro.trig.saved': 'saved as {0}',
  'retro.trig.wait': 'still waiting for the seconds after it',
  'retro.trig.dropped': 'not saved, the disk was still busy with earlier clips',
  'retro.trig.err': 'not saved: {0}',
  'retro.err.freq': 'Enter a frequency between 24 and 1766 MHz.',
});

const RT = { info: null, busy: { start: false, save: false }, synced: false, trigTimer: 0, saved: '', hit: 0 };

ExtUI.sub('more', 'retro', 'more.retro', 'retro');

ExtUI.card({ tab: 'more', sub: 'retro', side: 'aside', id: 'rt-ctl', title: 'retro.h', html: `
  <label><span data-i18n="retro.freq"></span><input id="rt-freq" data-persist type="number" inputmode="decimal" min="24" max="1766" step="any" value="868.3"></label>
  <div class="row2">
    <label><span data-i18n="retro.rate"></span>
      <select id="rt-rate" data-persist>
        <option value="250000" data-i18n="retro.rate.250000"></option>
        <option value="1024000" data-i18n="retro.rate.1024000" selected></option>
        <option value="2400000" data-i18n="retro.rate.2400000"></option>
      </select></label>
    <label><span data-i18n="retro.gain"></span><input id="rt-gain" data-persist type="number" inputmode="numeric" min="-1" max="60" step="1" value="40"></label>
  </div>
  <label><span data-i18n="retro.len"></span>
    <select id="rt-len" data-persist>
      <option value="10" data-i18n="retro.len.10"></option>
      <option value="30" data-i18n="retro.len.30" selected></option>
      <option value="60" data-i18n="retro.len.60"></option>
    </select></label>
  <div class="btns one"><button id="btn-retro" class="primary" data-i18n="retro.start"></button></div>
  <div class="hint" data-i18n="retro.help"></div>
  <div class="hint warn" data-i18n="retro.warn"></div>
  <h3 class="sub" data-i18n="retro.auto.h"></h3>
  <label class="chk"><input id="rt-auto" data-persist type="checkbox"><span data-i18n="retro.auto.on"></span></label>
  <div class="row2">
    <label><span data-i18n="retro.auto.thr"></span><input id="rt-thr" data-persist type="number" inputmode="decimal" min="3" max="60" step="1" value="10"></label>
    <label><span data-i18n="retro.auto.max"></span><input id="rt-max" data-persist type="number" inputmode="numeric" min="1" max="100" step="1" value="10"></label>
  </div>
  <div class="row2">
    <label><span data-i18n="retro.auto.pre"></span><input id="rt-pre" data-persist type="number" inputmode="decimal" min="0" max="120" step="any" value="5"></label>
    <label><span data-i18n="retro.auto.post"></span><input id="rt-post" data-persist type="number" inputmode="decimal" min="0" max="120" step="any" value="5"></label>
  </div>
  <div class="hint warn" id="rt-trig-err" hidden></div>
  <div class="hint" data-i18n="retro.auto.help"></div>` });

ExtUI.card({ tab: 'more', sub: 'retro', side: 'main', id: 'rt-view', title: 'retro.view.h', html: `
  <div class="hint" id="rt-state"></div>
  <div class="hint warn" id="rt-note" hidden></div>
  <div class="progress"><div id="rt-bar"></div></div>
  <div class="meter-txt"><span id="rt-fill"></span><span id="rt-level"></span></div>
  <h3 class="sub" data-i18n="retro.spark.h"></h3>
  <canvas id="rt-spark" data-h="90"></canvas>
  <div class="hint" data-i18n="retro.spark.note"></div>
  <div class="hint warn" id="rt-gaps" hidden></div>
  <div class="rt-saverow">
    <label><span data-i18n="retro.save.len"></span>
      <select id="rt-save-len" data-persist>
        <option value="5" data-i18n="retro.save.5"></option>
        <option value="10" data-i18n="retro.save.10" selected></option>
        <option value="20" data-i18n="retro.save.20"></option>
        <option value="all" data-i18n="retro.save.all"></option>
      </select></label>
    <button id="btn-retro-save" class="primary rt-save" data-i18n="retro.save.btn"></button>
  </div>
  <div class="hint" id="rt-msg"></div>
  <div class="hint" id="rt-trig"></div>
  <h3 class="sub" data-i18n="retro.saved.h"></h3>
  <ul class="rt-list" id="rt-list"></ul>
  <div class="hint" id="rt-none" data-i18n="retro.saved.none"></div>` });

// ---------- pure helpers (tested with node) ----------
function rtRange(d, floor) {
  let lo = Infinity, hi = -Infinity;
  for (const v of d) { if (v < lo) lo = v; if (v > hi) hi = v; }
  if (typeof floor === 'number') { lo = Math.min(lo, floor); hi = Math.max(hi, floor); }
  lo -= 3; hi += 3;
  if (hi - lo < 20) { const m = (hi + lo) / 2; lo = m - 10; hi = m + 10; }
  return { lo, hi };
}
// x of history point i (0 = oldest of `n` points) on a canvas w px wide that shows `slots` points, newest at the right edge
function rtX(i, n, slots, w) { return w - (n - i - 0.5) * (w / slots); }
const rtMB = (b) => (b / 1e6).toFixed(b >= 1e8 ? 0 : 1);
const rtRunning = () => !!(S.status && S.status.state === 'retro');

// ---------- drawing ----------
function rtDraw() {
  const c = $('#rt-spark');
  if (!c || !c.clientWidth) return;
  const css = (n, d) => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || d;
  const { ctx, w, h } = fitCanvas(c);
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = css('--canvas-bg', '#0b0e14'); ctx.fillRect(0, 0, w, h);
  const inf = RT.info, d = inf && inf.level_dbfs ? inf.level_dbfs : [];
  ctx.font = '11px sans-serif';
  if (!d.length) {
    ctx.fillStyle = '#8b94a7'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(t('retro.spark.empty'), w / 2, h / 2);
    return;
  }
  const slots = Math.round(60 / (inf.history_step_s || 0.5));
  const floor = typeof inf.floor_dbfs === 'number' && inf.floor_dbfs > -119 ? inf.floor_dbfs : undefined;
  const { lo, hi } = rtRange(d, floor);
  const padL = 34, padT = 6, padB = 16, pw = w - padL, ph = h - padT - padB;
  const y = (db) => padT + (hi - db) / (hi - lo) * ph;
  ctx.fillStyle = '#8b94a7'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  ctx.strokeStyle = '#1d2433';
  for (const v of [lo + 3, (lo + hi) / 2, hi - 3]) {
    ctx.beginPath(); ctx.moveTo(padL, y(v)); ctx.lineTo(w, y(v)); ctx.stroke();
    ctx.fillText(v.toFixed(0), padL - 4, y(v));
  }
  ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillText('-60 s', padL, h - 1);
  ctx.textAlign = 'right'; ctx.fillText('0', w - 1, h - 1);
  if (floor !== undefined) {
    ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = css('--accent-2', '#e0a030');
    ctx.beginPath(); ctx.moveTo(padL, y(floor)); ctx.lineTo(w, y(floor)); ctx.stroke(); ctx.restore();
  }
  ctx.strokeStyle = css('--accent', '#4aa3ff'); ctx.lineWidth = 1.5; ctx.beginPath();
  d.forEach((v, i) => {
    const x = padL + (rtX(i, d.length, slots, w) / w) * pw;
    if (i === 0) ctx.moveTo(x, y(v)); else ctx.lineTo(x, y(v));
  });
  ctx.stroke();
}

// ---------- rendering the state ----------
function rtRender() {
  const inf = RT.info, running = rtRunning();
  const st = S.status, other = !!st && st.state !== 'idle' && st.state !== 'retro';
  const b = $('#btn-retro');
  b.textContent = t(running ? 'retro.stop' : 'retro.start');
  b.classList.toggle('recording', running);
  b.disabled = RT.busy.start;
  $('#btn-retro-save').disabled = RT.busy.save || !inf || inf.saving || !(inf.bytes > 0);

  const live = !!inf && (running || inf.kept);
  $('#rt-bar').style.width = live && inf.ring_seconds > 0 ? Math.min(100, (inf.filled_seconds / inf.ring_seconds) * 100).toFixed(1) + '%' : '0%';
  $('#rt-fill').textContent = live ? t('retro.fill', inf.filled_seconds.toFixed(1), inf.ring_seconds.toFixed(1)) : '';
  $('#rt-level').textContent = running && inf.level_now_dbfs > -119 ? t('retro.level', inf.level_now_dbfs.toFixed(1), inf.floor_dbfs.toFixed(1)) : '';

  let msg;
  if (running && inf) msg = t('retro.state.on', (inf.freq_hz / MHZ).toFixed(3), (inf.rate_hz / 1e6).toFixed(3), rtMB(inf.allocated_bytes));
  else if (inf && inf.kept) msg = t(other ? 'retro.state.other' : 'retro.state.kept', inf.filled_seconds.toFixed(1), Math.max(1, Math.ceil((inf.kept_left_s || 60) / 60)));
  else msg = t('retro.state.off');
  $('#rt-state').textContent = msg;
  const note = $('#rt-note');
  note.textContent = inf && inf.note && (running || inf.kept) ? inf.note : '';
  note.hidden = !note.textContent;
  const gaps = $('#rt-gaps');
  gaps.textContent = inf && inf.stream_gaps > 0 ? t('retro.gaps', inf.stream_gaps) : '';
  gaps.hidden = !gaps.textContent;

  const tr = inf && inf.last_trigger;
  if (tr) {
    const what = tr.file ? t('retro.trig.saved', tr.file) : tr.dropped ? t('retro.trig.dropped') : tr.error ? t('retro.trig.err', tr.error) : t('retro.trig.wait');
    $('#rt-trig').textContent = t('retro.trig.last', moreAgo(tr.at), tr.over_db.toFixed(0), what);
  } else $('#rt-trig').textContent = inf && inf.trigger && inf.trigger.enabled ? t('retro.trig.none') : '';
  rtList(inf ? inf.saved || [] : []);
  rtDraw();
}

function rtList(saved) {
  const key = saved.map((s) => s.name).join('|');
  $('#rt-none').hidden = saved.length > 0;
  if (key === RT.saved) return;
  RT.saved = key;
  const ul = $('#rt-list');
  ul.textContent = '';
  for (const s of saved) {
    const li = document.createElement('li');
    const name = document.createElement('span'); name.className = 'rt-name'; name.textContent = s.name;
    const info = document.createElement('span'); info.className = 'dim';
    info.textContent = t('retro.saved.row', s.seconds.toFixed(1), t(s.auto ? 'retro.saved.auto' : 'retro.saved.manual'));
    const dl = document.createElement('a'); dl.className = 'btnlink'; dl.href = '/rec/' + encodeURIComponent(s.name); dl.textContent = t('retro.dl');
    const go = document.createElement('button'); go.className = 'small'; go.textContent = t('retro.files');
    go.addEventListener('click', () => rtShowInFiles(s.name));
    li.append(name, info, dl, go);
    ul.appendChild(li);
  }
}

// the Files tab lists every recording (record.js reloads it on the "recordings" event): go there and mark the row
function rtShowInFiles(name) {
  Tabs.set('files', true);
  clearTimeout(RT.hit);
  RT.hit = setTimeout(() => {
    const row = [...document.querySelectorAll('#rectbl tbody tr')].find((tr) => tr.firstElementChild && tr.firstElementChild.textContent === name);
    if (!row) return;
    row.scrollIntoView({ block: 'center' });
    row.classList.add('rt-hit');
    setTimeout(() => row.classList.remove('rt-hit'), 3000);
  }, 250);
}

// the first time the page sees a running buffer (reload, second tab) its settings are put into the form
function rtSync(inf) {
  if (!rtRunning() || RT.synced || !inf || !inf.freq_hz) return;
  RT.synced = true;
  const set = (id, v) => { const el = $(id); if (el && v !== undefined) el.value = v; };
  set('#rt-freq', (inf.freq_hz / MHZ).toFixed(6).replace(/\.?0+$/, ''));
  if ([...$('#rt-rate').options].some((o) => +o.value === inf.rate_hz)) set('#rt-rate', inf.rate_hz);
  set('#rt-gain', inf.gain);
  if ([...$('#rt-len').options].some((o) => +o.value === inf.requested_seconds)) set('#rt-len', inf.requested_seconds);
  const tg = inf.trigger;
  if (tg) {
    $('#rt-auto').checked = !!tg.enabled;
    set('#rt-thr', tg.threshold_db_over_floor); set('#rt-pre', tg.pre_s); set('#rt-post', tg.post_s); set('#rt-max', tg.max_auto);
  }
}

// ---------- talking to the server ----------
function rtTrigBody() {
  const num = (id) => parseFloat($(id).value);
  const b = { enabled: $('#rt-auto').checked, threshold_db_over_floor: num('#rt-thr'), pre_s: num('#rt-pre'), post_s: num('#rt-post'), max_auto: parseInt($('#rt-max').value, 10) };
  return Object.values(b).every((v) => v === true || v === false || Number.isFinite(v)) ? b : null;
}

async function rtSendTrigger() {
  const body = rtTrigBody(), err = $('#rt-trig-err');
  if (!body) return;
  try {
    RT.info = await api('retro/trigger', 'POST', body);
    err.hidden = true;
  } catch (e) { err.textContent = e.message; err.hidden = false; }
  rtRender();
}
function rtTrigSoon() { clearTimeout(RT.trigTimer); RT.trigTimer = setTimeout(rtSendTrigger, 400); }

async function rtToggle() {
  if (RT.busy.start) return;
  RT.busy.start = true; rtRender();
  try {
    if (rtRunning()) {
      await api('retro/stop', 'POST', {});
    } else {
      const f = parseFloat($('#rt-freq').value) * MHZ;
      if (!(f >= 24e6 && f <= 1766e6)) { showBanner(t('retro.err.freq')); return; }
      if (RT.info && RT.info.kept && RT.info.bytes > 0 && !confirm(t('retro.confirm', RT.info.filled_seconds.toFixed(1)))) return;
      Persist.saveAll();
      const body = { freq_hz: f, rate_hz: parseInt($('#rt-rate').value, 10), seconds: parseInt($('#rt-len').value, 10) };
      const g = parseFloat($('#rt-gain').value);
      if (Number.isFinite(g)) body.gain = g;
      RT.synced = true; // these are the form's own values
      RT.info = await api('retro', 'POST', body);
      await rtSendTrigger();
    }
  } catch (e) { showBanner(e.message); } finally { RT.busy.start = false; rtRender(); }
}

async function rtSave() {
  if (RT.busy.save) return;
  RT.busy.save = true; rtRender();
  const sel = $('#rt-save-len').value;
  try {
    const r = await api('retro/save', 'POST', sel === 'all' ? {} : { seconds: parseFloat(sel) });
    $('#rt-msg').textContent = t('retro.saving', r.name, r.seconds.toFixed(1)) + (r.clamped ? ' ' + t('retro.clamped', r.seconds.toFixed(1)) : '');
  } catch (e) { $('#rt-msg').textContent = ''; showBanner(e.message); } finally { RT.busy.save = false; rtRender(); }
}

async function rtFetch() {
  try { RT.info = await api('retro'); rtSync(RT.info); rtRender(); } catch (_) { /* no server yet */ }
}

SDR.onEvent.retro = (m) => {
  RT.info = m;
  if (m.event === 'saved') {
    if (m.save_error) showBanner(m.save_error);
    else if (m.saved_now) $('#rt-msg').textContent = t('retro.saved.msg', m.saved_now);
  }
  rtSync(m);
  rtRender();
};
SDR.onStatus.push(() => { if (!rtRunning()) RT.synced = false; rtRender(); });
SDR.onReconnect.push(rtFetch);

SDR.onInit.push(() => {
  $('#btn-retro').addEventListener('click', rtToggle);
  $('#btn-retro-save').addEventListener('click', rtSave);
  ['#rt-auto', '#rt-thr', '#rt-pre', '#rt-post', '#rt-max'].forEach((id) => $(id).addEventListener('input', rtTrigSoon));
  $('#rt-auto').addEventListener('change', rtTrigSoon);
  const c = $('#rt-spark');
  c.setAttribute('role', 'img'); c.setAttribute('aria-label', t('retro.spark.aria'));
  window.addEventListener('resize', rtDraw);
  rtRender();
  rtFetch();
});
