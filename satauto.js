// Satellites tab, Passes sub-tab: "Start by itself at the pass" (the pass scheduler of the server) and the small interface the other
// satellite tabs use (window.SatUI). Loaded after sat.js, which owns the selected pass (SAT.sel).
//
// State machine (all of it lives on the server, this page only shows it and sends two commands, arm and cancel):
//   idle -> armed -> running -> done | released | ended      armed -> missed | failed      any -> cancelled
// A new "arm" replaces the old schedule. The buttons follow the state: Arm is off while a request is in flight or while
// the frequency / pass is missing; Cancel is on only while armed or running.
'use strict';

addStrings({
  'sat.auto.h': 'Start by itself at the pass',
  'sat.auto.what': 'What to do',
  'sat.auto.listen': 'Listen (follow the Doppler shift)',
  'sat.auto.aprs': 'Packets (APRS, 1200 baud: the ISS)',
  'sat.auto.apt': 'Weather picture (NOAA APT)',
  'sat.auto.lrpt': 'Weather picture (Meteor LRPT)',
  'sat.auto.mode': 'Mode',
  'sat.auto.repeat': 'Also do every later pass',
  'sat.auto.preempt': 'Take the radio from what is running',
  'sat.auto.arm': 'Arm for the selected pass',
  'sat.auto.cancel': 'Cancel',
  'sat.auto.help': 'The radio starts a little before the satellite rises, follows it, and stops after it sets. Only the job it started is ever stopped or retuned: if you start something else or tune by hand, it lets go. The server must stay on.',
  'sat.auto.need': 'Pick a pass in the list and a signal frequency first.',
  'sat.auto.st.idle': 'Nothing is scheduled.',
  'sat.auto.st.armed': '{0} is armed for {1} (peak {2}°). Starts in {3}.',
  'sat.auto.st.running': '{0} is running until {1}. Tuned to {2} MHz ({3} retunes).',
  'sat.auto.st.running.fixed': '{0} is running until {1}, on {2} MHz.',
  'sat.auto.st.done': 'The pass is done. The radio was stopped.',
  'sat.auto.st.missed': 'The pass was missed: {0}.',
  'sat.auto.st.released': 'Let go of the radio: {0}.',
  'sat.auto.st.ended': 'The job ended before the pass was over.',
  'sat.auto.st.failed': 'Could not start: {0}.',
  'sat.auto.st.cancelled': 'Cancelled.',
  'sat.auto.again': 'Next: {0} at {1}.',
});

const SATAUTO = { st: { state: 'idle' }, busy: false };

ExtUI.card({
  tab: 'sat', sub: 'passes', side: 'aside', id: 'sat-auto', title: 'sat.auto.h',
  html: '<label><span data-i18n="sat.auto.what"></span><select id="sat-auto-act"><option value="listen" data-i18n="sat.auto.listen"></option>' +
    '<option value="aprs" data-i18n="sat.auto.aprs"></option><option value="apt" data-i18n="sat.auto.apt"></option><option value="lrpt" data-i18n="sat.auto.lrpt"></option></select></label>' +
    '<label id="sat-auto-modew"><span data-i18n="sat.auto.mode"></span><select id="sat-auto-mode"><option value="nfm">NFM</option><option value="wfm">WFM</option><option value="am">AM</option><option value="usb">USB</option><option value="lsb">LSB</option></select></label>' +
    '<label class="chk"><span data-i18n="sat.auto.repeat"></span><input id="sat-auto-repeat" type="checkbox"></label>' +
    '<label class="chk"><span data-i18n="sat.auto.preempt"></span><input id="sat-auto-preempt" type="checkbox"></label>' +
    '<div class="btns"><button id="btn-sat-auto" class="primary" data-i18n="sat.auto.arm"></button><button id="btn-sat-auto-x" data-i18n="sat.auto.cancel"></button></div>' +
    '<div id="sat-auto-st" style="margin-top:8px;font-weight:600"></div><div id="sat-auto-next" class="hint"></div><div class="hint" data-i18n="sat.auto.help"></div>',
});

