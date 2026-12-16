// CW beacon logger: the backend steps through the beacon sub-bands, decodes each keyed carrier's Morse and keeps a log.
'use strict';

const BC = { log: [], windows: [], current: '' };

function bcRender() {
  const tb = $('#bc-tbl tbody');
  tb.textContent = '';
  BC.log.forEach((e) => {
    const tr = document.createElement('tr');
    const cells = [
      (e.hz / 1e6).toFixed(4), e.call || '–', e.locator || '–', e.snr_db.toFixed(0),
      e.keyed ? (e.wpm ? e.wpm.toFixed(0) : '') : t('beacon.steady'),
      new Date(e.last).toLocaleTimeString(), String(e.count), e.text || '',
    ];
    cells.forEach((v, i) => { const td = document.createElement('td'); td.textContent = v; if (i === 7) td.className = 'l'; tr.appendChild(td); });
    tb.appendChild(tr);
  });
  $('#bc-none').hidden = BC.log.length > 0;
  $('#bc-count').textContent = BC.log.length ? '(' + BC.log.length + ')' : '';
  $('#bc-state').textContent = BC.current ? t('beacon.listening', BC.current) : '';
}

async function bcRefresh() {
  try {
    const r = await api('beacon/state');
    BC.log = r.log || []; BC.current = r.running ? r.current : '';
    if (!BC.windows.length) bcFillWindows(r.windows || []);
  } catch (_) { return; }
  bcRender();
}

function bcFillWindows(ws) {
  BC.windows = ws;
  const box = $('#bc-wins');
  box.textContent = '';
  const saved = (Store.get('beaconwins') || '2m,70cm').split(',');
  ws.forEach((w) => {
    const l = document.createElement('label'); l.className = 'chk';
    const i = document.createElement('input'); i.type = 'checkbox'; i.value = w.id; i.checked = saved.includes(w.id);
    i.addEventListener('change', () => Store.set('beaconwins', bcWins().join(',')));
    const s = document.createElement('span'); s.textContent = w.title;
    l.append(i, s); box.appendChild(l);
  });
}
function bcWins() { return [...document.querySelectorAll('#bc-wins input:checked')].map((i) => i.value); }

SDR.onEvent.beacon = () => bcRefresh();
SDR.onEvent.beacon_state = (m) => { BC.current = m.current; bcRender(); };
SDR.onEvent.beacon_clear = () => { BC.log = []; bcRender(); };
SDR.onReconnect.push(bcRefresh);
SDR.onStatus.push((st) => {
  const b = $('#btn-beacon');
  if (!b) return;
  const on = st.state === 'beacon';
  b.textContent = t(on ? 'beacon.stop' : 'beacon.start');
  b.classList.toggle('recording', on);
  if (!on) { BC.current = ''; bcRender(); }
});

SDR.onInit.push(() => {
  $('#btn-beacon').addEventListener('click', async () => {
    try {
      if (S.status && S.status.state === 'beacon') { await api('stop', 'POST'); return; }
      const w = bcWins();
      if (!w.length) { showBanner(t('beacon.pick')); return; }
      const g = parseFloat($('#bc-gain').value), d = parseInt($('#bc-dwell').value, 10);
      await api('beacon', 'POST', { windows: w, dwell_s: d, gain: Number.isFinite(g) ? g : undefined });
    } catch (e) { showBanner(e.message); }
  });
  $('#btn-beacon-clear').addEventListener('click', () => api('beacon/clear', 'POST').catch((e) => showBanner(e.message)));
  $('#btn-beacon-csv').addEventListener('click', async () => {
    try {
      const r = await fetch('/api/beacon/csv');
      if (!r.ok) throw new Error(t('beacon.none'));
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement('a'); a.href = url; a.download = 'cw_beacons.csv'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (e) { showBanner(e.message); }
  });
  bcRefresh();
});
