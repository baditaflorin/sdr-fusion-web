// Band monitor: long-running channel watch (CB, LPD433, DVB-T, FM, GPS L1, ...) with a 24 h spectrogram, occupancy,
// new-transmitter alerts and CSV export. All numbers come from the Go backend (internal/bandmon); this file draws them.
'use strict';

const BD = { plans: [], plan: null, snap: null, heat: null, alerts: [], live: {}, timer: null, drawT: null, showAll: false };

function bdPlanInfo() { return BD.plans.find((p) => p.id === BD.plan) || null; }
function bdDb(v) { return Number.isFinite(v) ? v.toFixed(1) : '–'; }

async function bdLoadPlans() {
  const r = await api('band/plans');
  BD.plans = r.plans || [];
  const sel = $('#bd-plan');
  sel.textContent = '';
  BD.plans.forEach((p) => { const o = document.createElement('option'); o.value = p.id; o.textContent = p.title; sel.appendChild(o); });
  const saved = Store.get('bandplan');
  BD.plan = BD.plans.some((p) => p.id === saved) ? saved : (BD.plans[0] && BD.plans[0].id);
  sel.value = BD.plan;
  bdPlanChanged(false);
}

function bdPlanChanged(refresh = true) {
  const p = bdPlanInfo();
  if (!p) return;
  Store.set('bandplan', p.id);
  $('#bd-note').textContent = p.note;
  $('#bd-gain').placeholder = String(p.gain);
  $('#bd-plan-info').textContent = t('band.planinfo', p.channels, p.windows, (p.from_hz / 1e6).toFixed(3), (p.to_hz / 1e6).toFixed(3), p.dwell_ms);
  BD.live = {};
  if (refresh) bdRefresh();
}

// ---------- state + heat ----------
async function bdRefresh(withHeat = true) {
  if (!BD.plan) return;
  try {
    const q = '?plan=' + encodeURIComponent(BD.plan);
    BD.snap = await api('band/state' + q);
    if (BD.snap.none) BD.snap = null;
    if (withHeat) BD.heat = await api('band/heat' + q + '&cols=' + Math.max(60, Math.min(600, Math.round(($('#bd-heat').clientWidth || 600) / 2)))).catch(() => null);
  } catch (_) { return; }
  BD.alerts = (BD.snap && BD.snap.alerts) || [];
  bdRender();
}

function bdRender() {
  const s = BD.snap;
  const head = $('#bd-sum');
  if (!s || !s.sweeps) { head.textContent = t('band.nodata'); } else {
    let txt = t('band.sum', s.sweeps, s.occupied, new Date(s.started).toLocaleString());
    if (s.learning) txt += ' · ' + t('band.learning', Math.ceil(s.learn_left_s / 60));
    head.textContent = txt;
  }
  bdRenderAlerts();
  bdRenderTable();
  bdDrawHeat();
  bdDrawCounts();
}

function bdRenderAlerts() {
  const ul = $('#bd-alerts');
  ul.textContent = '';
  BD.alerts.slice(0, 30).forEach((a) => {
    const li = document.createElement('li');
    li.className = a.kind === 'rise' ? 'alarm' : 'warn';
    const tm = document.createElement('span'); tm.className = 'dim'; tm.textContent = new Date(a.time).toLocaleTimeString() + ' ';
    const kd = document.createElement('span'); kd.className = 'tag'; kd.textContent = t('band.kind.' + a.kind);
    const tx = document.createElement('span'); tx.textContent = ' ' + a.text;
    li.append(tm, kd, tx);
    ul.appendChild(li);
  });
  $('#bd-alerts-none').hidden = BD.alerts.length > 0;
}

