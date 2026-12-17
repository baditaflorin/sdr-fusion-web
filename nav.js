// nav.js: the side bar of the wide layout (960 px and up). Every tool has one entry, the entries are grouped by what they are for, and only
// the cards of the chosen tool are shown (the same one-tool-at-a-time model as the bottom tab bar on a phone, which stays as it is).
//
// An entry is 'tab' (a tab without sub-tabs) or 'tab/sub' (a sub-tab of More or Satellites). The groups below are the only place that
// decides where a tool is listed. A tab or sub-tab that no group names (a decoder added later through ExtUI.sub or the SDK) still
// appears, in the group "Other", under the label of its own button, so nothing can disappear from the page.
'use strict';

addStrings({
  'nav.side': 'Tools',
  'nav.g.listen': 'Listen and explore',
  'nav.g.air': 'Aircraft',
  'nav.g.space': 'Satellites and space',
  'nav.g.track': 'Tracking',
  'nav.g.sensors': 'Sensors and unknown signals',
  'nav.g.tools': 'Monitor and measure',
  'nav.g.files': 'Files',
  'nav.g.other': 'Other',
  'nav.i.sweep': 'Spectrum sweep',
  'nav.i.listen': 'Listen to a frequency',
  'nav.i.rds': 'FM stations (RDS)',
  'nav.i.more.sstv': 'Pictures by radio (SSTV)',
  'nav.i.adsb': 'Aircraft (ADS-B)',
  'nav.i.more.vdl2': 'Aircraft datalink (VDL2)',
  'nav.i.more.nav': 'VOR, ILS, DME, radar',
  'nav.i.sat.passes': 'Pass planner',
  'nav.i.sat.apt': 'NOAA weather pictures',
  'nav.i.sat.lrpt': 'Meteor weather pictures',
  'nav.i.sat.data': 'Satellite data and beacons',
  'nav.i.sat.burst': 'Orbcomm and Iridium',
  'nav.i.more.astro': 'Sky: hydrogen line, GPS',
  'nav.i.more.map': 'Map',
  'nav.i.aprs': 'Ham trackers (APRS)',
  'nav.i.more.ais': 'Ships (AIS)',
  'nav.i.more.sonde': 'Weather balloons',
  'nav.i.tpms': 'Tyre sensors (TPMS)',
  'nav.i.more.iot': 'Sensors on 868 MHz',
  'nav.i.more.unk': 'Unknown signals',
  'nav.i.more.band': 'Band monitor',
  'nav.i.more.cells': 'Mobile network cells',
  'nav.i.more.powerlog': 'Power logger',
  'nav.i.more.retro': 'Retro-record',
  'nav.i.more.calib': 'Dongle calibration',
  'nav.i.files': 'Recordings and files',
});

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
  el: null,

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

  build() {
    const layout = document.querySelector('.layout');
    if (!layout || this.el) return;
    const el = document.createElement('nav');
    el.id = 'sidenav'; el.className = 'sidenav'; el.setAttribute('aria-label', t('nav.side'));
    for (const g of this.plan()) {
      const h = document.createElement('div');
      h.className = 'nav-g'; h.textContent = t(g.key);
      el.appendChild(h);
      for (const it of g.items) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'nav-i';
        b.dataset.tab = it.tab; if (it.sub) b.dataset.sub = it.sub;
        const src = this.source(it);
        b.dataset.job = src ? (src.dataset.job || '') : '';
        const s = document.createElement('span'); s.textContent = this.label(it);
        b.appendChild(s);
        el.appendChild(b);
      }
    }
    el.addEventListener('click', (e) => {
      const b = e.target.closest('.nav-i');
      if (!b) return;
      if (b.dataset.sub) this.setSub(b.dataset.tab, b.dataset.sub);
      Tabs.set(b.dataset.tab, true);
      window.dispatchEvent(new Event('resize')); // a canvas in a card that was hidden needs its real size
    });
    layout.insertBefore(el, layout.firstChild);
    this.el = el;
    this.sync();
  },

  // used when a sub-tab is added after the bar was built
  rebuild() {
    if (this.el) { this.el.remove(); this.el = null; }
    this.build();
    if (S.status) this.mark(S.status);
  },

  // highlight the entry of the tab that is showing, and give the two columns the room of an empty one
  sync() {
    if (!this.el) return;
    const tab = Tabs.cur, sub = NAV_CONTAINERS.includes(tab) ? this.curSub(tab) : null;
    this.el.querySelectorAll('.nav-i').forEach((b) => {
      const on = b.dataset.tab === tab && (b.dataset.sub || null) === sub;
      b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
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

  mark(st) { // dot on the entry whose job is running
    if (!this.el) return;
    this.el.querySelectorAll('.nav-i').forEach((b) => b.classList.toggle('busy', !!b.dataset.job && b.dataset.job.split(' ').includes(st.state)));
  },
};

SDR.onInit.push(() => Nav.build());
SDR.onStatus.push((st) => Nav.mark(st));
