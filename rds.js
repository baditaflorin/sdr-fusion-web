// FM RDS: station name, radio text and programme type, decoded by the Go backend.
'use strict';

function rdsShow(m) {
  const st = m.station || {};
  const has = st.groups > 0;
  $('#rds-box').hidden = false;
  $('#rds-ps').textContent = st.ps || '–';
  $('#rds-rt').textContent = has ? (st.rt || '') : t('rds.wait');
  $('#rds-meta').textContent = has ? t('rds.meta', (st.pi || 0).toString(16).toUpperCase().padStart(4, '0'), st.pty_name || '', st.groups, st.blocks_good, st.blocks_bad) : '';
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
