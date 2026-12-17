// Live analyser cards (More > Nav): VOR/ILS, 121.5 MHz emergency locator, and the other single-frequency analysers.
// Each card starts a backend job, receives the analyser's report once a second as an SSE event named like the job, and
// shows it as label/value rows. Reports contain decoded radio data: rows are filled with textContent only.
'use strict';

const Live = {
  cards: [],
  // cfg: {kind, btn, out, startKey, body(), render(report, freqHz) -> [[label, value, className?], ...]}
  add(cfg) {
    this.cards.push(cfg);
    SDR.onEvent[cfg.kind] = (m) => Live.show(cfg, m.report, m.freq_hz);
    SDR.onReconnect.push(() => Live.fetch(cfg));
    SDR.onStatus.push((st) => {
      const b = $(cfg.btn);
      if (!b) return;
      const on = st.state === cfg.kind;
      b.textContent = t(on ? cfg.kind + '.stop' : cfg.kind + '.start');
      b.classList.toggle('recording', on);
    });
    SDR.onInit.push(() => {
      $(cfg.btn).addEventListener('click', async () => {
        try {
          if (S.status && S.status.state === cfg.kind) { await api('stop', 'POST'); return; }
          await api(cfg.kind, 'POST', cfg.body());
        } catch (e) { showBanner(e.message); }
      });
      Live.fetch(cfg);
    });
  },
  fetch(cfg) {
    api('live?kind=' + cfg.kind).then((r) => { if (r.report) Live.show(cfg, r.report, r.freq_hz); }).catch(() => {});
  },
  show(cfg, rep, freq) {
    if (!rep) return; // an event without a report (a job just started, or one that sent progress only): keep what is shown
    const dl = $(cfg.out);
    dl.textContent = '';
    cfg.render(rep, freq).forEach(([k, v, cls]) => {
      const dt = document.createElement('dt'); dt.textContent = k;
      const dd = document.createElement('dd'); dd.textContent = v; if (cls) dd.className = cls;
      dl.append(dt, dd);
    });
  },
};

const num = (id, def) => { const v = parseFloat($(id).value.replace(',', '.')); return Number.isFinite(v) ? v : def; };
const f1 = (v) => (Number.isFinite(v) ? v.toFixed(1) : '–');
const pct = (v) => (Number.isFinite(v) ? (v * 100).toFixed(1) + ' %' : '–');

// ---------- VOR / ILS ----------
Live.add({
  kind: 'navaid', btn: '#btn-navaid', out: '#nv-out',
  body: () => ({ freq_hz: num('#nv-freq', 110.3) * MHZ, kind: $('#nv-kind').value, gain: num('#nv-gain', 40) }),
  render(r) {
    const rows = [[t('nav.kind'), t('nav.kind.' + r.kind)], [t('nav.carrier'), t('nav.carrier.v', f1(r.carrier_offset_hz), f1(r.carrier_cnr_db))]];
    if (r.settling) rows.push([t('nav.settling'), t('nav.settling.v')]);
    if (r.radial_deg !== undefined) rows.push([t('nav.radial'), t('nav.radial.v', f1(r.radial_deg), Math.round(100 * r.radial_quality))]);
    if (r.ddm !== undefined) {
      const side = r.kind === 'GS' ? (r.ddm > 0.005 ? t('nav.gs.below') : r.ddm < -0.005 ? t('nav.gs.above') : t('nav.centre'))
        : (r.ddm > 0.005 ? t('nav.loc.right') : r.ddm < -0.005 ? t('nav.loc.left') : t('nav.centre'));
      rows.push([t('nav.ddm'), r.ddm.toFixed(3) + ' · ' + side], [t('nav.sdm'), pct(r.sdm)]);
    }
    rows.push([t('nav.depths'), t('nav.depths.v', pct(r.depth_30), pct(r.depth_90), pct(r.depth_150), pct(r.depth_9960))]);
    rows.push([t('nav.ident'), r.ident ? r.ident + (r.ident_wpm ? ' (' + r.ident_wpm.toFixed(0) + ' wpm)' : '') : '–']);
    return rows;
  },
});

// ---------- 1030 MHz interrogations ----------
Live.add({
  kind: 'radar1030', btn: '#btn-radar1030', out: '#rd-out',
  body: () => ({ gain: num('#rd-gain', 45) }),
  render(r) {
    const names = { A: 'Mode A', B: 'Mode B', C: 'Mode C', D: 'Mode D', S: 'Mode S / TCAS', 'ACS-allcall': 'A/C/S all-call', 'AC-allcall': 'A/C-only all-call', other: t('rad.other') };
    const rows = [[t('rad.total'), t('rad.total.v', r.total, f1(r.rate), f1(r.span_sec))]];
    Object.keys(r.kinds || {}).sort().forEach((k) => {
      const s = r.kinds[k];
      rows.push([names[k] || k, t('rad.kind.v', s.count, f1(s.rate), Math.round(s.burst_prf), f1(s.max_level_db))]);
    });
    (r.periods || []).forEach((p, i) => rows.push([t('rad.period', i + 1), t('rad.period.v', f1(p.seconds), f1(p.confidence), p.cycles, f1(p.burst_sec))]));
    if (!(r.periods || []).length) rows.push([t('rad.period', 1), t('rad.noperiod')]);
    return rows;
  },
});

