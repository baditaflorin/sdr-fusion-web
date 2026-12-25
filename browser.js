// Browser (WebUSB) build only. The radio engine is the same Go code as the desktop tool, compiled to
// WebAssembly (sdr.wasm). This file loads it, answers the page's /api and /audio requests with it
// (fetch and EventSource are wrapped), and handles the USB connection, which needs a user click.
'use strict';
(function () {
  if (window.SDR_MODE !== 'browser') return;

  const FILTERS = [
    [0x0bda, 0x2832], [0x0bda, 0x2838], [0x0413, 0x6680], [0x0413, 0x6f0f], [0x0458, 0x707f], [0x0ccd, 0x00a9],
    [0x0ccd, 0x00b3], [0x0ccd, 0x00d3], [0x0ccd, 0x00d7], [0x1554, 0x5020], [0x15f4, 0x0131], [0x15f4, 0x0133],
    [0x185b, 0x0620], [0x185b, 0x0650], [0x185b, 0x0680], [0x1b80, 0xd393], [0x1b80, 0xd394], [0x1b80, 0xd395],
    [0x1b80, 0xd397], [0x1b80, 0xd398], [0x1b80, 0xd39d], [0x1b80, 0xd3a4], [0x1b80, 0xd3a8], [0x1b80, 0xd3af],
    [0x1b80, 0xd3b0], [0x1d19, 0x1101], [0x1d19, 0x1102], [0x1d19, 0x1103], [0x1d19, 0x1104], [0x1f4d, 0xa803],
    [0x1f4d, 0xb803], [0x1f4d, 0xc803], [0x1f4d, 0xd286], [0x1f4d, 0xd803],
  ].map(([vendorId, productId]) => ({ vendorId, productId }));

  const origFetch = window.fetch.bind(window);
  let usbDev = null;
  let bar, btn, msg;
  window.sdrHasDongle = () => !!usbDev; // app.js: no red banner before the person has pressed Connect
  let lastState = 'idle';   // job state from the last status event
  let lastUsb = null;       // the last USB failure the engine described: { kind, at }
  let failShown = false;    // the bar shows "the job stopped" (cleared when the next job starts)

  // The engine (Go) asks for the wording of a USB failure here, so that all text lives in strings.js.
  // kind: transfer | stall | timeout | gone | busy | other
  window.sdrUsbText = (kind, detail) => {
    lastUsb = { kind, at: Date.now() };
    const key = 'web.usb.' + (kind === 'stall' ? 'transfer' : kind), txt = t(key, detail);
    return txt === key ? t('web.usb.other', detail) : txt; // t() returns the key for an unknown one
  };

  // ---- load the engine ----
  const ready = (async () => {
    await new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'wasm_exec.js?v=071e5f55e0'; s.onload = res; s.onerror = () => rej(new Error('wasm_exec.js'));
      document.head.appendChild(s);
    });
    const go = new Go();
    let inst;
    try {
      inst = await WebAssembly.instantiateStreaming(origFetch('sdr.wasm?v=071e5f55e0'), go.importObject);
    } catch (e) { // servers that do not send application/wasm
      const buf = await (await origFetch('sdr.wasm?v=071e5f55e0')).arrayBuffer();
      inst = await WebAssembly.instantiate(buf, go.importObject);
    }
    go.run(inst.instance); // never returns: the Go side serves requests
    for (let i = 0; i < 200 && !window.sdrGo; i++) await new Promise((r) => setTimeout(r, 25));
    if (!window.sdrGo) throw new Error('engine did not start');
  })();

  // ---- fetch / EventSource served by the engine ----
  const ours = (u) => /^\/(api\/|audio$|rec\/)/.test(u.pathname);

  function goFetch(method, path, headers, body, signal) {
    return new Promise((resolve, reject) => {
      let ctl, done = false;
      const stream = new ReadableStream({ start(c) { ctl = c; }, cancel() { abort(); } });
      const abort = window.sdrGo.request(method, path, headers, body,
        (status, hs) => resolve(new Response(status === 204 || status === 304 ? null : stream, { status, headers: hs })),
        (u8) => { if (!done) { try { ctl.enqueue(u8); } catch (_) {} } },
        () => { done = true; try { ctl.close(); } catch (_) {} });
      if (signal) {
        const onAbort = () => { abort(); done = true; try { ctl.error(new DOMException('aborted', 'AbortError')); } catch (_) {} reject(new DOMException('aborted', 'AbortError')); };
        if (signal.aborted) onAbort(); else signal.addEventListener('abort', onAbort, { once: true });
      }
    });
  }

  window.fetch = async function (input, init = {}) {
    const url = new URL(typeof input === 'string' ? input : input.url, location.href);
    if (!ours(url)) return origFetch(input, init);
    await ready;
    const h = {};
    new Headers(init.headers || {}).forEach((v, k) => { h[k] = v; });
    const body = init.body == null ? null : (typeof init.body === 'string' ? new TextEncoder().encode(init.body) : init.body);
    return goFetch((init.method || 'GET').toUpperCase(), url.pathname + url.search, h, body, init.signal);
  };

  // Server-sent events from the engine, with the parts of the EventSource API the page uses.
  window.EventSource = class {
    constructor(path) {
      this.l = {};
      this.ctl = new AbortController();
      this.pump(path);
    }
    addEventListener(n, f) { (this.l[n] = this.l[n] || []).push(f); }
    close() { this.ctl.abort(); }
    emit(n, data) {
      if (n === 'status') watchStatus(data);
      (this.l[n] || []).forEach((f) => f({ data }));
    }
    async pump(path) {
      try {
        const r = await window.fetch(path, { signal: this.ctl.signal });
        const rd = r.body.getReader(), dec = new TextDecoder();
        let buf = '';
        for (;;) {
          const { value, done } = await rd.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          let i;
          while ((i = buf.indexOf('\n\n')) >= 0) {
            const blk = buf.slice(0, i); buf = buf.slice(i + 2);
            let ev = 'message', data = [];
            blk.split('\n').forEach((ln) => {
              if (ln.startsWith('event:')) ev = ln.slice(6).trim();
              else if (ln.startsWith('data:')) data.push(ln.slice(5).replace(/^ /, ''));
            });
            if (data.length) this.emit(ev, data.join('\n'));
          }
        }
      } catch (_) { /* closed */ }
    }
  };

  // Recording downloads: /rec/<name> is served from memory by the engine.
  document.addEventListener('click', async (e) => {
    const a = e.target.closest && e.target.closest('a[href^="/rec/"]');
    if (!a) return;
    e.preventDefault();
    const r = await window.fetch(new URL(a.getAttribute('href'), location.href));
    const blob = await r.blob();
    const d = document.createElement('a');
    d.href = URL.createObjectURL(blob);
    d.download = decodeURIComponent(a.getAttribute('href').slice(5));
    document.body.appendChild(d); d.click(); d.remove();
    setTimeout(() => URL.revokeObjectURL(d.href), 10000);
  }, true);

  // A USB port reset, called by the engine (internal/usbweb) before it gives up on a dongle that stalls or streams nothing: it does what
  // unplugging the dongle would. After the reset the device is still open, but make sure the configuration and the interface are in place.
  window.sdrUsbReset = async function (dev) {
    await dev.reset();
    if (dev.configuration === null) await dev.selectConfiguration(1);
    try { await dev.claimInterface(0); } catch (e) { if (e.name !== 'InvalidStateError') throw e; } // already claimed is fine
    try { await dev.clearHalt('in', 1); } catch (e) { console.warn('[sdr] clearHalt after reset:', e.message); }
  };

  // ---- USB connection (needs a click) ----
  function say(text, cls) { msg.textContent = text; msg.className = 'msg ' + (cls || ''); }

  async function attach(dev) {
    await dev.open();
    if (dev.configuration === null) await dev.selectConfiguration(1);
    await dev.claimInterface(0);
    // a halted endpoint left by an earlier page or program would fail the first read
    try { await dev.clearHalt('in', 1); } catch (e) { console.warn('[sdr] clearHalt after claim:', e.message); }
    usbDev = dev;
    await ready;
    window.sdrGo.connect(dev);
    btn.textContent = t('web.disconnect');
    btn.onclick = detach;
    say(t('web.connected', dev.productName || 'RTL-SDR'), 'ok');
    window.fetch('/api/probe', { method: 'POST' }).catch(() => {}); // refresh the dongle chip and status
  }

  // keep: text to leave in the bar (why we disconnected) instead of the intro
  async function detach(keep) {
    if (window.sdrGo) window.sdrGo.disconnect(); // stops the job and waits until it has released the dongle
    if (usbDev) { try { await usbDev.close(); } catch (_) {} usbDev = null; }
    btn.textContent = t('web.connect');
    btn.onclick = connect;
    if (typeof keep === 'string') { failShown = true; say(keep, 'bad'); } else say(t('web.intro'));
  }

  // Status events from the engine. A job that ended because the dongle failed must not look like a quiet
  // stop: the bar says so, and the connection is released so that "press Connect" works. The next job
  // that starts puts the normal "Connected" text back (the banner clears itself: the engine drops the
  // error when a job starts or the dongle is connected again).
  function watchStatus(raw) {
    let st;
    try { st = JSON.parse(raw); } catch (_) { return; }
    const was = lastState;
    lastState = st.state;
    if (st.state !== 'idle' && failShown && usbDev) { failShown = false; say(t('web.connected', usbDev.productName || 'RTL-SDR'), 'ok'); }
    if (was === 'idle' || st.state !== 'idle' || !st.error || !lastUsb || Date.now() - lastUsb.at > 10000) return;
    const kind = lastUsb.kind;
    lastUsb = null;
    console.warn('[sdr] the job stopped because of a USB failure (' + kind + '): ' + st.error);
    if (usbDev && (kind === 'transfer' || kind === 'stall' || kind === 'timeout' || kind === 'busy')) detach(st.error);
    else { failShown = true; say(st.error, 'bad'); }
  }

  async function connect() {
    btn.disabled = true; say(t('web.connecting'));
    try {
      const dev = await navigator.usb.requestDevice({ filters: FILTERS });
      await attach(dev);
    } catch (e) {
      if (e.name === 'NotFoundError') say(t('web.cancelled'));
      else say(t('web.err.claim', e.message), 'bad');
    } finally { btn.disabled = false; }
  }

  document.addEventListener('DOMContentLoaded', () => {
    bar = document.createElement('div'); bar.id = 'webusb';
    btn = document.createElement('button'); btn.className = 'primary';
    msg = document.createElement('span'); msg.className = 'msg';
    const outside = document.createElement('p'); outside.className = 'outside'; outside.textContent = t('web.outside');
    bar.append(btn, msg, outside);
    document.querySelector('header').after(bar);
    const sp = document.getElementById('ls-speakers');
    if (sp) sp.closest('label').hidden = true; // system speakers do not exist here
    btn.textContent = t('web.connect');

    if (!window.isSecureContext) { btn.disabled = true; say(t('web.insecure'), 'bad'); return; }
    if (!navigator.usb) { btn.disabled = true; say(t('web.nousb')); return; }
    say(t('web.loading'));
    ready.then(() => { say(t('web.intro')); btn.onclick = connect; })
      .catch((e) => { btn.disabled = true; say(t('web.loadfail', e.message), 'bad'); });

    navigator.usb.addEventListener('disconnect', (e) => {
      if (usbDev && e.device === usbDev) { usbDev = null; window.sdrGo.disconnect(); btn.textContent = t('web.connect'); btn.onclick = connect; say(t('web.lost'), 'bad'); failShown = true; }
    });
    // A device the user already allowed on this site reconnects without a dialog (still needs this page to be opened by a click on Connect the first time).
  });
})();