function bdRenderTable() {
  const s = BD.snap, tb = $('#bd-tbl tbody');
  tb.textContent = '';
  if (!s) { $('#bd-count').textContent = ''; return; }
  const rows = s.channels.map((c, i) => ({ c, i })).filter(({ c }) => BD.showAll || c.floor || (c.have && (c.excess >= 6 || c.occ_pct >= 2)));
  $('#bd-count').textContent = t('band.count', rows.length, s.channels.length);
  const frag = document.createDocumentFragment();
  rows.forEach(({ c, i }) => {
    const live = BD.live[i];
    const lv = live ? live.l : c.level_db, ex = live ? live.x : c.excess_db;
    const tr = document.createElement('tr');
    if (!c.floor && ex >= 6) tr.className = 'occ';
    const cells = [c.name, (c.hz / 1e6).toFixed(3), c.have ? bdDb(lv) : '–', c.floor ? '–' : (c.have ? bdDb(ex) : '–'), c.floor ? '–' : c.occ_pct.toFixed(1) + ' %', c.floor ? '–' : c.occ_hour_pct.toFixed(1) + ' %'];
    cells.forEach((v, k) => { const td = document.createElement('td'); td.textContent = v; if (k === 0) td.className = 'l'; tr.appendChild(td); });
    const td = document.createElement('td'); td.className = 'l';
    if (c.floor && c.hours) td.appendChild(bdHours(c.hours));
    tr.appendChild(td);
    frag.appendChild(tr);
  });
  tb.appendChild(frag);
}

// 24 small bars, one per local hour of the day (no data = empty slot)
function bdHours(h) {
  const box = document.createElement('div'); box.className = 'hours small';
  const ok = h.filter((v) => v > -900), lo = Math.min(...ok), hi = Math.max(...ok);
  h.forEach((v, k) => {
    const col = document.createElement('div'); col.className = 'hcol';
    col.title = t('band.hourtip', String(k).padStart(2, '0') + ':00', v > -900 ? v.toFixed(1) : '–');
    if (v > -900) { const b = document.createElement('div'); b.className = 'hbar'; b.style.height = (20 + 80 * (hi > lo ? (v - lo) / (hi - lo) : 0.5)) + '%'; col.appendChild(b); }
    box.appendChild(col);
  });
  return box;
}

// ---------- spectrogram ----------
function bdDrawHeat() {
  const c = $('#bd-heat');
  const { ctx, w, h } = fitCanvas(c);
  const dim = getComputedStyle(document.documentElement).getPropertyValue('--dim').trim() || '#8b94a7';
  ctx.clearRect(0, 0, w, h);
  const H = BD.heat;
  if (!H || !H.rows || !H.rows.length || !H.rows[0] || !H.rows[0].length) {
    ctx.fillStyle = dim; ctx.font = '13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(t('band.heat.none'), w / 2, h / 2);
    return;
  }
  const rows = H.rows.length, cols = H.rows[0].length;
  const padL = rows <= 24 ? 64 : 8, padB = 18, padT = 4, padR = 6;
  const pw = w - padL - padR, ph = h - padB - padT;
  const cw = pw / cols, rh = ph / rows;
  H.rows.forEach((row, ri) => {
    let lo = 0, hi = 30;
    if (H.floor[ri]) {
      const v = row.filter((x) => x !== -32768);
      lo = Math.min(...v) / 10; hi = Math.max(...v) / 10 + 0.01; if (hi - lo < 3) hi = lo + 3;
    }
    row.forEach((v, ci) => {
      if (v === -32768) return;
      const x = v / 10, tt = Math.max(0, Math.min(1, (x - lo) / (hi - lo)));
      const [r, g, b] = colorMap(tt);
      ctx.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')';
      ctx.fillRect(padL + ci * cw, padT + ri * rh, Math.ceil(cw) + 0.5, Math.ceil(rh) + 0.5);
    });
  });
  ctx.fillStyle = dim; ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const t0 = new Date(H.start * 1000), t1 = new Date((H.start + H.step_s * cols) * 1000);
  const fmt = (d) => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  ctx.fillText(fmt(t0), padL, h - 4);
  ctx.textAlign = 'right'; ctx.fillText(fmt(t1), w - padR, h - 4);
  ctx.textAlign = 'right';
  if (rows <= 24) {
    H.names.forEach((n, ri) => { ctx.fillText(n, padL - 5, padT + (ri + 0.5) * rh + 4); });
  }
  BD.heatGeo = { padL, padT, cw, rh, cols, rows };
}

