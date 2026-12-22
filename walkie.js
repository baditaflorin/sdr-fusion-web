// walkie.js: the Walkie-talkie page. Watch every channel of the handheld bands at once, record what is said, or find a radio
// whose channel nobody knows. Server side: internal/server/walkie.go. Nothing leaves this computer.
//
// Uses (already on the page): api(), ExtUI, Player (audio.js), Nav.open, Store, showBanner, t(), addStrings.
'use strict';

addStrings({
  'more.walkie': 'Walkie-talkie',
  'state.walkie': 'listening to walkie-talkies',
  'wk.h': 'Walkie-talkie',
  'wk.help': 'Hears the walkie-talkies around you, shows the channel in use and saves every message as audio. All channels of a band are watched at once.',
  'wk.listen': 'Listen',
  'wk.find': 'Find my radio',
  'wk.stop': 'Stop',
  'wk.demo': 'Demo: made-up radios, no dongle needed',
  'wk.sound': 'Play it aloud here',
  'wk.more': 'Settings',
  'wk.sens': 'Sensitivity',
  'wk.sens.8': 'Weak and far radios too (more false alarms)',
  'wk.sens.12': 'Normal',
  'wk.sens.22': 'Only strong, nearby radios',
  'wk.ppm': 'Frequency correction of the dongle, ppm',
  'wk.ppm.auto': 'from Calibration',
  'wk.everywhere': 'Find: search every handheld frequency (136–174 and 400–470 MHz, slower)',
  'wk.notify': 'Tell me when someone talks (browser notification)',
  'wk.idle': 'Not listening.',
  'wk.listening': 'Listening to all {0} channels at once.',
  'wk.hopping': 'Listening to {0} channels in {1} groups, one group at a time. Choose fewer bands to miss nothing.',
  'wk.quiet': 'Nobody is talking.',
  'wk.talking': 'On the air: {0}',
  'wk.sim': 'SIMULATION: nothing here was received. The radios are made up, to show how it works.',
  'wk.nodata': 'No data from the dongle for a few seconds.',
  'wk.uncal': 'The dongle is not calibrated, so a channel number can be off by one. Run Calibration once, or use “Find my radio” and type your channel.',
  'wk.calib': 'Open Calibration',
  'wk.air.h': 'On the air',
  'wk.learn': 'Learning what is always there. Do not press the talk button yet…',
  'wk.press': 'Now press the talk button on your radio, speak, and keep it pressed for {0} seconds.',
  'wk.press.sim': 'Waiting for the made-up radio to press its button…',
  'wk.found.none': 'Nothing new yet.',
  'wk.found.got': 'Something new appeared. The strongest, listed first, is most likely your radio: press “Listen to it”.',
  'wk.found.line': '{0} MHz · {1} · strength {2} dB · seen {3}×',
  'wk.found.nochan': 'not a numbered channel',
  'wk.found.off': '{0} kHz from the channel frequency',
  'wk.found.listen': 'Listen to it',
  'wk.found.mine': 'My radio shows channel',
  'wk.found.fix': 'Correct the dongle with it',
  'wk.found.fixed': 'Saved: {0} ppm.',
  'wk.found.badchan': 'That channel does not exist on this kind of radio, or is too far from what was heard.',
  'wk.log.h': 'What was said',
  'wk.log.none': 'Nothing yet.',
  'wk.log.line': '{0} · {1} s · {2} dB',
  'wk.log.code': 'code {0}',
  'wk.log.play': 'Play',
  'wk.log.save': 'Download',
  'wk.log.del': 'Delete',
  'wk.log.del.ask': 'Delete this recording?',
  'wk.log.clear': 'Empty the list (keeps the files)',
  'wk.log.sim': 'simulation',
  'wk.log.where': 'On the desktop the recordings are files on this computer. In the browser they stay in this tab until you close it: download what you want to keep.',
  'wk.about.h': 'What this can hear',
  'wk.about.1': 'Ordinary (analog FM) walkie-talkies: PMR446, older 433 MHz ones, American FRS, ham handhelds.',
  'wk.about.2': 'The “privacy code” on a radio (CTCSS or DCS) hides nothing: it only keeps other radios silent. The code is shown here.',
  'wk.about.3': 'Digital radios (DMR, dPMR) and encrypted business radios show as a signal, but their voice is not decoded.',
  'wk.about.4': 'Recording other people’s conversations can be against the law where you are (in Romania, Criminal Code art. 302). Use it for your own radios.',
});

