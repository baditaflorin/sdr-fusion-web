// pwa.js: install as an app, offline start of the browser edition, remembering the server (backlog item 78). Docs: docs/PWA.md.
//
// Two ways this page is served, and what each one gets:
//   browser edition (window.SDR_MODE === 'browser', static files on https or localhost): registers web/sw.js, which keeps the app shell
//     so the page starts without a network. A new build is only OFFERED ("New version ready. Reload when idle."), never swapped in
//     under a running job.
//   sdr server (SDR_MODE 'server', plain http on a LAN address with an access token): no service worker (browsers do not allow one
//     on plain http, and the server's files must always be the newest). It remembers the server address, lets you sign in again
//     with the token when the server says 401, and offers "forget this server". The token itself is NOT stored: the page never sees
//     it (the server turns ?token= into an HttpOnly cookie), and a stored copy could not help, because a launch without the cookie is
//     refused before any script runs.
// Pure helpers are on Pwa so that tests/web/pwa.test.js can run them in node.
'use strict';

addStrings({
  'pwa.h': 'App and offline start',
  'pwa.install.ios': 'iPhone or iPad: tap Share, then Add to Home Screen. The app opens full screen, without the browser bars.',
  'pwa.install.chrome': 'Chrome or Edge: use the install icon in the address bar, or the menu entry Install app.',
  'pwa.install.running': 'This page is running as an installed app.',
  'pwa.s.mode': 'This page comes from your own sdr server. It always loads the newest files from the server, and an offline copy would be no use because the radio is on the server. Nothing is saved for an offline start here.',
  'pwa.s.insecure': 'An offline start needs https:// or localhost. This page uses plain http, where browsers do not allow it. Add to Home Screen still gives a full-screen app.',
  'pwa.s.unsupported': 'This browser has no service workers, so there is no offline start.',
  'pwa.s.installing': 'Saving the app for an offline start…',
  'pwa.s.ready': 'Offline start is ready (build {0}). The page starts without a network now; the dongle and the radio still need to be there.',
  'pwa.s.unstamped': 'This copy is not a published build (no build stamp), so it is not saved for an offline start.',
  'pwa.s.error': 'Could not save the app for an offline start: {0}',
  'pwa.s.checking': 'Looking for a new version…',
  'pwa.s.uptodate': 'This is the newest version (build {0}).',
  'pwa.s.newer': 'A newer version is being downloaded. A notice appears when it is ready.',
  'pwa.s.removed': 'The offline copy was removed. Reload the page to start from the network again.',
  'pwa.check': 'Check for a new version',
  'pwa.update': 'New version ready. Reload when idle.',
  'pwa.update.go': 'Reload',
  'pwa.update.busy': 'A job is running. Stop it first: reloading ends it, and in the browser edition it also disconnects the dongle.',
  'pwa.update.idle': 'Reload now. In the browser edition the dongle is disconnected: press Connect again.',
  'pwa.server': 'Server: {0}. Remembered since {1}.',
  'pwa.server.none': 'No server is remembered yet.',
  'pwa.server.changed': 'The address changed: this app talked to {0} before.',
  'pwa.forget.server': 'Forget this server',
  'pwa.forget.offline': 'Remove the offline copy',
  'pwa.forgot': 'Forgotten. The login cookie of the server cannot be removed from here: it ends by itself after 30 days, or when you clear this site’s data in the browser settings.',
  'pwa.auth.l': 'Access token or the full link',
  'pwa.auth.ph': 'paste it here',
  'pwa.auth.go': 'Sign in',
  'pwa.auth.help': 'The access token is printed by the sdr serve command (also on its /phone page). It is used once to sign in and is not saved.',
  'pwa.auth.format': 'That does not look like an access token (at least 12 characters, no spaces).',
  'pwa.auth.bad': 'The server did not accept that token.',
  'pwa.auth.net': 'Could not reach the server.',
});

ExtUI.card({
  tab: 'files', side: 'aside', id: 'pwa-card', title: 'pwa.h',
  html: `
    <div class="hint" id="pwa-install"></div>
    <div class="hint" id="pwa-status"></div>
    <div class="hint" id="pwa-server"></div>
    <div class="btns">
      <button id="pwa-check" type="button" data-i18n="pwa.check" hidden></button>
      <button id="pwa-forget" type="button"></button>
    </div>`,
});

