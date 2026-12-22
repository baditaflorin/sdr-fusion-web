// icons.js: the one place that holds the page's icons. Each icon is the inside of a 24x24 stroked SVG (1.7 px round line, no fill), so
// the same drawing works as a coloured chip in the side bar and the Home tiles, and as a one-colour mask on a button.
//
//   Icons.svg('more/ais')        -> an <svg> element (aria-hidden) for a tool or an action name
//   Icons.has(name)              -> true when the name is known
//   data-ico="play" on a button  -> the icon is drawn before the label with a CSS mask (survives the code changing the label text)
//
// Tool names are the ids that nav.js uses: 'sweep', 'adsb', 'more/ais', 'sat/apt' ... Action names are 'play', 'stop', 'trash', ...
// A tool without an icon gets 'chip'. tests/web/nav-coverage.test.js fails when a listed tool has no icon here.
'use strict';

const ICON_SHAPES = {
  // ----- tools -----
  'sweep': '<path d="M3 18h18M5 18v-5M9 18V8M13 18v-8M17 18V5"/>',
  'listen': '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
  'rds': '<path d="M12 12v8M9 20h6M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 5a10 10 0 0 0 0 14M19.1 5a10 10 0 0 1 0 14"/><circle cx="12" cy="12" r="1.4"/>',
  'more/sstv': '<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4 4 3 3-2 4 3"/>',
  'adsb': '<path d="M21 15.5v-1.7l-7.5-4.5V4.5a1.5 1.5 0 0 0-3 0v4.8L3 13.8v1.7l7.5-2.2v4.4L8.7 19.5V21L12 20l3.3 1v-1.5l-1.8-1.8v-4.4z"/>',
  'more/vdl2': '<path d="M4 5.5h16v10H10l-4.5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>',
  'more/nav': '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><path d="M12 12l5.5-5.5"/>',
  'sat/passes': '<ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(-30 12 12)"/><circle cx="12" cy="12" r="2.4"/>',
  'sat/apt': '<path d="M7 18h10a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7 10.6 3.7 3.7 0 0 0 7 18z"/>',
  'sat/lrpt': '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.4 3.4 3.4 14.6 0 18M12 3c-3.4 3.4-3.4 14.6 0 18"/>',
  'sat/data': '<path d="M9.5 14.5l-3 3M14.5 9.5l3-3M8 8l8 8"/><rect x="3.2" y="3.2" width="6" height="6" rx="1" transform="rotate(45 6.2 6.2)"/><rect x="14.8" y="14.8" width="6" height="6" rx="1" transform="rotate(45 17.8 17.8)"/>',
  'sat/burst': '<path d="M13 3L5.5 13.5H11L10 21l8-10.5h-5.5z"/>',
  'more/astro': '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M18.5 16.5v4M16.5 18.5h4"/>',
  'more/map': '<path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
  'aprs': '<path d="M12 21s-6-5.6-6-10.2A6 6 0 0 1 18 10.8C18 15.4 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.2"/>',
  'more/ais': '<path d="M3 15.5l2.2 4h13.6l2.2-4z"/><path d="M6.5 15.5V10h11v5.5M12 5v5M9 7.5h6"/>',
  'more/sonde': '<ellipse cx="12" cy="8.5" rx="5" ry="5.8"/><path d="M9.6 13.7L11 17.5M14.4 13.7L13 17.5"/><rect x="10" y="17.5" width="4" height="3.5" rx=".8"/>',
  'tpms': '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.2"/><path d="M12 3.5v5.3M12 15.2v5.3M3.5 12h5.3M15.2 12h5.3"/>',
  'more/iot': '<path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z"/><path d="M12 9v7"/>',
  'more/unk': '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.2 1-1.2 1.8M12 17h.01"/>',
  'more/band': '<path d="M3 12h3.5L9 5.5l4 13 2.5-6.5H21"/>',
  'more/cells': '<rect x="7" y="3" width="10" height="18" rx="2.2"/><path d="M11 18h2M10 7.5h4"/>',
  'more/powerlog': '<path d="M4 4v16h16"/><path d="M7.5 15l3.5-4 3 3 5-6"/>',
  'more/retro': '<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4.5 4.5v4h4"/><circle cx="12" cy="12" r="2.3"/>',
  'more/calib': '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  'files': '<path d="M5 4h9l5 5v11H5z"/><path d="M14 4v5h5"/><circle cx="12" cy="15" r="2.2"/>',
  'more/around': '<circle cx="12" cy="12" r="2"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="9"/><path d="M12 12l6-6"/>',
  'more/walkie': '<rect x="7" y="8" width="10" height="13.5" rx="2"/><path d="M9.5 8V2.5"/><path d="M9.5 11.5h5M9.5 14h5"/><circle cx="12" cy="18" r="1.3"/>',
  'more/weather': '<circle cx="8" cy="8" r="3"/><path d="M8 2.5v1M2.5 8h1M4.1 4.1l.7.7M11.9 4.1l-.7.7"/><path d="M9.5 19.5h7.5a3.5 3.5 0 0 0 .3-7 5 5 0 0 0-9.6 1.4 2.9 2.9 0 0 0 1.8 5.6z"/>',
  'more/almanac': '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/><path d="M8.5 14h.01M12 14h.01M15.5 14h.01M8.5 17h.01M12 17h.01"/>',
  'home': '<path d="M4 11l8-7 8 7"/><path d="M6 10v9.5h12V10M10 19.5v-5h4v5"/>',
  'chip': '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/>',
  // ----- actions -----
  'play': '<path d="M8 5.5v13l10.5-6.5z"/>',
  'stop': '<rect x="6.5" y="6.5" width="11" height="11" rx="1.5"/>',
  'trash': '<path d="M5 7h14M9.5 7V5h5v2M7 7l1 12.5h8L17 7M10 11v5.5M14 11v5.5"/>',
  'download': '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/>',
  'refresh': '<path d="M19 12a7 7 0 1 1-2.2-5.1M19 4v4.2h-4.2"/>',
  'locate': '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/>',
  'plus': '<path d="M12 5v14M5 12h14"/>',
  'plug': '<path d="M9 3v5M15 3v5M6.5 8h11v3a5.5 5.5 0 0 1-11 0zM12 16.5V21"/>',
  'rec': '<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="2.2"/>',
  'question': '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.2 1-1.2 1.8M12 17h.01"/>',
  'check': '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  'bell': '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>',
  'menu': '<path d="M4 7h16M4 12h16M4 17h16"/>',
};

const Icons = {
  has(name) { return Object.prototype.hasOwnProperty.call(ICON_SHAPES, name); },
  inner(name) { return this.has(name) ? ICON_SHAPES[name] : ICON_SHAPES.chip; },
  svg(name, cls) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
    if (cls) s.setAttribute('class', cls);
    s.innerHTML = this.inner(name); // static markup from the table above, never page data
    return s;
  },
  mask(name) { // a url() for CSS mask-image
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + this.inner(name) + '</svg>';
    return 'url("data:image/svg+xml,' + encodeURIComponent(svg).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29') + '")';
  },
  // one <style> with a rule per action name: button[data-ico="play"]::before { mask-image: ... }
  injectMasks() {
    if (document.getElementById('ico-masks')) return;
    const css = ['play', 'stop', 'trash', 'download', 'refresh', 'locate', 'plus', 'plug', 'rec', 'check'].map((n) => '[data-ico="' + n + '"]{--ico:' + this.mask(n) + '}').join('\n');
    const st = document.createElement('style'); st.id = 'ico-masks'; st.textContent = css;
    document.head.appendChild(st);
  },
};
