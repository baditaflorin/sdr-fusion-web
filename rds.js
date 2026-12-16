// FM RDS: station name, radio text and programme type, decoded by the Go backend.
'use strict';

function rdsShow(m) {
  const st = m.station || {};
  const has = st.groups > 0;
  $('#rds-box').hidden = false;
  $('#rds-ps').textContent = st.ps || '–';
  $('#rds-rt').textContent = has ? (st.rt || '') : t('rds.wait');
  $('#rds-meta').textContent = has ? t('rds.meta', (st.pi || 0).toString(16).toUpperCase().padStart(4, '0'), st.pty_name || '', st.groups, st.blocks_good, st.blocks_bad) : '';
  rdsMore(st);
}

// Everything beyond name and text. Values are decoded radio data: only textContent.
function rdsMore(st) {
  const box = $('#rds-more');
  box.textContent = '';
  const line = (txt) => { const d = document.createElement('div'); d.className = 'hint'; d.textContent = txt; box.appendChild(d); };
  const flags = [];
  if (st.pilot_ok) flags.push(t(st.pilot_pct > 3 ? 'rds.pilot.on' : 'rds.pilot.off', st.pilot_pct.toFixed(1)));
  else if (st.stereo !== undefined) flags.push(t(st.stereo ? 'census.stereo' : 'census.mono'));
  if (st.ms) flags.push(t('census.' + st.ms));
  if (flags.length) line(flags.join(' · '));
  if (st.rtplus && st.rtplus.length) line(t('rds.rtplus', st.rtplus.map((x) => x.type + ': ' + x.text).join(' | ')));
  if (st.clock_utc) line(t('rds.clock', new Date(st.clock_utc).toISOString().replace('T', ' ').slice(0, 16), st.clock_offset_min));
  if (st.af_mhz && st.af_mhz.length) line(t('rds.af', st.af_mhz.map((f) => f.toFixed(1)).join(', ')));
  if (st.eon && st.eon.length) line(t('rds.eon', st.eon.map((e) => (e.ps || e.pi.toString(16).toUpperCase())).join(', ')));
  if (st.tmc && st.tmc.length) { const l = st.tmc[st.tmc.length - 1]; line(t('rds.tmc', st.tmc_count, l.event, l.location)); }
  if (st.oda && st.oda.length) line(t('rds.oda', st.oda.join('; ')));
  if (st.group_counts) line(t('rds.groups', Object.keys(st.group_counts).sort().map((k) => k + ':' + st.group_counts[k]).join(' ')));
}

SDR.onEvent.rds = rdsShow;
SDR.onReconnect.push(() => { api('rds/state').then((r) => { if (r.station && r.station.groups > 0) rdsShow(r); }).catch(() => {}); });

SDR.onStatus.push((st) => {
  const b = $('#btn-rds');
  if (!b) return;
  b.textContent = t(st.state === 'rds' ? 'rds.stop' : 'rds.start');
  b.classList.toggle('recording', st.state === 'rds');
});

SDR.onInit.push(() => {
  $('#btn-rds').addEventListener('click', async () => {
    try {
      if (S.status && S.status.state === 'rds') await api('stop', 'POST');
      else await api('rds', 'POST', { freq_hz: parseFloat($('#rds-freq').value) * MHZ, gain: parseFloat($('#rds-gain').value) });
    } catch (e) { showBanner(e.message); }
  });
  api('rds/state').then((r) => { if (r.station && r.station.groups > 0) rdsShow(r); }).catch(() => {});
});