// What the page's "Explain" switch says about these cards.
(window.SDR_LEARN_QUEUE = window.SDR_LEARN_QUEUE || []).push({
  topics: {
    walkie: {
      what: 'Walkie-talkies are two-way radios that share a small set of numbered channels. When someone holds the talk button, the radio sends their voice on the chosen channel, and everyone nearby on that channel hears it.',
      mod: 'Narrow FM voice. PMR446 has 16 channels from 446.00625 to 446.19375 MHz; older radios use 69 channels near 433 MHz. A quiet tone (CTCSS) or code (DCS) under the voice lets a group ignore others on the same channel.',
      tips: 'A walkie-talkie reaches a few hundred metres in town and is strong when close, so even a small indoor antenna hears it. If a channel number looks off by one, calibrate the dongle: its crystal can be wrong by a whole channel at these frequencies.',
      expect: 'Silence until someone presses the button, then their voice and the channel. Checked here only with simulated radios; not yet with a real walkie-talkie.',
    },
  },
  cards: { 'wk.h': 'walkie', 'wk.air.h': 'walkie', 'wk.log.h': 'walkie', 'wk.about.h': 'walkie' },
});

const WK = {
  state: null, plan: null, log: new Map(), url: '', seen: 0, playing: '',
};

const wkEl = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const wkMHz = (hz) => (hz / 1e6).toFixed(5).replace(/0{1,2}$/, '');
const wkCode = (x) => x.ctcss_hz ? 'CTCSS ' + x.ctcss_hz.toFixed(1) + ' Hz' : x.dcs ? 'DCS ' + x.dcs : '';

function wkRequest() {
  const bands = [...document.querySelectorAll('#wk-bands input:checked')].map((i) => i.value);
  const q = {
    bands, demo: $('#wk-demo').checked, threshold_db: +$('#wk-sens').value,
    everywhere: $('#wk-everywhere').checked,
  };
  const ppm = $('#wk-ppm').value.trim();
  if (ppm !== '' && !Number.isNaN(+ppm)) q.err_ppm = +ppm;
  return q;
}

async function wkStart(kind, extra) {
  const q = Object.assign(wkRequest(), extra || {});
  if (q.demo) q.err_ppm = 0; // the made-up radios are exact
  if (kind === 'walkie' && $('#wk-sound').checked) Player.start(); // must start from this click
  if ($('#wk-notify').checked && window.Notification && Notification.permission === 'default') Notification.requestPermission();
  try {
    await api(kind, 'POST', q);
    await wkLoad();
  } catch (e) { showBanner(e.message); }
}

async function wkLoad() {
  try {
    const s = await api('walkie');
    WK.plan = s.plan || WK.plan;
    WK.log = new Map(s.log.map((r) => [r.file || 'id' + r.id, r]));
    wkRender(s);
    wkRenderLog();
  } catch (_) { /* the connection bar says so */ }
}

function wkRenderBands(plan) {
  const box = $('#wk-bands');
  if (box.childElementCount || !plan) return;
  const saved = (Store.get('walkie.bands') || 'pmr446').split(',');
  plan.forEach((b) => {
    const l = wkEl('label', 'chk');
    const i = wkEl('input'); i.type = 'checkbox'; i.value = b.id; i.checked = saved.includes(b.id);
    i.addEventListener('change', () => Store.set('walkie.bands', [...box.querySelectorAll('input:checked')].map((x) => x.value).join(',')));
    const span = wkEl('span');
    span.append(wkEl('b', '', b.name), wkEl('span', 'hint wk-about', ' ' + b.about));
    l.append(i, span);
    box.appendChild(l);
  });
}

