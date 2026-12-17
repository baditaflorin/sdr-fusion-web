// nav.js: how the page is organised, on a wide screen (960 px and up) and as the Home screen on every screen size.
//
//   Home      a grid of big icon tiles, one per tool, in colour-coded groups: "what do you want to do?"
//   side bar  the same tools as a list with an icon each; only the chosen tool's cards are shown
//   tool head the chosen tool's icon, name and group, and one switch that opens every explanation on the page
//
// An entry is 'tab' (a tab without sub-tabs) or 'tab/sub' (a sub-tab of More or Satellites). NAV_GROUPS is the only place that decides
// where a tool is listed. A tab or sub-tab that no group names (a decoder added later through ExtUI.sub or the SDK) still appears, in the
// group "Other", under the label of its own button, so nothing can disappear from the page. Icons come from icons.js.
//
// Phones keep the bottom tab bar; the Home button in the header opens the same tile screen there.
'use strict';

addStrings({
  'nav.side': 'Tools',
  'nav.home': 'Home',
  'nav.rail': 'Narrow or wide tool list',
  'nav.home.q': 'What do you want to do?',
  'nav.explain': 'Explain',
  'nav.explain.title': 'Show or hide the explanations on this page',
  'nav.g.listen': 'Listen and explore',
  'nav.g.air': 'Aircraft',
  'nav.g.space': 'Space',
  'nav.g.track': 'Tracking',
  'nav.g.sensors': 'Sensors',
  'nav.g.tools': 'Measure',
  'nav.g.files': 'Files',
  'nav.g.other': 'Other',
  'nav.i.sweep': 'Spectrum sweep',
  'nav.i.listen': 'Listen',
  'nav.i.rds': 'FM radio (RDS)',
  'nav.i.more.sstv': 'SSTV pictures',
  'nav.i.adsb': 'Aircraft (ADS\u2011B)', // a non-breaking hyphen: the label never breaks inside ADS-B
  'nav.i.more.vdl2': 'Datalink (VDL2)',
  'nav.i.more.nav': 'Navaids, radar',
  'nav.i.sat.passes': 'Pass planner',
  'nav.i.sat.apt': 'NOAA weather',
  'nav.i.sat.lrpt': 'Meteor weather',
  'nav.i.sat.data': 'Beacons, data',
  'nav.i.sat.burst': 'Orbcomm, Iridium',
  'nav.i.more.astro': 'Sky and GPS',
  'nav.i.more.map': 'Map',
  'nav.i.aprs': 'Ham APRS',
  'nav.i.more.ais': 'Ships (AIS)',
  'nav.i.more.sonde': 'Weather balloons',
  'nav.i.tpms': 'Tyre sensors',
  'nav.i.more.iot': '868 MHz sensors',
  'nav.i.more.unk': 'Unknown signals',
  'nav.i.more.band': 'Band monitor',
  'nav.i.more.cells': 'Mobile cells',
  'nav.i.more.powerlog': 'Power logger',
  'nav.i.more.retro': 'Retro-record',
  'nav.i.more.calib': 'Calibration',
  'nav.i.files': 'Files',
});

// The key's last part names the colour (--g-listen, --g-air ... in style.css).
const NAV_GROUPS = [
  { key: 'nav.g.listen', items: ['sweep', 'listen', 'rds', 'more/sstv'] },
  { key: 'nav.g.air', items: ['adsb', 'more/vdl2', 'more/nav'] },
  { key: 'nav.g.space', items: ['sat/passes', 'sat/apt', 'sat/lrpt', 'sat/data', 'sat/burst', 'more/astro'] },
  { key: 'nav.g.track', items: ['more/map', 'aprs', 'more/ais', 'more/sonde'] },
  { key: 'nav.g.sensors', items: ['tpms', 'more/iot', 'more/unk'] },
  { key: 'nav.g.tools', items: ['more/band', 'more/cells', 'more/powerlog', 'more/retro', 'more/calib'] },
  { key: 'nav.g.files', items: ['files'] },
];

// Tabs that are only a container for sub-tabs: they have no entry of their own, their sub-tabs have.
const NAV_CONTAINERS = ['more', 'sat'];

