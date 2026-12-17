// Phone/tablet UI shell: bottom tabs, remembered values, connection banner, header stop button, table labels.
// Nothing here talks to the radio; app.js and the feature files call into it (Conn, Persist, Tabs).
'use strict';

// ---------- localStorage (may throw in private mode or when blocked) ----------
const Store = {
  get(k) { try { return localStorage.getItem('sdr.' + k); } catch (_) { return null; } },
  set(k, v) { try { localStorage.setItem('sdr.' + k, v); } catch (_) { /* ignore */ } },
};

// ---------- remembered form values: any input/select with data-persist and an id ----------
const Persist = {
  save(el) {
    if (!el.id) return;
    Store.set('v.' + el.id, el.type === 'checkbox' ? (el.checked ? '1' : '0') : el.value);
  },
  saveAll() { document.querySelectorAll('[data-persist]').forEach((el) => Persist.save(el)); },
  restore() {
    document.querySelectorAll('[data-persist]').forEach((el) => {
      const v = Store.get('v.' + el.id);
      if (v === null) return;
      if (el.type === 'checkbox') el.checked = v === '1';
      else if (el.tagName !== 'SELECT' || [...el.options].some((o) => o.value === v)) el.value = v;
    });
  },
};

// ---------- connection state: ok | lost | auth ----------
const Conn = {
  state: 'ok', timer: null,
  set(s) {
    const was = this.state;
    if (s === was) return;
    this.state = s;
    this.render(was);
  },
  render(was) {
    const el = $('#conn'), s = this.state;
    clearTimeout(this.timer);
    document.body.classList.toggle('conn-lost', s !== 'ok');
    if (s === 'ok') {
      if (!was || was === 'ok') return;
      el.className = 'conn ok'; el.textContent = t('conn.back'); el.hidden = false;
      this.timer = setTimeout(() => { el.hidden = true; }, 2500);
      return;
    }
    el.hidden = false;
    el.className = 'conn ' + (s === 'auth' ? 'bad' : 'lost');
    el.textContent = t(s === 'auth' ? 'conn.auth' : navigator.onLine === false ? 'conn.offline' : 'conn.lost');
  },
};

// ---------- bottom tabs ----------
const Tabs = {
  cur: null,
  names() { return [...document.querySelectorAll('[data-tab-btn]')].map((b) => b.dataset.tabBtn); },
  set(name, fromUser) {
    if (!this.names().includes(name)) name = this.names()[0];
    this.cur = name;
    document.body.dataset.tab = name;
    document.querySelectorAll('.card[data-tab]').forEach((c) => c.classList.toggle('tab-on', c.dataset.tab === name));
    document.querySelectorAll('[data-tab-btn]').forEach((b) => {
      const on = b.dataset.tabBtn === name;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    Store.set('tab', name);
    if (typeof Nav !== 'undefined') { if (fromUser) Nav.leaveHome(); Nav.sync(); } // a tab chosen by hand (tab bar, keys) leaves the Home screen
    if (fromUser) window.scrollTo(0, 0);
    window.dispatchEvent(new Event('resize')); // canvases in a newly shown card need a redraw at their real size
  },
  mark(st) { // dot on the tab whose job is running
    document.querySelectorAll('[data-tab-btn]').forEach((b) => b.classList.toggle('busy', !!b.dataset.job && b.dataset.job.split(' ').includes(st.state)));
  },
};

SDR.onInit.push(() => {
  document.addEventListener('change', (e) => { if (e.target.matches && e.target.matches('[data-persist]')) Persist.save(e.target); });
  document.addEventListener('input', (e) => { if (e.target.matches && e.target.matches('[data-persist]')) Persist.save(e.target); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) Persist.saveAll(); });
  window.addEventListener('pagehide', () => Persist.saveAll());

  // tabs
  document.body.classList.add('tabs-on');
  document.querySelectorAll('[data-tab-btn]').forEach((b) => b.addEventListener('click', () => Tabs.set(b.dataset.tabBtn, true)));
  Tabs.set(Store.get('tab') || Tabs.names()[0]);

  // error banner: tap to dismiss
  $('#banner').addEventListener('click', () => showBanner(''));

  // header stop button: stops whatever job runs (IQ recording needs its own stop so the partial file is kept)
  $('#btn-stop-all').addEventListener('click', () => {
    const iq = S.status && S.status.state === 'record';
    (iq ? api('record', 'POST', { kind: 'iq', action: 'stop' }) : api('stop', 'POST')).catch((e) => showBanner(e.message));
  });

  // table cards: copy each column heading into data-label of the cells (used by the phone layout)
  const labelRows = (tb) => {
    const heads = [...tb.closest('table').querySelectorAll('thead th')].map((th) => th.textContent.trim());
    tb.querySelectorAll('td').forEach((td) => { if (td.dataset.label === undefined) td.dataset.label = heads[td.cellIndex] || ''; });
  };
  document.querySelectorAll('.tbl-cards tbody').forEach((tb) => {
    new MutationObserver(() => labelRows(tb)).observe(tb, { childList: true });
    labelRows(tb);
  });

  window.addEventListener('online', () => { if (Conn.state === 'lost') Conn.render('lost'); }); // refresh the wording
  window.addEventListener('offline', () => { if (Conn.state === 'lost') Conn.render('lost'); });
});

SDR.onStatus.push((st) => {
  $('#btn-stop-all').hidden = st.state === 'idle';
  Tabs.mark(st);
});
