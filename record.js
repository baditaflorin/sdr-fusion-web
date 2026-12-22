// Recording: audio (WAV) while listening, raw IQ capture with live progress, and the list of
// recordings with download and delete.
'use strict';

const MB = 1e6;
const fmtSize = (b) => (b >= 1e9 ? (b / 1e9).toFixed(2) + ' GB' : b >= 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' kB');

// ---------- audio recording ----------
function updateAudioRec(st) {
  const rec = st.recording && st.recording.kind === 'audio' ? st.recording : null;
  const b = $('#btn-rec');
  b.disabled = st.state !== 'listen';
  b.classList.toggle('recording', !!rec);
  b.textContent = t(rec ? 'rec.audio.stop' : 'rec.audio.start');
  $('#rec-note').textContent = rec ? t('rec.audio.now', rec.file) : '';
}

async function toggleAudioRec() {
  const on = S.status && S.status.recording && S.status.recording.kind === 'audio';
  try { await api('record', 'POST', { kind: 'audio', action: on ? 'stop' : 'start' }); } catch (e) { showBanner(e.message); }
}

// ---------- IQ recording ----------
function iqBytes() { return parseInt($('#iq-rate').value, 10) * 2 * (parseFloat($('#iq-secs').value) || 0); }
function updateIqSize() {
  const b = iqBytes();
  $('#iq-size').textContent = t('rec.iq.size', fmtSize(b));
  $('#iq-size').classList.toggle('warn', b > 1 << 30);
}

function setIqProgress(done, total, pct, file) {
  const busy = total > 0;
  $('#iq-prog').hidden = !busy;
  if (!busy) return;
  const p = pct !== undefined ? pct : (done / total) * 100;
  $('#iq-bar').style.width = p.toFixed(1) + '%';
  $('#iq-txt').textContent = t('rec.iq.progress', p.toFixed(0), (done / MB).toFixed(1), (total / MB).toFixed(1), file || '');
}

async function startIq() {
  try {
    await api('record', 'POST', {
      kind: 'iq', action: 'start', freq_hz: parseFloat($('#iq-freq').value) * MHZ,
      rate_hz: parseInt($('#iq-rate').value, 10), seconds: parseFloat($('#iq-secs').value),
      gain: parseFloat($('#iq-gain').value),
    });
  } catch (e) { showBanner(e.message); }
}

// ---------- recordings list ----------
async function loadRecordings() {
  let r;
  try { r = await api('recordings'); } catch (e) { return; }
  const tb = $('#rectbl tbody');
  tb.innerHTML = '';
  $('#rec-dir').textContent = r.dir ? t('rec.list.dir', r.dir) : '';
  if (!r.recordings.length) {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td class="empty" colspan="6">${t('rec.list.none')}</td>`;
    tb.appendChild(tr);
    return;
  }
  for (const e of r.recordings) {
    const m = e.meta || {};
    const parts = [];
    if (m.freq_hz) parts.push((m.freq_hz / MHZ).toFixed(3) + ' MHz');
    if (e.kind === 'audio' && m.mode) parts.push(String(m.mode).toUpperCase());
    if (e.kind === 'iq' && m.sample_rate) parts.push((m.sample_rate / 1e6).toFixed(3) + ' MS/s');
    if (m.seconds) parts.push(m.seconds.toFixed(1) + ' s');
    if (m.partial) parts.push(t('rec.list.partial'));
    const tr = document.createElement('tr');
    const name = document.createElement('td'); name.className = 'l'; name.textContent = e.name;
    const kind = document.createElement('td'); kind.className = 'l'; kind.textContent = e.kind === 'iq' ? 'IQ (cu8)' : e.kind === 'picture' ? 'PNG' : 'WAV';
    const size = document.createElement('td'); size.textContent = fmtSize(e.bytes);
    const when = document.createElement('td'); when.className = 'l'; when.textContent = new Date(e.modified).toLocaleString();
    const info = document.createElement('td'); info.className = 'l'; info.textContent = parts.join(' · ');
    const act = document.createElement('td'); act.className = 'l';
    const dl = document.createElement('a'); dl.href = '/rec/' + encodeURIComponent(e.name); dl.textContent = t('rec.list.download'); dl.className = 'btnlink';
    const del = document.createElement('button'); del.className = 'small'; del.textContent = t('rec.list.delete');
    del.addEventListener('click', async () => {
      if (!confirm(t('rec.list.confirm', e.name))) return;
      try { await api('recordings/delete', 'POST', { name: e.name }); } catch (err) { showBanner(err.message); }
    });
    act.append(dl, ' ', del);
    tr.append(name, kind, size, when, info, act);
    tb.appendChild(tr);
  }
}

// ---------- wiring ----------
SDR.onStatus.push((st) => {
  updateAudioRec(st);
  const iq = st.state === 'record';
  $('#btn-iq').disabled = iq;
  $('#btn-iq-stop').disabled = !iq;
  if (iq) setIqProgress(st.rec_done_bytes || 0, st.rec_total_bytes || 0, undefined, st.recording ? st.recording.file : '');
});

SDR.onEvent.record = (m) => {
  if (m.kind === 'iq') {
    setIqProgress(m.done_bytes, m.total_bytes, m.percent, m.file);
    if (m.state === 'done') $('#iq-txt').textContent = t(m.partial ? 'rec.iq.stopped' : 'rec.iq.done', m.file);
  }
};
SDR.onEvent.recordings = () => loadRecordings();
SDR.onReconnect.push(loadRecordings);

SDR.onInit.push(() => {
  $('#btn-rec').addEventListener('click', toggleAudioRec);
  $('#btn-iq').addEventListener('click', startIq);
  $('#btn-iq-stop').addEventListener('click', () => api('record', 'POST', { kind: 'iq', action: 'stop' }).catch((e) => showBanner(e.message)));
  ['#iq-rate', '#iq-secs'].forEach((s) => $(s).addEventListener('input', updateIqSize));
  $('#iq-use-listen').addEventListener('click', () => { $('#iq-freq').value = $('#ls-freq').value; Persist.save($('#iq-freq')); });
  updateIqSize();
  loadRecordings();
});