function wkRender(s) {
  WK.state = s;
  wkRenderBands(WK.plan);
  const mode = s.mode || '';
  $('#wk-stop').disabled = !mode;
  $('#wk-sim').hidden = !(mode && s.demo);
  $('#wk-nodata').hidden = !s.no_data;
  $('#wk-note').hidden = !s.note;
  $('#wk-note').textContent = s.note || '';
  $('#wk-uncal').hidden = s.calibrated || $('#wk-demo').checked || $('#wk-ppm').value.trim() !== '';
  const n = (s.channels || []).length;
  let status = t('wk.idle');
  if (mode === 'listen') status = s.windows > 1 ? t('wk.hopping', n, s.windows) : t('wk.listening', n);
  else if (mode === 'find') status = (s.found || []).length ? t('wk.found.got') : s.round === 0 ? t('wk.learn') : s.demo ? t('wk.press.sim') : t('wk.press', Math.max(10, Math.ceil(2 * s.round_sec)));
  $('#wk-status').textContent = status;
  $('#wk-bar').hidden = mode !== 'find';
  $('#wk-bar').value = s.progress || 0;

  // who is talking
  const on = s.active || [];
  $('#wk-now').textContent = mode !== 'listen' ? '' : on.length
    ? t('wk.talking', on.map((a) => [a.channel.name, wkCode(a)].filter(Boolean).join(', ')).join(' + '))
    : t('wk.quiet');
  $('#wk-now').classList.toggle('wk-live', on.length > 0);
  if (on.length && $('#wk-notify').checked && window.Notification && Notification.permission === 'granted') {
    const newest = Math.max(...on.map((a) => a.id));
    if (newest > WK.seen) { WK.seen = newest; new Notification(t('wk.h'), { body: on.map((a) => a.channel.name).join(', ') }); }
  }

  wkRenderGrid(s);
  wkRenderFound(s);
}

function wkRenderGrid(s) {
  const grid = $('#wk-grid');
  const chans = s.mode === 'find' ? [] : s.channels || [];
  const key = chans.map((c) => c.freq_hz).join(',');
  if (grid.dataset.key !== key) {
    grid.dataset.key = key;
    grid.textContent = '';
    chans.forEach((c) => {
      const tile = wkEl('div', 'wk-ch');
      tile.title = c.name + ' · ' + wkMHz(c.freq_hz) + ' MHz';
      const bar = wkEl('meter'); bar.min = 0; bar.max = 45;
      tile.append(wkEl('b', '', c.num ? String(c.num) : wkMHz(c.freq_hz)), wkEl('small', '', c.num ? wkMHz(c.freq_hz) : ''), bar);
      grid.appendChild(tile);
    });
  }
  chans.forEach((c, i) => {
    const tile = grid.children[i];
    tile.classList.toggle('on', !!c.on);
    tile.querySelector('meter').value = c.snr_db;
  });
}

function wkRenderFound(s) {
  const box = $('#wk-found');
  const found = s.found || [];
  $('#wk-found-wrap').hidden = !(s.mode === 'find' || found.length);
  const key = found.map((f) => [f.freq_hz, f.hits, Math.round(f.snr_db)].join(':')).join(',') + '|' + s.mode;
  if (box.dataset.key === key || box.contains(document.activeElement)) return;
  box.dataset.key = key;
  box.textContent = '';
  if (!found.length) { box.appendChild(wkEl('div', 'hint', s.round > 0 || !s.mode ? t('wk.found.none') : '')); return; }
  found.forEach((f, i) => {
    const row = wkEl('div', 'wk-found-row' + (i === 0 ? ' first' : ''));
    row.appendChild(wkEl('b', '', t('wk.found.line', wkMHz(f.freq_hz), f.channel || t('wk.found.nochan'), Math.round(f.snr_db), f.hits)));
    if (f.channel && Math.abs(f.off_hz) >= 2000) row.appendChild(wkEl('div', 'hint', t('wk.found.off', (f.off_hz / 1000).toFixed(1))));
    const go = wkEl('button', 'primary', t('wk.found.listen'));
    go.type = 'button';
    go.addEventListener('click', () => wkStart('walkie', { bands: [], freqs_hz: [f.freq_hz] }));
    row.appendChild(go);
    if (f.channel_num && !s.demo) row.appendChild(wkCalibrate(f, s));
    box.appendChild(row);
  });
}

