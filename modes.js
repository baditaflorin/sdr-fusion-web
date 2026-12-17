// Mode S replies (squawk, altitude, guessed Comm-B data). Decoding is in Go; this renders /api/modes/* and SSE "modes".
'use strict';

const MS = { list: new Map(), timer: null };

function msAgo(iso) {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  return s < 90 ? t('tpms.ago', s) : t('tpms.agoMin', Math.round(s / 60));
}

// one short line per guessed Comm-B register, e.g. "4,0 sel 34000 ft · 6,0 hdg 290° ias 291 kt"
function msEnhanced(e) {
  if (!e) return '–';
  const out = [];
  for (const k of Object.keys(e)) {
    const d = e[k], p = [];
    if (d.sel_alt_mcp_ft !== undefined) p.push('sel ' + Units.alt(d.sel_alt_mcp_ft));
    if (d.mag_heading_deg !== undefined) p.push('hdg ' + Math.round(d.mag_heading_deg) + '°');
    if (d.ias_kt !== undefined) p.push('ias ' + Units.speed(d.ias_kt));
    if (d.mach !== undefined) p.push('M' + d.mach.toFixed(2));
    if (d.roll_deg !== undefined) p.push('roll ' + d.roll_deg.toFixed(1) + '°');
    if (d.ground_speed_kt !== undefined) p.push(Units.speed(d.ground_speed_kt) + ' gs');
    if (d.callsign) p.push(d.callsign);
    out.push((d.register || k) + ' ' + (p.join(' ') || '?') + ' ?');
  }
  return out.join(' · ') || '–';
}

function msRender() {
  const rows = [...MS.list.values()].sort((a, b) => new Date(b.last) - new Date(a.last));
  const tb = $('#ms-tbl tbody');
  tb.textContent = '';
  rows.forEach((a) => {
    const tr = document.createElement('tr');
    const sq = (a.squawk || '–') + (a.emergency ? ' ' + a.emergency : '');
    const cells = [
      a.icao, a.callsign ? a.callsign + (a.callsign_from && a.callsign_from !== 'adsb' ? ' ?' : '') : '–', sq,
      a.alt_ft === undefined ? '–' : Units.alt(a.alt_ft) + (a.alt_from ? ' · ' + a.alt_from : ''),
      msEnhanced(a.enhanced), String(a.messages), msAgo(a.last),
    ];
    cells.forEach((c) => { const td = document.createElement('td'); td.textContent = c; tr.appendChild(td); });
    tb.appendChild(tr);
  });
  $('#ms-count').textContent = rows.length ? t('modes.count', rows.length) : '';
  $('#ms-none').hidden = rows.length > 0;
}

Units.watch(() => msRender());
SDR.onEvent.modes = (m) => { MS.list.set(m.aircraft.icao, m.aircraft); msRender(); };
SDR.onEvent.modes_clear = () => { MS.list.clear(); msRender(); };
SDR.onReconnect.push(() => {
  api('modes/aircraft').then((r) => { (r.aircraft || []).forEach((a) => MS.list.set(a.icao, a)); msRender(); }).catch(() => {});
});

SDR.onStatus.push((st) => {
  const b = $('#btn-modes');
  if (!b) return;
  b.textContent = t(st.state === 'modes' ? 'modes.stop' : 'modes.start');
  b.classList.toggle('recording', st.state === 'modes');
});

SDR.onInit.push(() => {
  $('#btn-modes').addEventListener('click', async () => {
    try {
      if (S.status && S.status.state === 'modes') await api('stop', 'POST');
      else await api('modes', 'POST', { gain: parseFloat($('#ad-gain').value) });
    } catch (e) { showBanner(e.message); }
  });
  api('modes/aircraft').then((r) => { (r.aircraft || []).forEach((a) => MS.list.set(a.icao, a)); msRender(); }).catch(() => {});
  clearInterval(MS.timer);
  MS.timer = setInterval(msRender, 5000);
  msRender();
});
