// AIS ship transponders (161.975 / 162.025 MHz). Decoding is done by the Go backend; this renders /api/ais/* and SSE "ais".
// Ship names, call signs and destinations are free text from the radio: they only ever go through textContent.
'use strict';

const AI = { list: new Map(), timer: null };

function aiClass(c) {
  const k = 'ais.class.' + c;
  return c && t(k) !== k ? t(k) : c || '–';
}

function aiRender() {
  const rows = [...AI.list.values()].sort((a, b) => new Date(b.last) - new Date(a.last));
  moreFill($('#ai-tbl'), rows.map((v) => {
    const mv = typeof v.sog_kn === 'number'
      ? Units.speed(v.sog_kn) + (typeof v.cog === 'number' ? ' · ' + Math.round(v.cog) + '°' : '') : '–';
    const country = v.country ? ((v.flag ? v.flag + ' ' : '') + v.country) : '–';
    return [
      String(v.mmsi), v.name || '–', country,
      v.ship_type_text || v.aton_text || aiClass(v.class),
      morePos(v.lat, v.lon), mv, v.destination || '–', moreAgo(v.last),
    ];
  }));
  $('#ai-count').textContent = rows.length ? t('more.count', rows.length) : '';
  $('#ai-none').hidden = rows.length > 0;
}
const aiRenderSoon = moreThrottle(aiRender, 500); // AIS can deliver several messages a second

function aiLoad() {
  return api('ais/vessels').then((r) => { (r.vessels || []).forEach((v) => AI.list.set(v.mmsi, v)); aiRender(); }).catch(() => {});
}

SDR.onEvent.ais = (m) => { if (m.vessel) { AI.list.set(m.vessel.mmsi, m.vessel); aiRenderSoon(); } };
SDR.onEvent.ais_clear = () => { AI.list.clear(); aiRender(); };
SDR.onReconnect.push(aiLoad);

SDR.onStatus.push((st) => {
  const b = $('#btn-ais');
  if (!b) return;
  b.textContent = t(st.state === 'ais' ? 'ais.stop' : 'ais.start');
  b.classList.toggle('recording', st.state === 'ais');
});

SDR.onInit.push(() => {
  $('#btn-ais').addEventListener('click', async () => {
    try {
      if (S.status && S.status.state === 'ais') await api('stop', 'POST');
      else await api('ais', 'POST', { gain: parseFloat($('#ai-gain').value) });
    } catch (e) { showBanner(e.message); }
  });
  $('#btn-ais-clear').addEventListener('click', () => api('ais/clear', 'POST').catch((e) => showBanner(e.message)));
  aiLoad();
  clearInterval(AI.timer);
  AI.timer = setInterval(aiRender, 5000);
  aiRender();
});

Units.watch(() => aiRender());