// ---------- DME ground stations (one frequency or a search of the band) ----------
Live.add({
  kind: 'dme', btn: '#btn-dme', out: '#dme-out',
  body: () => {
    const f = num('#dme-freq', 0);
    return { freq_hz: f > 0 ? f * MHZ : 0, gain: num('#dme-gain', 45) };
  },
  render(r) {
    const rows = [];
    if (r.scanning) rows.push([t('dme.searching'), t('dme.searching.v', Math.round(r.freq_hz / MHZ), Math.round(r.progress * 100))]);
    else if (r.status) {
      const s = r.status;
      rows.push([t('dme.verdict'), t(s.present ? 'dme.present' : 'dme.absent'), s.present ? 'bad' : '']);
      const rates = Object.entries(s.rates || {}).map(([k, v]) => k + ' ' + Math.round(v)).join(', ');
      rows.push([t('dme.pairs'), rates ? t('dme.pairs.v', rates, s.spacing_us ? f1(s.spacing_us) : '–') : '–']);
      rows.push([t('dme.level'), s.level_db ? f1(s.level_db) + ' dB' : '–']);
      rows.push([t('dme.ident'), s.ident ? s.ident + (s.ident_wpm ? ' (' + s.ident_wpm.toFixed(0) + ' wpm)' : '') : (r.text || '–')]);
    } else rows.push([t('dme.done'), t('dme.done.v', (r.found || []).length)]);
    (r.found || []).forEach((f) => rows.push([(f.freq_hz / MHZ).toFixed(0) + ' MHz ' + f.kind, t('dme.found.v', Math.round(f.pairs_per_s), f1(f.level_db), f.ident || '–')]));
    return rows;
  },
});

// ---------- GRAVES meteor echoes (143.050 MHz) ----------
Live.add({
  kind: 'graves', btn: '#btn-graves', out: '#gv-out',
  body: () => ({ gain: num('#gv-gain', 40) }),
  render(r) {
    const rows = [[t('gv.state'), t(r.learned ? 'gv.learned' : 'gv.learning')]];
    rows.push([t('gv.total'), String(r.total)], [t('gv.10min'), String(r.last_10_min)]);
    rows.push([t('gv.rate'), r.per_hour === undefined ? '–' : t('gv.rate.v', f1(r.per_hour))]);
    rows.push([t('gv.noise'), f1(r.noise_db) + ' dB']);
    if ((r.steady_hz || []).length) rows.push([t('gv.steady'), r.steady_hz.map((h) => Math.round(h) + ' Hz').join(', ')]);
    if (r.blanked) rows.push([t('gv.blanked'), t('gv.blanked.v')]);
    (r.recent || []).slice(-8).reverse().forEach((e) =>
      rows.push([new Date(e.time).toLocaleTimeString(), t('gv.echo', f1(e.duration_s), f1(e.peak_db), Math.round(e.offset_hz), e.shape)]));
    drawMinutes(r.minutes || []);
    return rows;
  },
});

// echoes per minute over the last hour
function drawMinutes(mins) {
  const c = $('#gv-min');
  if (!c) return;
  c.hidden = !mins.length;
  if (!mins.length) return;
  const { ctx, w, h } = fitCanvas(c);
  ctx.clearRect(0, 0, w, h);
  const max = Math.max(3, ...mins.map((m) => m.count));
  const bw = w / Math.max(60, mins.length);
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#5b9dff';
  mins.forEach((m, i) => { const bh = (m.count / max) * (h - 4); ctx.fillRect(i * bw, h - bh, Math.max(1, bw - 1), bh); });
}

// ---------- sub-audible tone / DCS code of the channel being listened to ----------
SDR.onEvent.ctcss = (m) => {
  const el = $('#li-tone');
  if (!el) return;
  const parts = [];
  if (m.tone_hz) parts.push(t('tone.ctcss', m.tone_hz.toFixed(1), Math.round(100 * m.confidence)) + (m.hum_suspect ? ' ' + t('tone.hum') : ''));
  if (m.dcs) parts.push(t('tone.dcs', m.dcs) + (m.dcs_alt && m.dcs_alt.length ? ' (' + m.dcs_alt.join(', ') + ')' : ''));
  el.textContent = parts.join(' · ');
  el.hidden = !parts.length;
};
SDR.onStatus.push((st) => { if (st.state !== 'listen') { const el = $('#li-tone'); if (el) el.hidden = true; } });

// ---------- 121.5 MHz emergency locator ----------
Live.add({
  kind: 'elt', btn: '#btn-elt', out: '#elt-out',
  body: () => ({ freq_hz: 121.5 * MHZ, gain: num('#elt-gain', 40) }),
  render(r) {
    return [
      [t('elt.verdict'), t(r.active ? 'elt.active' : 'elt.quiet'), r.active ? 'bad' : ''],
      [t('elt.carrier'), r.carrier_present ? t('elt.carrier.v', f1(r.carrier_offset_hz), f1(r.carrier_cnr_db)) : t('elt.nocarrier')],
      [t('elt.sweeps'), r.sweeps ? t('elt.sweeps.v', r.sweeps, f1(r.sweep_rate_hz), Math.round(r.top_hz), Math.round(r.bottom_hz)) : '–'],
      [t('elt.seconds'), f1(r.seconds)],
    ];
  },
});
