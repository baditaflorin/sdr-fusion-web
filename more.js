// "More" tab shell: the segmented selector (Sonde | AIS | VDL2 | SSTV) and small helpers shared by sonde.js, ais.js,
// vdl2.js and sstv.js. On a phone only the cards of the chosen decoder are shown (CSS: .card[data-sub]:not(.sub-on)
// at every width); from 960 px up the selector is hidden and the side bar (nav.js) has an entry per decoder.
'use strict';

const More = {
  subs: ['sonde', 'ais', 'vdl2', 'sstv', 'band', 'nav'],
  cur: null,
  set(name) {
    if (!this.subs.includes(name)) name = this.subs[0];
    this.cur = name;
    document.querySelectorAll('.card[data-tab="more"][data-sub]').forEach((c) => c.classList.toggle('sub-on', c.dataset.sub === name));
    document.querySelectorAll('#more-seg [data-sub-btn]').forEach((b) => {
      const on = b.dataset.subBtn === name;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    Store.set('sub', name);
    if (typeof Nav !== 'undefined') Nav.sync();
  },
  mark(st) { // dot on the selector button whose job is running
    document.querySelectorAll('#more-seg [data-sub-btn]').forEach((b) => b.classList.toggle('busy', b.dataset.job.split(' ').includes(st.state)));
  },
};

// "12 s ago" / "3 min ago" / "2 h ago" from an ISO time (strings.js has the words).
function moreAgo(iso) {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 90) return t('more.ago', s);
  if (s < 5400) return t('more.agoMin', Math.round(s / 60));
  return t('more.agoHour', Math.round(s / 3600));
}

// "47.1234, 8.5678" or an en dash. Values come from decoded radio data: always rendered with textContent.
function morePos(lat, lon) {
  return typeof lat === 'number' && typeof lon === 'number' ? lat.toFixed(4) + ', ' + lon.toFixed(4) : '–';
}

// Fill a table body. rows = arrays of cells; a cell is a string (-> textContent) or a DOM node.
// Columns whose <th> has class "l" are left aligned (the same class is put on the td).
function moreFill(tbl, rows) {
  const left = [...tbl.querySelectorAll('thead th')].map((th) => th.classList.contains('l'));
  const tb = tbl.querySelector('tbody');
  const frag = document.createDocumentFragment();
  rows.forEach((cells) => {
    const tr = document.createElement('tr');
    cells.forEach((c, i) => {
      const td = document.createElement('td');
      if (left[i]) td.className = 'l';
      if (c instanceof Node) td.appendChild(c); else td.textContent = c;
      tr.appendChild(td);
    });
    frag.appendChild(tr);
  });
  tb.textContent = '';
  tb.appendChild(frag);
}

// fn runs at most once per `ms` (with a trailing run), so a burst of SSE events renders once.
function moreThrottle(fn, ms) {
  let timer = null, last = 0;
  return () => {
    if (timer) return;
    const wait = Math.max(0, last + ms - Date.now());
    timer = setTimeout(() => { timer = null; last = Date.now(); fn(); }, wait);
  };
}

SDR.onStatus.push((st) => More.mark(st));

SDR.onInit.push(() => {
  const seg = $('#more-seg');
  seg.addEventListener('click', (e) => {
    const b = e.target.closest('[data-sub-btn]');
    if (b) More.set(b.dataset.subBtn);
  });
  seg.addEventListener('keydown', (e) => { // arrow keys move between the segments
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    const n = More.subs.length;
    More.set(More.subs[(More.subs.indexOf(More.cur) + d + n) % n]);
    seg.querySelector('[aria-selected=true]').focus();
    e.preventDefault();
  });
  More.set(Store.get('sub') || More.subs[0]);
});
