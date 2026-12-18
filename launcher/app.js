// The launcher page: lists the shows and follows the launcher's state twice a second. The list is
// rebuilt whenever anything in shows/ or the scan changes on disk.
const $ = s => document.querySelector(s)
const list = $('#list'), statusEl = $('#status')
const ICON = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.2v13.6c0 .8.9 1.3 1.6.9l10.6-6.8a1 1 0 0 0 0-1.8L9.6 4.3C8.9 3.9 8 4.4 8 5.2Z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect fill="currentColor" x="6" y="4.5" width="4.2" height="15" rx="1.3"/><rect fill="currentColor" x="13.8" y="4.5" width="4.2" height="15" rx="1.3"/></svg>',
}
const SCENE_NAMES = {breakdn: 'breakdown', machinegun: 'machine gun', rampage2: 'rampage again'}
let lib = null, state = {phase: 'idle'}, version = null, offline = false, busy = false
const rows = new Map()

const clock = s => s == null || !isFinite(s) ? '–:––' : Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0')
const musicLabel = m => m.source === 'youtube' ? 'YouTube' + (m.by ? ' · ' + m.by : '')
  : m.source === 'generated' ? 'Built-in music' : m.source === 'track' ? 'Your track' : 'Silent'
function sceneAt(show, t) {
  if (t == null) return ''
  if (show.solo && t >= show.solo[0] && t < show.solo[1]) return 'bottle solo'
  const s = show.scenes.find(x => t >= x.from && t < x.to)
  return s ? SCENE_NAMES[s.name] ?? s.name : ''
}
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e }

async function api(path, body) {
  const res = await fetch(path, body === undefined ? {} : {method: 'POST', body: JSON.stringify(body),
    headers: {'X-Shows': '1', 'Content-Type': 'application/json'}})
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw Error(json.error || res.statusText)
  return json
}

function build() {
  list.replaceChildren()
  rows.clear()
  for (const show of lib.shows) {
    const li = el('li', 'show')
    show.colors.forEach((c, i) => li.style.setProperty('--c' + (i + 1), c))
    const poster = el('div', 'poster')
    poster.append(el('b', null, show.glyph || show.title[0]))
    const info = el('div', 'info')
    const h2 = el('h2', null, show.title)
    if (show.subtitle) h2.append(el('small', null, show.subtitle))
    info.append(h2, el('p', 'meta', [clock(Math.round(show.duration)), musicLabel(show.music)].join('  ·  ')))
    if (show.tagline) info.append(el('p', 'tag', show.tagline))
    if (show.missing.length) info.append(el('p', 'missing', 'Needs ' + show.missing.join(', ') + ' on this computer'))
    const now = el('div', 'now'), bar = el('div', 'bar'), fill = el('i'), times = el('div', 'clock')
    const pos = el('span'), scene = el('em'), end = el('span', null, clock(Math.round(show.duration)))
    bar.append(fill)
    times.append(pos, scene, end)
    now.append(bar, times)
    info.append(now)
    const button = el('button', 'pp')
    button.type = 'button'
    button.disabled = show.missing.length > 0
    button.addEventListener('click', () => toggle(show.id))
    li.append(poster, info, button)
    list.append(li)
    rows.set(show.id, {li, fill, pos, scene, button, show})
  }
  const s = lib.scan, scan = $('#scan')
  scan.classList.toggle('bad', !s.approved || !s.texture)
  scan.lastElementChild.textContent = !s.approved ? 'No approved scan' : !s.texture ? 'Scan ' + s.series + ' · no room texture'
    : 'Scan ' + s.series + '  ·  ' + s.objects + ' objects'
  $('#synced').textContent = 'Synced with shows/ at ' + new Date().toTimeString().slice(0, 5)
}

function paint() {
  const current = lib?.shows.find(s => s.id === state.id)
  for (const [id, r] of rows) {
    const mine = id === state.id && state.phase !== 'idle'
    const phase = mine ? state.phase : 'idle'
    r.li.className = 'show' + (mine ? ' current ' + phase : '')
    const showPause = phase === 'playing'
    r.button.innerHTML = showPause ? ICON.pause : ICON.play
    r.button.setAttribute('aria-label', (showPause ? 'Pause ' : 'Play ') + r.show.title)
    if (mine && state.time != null && r.show.duration) {
      r.fill.style.width = Math.min(100, state.time / r.show.duration * 100) + '%'
      r.pos.textContent = clock(state.time)
      r.scene.textContent = sceneAt(r.show, state.time)
    } else if (!mine || phase === 'starting') {
      r.fill.style.width = '0%'
      r.pos.textContent = phase === 'starting' ? '' : clock(0)
      r.scene.textContent = ''
    }
  }
  // ambient glow follows the current show
  if (current && ['playing', 'paused', 'starting'].includes(state.phase)) {
    current.colors.forEach((c, i) => document.body.style.setProperty('--c' + (i + 1), c))
    document.body.dataset.live = ''
  } else delete document.body.dataset.live
  // one calm line of status
  let text = 'Pick a show. It plays on the projector.', cls = ''
  if (offline) { text = 'The launcher isn\'t running. Start it with Shows.cmd or npm run shows.'; cls = 'error' }
  else if (state.phase === 'starting') text = state.step || 'Getting ready'
  else if (state.phase === 'error') { text = (current ? current.title + ': ' : '') + state.error; cls = 'error' }
  else if (state.phase === 'playing') text = state.step || current.title + ' is playing on the projector'
  else if (state.phase === 'paused') text = current.title + ' is paused'
  else if (state.phase === 'ended') text = current.title + ' finished. Play it again or pick another.'
  if (state.warn && ['playing', 'paused'].includes(state.phase)) { text = state.warn; cls = 'warn' }
  statusEl.className = 'status ' + cls
  statusEl.replaceChildren(document.createTextNode(text))
  if (state.phase === 'starting') statusEl.append(el('span', 'dots'))
  for (const r of rows.values()) r.button.disabled = offline || r.show.missing.length > 0
}

async function toggle(id) {
  if (busy) return
  busy = true
  try {
    const playing = state.id === id && state.phase === 'playing'
    if (!playing) state = {...state, id, phase: 'starting', step: 'Getting ready', error: null}
    paint()
    state = await api(playing ? '/api/pause' : '/api/play', {id})
  } catch (error) {
    state = {...state, phase: 'error', error: error.message}
  } finally { busy = false; paint() }
}

async function poll() {
  try {
    const next = await api('/api/state')
    offline = false
    if (next.version !== version) {
      lib = await api('/api/library')
      version = lib.version
      build()
    }
    if (!busy) state = next
  } catch { offline = true }
  if (lib) paint()
  setTimeout(poll, 500)
}

addEventListener('keydown', event => {
  if (event.code !== 'Space' || event.repeat || event.target.closest?.('button')) return
  event.preventDefault()
  const id = state.id ?? lib?.shows[0]?.id
  if (id) toggle(id)
})
poll()