function bdHeatTip(ev) {
  const g = BD.heatGeo, H = BD.heat, tip = $('#bd-tip');
  if (!g || !H) return;
  const r = $('#bd-heat').getBoundingClientRect();
  const x = ev.clientX - r.left, y = ev.clientY - r.top;
  const ci = Math.floor((x - g.padL) / g.cw), ri = Math.floor((y - g.padT) / g.rh);
  if (ci < 0 || ci >= g.cols || ri < 0 || ri >= g.rows) { tip.hidden = true; return; }
  const v = H.rows[ri][ci];
  tip.hidden = false;
  tip.textContent = H.names[ri] + ' ' + (H.hz[ri] / 1e6).toFixed(3) + ' MHz · ' + new Date((H.start + ci * H.step_s) * 1000).toLocaleTimeString() + ' · ' + (v === -32768 ? '–' : (v / 10).toFixed(1) + ' dB');
  tip.style.left = Math.min(x + 12, r.width - 200) + 'px'; tip.style.top = Math.max(0, y - 28) + 'px';
}

function bdDrawCounts() {
  const c = $('#bd-counts');
  const { ctx, w, h } = fitCanvas(c);
  ctx.clearRect(0, 0, w, h);
  const v = (BD.snap && BD.snap.counts) || [];
  if (v.length < 2) return;
  const acc = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#4aa3ff';
  const max = Math.max(4, ...v);
  ctx.strokeStyle = acc; ctx.lineWidth = 1.5; ctx.beginPath();
  v.forEach((n, i) => { const x = 2 + (w - 4) * i / (v.length - 1), y = h - 2 - (h - 4) * n / max; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
  ctx.stroke();
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--dim').trim() || '#8b94a7';
  ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(String(max), 3, 11);
}

// ---------- live events ----------
SDR.onEvent.band = (m) => {
  if (m.plan !== BD.plan) return;
  m.pts.forEach((p) => { BD.live[p.i] = p; });
  if (m.win === m.windows - 1 && !BD.drawT) {
    BD.drawT = setTimeout(() => { BD.drawT = null; bdRefresh(false); }, 1500);
  }
};
SDR.onEvent.band_alert = (m) => { if (m.plan === BD.plan) { BD.alerts.unshift(m.alert); bdRenderAlerts(); } };
SDR.onEvent.band_clear = (m) => { if (m.plan === BD.plan) { BD.live = {}; bdRefresh(); } };
SDR.onReconnect.push(() => bdRefresh());

SDR.onStatus.push((st) => {
  const b = $('#btn-band');
  if (!b) return;
  const on = st.state === 'band';
  b.textContent = t(on ? 'band.stop' : 'band.start');
  b.classList.toggle('recording', on);
  clearInterval(BD.timer);
  BD.timer = on ? setInterval(() => bdRefresh(true), 15000) : null;
});

SDR.onInit.push(async () => {
  await bdLoadPlans().catch(() => {});
  $('#bd-plan').addEventListener('change', () => { BD.plan = $('#bd-plan').value; bdPlanChanged(); });
  $('#bd-all').addEventListener('change', () => { BD.showAll = $('#bd-all').checked; bdRenderTable(); });
  $('#btn-band').addEventListener('click', async () => {
    try {
      if (S.status && S.status.state === 'band') { await api('stop', 'POST'); return; }
      const g = parseFloat($('#bd-gain').value);
      await api('band', 'POST', { plan: BD.plan, gain: Number.isFinite(g) ? g : undefined });
    } catch (e) { showBanner(e.message); }
  });
  $('#btn-band-clear').addEventListener('click', async () => {
    if (!window.confirm(t('band.clear.confirm'))) return;
    api('band/clear?plan=' + encodeURIComponent(BD.plan), 'POST').catch((e) => showBanner(e.message));
  });
  $('#btn-band-csv').addEventListener('click', async () => {
    try {
      const r = await fetch('/api/band/csv?plan=' + encodeURIComponent(BD.plan));
      if (!r.ok) throw new Error(t('band.nodata'));
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement('a'); a.href = url; a.download = 'band_' + BD.plan + '.csv'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (e) { showBanner(e.message); }
  });
  $('#bd-heat').addEventListener('mousemove', bdHeatTip);
  $('#bd-heat').addEventListener('mouseleave', () => { $('#bd-tip').hidden = true; });
  window.addEventListener('resize', () => { bdDrawHeat(); bdDrawCounts(); });
  bdRefresh();
});
