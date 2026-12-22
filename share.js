'use strict';
// The "share this dongle" page: WebUSB on this computer, a WebRTC data channel to `sdr mesh-join` on another.
// Signaling and the relay are the Mesh apps' own (mesh-common): the server only passes the two
// connection descriptions between the members of a room; the radio data goes peer to peer.
(() => {
  const SIGNAL = 'wss://turn.0docker.com/ws';
  const TURN = 'https://turn.0docker.com/credentials';
  const FILTERS = [{ vendorId: 0x0bda, productId: 0x2838 }, { vendorId: 0x0bda, productId: 0x2832 }];
  const ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
  const testSignal = new URLSearchParams(location.search).has('test');
  const $ = (id) => document.getElementById(id);

  let pc = null, ws = null, lastOffer = '', wake = null, sharing = false;

  function newCode() {
    const r = crypto.getRandomValues(new Uint8Array(8));
    const c = [...r].map((b) => ALPHABET[b % ALPHABET.length]).join('');
    return c.slice(0, 4) + '-' + c.slice(4);
  }
  let code = localStorage.getItem('sdr.share.code');
  // A link can carry the code (share.html#K7QD-M2XR), so nothing has to be read back to the other computer.
  // It is after the #, so it is never sent to the web server.
  const given = /^#([2-9A-HJKMNP-TV-Z]{4})-?([2-9A-HJKMNP-TV-Z]{4})$/i.exec(location.hash);
  if (given) { code = (given[1] + '-' + given[2]).toUpperCase(); localStorage.setItem('sdr.share.code', code); }
  if (!code) { code = newCode(); localStorage.setItem('sdr.share.code', code); }
  const topic = () => 'sdr-share-' + code.replace('-', '');

  const state = (text, cls) => { $('state').textContent = text; $('state').className = cls || ''; };
  const fail = (text) => { $('msg').textContent = text; };

  async function engine() {
    await new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'wasm_exec.js?v=4a5b0383e8'; s.onload = res; s.onerror = () => rej(new Error('wasm_exec.js'));
      document.head.appendChild(s);
    });
    const go = new Go();
    const inst = await WebAssembly.instantiate(await (await fetch('sdr.wasm?v=4a5b0383e8')).arrayBuffer(), go.importObject);
    go.run(inst.instance);
    for (let i = 0; i < 200 && !window.sdrGo; i++) await new Promise((r) => setTimeout(r, 25));
    if (!window.sdrGo) throw new Error('engine did not start');
  }

  // The engine calls this before it gives up on a stalled dongle (same as browser.js).
  window.sdrUsbReset = async (dev) => {
    await dev.reset();
    if (dev.configuration === null) await dev.selectConfiguration(1);
    try { await dev.claimInterface(0); } catch (e) { if (e.name !== 'InvalidStateError') throw e; }
    try { await dev.clearHalt('in', 1); } catch (e) { console.warn('[share] clearHalt:', e.message); }
  };

  async function openDongle() {
    const known = (await navigator.usb.getDevices()).find((d) => FILTERS.some((f) => f.vendorId === d.vendorId && f.productId === d.productId));
    const dev = known || await navigator.usb.requestDevice({ filters: FILTERS });
    await dev.open();
    if (dev.configuration === null) await dev.selectConfiguration(1);
    await dev.claimInterface(0);
    try { await dev.clearHalt('in', 1); } catch (e) { console.warn('[share] clearHalt:', e.message); }
    window.sdrGo.connect(dev);
  }

  async function iceServers() {
    const list = [{ urls: 'stun:stun.l.google.com:19302' }];
    try { // the relay is only needed when the two computers cannot reach each other directly
      const c = await (await fetch(TURN, { signal: AbortSignal.timeout(4000) })).json();
      list.push(...c.uris.map((u) => ({ urls: u, username: c.username, credential: c.password })));
    } catch (e) { console.warn('[share] no relay:', e.message); }
    return list;
  }

  const gathered = (p) => new Promise((res) => {
    if (p.iceGatheringState === 'complete') return res();
    p.addEventListener('icegatheringstatechange', () => { if (p.iceGatheringState === 'complete') res(); });
    setTimeout(res, 4000);
  });

  const publish = (data) => ws.readyState === 1 && ws.send(JSON.stringify({ type: 'publish', topic: topic(), data }));

  // A new offer replaces the current peer: whoever holds the code is the other computer.
  async function answer(offer) {
    if (offer.id === lastOffer) return;
    lastOffer = offer.id;
    if (pc) pc.close();
    const p = pc = new RTCPeerConnection({ iceServers: await iceServers() });
    p.ondatachannel = (e) => {
      const ch = e.channel;
      if (ch.label !== 'rtltcp') return;
      ch.binaryType = 'arraybuffer';
      const start = () => window.sdrGo.shareConn(ch);
      if (ch.readyState === 'open') start(); else ch.onopen = start;
    };
    p.onconnectionstatechange = () => {
      if (p !== pc) return;
      if (p.connectionState === 'connected') state('The other computer is connected.', 'good');
      else if (['failed', 'closed', 'disconnected'].includes(p.connectionState)) state('Waiting for the other computer...');
    };
    await p.setRemoteDescription({ type: 'offer', sdp: offer.sdp });
    await p.setLocalDescription(await p.createAnswer());
    await gathered(p);
    publish({ from: 'share', to: offer.from, type: 'answer', id: offer.id, sdp: p.localDescription.sdp });
  }

  function signaling() {
    ws = new WebSocket(SIGNAL);
    ws.onopen = () => { ws.send(JSON.stringify({ type: 'subscribe', topics: [topic()] })); if (!pc) state('Waiting for the other computer...'); };
    ws.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch (_) { return; }
      const d = m.data;
      if (m.type === 'publish' && m.topic === topic() && d && d.type === 'offer' && d.to === 'share') answer(d).catch((err) => fail(err.message));
    };
    ws.onclose = () => { if (sharing) setTimeout(signaling, 3000); };
  }
  setInterval(() => { if (ws && ws.readyState === 1) ws.send('{"type":"ping"}'); }, 20000);

  async function keepAwake() {
    try { wake = await navigator.wakeLock.request('screen'); } catch (_) { wake = null; }
  }
  document.addEventListener('visibilitychange', () => { if (sharing && document.visibilityState === 'visible') keepAwake(); });

  async function start() {
    $('go').disabled = true; fail('');
    try {
      if (!testSignal) await openDongle();
      window.sdrGo.shareStart(testSignal, (err, tuner) => {
        if (err) { $('go').disabled = false; return fail(err); }
        sharing = true;
        $('go').textContent = 'Sharing (' + tuner + ')';
        $('live').hidden = false;
        $('code').textContent = code;
        state('Connecting...');
        signaling();
        keepAwake();
        setInterval(() => { $('sent').textContent = (window.sdrGo.shareSent() / 1e6).toFixed(1) + ' MB sent'; }, 1000);
      }, (err) => {
        sharing = false;
        if (pc) pc.close();
        if (ws) ws.close();
        state('Stopped.', 'bad');
        fail((err || 'The dongle stopped.') + ' Unplug it, plug it in again and reload this page.');
      });
    } catch (e) {
      $('go').disabled = false;
      fail(e.name === 'NotFoundError' ? 'No dongle was chosen.' : 'Could not open the dongle: ' + e.message);
    }
  }

  $('renew').onclick = () => { localStorage.setItem('sdr.share.code', newCode()); history.replaceState(null, '', location.pathname + location.search); location.reload(); };

  if (!navigator.usb && !testSignal) { $('go').textContent = 'Not available'; fail('This browser cannot use USB devices. Open this page in Chrome or Edge.'); return; }
  engine().then(() => { $('go').textContent = 'Connect the dongle and share'; $('go').disabled = false; $('go').onclick = start; })
    .catch((e) => fail('Could not load: ' + e.message));
})();
