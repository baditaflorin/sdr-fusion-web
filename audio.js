// Browser audio: streams raw s16le PCM from GET /audio (the sample rate is in the X-Sample-Rate
// header) and plays it with WebAudio, keeping a small jitter buffer.
'use strict';

const Player = {
  ctx: null, gain: null, ctl: null, next: 0, running: false,
  LEAD: 0.15,    // seconds of audio scheduled ahead of the clock
  MAX_AHEAD: 0.7, // drop blocks when more than this is queued (keeps latency bounded)

  async start() {
    if (this.running) return;
    this.running = true;
    try {
      if (!this.ctx) {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 48000 });
        this.gain = this.ctx.createGain();
        this.gain.connect(this.ctx.destination);
        this.setVolume(+$('#ls-vol').value);
      }
      await this.ctx.resume(); // allowed because start() runs from a click
      this.ctl = new AbortController();
      const r = await fetch('/audio', { signal: this.ctl.signal });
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
    } catch (e) {
      if (e.name !== 'AbortError') showBanner(e.message);
    } finally {
      this.running = false;
      this.next = 0;
    }
  },

  play(f, rate) {
    if (!f.length) return;
    const ctx = this.ctx, now = ctx.currentTime;
    if (this.next < now + 0.02) this.next = now + this.LEAD; // (re)start after an underrun
    else if (this.next > now + this.MAX_AHEAD) return;       // too far ahead: drop this block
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
};

SDR.onInit.push(() => {
  $('#ls-browser').addEventListener('change', () => {
    if ($('#ls-browser').checked) { if (S.status && S.status.state === 'listen') Player.start(); } else Player.stop();
  });
  $('#ls-vol').addEventListener('input', () => Player.setVolume(+$('#ls-vol').value));
});