// "My radio shows channel N": the difference between that channel and what was heard is the dongle's own error.
function wkCalibrate(f, s) {
  const line = wkEl('div', 'wk-cal');
  const input = wkEl('input'); input.type = 'number'; input.min = 1; input.max = 69; input.inputMode = 'numeric';
  const btn = wkEl('button', '', t('wk.found.fix')); btn.type = 'button';
  const say = wkEl('span', 'hint');
  btn.addEventListener('click', () => {
    const c = f.channel_hz;
    const band = (WK.plan || []).find((b) => b.channels.some((x) => x.freq_hz === c));
    const want = band && band.channels.find((x) => x.num === +input.value);
    const heard = f.freq_hz * (1 - s.err_ppm * 1e-6); // as the dongle read it
    const ppm = want ? (want.freq_hz - heard) / want.freq_hz * 1e6 : NaN;
    if (!want || Math.abs(ppm) > 150) { say.textContent = t('wk.found.badchan'); return; }
    $('#wk-ppm').value = ppm.toFixed(1);
    Store.set('walkie.ppm', ppm.toFixed(1));
    say.textContent = t('wk.found.fixed', ppm.toFixed(1));
    btn.blur();
  });
  line.append(wkEl('span', '', t('wk.found.mine')), input, btn, say);
  return line;
}

function wkRenderLog() {
  const box = $('#wk-log');
  const rows = [...WK.log.values()].sort((a, b) => Date.parse(b.start) - Date.parse(a.start) || b.id - a.id).slice(0, 300);
  const key = rows.map((r) => r.file || r.id).join(',');
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  box.textContent = '';
  $('#wk-clear').hidden = !rows.length;
  if (!rows.length) { box.appendChild(wkEl('div', 'hint', t('wk.log.none'))); return; }
  rows.forEach((r) => {
    const row = wkEl('div', 'wk-msg');
    const head = wkEl('div');
    head.append(wkEl('b', '', r.channel.name), wkEl('span', 'hint', ' ' + [wkCode(r) && t('wk.log.code', wkCode(r)), r.demo ? t('wk.log.sim') : ''].filter(Boolean).join(' · ')));
    const when = new Date(r.start);
    row.append(head, wkEl('div', 'hint', t('wk.log.line', when.toLocaleDateString() + ' ' + when.toLocaleTimeString(), r.seconds.toFixed(1), Math.round(r.snr_db))));
    if (r.file) {
      const acts = wkEl('div', 'wk-acts');
      const play = wkEl('button', '', t('wk.log.play')); play.type = 'button';
      play.addEventListener('click', () => wkPlay(r.file));
      const save = wkEl('a', '', t('wk.log.save')); save.href = '/rec/' + encodeURIComponent(r.file); save.download = r.file;
      const del = wkEl('button', '', t('wk.log.del')); del.type = 'button';
      del.addEventListener('click', async () => {
        if (!window.confirm(t('wk.log.del.ask'))) return;
        try {
          await api('recordings/delete', 'POST', { name: r.file });
          await api('recordings/delete', 'POST', { name: r.file.replace(/\.wav$/, '.json') }).catch(() => {});
          await wkLoad();
        } catch (e) { showBanner(e.message); }
      });
      acts.append(play, save, del);
      row.appendChild(acts);
    }
    box.appendChild(row);
  });
}

async function wkPlay(file) {
  const audio = $('#wk-audio');
  audio.hidden = false;
  try {
    const res = await fetch('/rec/' + encodeURIComponent(file));
    if (!res.ok) throw new Error(res.statusText);
    const blob = await res.blob();
    if (WK.url) URL.revokeObjectURL(WK.url);
    WK.url = URL.createObjectURL(new Blob([blob], { type: 'audio/wav' }));
    audio.src = WK.url;
    await audio.play();
  } catch (e) { showBanner(e.message); }
}

ExtUI.sub('more', 'walkie', 'more.walkie', 'walkie');