const Nav = {
  el: null, head: null, home: null, groups: [],
  view: 'home', // 'home' or 'tool'

  // sub-tabs of a container tab: More keeps its own list, the others are in ExtUI
  subsOf(tab) { return tab === 'more' ? More.subs : (ExtUI.segs[tab] ? ExtUI.segs[tab].subs : []); },
  curSub(tab) { return tab === 'more' ? More.cur : (ExtUI.segs[tab] ? ExtUI.segs[tab].cur : null); },
  setSub(tab, sub) { if (tab === 'more') More.set(sub); else ExtUI.seg(tab).set(sub); },

  parse(id) { const p = id.split('/'); return { id, tab: p[0], sub: p[1] || null }; },
  exists(it) { return it.sub ? this.subsOf(it.tab).includes(it.sub) : !!document.querySelector('[data-tab-btn="' + it.tab + '"]'); },

  // the button that the page itself has for this entry: gives the job list (busy dot) and the fallback label
  source(it) {
    return it.sub ? document.querySelector('#' + it.tab + '-seg [data-sub-btn="' + it.sub + '"]') : document.querySelector('[data-tab-btn="' + it.tab + '"]');
  },
  labelKey(it) { return 'nav.i.' + it.tab + (it.sub ? '.' + it.sub : ''); },
  label(it) {
    const k = this.labelKey(it);
    if (T[k]) return t(k);
    const s = this.source(it);
    return s ? s.textContent.trim() : it.id;
  },
  groupName(key) { return key.split('.').pop(); }, // 'nav.g.air' -> 'air'

  // [{key, items:[{id,tab,sub}]}] with the entries that exist, and the leftovers in "Other"
  plan() {
    const used = new Set();
    const groups = NAV_GROUPS.map((g) => ({
      key: g.key,
      items: g.items.map((id) => this.parse(id)).filter((it) => this.exists(it) && !used.has(it.id) && used.add(it.id)),
    })).filter((g) => g.items.length);
    const rest = [];
    document.querySelectorAll('[data-tab-btn]').forEach((b) => {
      const tab = b.dataset.tabBtn;
      if (NAV_CONTAINERS.includes(tab)) { this.subsOf(tab).forEach((s) => { const it = this.parse(tab + '/' + s); if (!used.has(it.id)) rest.push(it); }); }
      else if (!used.has(tab)) rest.push(this.parse(tab));
    });
    if (rest.length) groups.push({ key: 'nav.g.other', items: rest });
    return groups;
  },

  // the entry the page is showing now: {id, tab, sub}, or null on Home
  current() {
    if (this.view === 'home') return null;
    const tab = Tabs.cur, sub = NAV_CONTAINERS.includes(tab) ? this.curSub(tab) : null;
    return this.parse(tab + (sub ? '/' + sub : ''));
  },
  groupOf(id) {
    for (const g of this.groups) if (g.items.some((it) => it.id === id)) return g;
    return null;
  },

  mk(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; },

  // one entry button: an icon chip and a label; the same markup serves the side bar (.nav-i) and the Home tiles (.tile)
  entry(it, cls, group) {
    const b = this.mk('button', cls);
    b.type = 'button';
    b.dataset.tab = it.tab; if (it.sub) b.dataset.sub = it.sub;
    b.dataset.g = group;
    const src = this.source(it);
    b.dataset.job = src ? (src.dataset.job || '') : '';
    const chip = this.mk('span', 'chip-ico'); chip.appendChild(Icons.svg(it.id));
    const label = this.label(it);
    b.title = label;
    b.append(chip, this.mk('span', 'ent-txt', label));
    return b;
  },

  build() {
    const layout = document.querySelector('.layout');
    if (!layout || this.el) return;
    this.groups = this.plan();

    // side bar
    const el = this.mk('nav', 'sidenav'); el.id = 'sidenav'; el.setAttribute('aria-label', t('nav.side'));
    const homeBtn = this.mk('button', 'nav-i nav-home'); homeBtn.type = 'button'; homeBtn.dataset.home = '1';
    const hc = this.mk('span', 'chip-ico'); hc.appendChild(Icons.svg('home'));
    homeBtn.append(hc, this.mk('span', 'ent-txt', t('nav.home')));
    el.appendChild(homeBtn);
    for (const g of this.groups) {
      const name = this.groupName(g.key);
      const h = this.mk('div', 'nav-g', t(g.key)); h.dataset.g = name;
      el.appendChild(h);
      for (const it of g.items) el.appendChild(this.entry(it, 'nav-i', name));
    }
    el.addEventListener('click', (e) => this.onClick(e));

    // tool head: icon, name, group, and the Explain switch
    const head = this.mk('div', 'toolhead'); head.id = 'toolhead';
    const txt = this.mk('div', 'th-txt');
    txt.append(this.mk('div', 'th-name'), this.mk('div', 'th-group'));
    const ex = this.mk('button', 'th-explain'); ex.type = 'button'; ex.title = t('nav.explain.title'); ex.setAttribute('aria-pressed', 'false');
    ex.append(Icons.svg('question'), this.mk('span', null, t('nav.explain')));
    ex.addEventListener('click', () => this.explain(!document.body.classList.contains('explain-on')));
    head.append(this.mk('span', 'chip-ico big'), txt, ex);

    // Home: the tiles
    const home = this.mk('section', 'home'); home.id = 'home'; home.setAttribute('aria-label', t('nav.home'));
    home.appendChild(this.mk('h2', 'home-q', t('nav.home.q')));
    for (const g of this.groups) {
      const name = this.groupName(g.key);
      const sec = this.mk('div', 'home-g'); sec.dataset.g = name;
      sec.appendChild(this.mk('h3', 'home-gh', t(g.key)));
      const grid = this.mk('div', 'tiles');
      for (const it of g.items) grid.appendChild(this.entry(it, 'tile', name));
      sec.appendChild(grid);
      home.appendChild(sec);
    }
    home.addEventListener('click', (e) => this.onClick(e));

    layout.prepend(home); layout.prepend(head); layout.prepend(el);
    this.el = el; this.head = head; this.home = home;
    this.explain(Store.get('explain') === '1', true);
  },

  onClick(e) {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.home) { this.showHome(); return; }
    if (b.dataset.tab) this.open(b.dataset.tab, b.dataset.sub || null);
  },

  open(tab, sub) {
    this.leaveHome();
    if (sub) this.setSub(tab, sub);
    Tabs.set(tab, true);
    this.sync();
    window.dispatchEvent(new Event('resize')); // a canvas in a card that was hidden needs its real size
  },
  showHome() {
    this.view = 'home';
    Store.set('view', 'home');
    this.sync();
    window.scrollTo(0, 0);
  },
  // the tab bar and the keyboard also change tabs (Tabs.set calls this): that leaves Home
  leaveHome() {
    if (this.view !== 'home') return;
    this.view = 'tool';
    Store.set('view', 'tool');
  },

  explain(on, quiet) {
    document.body.classList.toggle('explain-on', !!on);
    if (this.head) this.head.querySelector('.th-explain').setAttribute('aria-pressed', on ? 'true' : 'false');
    if (!quiet) Store.set('explain', on ? '1' : '0');
  },

  // used when a sub-tab is added after the bar was built
  rebuild() {
    for (const e of [this.el, this.head, this.home]) if (e) e.remove();
    this.el = this.head = this.home = null;
    this.build();
    this.sync();
    if (S.status) this.mark(S.status);
  },

  // highlight the entry that is showing, fill the tool head, set the group colour, and give the two columns the room of an empty one
  sync() {
    if (!this.el) return;
    const layout = document.querySelector('.layout');
    const cur = this.current();
    document.body.classList.toggle('home-on', this.view === 'home');
    this.el.querySelectorAll('.nav-i').forEach((b) => {
      const on = cur ? (!b.dataset.home && b.dataset.tab === cur.tab && (b.dataset.sub || null) === cur.sub) : !!b.dataset.home;
      b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    const g = cur ? this.groupOf(cur.id) : null;
    layout.dataset.g = g ? this.groupName(g.key) : 'other';
    if (cur) {
      this.head.querySelector('.chip-ico').replaceChildren(Icons.svg(cur.id));
      this.head.querySelector('.th-name').textContent = this.label(cur);
      this.head.querySelector('.th-group').textContent = g ? t(g.key) : '';
    }
    if (typeof Fold !== 'undefined') Fold.scan();
    this.fit();
  },

  // a card is on screen when its tab is chosen and, if it belongs to a sub-tab, that sub-tab is chosen too; the sub-tab selector cards
  // are hidden by CSS in the wide layout and do not count
  fit() {
    const layout = document.querySelector('.layout');
    if (!layout) return;
    const shown = (c) => c.classList.contains('card') && !c.classList.contains('seg-card') && c.classList.contains('tab-on') && (!c.dataset.sub || c.classList.contains('sub-on'));
    const has = (host) => !!host && [...host.children].some(shown);
    layout.classList.toggle('no-aside', !has(layout.querySelector(':scope > aside')));
    layout.classList.toggle('no-main', !has(layout.querySelector(':scope > main')));
  },

  mark(st) { // dot on the entries whose job is running
    for (const root of [this.el, this.home]) {
      if (!root) continue;
      root.querySelectorAll('.nav-i, .tile').forEach((b) => b.classList.toggle('busy', !!b.dataset.job && b.dataset.job.split(' ').includes(st.state)));
    }
  },
};

SDR.onInit.push(() => {
  Icons.injectMasks();
  Nav.build();
  Nav.view = Store.get('view') === 'tool' ? 'tool' : 'home'; // first visit: Home; later: where the person was
  Nav.sync();
  const hb = document.getElementById('btn-home');
  if (hb) hb.addEventListener('click', () => Nav.showHome());
  const rb = document.getElementById('btn-rail');
  const rail = (on, quiet) => { document.body.classList.toggle('nav-rail', on); if (rb) rb.setAttribute('aria-pressed', on ? 'true' : 'false'); if (!quiet) Store.set('rail', on ? '1' : '0'); window.dispatchEvent(new Event('resize')); };
  rail(Store.get('rail') === '1', true);
  if (rb) rb.addEventListener('click', () => rail(!document.body.classList.contains('nav-rail')));
});
SDR.onStatus.push((st) => Nav.mark(st));
