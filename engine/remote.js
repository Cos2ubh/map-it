const el = id => document.getElementById(id)
const local = location.hostname === '127.0.0.1'
const headers = {'X-Vision-AI':'1', 'X-Key':location.hash.slice(1)}
const stamp = t => Math.floor(t/60) + ':' + String(Math.floor(t%60)).padStart(2, '0')
const percent = n => Math.round(n*100) + '%'
let state = {}, revision = 0, drag, message, pending = 0
async function api(url, data) {
  const res = await fetch(url, {headers, method:data ? 'POST' : 'GET',
    body:JSON.stringify(data), signal:AbortSignal.timeout(6000)})
  const result = await res.json()
  if (!res.ok) throw Error(res.status === 403 ? 'Pair again on the computer.' : result.error)
  return result
}
function draw(s) {
  state = s
  el('link').textContent = s.live ? '● Connected' : '○ Offline'
  el('link').className = s.live ? 'live' : ''
  document.querySelector('fieldset').disabled = !s.live || !s.ready || s.busy
  el('fields').hidden = !local || !s.live || s.ready || s.busy
  document.querySelector('fieldset').hidden = !el('fields').hidden
  el('phase').textContent = s.busy ? 'Measuring' : s.view === 'show' ? s.mode : s.view || 'Standby'
  el('title').textContent = s.title || 'Output'
  el('note').textContent = message || s.error || (!s.live ? 'Open the output tab on the computer.' :
    s.busy ? 'Playback locked during capture.' :
    !s.visible ? 'Output tab hidden.' :
    !s.ready ? 'Waiting for the room scan and projection check.' :
    s.audio === 'suspended' ? 'Click the output to enable audio.' :
    !s.full ? 'Press F on the output to enter fullscreen.' :
    s.projector && String(s.projector) !== String(s.pixels) ? 'Output size differs from map.' : '')
  el('play').textContent = ({playing:'Pause',paused:'Resume',finished:'Replay'})[s.mode] || 'Play'
  el('mute').textContent = s.muted ? 'Unmute' : 'Mute'
  el('mute').setAttribute('aria-pressed', !!s.muted)
  el('pixels').textContent = s.pixels?.join(' × ') || '—'
  el('full').textContent = s.live ? (s.full ? 'Fullscreen' : 'Windowed') : '—'
  el('fps').textContent = (s.fps || 0) + ' fps'
  el('audio').textContent = s.audio === 'silent' ? 'Silent' :
    s.audio ? 'Audio ' + s.audio + ' · RMS ' + (s.rms || 0).toFixed(3) : '—'
  if (drag !== 'seek') {
    el('pos').textContent = stamp(s.time || 0)
    el('end').textContent = s.duration === null ? '∞' : stamp(s.duration || 0)
    el('seek').max = s.duration ?? Math.max(60, Math.ceil((s.time+20)/60)*60)
    el('seek').value = s.time || 0
  }
  for (const [key,label] of [['brightness','light'],['volume','level']]) {
    if (drag === key || s[key] == null) continue
    el(key).value = s[key]
    el(label).textContent = percent(s[key])
  }
}
async function refresh(action, value) {
  if (!action && pending) return
  pending++
  const id = ++revision
  try {
    const data = await (action ? api('/command', {action,value}) : api('/status'))
    if (id === revision) { if (action) message = ''; draw(data) }
  } catch (error) {
    if (id !== revision) return
    message = error.message
    draw(action ? state : {})
    message = ''
  } finally { pending-- }
}
el('play').onclick = () => refresh(state.mode === 'playing' ? 'pause' : 'play')
for (const key of ['restart','stop','mute','test','swap','black']) el(key).onclick = () => refresh(key)
for (const [key,label] of [['seek','pos'],['brightness','light'],['volume','level']]) {
  const input = el(key)
  input.oninput = () => {
    drag = key
    el(label).textContent = key === 'seek' ? stamp(+input.value) : percent(+input.value)
  }
  input.onchange = () => { drag = null; refresh(key, +input.value) }
  input.onpointercancel = () => { drag = null }
}
if (local) api('/pair').then(({url,qr}) => {
  if (!url) return
  const link = document.querySelector('a')
  link.href = link.textContent = url
  document.querySelector('img').src = qr
  el('phone').hidden = false
  el('phone').onclick = () => { el('pair').hidden = !el('pair').hidden }
}).catch(console.warn)
refresh()
setInterval(() => refresh(), 350)
