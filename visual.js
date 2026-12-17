// visual.js: two things that take text off the page without removing it.
//
//   Fold     the long explanatory paragraphs (.hint) of a card are folded away; a small ? button in the card's title row shows them, and the
//            "Explain" switch of the tool head shows every one on the page. Learning mode shows them all.
//   TblFit   a table that does not fit its box is shown as stacked cards (the phone layout) instead of scrolling sideways, and goes back to
//            a table when the box is wide enough again.
//   BtnIco   a button gets an icon in front of its label (play, stop, trash, download ...), chosen from the label; it follows the label when
//            the code changes it (Listen <-> Stop).
//
// What is folded: a .hint of 70 characters or more that is static help text. A hint that code writes into (it has an id and no data-i18n),
// a warning (.hint.warn), a <pre>, and anything that was hidden when first seen (a prompt that appears when needed) always stay as they are.
'use strict';

addStrings({
  'fold.show': 'Show the explanation',
  'fold.hide': 'Hide the explanation',
});

const Fold = {
  MIN: 70,

  isHelp(h) {
    if (h.dataset.nofold) return false;
    if (h.hasAttribute('hidden')) { h.dataset.nofold = '1'; return false; }
    if (h.classList.contains('warn') || h.tagName === 'PRE' || h.closest('.learn-box')) return false;
    const key = h.getAttribute('data-i18n');
    if (h.id && !key) return false;
    const len = key && T[key] ? String(T[key]).length : h.textContent.trim().length;
    return len >= Fold.MIN;
  },

  prep(card) {
    [...card.querySelectorAll('.hint')].forEach((h) => { if (!h.classList.contains('fold') && Fold.isHelp(h)) h.classList.add('fold'); });
    if (!card.querySelector('.hint.fold') || card.querySelector('.fold-btn')) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'fold-btn'; b.setAttribute('aria-expanded', 'false');
    b.title = t('fold.show'); b.setAttribute('aria-label', t('fold.show'));
    b.appendChild(Icons.svg('question'));
    b.addEventListener('click', () => {
      const open = card.classList.toggle('fold-open');
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      b.title = t(open ? 'fold.hide' : 'fold.show'); b.setAttribute('aria-label', b.title);
    });
    const row = card.querySelector(':scope > .card-h');
    if (row) row.appendChild(b);
    else { b.classList.add('abs'); card.classList.add('fold-abs'); card.appendChild(b); }
  },

  scan() {
    document.querySelectorAll('.layout .card').forEach((c) => { if (!c.classList.contains('seg-card')) { Fold.prep(c); BtnIco.scan(c); TblFit.scan(c); } });
  },
};

const BtnIco = {
  RULES: [
    [/^(stop|cancel|halt)\b/, 'stop'],
    [/^(clear|delete|remove|erase|forget|empty|discard)\b/, 'trash'],
    [/^(reset|refresh|rescan|again|update|reload|retry|retune|repeat)\b/, 'refresh'],
    [/(download|export|\bcsv\b|\bjson\b|\bsave\b|\.wav|\.png)/, 'download'],
    [/(location|locate|my position)/, 'locate'],
    [/^connect\b/, 'plug'],
    [/^(record|rec)\b/, 'rec'],
    [/^(add|new)\b/, 'plus'],
    [/^(listen|start|play|sweep|scan|read|count|measure|watch|decode|run|search|census|catch|calibrate|find|plan|capture|survey|log|track|arm|go|show|get|fetch|detect|check|test|try|learn|compute)\b/, 'play'],
  ],
  pick(label) {
    const s = label.trim().toLowerCase();
    if (s.length < 2 || s.length > 48) return '';
    for (const [re, name] of this.RULES) if (re.test(s)) return name;
    return '';
  },
  set(b) {
    const n = this.pick(b.textContent);
    if (n) b.dataset.ico = n; else b.removeAttribute('data-ico');
  },
  ok(b) {
    return !b.closest('table, .seg, .tabbar, .map-wrap, .toolhead, .sidenav, .home, .fold-btn') && !b.classList.contains('small') &&
      !b.classList.contains('learn-i') && !b.classList.contains('fold-btn') && !b.classList.contains('map-btn') && !b.classList.contains('stopall') && !b.classList.contains('learn-toggle');
  },
  scan(card) {
    card.querySelectorAll('button').forEach((b) => {
      if (b.dataset.icoSeen || !this.ok(b)) return;
      b.dataset.icoSeen = '1';
      this.set(b);
      new MutationObserver(() => this.set(b)).observe(b, { childList: true, characterData: true, subtree: true });
    });
  },
};

const TblFit = {
  eval(w) {
    if (!w.offsetParent) return; // hidden: nothing to measure; the resize observer calls again when it is shown
    if (window.matchMedia('(max-width: 899px)').matches) { w.classList.remove('tbl-stack'); return; } // the phone rules already stack it
    if (!w.classList.contains('tbl-stack')) {
      if (w.scrollWidth > w.clientWidth + 2) { w.dataset.nat = String(w.scrollWidth); w.classList.add('tbl-stack'); }
    } else if (w.clientWidth >= (Number(w.dataset.nat) || 0) + 2) w.classList.remove('tbl-stack');
  },
  watch(w) {
    if (w.dataset.fit) { this.eval(w); return; } // seen before: just look again (a tab switch shows it at its real size)
    w.dataset.fit = '1';
    new ResizeObserver(() => this.eval(w)).observe(w);
    new MutationObserver(() => this.eval(w)).observe(w, { childList: true, subtree: true, characterData: true });
    this.eval(w);
  },
  scan(card) { card.querySelectorAll('.tbl-wrap.tbl-cards').forEach((w) => this.watch(w)); },
};
