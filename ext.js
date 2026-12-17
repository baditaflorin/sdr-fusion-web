// Extension helpers: lets a feature file add its strings, a sub-tab and its cards from JavaScript, so new decoders do not
// need edits in index.html or strings.js.
//
//   addStrings({'apt.h': 'NOAA weather images', ...})        merge English strings (call at the top of the feature file)
//   ExtUI.sub('sat', 'apt', 'sat.apt', 'apt')               sub-tab 'apt' (label string key 'sat.apt') in tab 'sat'; the last argument
//                                                            is the list of job kinds that mark the sub-tab busy
//   ExtUI.card({tab:'sat', sub:'apt', side:'aside'|'main', id:'apt-ctl', title:'apt.h', html:'...'})  -> <section> element
//
// Tabs with their own sub-tab selector are 'sat' (Satellites) and 'more'. A card without `sub` is always part of its tab.
// `html` must be static markup (labels use data-i18n="key"); decoded data is always put in with textContent.
'use strict';

function addStrings(obj) { Object.assign(T, obj); }

const ExtUI = {
  segs: {},
  // A sub-tab selector for one tab. 'more' reuses the existing More object.
  seg(tab) {
    if (this.segs[tab]) return this.segs[tab];
    const el = document.getElementById(tab + '-seg');
    const o = {
      tab, el, subs: [], cur: null,
      set(name) {
        if (!this.subs.includes(name)) name = this.subs[0];
        if (!name) return;
        this.cur = name;
        document.querySelectorAll('.card[data-tab="' + tab + '"][data-sub]').forEach((c) => c.classList.toggle('sub-on', c.dataset.sub === name));
        this.el.querySelectorAll('[data-sub-btn]').forEach((b) => {
          const on = b.dataset.subBtn === name;
          b.setAttribute('aria-selected', on ? 'true' : 'false');
          b.tabIndex = on ? 0 : -1;
        });
        Store.set('sub.' + tab, name);
        if (typeof Nav !== 'undefined') Nav.sync();
      },
    };
    this.segs[tab] = o;
    SDR.onStatus.push((st) => el && el.querySelectorAll('[data-sub-btn]').forEach((b) => b.classList.toggle('busy', (b.dataset.job || '').split(' ').includes(st.state))));
    SDR.onInit.push(() => {
      if (!el) return;
      el.addEventListener('click', (e) => { const b = e.target.closest('[data-sub-btn]'); if (b) o.set(b.dataset.subBtn); });
      el.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        const n = o.subs.length;
        o.set(o.subs[(o.subs.indexOf(o.cur) + d + n) % n]);
        el.querySelector('[aria-selected=true]').focus();
        e.preventDefault();
      });
      o.set(Store.get('sub.' + tab) || o.subs[0]);
    });
    return o;
  },
  sub(tab, name, labelKey, jobs) {
    const el = document.getElementById(tab + '-seg');
    if (!el) return;
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'tab');
    b.dataset.subBtn = name; b.dataset.job = jobs || ''; b.dataset.i18n = labelKey;
    b.textContent = t(labelKey);
    el.appendChild(b);
    if (tab === 'more') { if (!More.subs.includes(name)) More.subs.push(name); } else this.seg(tab).subs.push(name);
    // the tab's bottom-bar button shows a dot while one of the jobs runs
    const tb = document.querySelector('[data-tab-btn="' + tab + '"]');
    if (tb && jobs) tb.dataset.job = ((tb.dataset.job || '') + ' ' + jobs).trim();
    if (typeof Nav !== 'undefined' && Nav.el) Nav.rebuild(); // a decoder added after the page started (the SDK) gets its side bar entry
  },
  card(c) {
    const host = document.querySelector(c.side === 'aside' ? '.layout > aside' : '.layout > main');
    const sec = document.createElement('section');
    sec.className = 'card' + (c.className ? ' ' + c.className : '');
    sec.dataset.tab = c.tab;
    if (c.sub) sec.dataset.sub = c.sub;
    if (c.id) sec.id = c.id;
    const h = document.createElement('h2');
    h.dataset.i18n = c.title; h.textContent = t(c.title);
    sec.appendChild(h);
    const body = document.createElement('div');
    body.innerHTML = c.html || ''; // static markup written in the feature file, never decoded radio data
    while (body.firstChild) sec.appendChild(body.firstChild);
    host.appendChild(sec);
    sec.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    sec.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
    sec.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
    return sec;
  },
};