function satAutoWhen(iso) { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' }); }
function satAutoIn(iso) {
  const s = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
  if (!Number.isFinite(s)) return '';
  if (s <= 0) return '0 s';
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return h ? h + ' h ' + m + ' min' : m ? m + ' min ' + (s % 60) + ' s' : s + ' s';
}

function satAutoRender() {
  const st = SATAUTO.st, out = $('#sat-auto-st');
  if (!out) return;
  const name = st.name || ('#' + st.sat);
  let txt = '';
  switch (st.state) {
    case 'armed': txt = t('sat.auto.st.armed', name, satAutoWhen(st.aos), Math.round(st.max_el_deg || 0), satAutoIn(st.aos)); break;
    case 'running': {
      const mhz = ((st.tune_hz || st.f_hz) / 1e6).toFixed(4);
      txt = st.doppler ? t('sat.auto.st.running', name, satAutoWhen(st.los), mhz, st.retunes || 0) : t('sat.auto.st.running.fixed', name, satAutoWhen(st.los), mhz);
      break;
    }
    case 'done': txt = t('sat.auto.st.done'); break;
    case 'missed': txt = t('sat.auto.st.missed', st.message || ''); break;
    case 'released': txt = t('sat.auto.st.released', st.message || ''); break;
    case 'ended': txt = t('sat.auto.st.ended'); break;
    case 'failed': txt = t('sat.auto.st.failed', st.message || ''); break;
    case 'cancelled': txt = t('sat.auto.st.cancelled'); break;
    default: txt = t('sat.auto.st.idle');
  }
  out.textContent = txt;
  // a repeating schedule that is waiting for its next pass
  $('#sat-auto-next').textContent = st.repeat && st.state === 'armed' && st.passes_done ? t('sat.auto.again', name, satAutoWhen(st.aos)) : '';
  const live = st.state === 'armed' || st.state === 'running';
  const ready = !!(SAT.sel && satFreq());
  $('#btn-sat-auto').disabled = SATAUTO.busy || !ready;
  $('#btn-sat-auto-x').disabled = SATAUTO.busy || !live;
  $('#sat-auto-modew').hidden = $('#sat-auto-act').value !== 'listen';
}

async function satAutoLoad() {
  try { SATAUTO.st = await api('sat/auto'); } catch (_) { return; }
  satAutoRender();
}

async function satAutoArm() {
  if (SATAUTO.busy) return;
  const p = SAT.sel, f = satFreq(), pos = satPos();
  if (!p || !f) { showBanner(t('sat.auto.need')); return; }
  const act = $('#sat-auto-act').value;
  const body = { sat: p.norad_id, action: act, f_hz: Math.round(f), min_el: parseFloat($('#sat-minel').value) || 10,
    repeat: $('#sat-auto-repeat').checked, preempt: $('#sat-auto-preempt').checked };
  if (act === 'listen') body.mode = $('#sat-auto-mode').value;
  if (pos) { body.lat = pos.lat; body.lon = pos.lon; body.alt = pos.alt; }
  SATAUTO.busy = true; satAutoRender();
  try { SATAUTO.st = await api('sat/auto', 'POST', body); } catch (e) { showBanner(e.message); }
  SATAUTO.busy = false; satAutoRender();
}

async function satAutoCancel() {
  if (SATAUTO.busy) return;
  SATAUTO.busy = true; satAutoRender();
  try { SATAUTO.st = await api('sat/auto/cancel', 'POST'); } catch (e) { showBanner(e.message); }
  SATAUTO.busy = false; satAutoRender();
}

// What the other satellite tabs ask of the pass list.
window.SatUI = {
  // the pass chosen in the list, or null
  selectedPass() {
    const p = typeof SAT !== 'undefined' && SAT.sel;
    return p ? { norad: p.norad_id, name: p.name, aos: p.aos } : null;
  },
  // predicted Doppler shift of a carrier on f0 for the selected pass: [{t_ms, hz}]
  async predictedDoppler(o) {
    const p = typeof SAT !== 'undefined' && SAT.sel, q = satQ();
    if (!p || !q || !o || !(o.f0_hz > 0)) return null;
    const from = Math.floor(o.from_ms / 1000), to = Math.ceil(o.to_ms / 1000);
    if (!(to > from) || to - from > 3 * 3600) return null;
    const m = await api('sat/doppler?sat=' + p.norad_id + '&' + q + '&f=' + Math.round(o.f0_hz) + '&from=' + from + '&to=' + to + '&step=' + Math.max(1, Math.ceil((to - from) / 300)));
    return (m.points || []).map((x) => ({ t_ms: new Date(x.t).getTime(), hz: x.shift_hz }));
  },
};

SDR.onEvent.satauto = (m) => { SATAUTO.st = m; satAutoRender(); };
SDR.onInit.push(() => {
  $('#btn-sat-auto').addEventListener('click', satAutoArm);
  $('#btn-sat-auto-x').addEventListener('click', satAutoCancel);
  $('#sat-auto-act').addEventListener('change', satAutoRender);
  $('#sat-f').addEventListener('input', satAutoRender);
  $('#sat-sig').addEventListener('change', satAutoRender);
  $('#sat-tbl').addEventListener('click', () => setTimeout(satAutoRender, 0));
  satAutoLoad();
  setInterval(satAutoRender, 1000); // the countdown
});
SDR.onReconnect.push(satAutoLoad);
