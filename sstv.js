// SSTV pictures. Decoding is done by the Go backend; this renders /api/sstv/* and SSE "sstv".
// Each picture is a card with an <img> pointing at /api/sstv/image?id=N. While rows are still arriving the image is
// reloaded at most once per SS_REFRESH_MS (the PNG is re-encoded on the server for every request).
'use strict';

const SS = { items: new Map(), timer: null };
const SS_REFRESH_MS = 2000, SS_MAX = 20; // the server keeps the last 20 pictures

function ssUrl(id, tag) { return '/api/sstv/image?id=' + encodeURIComponent(id) + (tag ? '&r=' + tag : ''); }

function ssStatusText(i) {
  if (!i.done) return t('sstv.receiving') + ' · ' + t('sstv.progress', i.lines, i.height);
  return t(i.complete ? 'sstv.complete' : 'sstv.partial') + ' · ' + t('sstv.progress', i.lines, i.height);
}

// build the card for one picture (no decoded text is involved: numbers and the mode name only, still via textContent)
function ssMake(info) {
  const el = document.createElement('figure');
  el.className = 'sstv-item';
  const img = document.createElement('img');
  img.alt = t('sstv.alt', info.id, info.mode);
  img.decoding = 'async';
  if (info.width && info.height) img.style.aspectRatio = info.width + ' / ' + info.height;
  const cap = document.createElement('figcaption');
  const top = document.createElement('div');
  top.className = 'sstv-top';
  const mode = document.createElement('b');
  const save = document.createElement('a');
  save.className = 'btnlink';
  save.textContent = t('sstv.save');
  top.append(mode, save);
  const stat = document.createElement('div');
  stat.className = 'hint sstv-stat';
  const bar = document.createElement('div');
  bar.className = 'progress';
  const fill = document.createElement('div');
  fill.className = 'sstv-fill';
  bar.appendChild(fill);
  cap.append(top, stat, bar);
  el.append(img, cap);
  return { id: info.id, el, img, mode, save, stat, bar, fill, lastLoad: 0, timer: null, shown: -1, info };
}

function ssLoadImage(it) {
  clearTimeout(it.timer);
  it.timer = null;
  it.lastLoad = Date.now();
  const lines = it.info.lines, done = it.info.done;
  const pre = new Image(); // swap when decoded, so the picture does not flash while the next one loads
  pre.onload = () => { it.img.src = pre.src; it.shown = lines; if (done) it.final = true; };
  pre.src = ssUrl(it.id, lines + (done ? 'd' : ''));
}

// update text/progress and (throttled) the picture of one card
function ssUpdate(it, info) {
  it.info = info;
  it.mode.textContent = info.mode || '?';
  it.stat.textContent = ssStatusText(info);
  it.fill.style.width = info.height ? Math.min(100, (100 * info.lines) / info.height).toFixed(1) + '%' : '0%';
  it.bar.classList.toggle('done', !!info.done);
  it.save.href = ssUrl(it.id);
  it.save.download = 'sstv-' + it.id + '-' + String(info.mode || 'image').replace(/[^A-Za-z0-9_-]/g, '') + '.png';
  if (it.final) return; // the finished picture is already shown
  if (info.lines === it.shown && !info.done) return;
  if (info.done) { ssLoadImage(it); return; } // the final picture right away
  const wait = it.lastLoad + SS_REFRESH_MS - Date.now();
  if (wait <= 0) ssLoadImage(it);
  else if (!it.timer) it.timer = setTimeout(() => ssLoadImage(it), wait);
}

function ssRefreshCount() {
  const n = SS.items.size;
  $('#ss-count').textContent = n ? t('more.count', n) : '';
  $('#ss-none').hidden = n > 0;
}

function ssPut(info) { // add or update one picture; newest first
  let it = SS.items.get(info.id);
  if (!it) {
    it = ssMake(info);
    SS.items.set(info.id, it);
    $('#ss-grid').prepend(it.el);
    while (SS.items.size > SS_MAX) { // drop the oldest (smallest id), like the server does
      const old = Math.min(...SS.items.keys());
      const o = SS.items.get(old);
      clearTimeout(o.timer);
      o.el.remove();
      SS.items.delete(old);
    }
  }
  ssUpdate(it, info);
  ssRefreshCount();
}

function ssClear() {
  SS.items.forEach((it) => clearTimeout(it.timer));
  SS.items.clear();
  $('#ss-grid').textContent = '';
  ssRefreshCount();
}

function ssLoad() {
  return api('sstv/list').then((r) => {
    const list = (r.images || []).slice().sort((a, b) => a.id - b.id); // oldest first, each is put in front
    const ids = new Set(list.map((i) => i.id));
    [...SS.items.keys()].forEach((id) => { // pictures the server no longer has
      if (!ids.has(id)) { const o = SS.items.get(id); clearTimeout(o.timer); o.el.remove(); SS.items.delete(id); }
    });
    list.forEach(ssPut);
    ssRefreshCount();
  }).catch(() => {});
}

SDR.onEvent.sstv = (m) => {
  ssPut({ id: m.id, mode: m.mode, lines: m.lines, width: m.width, height: m.height, done: !!m.done, complete: !!m.complete });
};
SDR.onEvent.sstv_clear = ssClear;
SDR.onReconnect.push(ssLoad);

SDR.onStatus.push((st) => {
  const b = $('#btn-sstv');
  if (!b) return;
  b.textContent = t(st.state === 'sstv' ? 'sstv.stop' : 'sstv.start');
  b.classList.toggle('recording', st.state === 'sstv');
});

SDR.onInit.push(() => {
  $('#btn-sstv').addEventListener('click', async () => {
    try {
      if (S.status && S.status.state === 'sstv') await api('stop', 'POST');
      else await api('sstv', 'POST', { freq_hz: Math.round(parseFloat($('#ss-freq').value) * MHZ), gain: parseFloat($('#ss-gain').value) });
    } catch (e) { showBanner(e.message); }
  });
  $('#btn-sstv-clear').addEventListener('click', () => api('sstv/clear', 'POST').catch((e) => showBanner(e.message)));
  ssLoad();
  ssRefreshCount();
});