const Pwa = {
  build: null,       // the build id of this page (the ?v= of its own script URL); null for an unstamped copy
  reg: null,         // the service worker registration (browser edition)
  waiting: null,     // a worker that installed and is waiting for permission to take over
  status: null,      // {key, args}: what the status line says
  reloading: false,  // the person asked for the new version
  lastUpdate: 0,

  // ---------- pure helpers (tested in node) ----------
  buildOf(src) {
    const m = /[?&]v=([0-9a-f]{6,40})(?:&|$)/.exec(String(src || ''));
    return m ? m[1] : null;
  },
  // can this page use a service worker? env = {mode, secure, hasSW}
  support(env) {
    if (env.mode !== 'browser') return { ok: false, why: 'mode' };
    if (!env.secure) return { ok: false, why: 'insecure' };
    if (!env.hasSW) return { ok: false, why: 'unsupported' };
    return { ok: true, why: '' };
  },
  // the token out of what a person pasted: the bare token or the whole link ("...?token=..."); '' when it cannot be one
  parseToken(text) {
    let s = String(text || '').trim();
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) {
      try { s = new URL(s).searchParams.get('token') || ''; } catch (_) { return ''; }
    }
    s = s.replace(/^\??token=/i, '').replace(/^["']|["']$/g, '');
    return /^[\x21-\x7e]{12,200}$/.test(s) ? s : '';
  },
  // what to remember about the server this page came from; prev is the stored JSON text (or '' / null)
  serverRecord(prev, origin, nowMs) {
    let p = null;
    try { p = prev ? JSON.parse(prev) : null; } catch (_) { p = null; }
    if (!p || typeof p.origin !== 'string') p = null;
    const same = !!p && p.origin === origin;
    return {
      rec: { origin, first: same && p.first ? p.first : nowMs, last: nowMs },
      changedFrom: p && !same ? p.origin : '',
    };
  },
  // the tab named in ?tab= (manifest shortcuts) if it exists
  tabParam(search, names) {
    const q = new URLSearchParams(search || '').get('tab');
    return q && names.indexOf(q) >= 0 ? q : '';
  },

  // ---------- page logic ----------
  env() {
    return { mode: window.SDR_MODE, secure: !!window.isSecureContext, hasSW: !!(navigator && navigator.serviceWorker) };
  },
  busy() { return typeof S !== 'undefined' && !!S.status && !!S.status.state && S.status.state !== 'idle'; },
  standalone() {
    return (navigator.standalone === true) || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  },
  ios() {
    const ua = navigator.userAgent || '';
    return /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  },
  setStatus(key, ...args) { this.status = { key, args }; this.render(); },
  render() {
    const set = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    set('pwa-install', t(this.standalone() ? 'pwa.install.running' : this.ios() ? 'pwa.install.ios' : 'pwa.install.chrome'));
    if (this.status) set('pwa-status', t(this.status.key, ...this.status.args));
    const browser = window.SDR_MODE === 'browser';
    const check = document.getElementById('pwa-check'), forget = document.getElementById('pwa-forget'), sv = document.getElementById('pwa-server');
    if (check) check.hidden = !(browser && this.reg);
    if (forget) { forget.textContent = t(browser ? 'pwa.forget.offline' : 'pwa.forget.server'); forget.hidden = browser && !this.reg; }
    if (sv) sv.hidden = browser;
    this.renderNote();
  },

  // ---------- the "new version" notice (browser edition) ----------
  renderNote() {
    const note = document.getElementById('pwa-note');
    if (!note) return;
    note.hidden = !this.waiting;
    const b = document.getElementById('pwa-reload');
    if (!b) return;
    const busy = this.busy();
    b.disabled = busy || this.reloading;
    b.title = t(busy ? 'pwa.update.busy' : 'pwa.update.idle');
  },
  offer(worker) {
    this.ask(worker).then((v) => {
      // the page already runs this very build (it was loaded after a deploy): swapping the worker changes nothing the page uses
      if (v && v.build && v.build === this.build) { worker.postMessage({ type: 'SKIP_WAITING' }); return; }
      this.waiting = worker;
      this.renderNote();
    });
  },
  reloadNow() {
    if (this.busy() || this.reloading) { this.renderNote(); return; }
    this.reloading = true;
    this.renderNote();
    if (!this.waiting) { location.reload(); return; }
    this.waiting.postMessage({ type: 'SKIP_WAITING' });
    setTimeout(() => location.reload(), 3000); // the new worker did not answer: the network-first page is new anyway
  },
  // ask a worker for its build, through a MessageChannel; null after 1.5 s
  ask(worker) {
    return new Promise((resolve) => {
      let done = false, ch = null, timer = null;
      const fin = (v) => { if (done) return; done = true; clearTimeout(timer); if (ch) ch.port1.close(); resolve(v); };
      try {
        ch = new MessageChannel();
        ch.port1.onmessage = (e) => fin(e.data || null);
        worker.postMessage({ type: 'VERSION' }, [ch.port2]);
      } catch (_) { fin(null); }
      timer = setTimeout(() => fin(null), 1500);
    });
  },

  // ---------- service worker (browser edition) ----------
  async register() {
    const sup = this.support(this.env());
    if (!sup.ok) { this.setStatus('pwa.s.' + sup.why); return; }
    try {
      this.reg = await navigator.serviceWorker.register('sw.js', { scope: './', updateViaCache: 'none' });
    } catch (e) { this.setStatus('pwa.s.error', e.message || String(e)); return; }
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (this.reloading) location.reload(); });
    this.reg.addEventListener('updatefound', () => this.track(this.reg.installing));
    if (this.reg.installing) this.track(this.reg.installing);
    if (this.reg.waiting && navigator.serviceWorker.controller) this.offer(this.reg.waiting);
    if (this.reg.active) this.settle(this.reg.active);
    this.render();
    document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - this.lastUpdate > 3600e3) this.update(false); });
  },
  track(w) {
    if (!w) return;
    if (!navigator.serviceWorker.controller) this.setStatus('pwa.s.installing');
    w.addEventListener('statechange', () => {
      if (w.state === 'installed') {
        if (navigator.serviceWorker.controller) this.offer(w); // an older build runs this page: offer the swap
        else this.settle(w);
      } else if (w.state === 'activated') this.settle(w);
      else if (w.state === 'redundant' && !this.reg.active) this.setStatus('pwa.s.error', 'install failed');
    });
  },
  settle(w) {
    this.ask(w).then((v) => {
      if (!v) return;
      if (!v.live) this.setStatus('pwa.s.unstamped');
      else this.setStatus('pwa.s.ready', v.build);
    });
  },
  async update(manual) {
    if (!this.reg) return;
    this.lastUpdate = Date.now();
    if (manual) this.setStatus('pwa.s.checking');
    try { await this.reg.update(); } catch (e) { if (manual) this.setStatus('pwa.s.error', e.message || String(e)); return; }
    if (!manual) return;
    if (this.reg.installing || this.reg.waiting) this.setStatus('pwa.s.newer');
    else this.setStatus('pwa.s.uptodate', this.build || '?');
  },
  async removeOffline() {
    try {
      if (this.reg) await this.reg.unregister();
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.indexOf('sdr-') === 0).map((k) => caches.delete(k)));
    } catch (_) { /* nothing more to remove */ }
    this.reg = null; this.waiting = null;
    this.setStatus('pwa.s.removed');
  },

  // ---------- sdr server (plain http, token) ----------
  rememberServer() {
    const r = this.serverRecord(Store.get('pwa.server'), location.origin, Date.now());
    Store.set('pwa.server', JSON.stringify(r.rec));
    const sv = document.getElementById('pwa-server');
    if (sv) sv.textContent = t('pwa.server', r.rec.origin, new Date(r.rec.first).toLocaleDateString()) + (r.changedFrom ? ' ' + t('pwa.server.changed', r.changedFrom) : '');
  },
  forgetServer() {
    Store.set('pwa.server', '');
    const sv = document.getElementById('pwa-server');
    if (sv) sv.textContent = t('pwa.server.none');
    this.setStatus('pwa.forgot');
  },
  // the one button: the server record (sdr server) or the offline copy (browser edition); a second click while it works does nothing
  async forget() {
    const b = document.getElementById('pwa-forget');
    if (b.disabled) return;
    b.disabled = true;
    try { if (window.SDR_MODE === 'browser') await this.removeOffline(); else this.forgetServer(); } finally { b.disabled = false; this.render(); }
  },
  authShown() { return typeof Conn !== 'undefined' && Conn.state === 'auth' && window.SDR_MODE !== 'browser'; },
  authCheck() {
    const f = document.getElementById('pwa-auth');
    if (f) f.hidden = !this.authShown();
  },
  async signIn(e) {
    e.preventDefault();
    const input = document.getElementById('pwa-token'), btn = document.getElementById('pwa-auth-go'), msg = document.getElementById('pwa-auth-msg');
    if (btn.disabled) return;
    const tok = this.parseToken(input.value);
    if (!tok) { msg.textContent = t('pwa.auth.format'); return; }
    btn.disabled = true; msg.textContent = '';
    try {
      // the check sends the token in a header; only after it was accepted does it go to the server once as ?token=, which the
      // server swaps for its cookie and strips from the address
      const r = await fetch('/api/status', { headers: { Authorization: 'Bearer ' + tok }, cache: 'no-store' });
      if (r.status !== 200) { msg.textContent = t('pwa.auth.bad'); return; }
      input.value = '';
      location.assign('/?token=' + encodeURIComponent(tok));
    } catch (_) { msg.textContent = t('pwa.auth.net'); } finally { btn.disabled = false; }
  },

  // ---------- startup ----------
  buildDom() {
    const top = document.getElementById('top');
    if (!top) return;
    const note = document.createElement('div');
    note.id = 'pwa-note'; note.className = 'pwa-note'; note.setAttribute('role', 'status'); note.hidden = true;
    const txt = document.createElement('span'); txt.textContent = t('pwa.update');
    const btn = document.createElement('button'); btn.id = 'pwa-reload'; btn.type = 'button'; btn.className = 'small'; btn.textContent = t('pwa.update.go');
    note.append(txt, btn);
    btn.addEventListener('click', () => this.reloadNow());

    const form = document.createElement('form');
    form.id = 'pwa-auth'; form.className = 'pwa-auth'; form.hidden = true; form.noValidate = true;
    const lab = document.createElement('label'); lab.htmlFor = 'pwa-token'; lab.textContent = t('pwa.auth.l');
    const row = document.createElement('div'); row.className = 'pwa-auth-row';
    const inp = document.createElement('input');
    inp.id = 'pwa-token'; inp.type = 'text'; inp.autocomplete = 'off'; inp.spellcheck = false; inp.placeholder = t('pwa.auth.ph');
    inp.setAttribute('autocapitalize', 'off'); inp.setAttribute('autocorrect', 'off');
    const go = document.createElement('button'); go.id = 'pwa-auth-go'; go.type = 'submit'; go.className = 'primary'; go.textContent = t('pwa.auth.go');
    row.append(inp, go);
    const help = document.createElement('div'); help.className = 'hint'; help.textContent = t('pwa.auth.help');
    const msg = document.createElement('div'); msg.id = 'pwa-auth-msg'; msg.className = 'hint warn'; msg.setAttribute('role', 'status');
    form.append(lab, row, help, msg);
    form.addEventListener('submit', (e) => this.signIn(e));
    top.append(note, form);
  },
  init() {
    const tab = this.tabParam(location.search, Tabs.names());
    if (tab) {
      Tabs.set(tab);
      const u = new URLSearchParams(location.search); u.delete('tab');
      history.replaceState(null, '', location.pathname + (u.toString() ? '?' + u.toString() : '') + location.hash);
    }
    this.buildDom();
    document.getElementById('pwa-check').addEventListener('click', () => this.update(true));
    document.getElementById('pwa-forget').addEventListener('click', () => this.forget());
    SDR.onStatus.push(() => this.renderNote());
    if (window.SDR_MODE === 'browser') {
      const sup = this.support(this.env());
      if (!sup.ok) this.setStatus('pwa.s.' + sup.why);
      else {
        // not while the engine loads: the worker's own download of the files should not compete with the page's
        const go = () => setTimeout(() => this.register(), 2000);
        if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
      }
    } else {
      this.setStatus('pwa.s.mode');
      this.rememberServer();
      const conn = document.getElementById('conn');
      if (conn) new MutationObserver(() => this.authCheck()).observe(conn, { attributes: true, childList: true });
      this.authCheck();
    }
    this.render();
  },
};
Pwa.build = Pwa.buildOf(document.currentScript && document.currentScript.src);

SDR.onInit.push(() => Pwa.init());

if (typeof module !== 'undefined' && module.exports) module.exports = Pwa;
