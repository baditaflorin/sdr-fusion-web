// Browser audio: streams raw s16le PCM from GET /audio (the sample rate is in the X-Sample-Rate
// header) and plays it with WebAudio, keeping a small jitter buffer.
//
// Phones (iOS Safari above all) only start or resume an AudioContext from a user gesture, and suspend it again when the
// page goes to the background, the screen locks or a call comes in. So:
//   * unlock(): called from the first touch on any element marked data-unlock-audio and from every Listen/Play action;
//   * the page shows what is going on (#audio-st) with a "Play audio" button when sound is blocked or paused;
//   * when the page becomes visible again the context is resumed and a dropped stream is restarted.
'use strict';

const Player = {
  ctx: null, gain: null, ctl: null, next: 0, running: false, lost: false,
  LEAD: 0.15,    // seconds of audio scheduled ahead of the clock
  MAX_AHEAD: 0.7, // drop blocks when more than this is queued (keeps latency bounded)

  ensureCtx() {
    if (this.ctx) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (_) { /* Safari 16.4+: ignore the silent switch */ }
    const AC = window.AudioContext || window.webkitAudioContext;
    try { this.ctx = new AC({ sampleRate: 48000 }); } catch (_) { this.ctx = new AC(); }
    this.gain = this.ctx.createGain();
    this.gain.connect(this.ctx.destination);
    this.setVolume(+$('#ls-vol').value);
    this.ctx.onstatechange = () => this.render();
  },

  // Must run inside a user gesture (touchend / click). Safe to call repeatedly.
  unlock() {
    this.ensureCtx();
    const p = this.ctx.resume();
    try { // a one-sample silent buffer completes the iOS unlock
      const s = this.ctx.createBufferSource();
      s.buffer = this.ctx.createBuffer(1, 1, 22050);
      s.connect(this.ctx.destination);
      s.start(0);
    } catch (_) { /* ignore */ }
    this.render();
    return p;
  },

  async start() {
    const rp = this.unlock(); // the call itself happens synchronously, inside the click that got us here
    if (this.running) { try { await rp; } catch (_) { /* ignore */ } this.render(); return; }
    this.running = true; this.lost = false;
    this.render();
    try {
      try { await rp; } catch (_) { /* stays suspended: the page shows the Play audio button */ }
      this.ctl = new AbortController();
      const r = await fetch('/audio', { signal: this.ctl.signal });
      if (!r.ok) throw new Error(r.status === 401 ? t('conn.auth') : r.statusText || 'audio ' + r.status);
      const rate = +r.headers.get('X-Sample-Rate') || 48000;
      const rd = r.body.getReader();
      let rest = new Uint8Array(0);
      for (;;) {
        const { value, done } = await rd.read();
        if (done) break;
        let buf = value;
        if (rest.length) { buf = new Uint8Array(rest.length + value.length); buf.set(rest); buf.set(value, rest.length); }
        const n = buf.length & ~1; // whole samples only
        rest = buf.slice(n);
        const dv = new DataView(buf.buffer, buf.byteOffset, n);
        const f = new Float32Array(n / 2);
        for (let i = 0; i < f.length; i++) f[i] = dv.getInt16(2 * i, true) / 32768;
        this.play(f, rate);
      }
      this.lost = !this.ctl.signal.aborted;
    } catch (e) {
      if (e.name !== 'AbortError') { this.lost = true; if (!(e instanceof TypeError)) showBanner(e.message); } // a TypeError is a network drop: the connection bar says so
    } finally {
      this.running = false;
      this.next = 0;
      this.render();
    }
  },

  play(f, rate) {
    if (!f.length) return;
    const ctx = this.ctx, now = ctx.currentTime;
    if (this.next < now + 0.02) this.next = now + this.LEAD; // (re)start after an underrun
    else if (this.next > now + this.MAX_AHEAD) return;       // too far ahead (or the context is suspended): drop this block
    const b = ctx.createBuffer(1, f.length, rate);
    b.copyToChannel(f, 0);
    const s = ctx.createBufferSource();
    s.buffer = b;
    s.connect(this.gain);
    s.start(this.next);
    this.next += b.duration;
  },

  stop() { if (this.ctl) this.ctl.abort(); },
  setVolume(v) { if (this.gain) this.gain.gain.value = Math.pow(v / 100, 2); },

  wanted() {
    const st = S.status && S.status.state;
    return !!((st === 'listen' && $('#ls-browser').checked) || (st === 'walkie' && $('#wk-sound') && $('#wk-sound').checked));
  },

  // Show what the audio is doing, and a button when the user has to tap.
  render() {
    const box = $('#audio-st');
    if (!box) return;
    if (!this.wanted()) { box.hidden = true; return; }
    let key, ok = false;
    if (!this.running) key = this.lost ? 'audio.lost' : 'audio.remote';
    else if (!this.ctx || this.ctx.state === 'running') { key = 'audio.playing'; ok = true; }
    else key = this.ctx.state === 'interrupted' ? 'audio.paused' : 'audio.blocked';
    box.hidden = false;
    box.classList.toggle('ok', ok);
    $('#audio-st-txt').textContent = t(key);
    $('#btn-audio').hidden = ok;
  },

  // The page is visible again (unlocked phone, switched back to the tab): resume sound, restart a dropped stream.
  wake() {
    if (document.hidden || !this.ctx || !this.wanted()) { this.render(); return; }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    if (!this.running) this.start();
    else this.render();
  },
};

SDR.onInit.push(() => {
  $('#ls-browser').addEventListener('change', () => {
    if ($('#ls-browser').checked) { if (S.status && S.status.state === 'listen') Player.start(); } else Player.stop();
    Player.render();
  });
  $('#ls-vol').addEventListener('input', () => Player.setVolume(+$('#ls-vol').value));
  $('#btn-audio').addEventListener('click', () => Player.start());

  // The first touch on a Listen-related area unlocks audio, so later taps that retune (spectrum, waterfall, peaks list)
  // work even when the browser does not count the final event as a gesture.
  const unlockOn = (e) => {
    if (!e.target.closest || !e.target.closest('[data-unlock-audio]') || !$('#ls-browser').checked) return;
    if (!Player.ctx || Player.ctx.state !== 'running') Player.unlock();
  };
  document.addEventListener('touchend', unlockOn, { capture: true, passive: true });
  document.addEventListener('click', unlockOn, { capture: true, passive: true });

  document.addEventListener('visibilitychange', () => Player.wake());
  window.addEventListener('pageshow', () => Player.wake());
});

SDR.onStatus.push(() => Player.render());
SDR.onReconnect.push(() => Player.wake());