ExtUI.card({
  tab: 'more', sub: 'walkie', side: 'aside', id: 'wk-ctl', title: 'wk.h', html: `
  <div class="hint" data-i18n="wk.help"></div>
  <div id="wk-bands" class="wk-bands"></div>
  <label class="chk"><input type="checkbox" id="wk-demo"><span data-i18n="wk.demo"></span></label>
  <label class="chk"><input type="checkbox" id="wk-sound" checked><span data-i18n="wk.sound"></span></label>
  <div class="btns">
    <button type="button" id="wk-listen" class="primary" data-i18n="wk.listen"></button>
    <button type="button" id="wk-find" data-i18n="wk.find"></button>
  </div>
  <div class="btns one"><button type="button" id="wk-stop" data-i18n="wk.stop" disabled></button></div>
  <div id="wk-sim" class="wk-simbar" data-i18n="wk.sim" hidden></div>
  <div id="wk-nodata" class="hint warn" data-i18n="wk.nodata" hidden></div>
  <div id="wk-note" class="hint warn" hidden></div>
  <div id="wk-uncal" class="hint" hidden><span data-i18n="wk.uncal"></span> <button type="button" id="wk-calib" data-i18n="wk.calib"></button></div>
  <details class="wk-set"><summary data-i18n="wk.more"></summary>
    <label><span data-i18n="wk.sens"></span><select id="wk-sens">
      <option value="8" data-i18n="wk.sens.8"></option>
      <option value="12" data-i18n="wk.sens.12" selected></option>
      <option value="22" data-i18n="wk.sens.22"></option>
    </select></label>
    <label><span data-i18n="wk.ppm"></span><input type="number" step="0.1" id="wk-ppm" data-i18n-ph="wk.ppm.auto"></label>
    <label class="chk"><input type="checkbox" id="wk-everywhere"><span data-i18n="wk.everywhere"></span></label>
    <label class="chk"><input type="checkbox" id="wk-notify"><span data-i18n="wk.notify"></span></label>
  </details>`,
});

ExtUI.card({
  tab: 'more', sub: 'walkie', side: 'main', id: 'wk-air', title: 'wk.air.h', html: `
  <div id="wk-status" role="status"></div>
  <progress id="wk-bar" max="1" value="0" hidden></progress>
  <div id="wk-now" class="wk-now" role="status" aria-live="polite"></div>
  <div id="wk-found-wrap" hidden><div id="wk-found"></div></div>
  <div id="wk-grid" class="wk-grid"></div>`,
});

ExtUI.card({
  tab: 'more', sub: 'walkie', side: 'main', id: 'wk-said', title: 'wk.log.h', html: `
  <audio id="wk-audio" controls hidden></audio>
  <div id="wk-log"></div>
  <div class="btns one"><button type="button" id="wk-clear" data-i18n="wk.log.clear" hidden></button></div>
  <div class="hint" data-i18n="wk.log.where"></div>`,
});

ExtUI.card({
  tab: 'more', sub: 'walkie', side: 'aside', id: 'wk-about', title: 'wk.about.h', html: `
  <div class="hint wk-p" data-nofold="1" data-i18n="wk.about.1"></div>
  <div class="hint wk-p" data-nofold="1" data-i18n="wk.about.2"></div>
  <div class="hint wk-p" data-nofold="1" data-i18n="wk.about.3"></div>
  <div class="hint wk-p" data-nofold="1" data-i18n="wk.about.4"></div>`,
});

SDR.onEvent.walkie = (s) => {
  wkRender(s);
  let changed = false;
  s.log.forEach((r) => { const k = r.file || 'id' + r.id; if (!WK.log.has(k)) { WK.log.set(k, r); changed = true; } });
  if (changed) wkRenderLog();
};

SDR.onInit.push(() => {
  $('#wk-ppm').value = Store.get('walkie.ppm') || '';
  $('#wk-ppm').addEventListener('change', () => Store.set('walkie.ppm', $('#wk-ppm').value.trim()));
  $('#wk-listen').addEventListener('click', () => wkStart('walkie'));
  $('#wk-find').addEventListener('click', () => wkStart('walkie/find'));
  $('#wk-stop').addEventListener('click', async () => { try { await api('stop', 'POST', {}); Player.stop(); await wkLoad(); } catch (e) { showBanner(e.message); } });
  $('#wk-demo').addEventListener('change', () => { if (WK.state) wkRender(WK.state); });
  $('#wk-calib').addEventListener('click', () => Nav.open('more', 'calib'));
  $('#wk-clear').addEventListener('click', async () => { try { await api('walkie/clear', 'POST', {}); await wkLoad(); } catch (e) { showBanner(e.message); } });
  SDR.onStatus.push((st) => {
    // another tool took the dongle, or the job ended: read the final state once
    if (WK.state && WK.state.mode && st.state !== 'walkie') { Player.stop(); wkLoad(); }
  });
  SDR.onReconnect.push(() => wkLoad());
  wkLoad();
});
