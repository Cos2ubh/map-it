// The launcher page: lists the shows and follows the launcher's state twice a second. The list is
// rebuilt whenever anything in shows/ or the scan changes on disk. YouTube shows play right here,
// through YouTube's IFrame Player API, and this page reports the song's clock to the launcher.
const $ = s => document.querySelector(s)
const list = $('#list'), statusEl = $('#status')
const ICON = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.2v13.6c0 .8.9 1.3 1.6.9l10.6-6.8a1 1 0 0 0 0-1.8L9.6 4.3C8.9 3.9 8 4.4 8 5.2Z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect fill="currentColor" x="6" y="4.5" width="4.2" height="15" rx="1.3"/><rect fill="currentColor" x="13.8" y="4.5" width="4.2" height="15" rx="1.3"/></svg>',
}
const SCENE_NAMES = {breakdn: 'breakdown', machinegun: 'machine gun', rampage2: 'rampage again'}
let lib = null, state = {phase: 'idle'}, version = null, offline = false, busy = false, ui = null
const rows = new Map(), chips = new Map()

// ---------- YouTube in this page ----------
// The launcher asks the page that pressed Play to host the player (state.player). That page shows the
// video, reports its clock about 4 times a second, and the projector show follows it.
const client = crypto.randomUUID?.() ?? String(Math.random()).slice(2)
const stage = $('#stage'), video = $('#video')
const yt = {api: null, player: null, videoId: null, seq: -1, rseq: 0, lastT: -1, lastState: null, moved: 0, error: null}
const embedded = show => show?.music.source === 'youtube' && show.music.player !== 'chrome'
function loadApi() {
  yt.api ??= new Promise(done => {
    window.onYouTubeIframeAPIReady = () => done(window.YT)
    document.head.append(Object.assign(document.createElement('script'), {src: 'https://www.youtube.com/iframe_api'}))
  })
  return yt.api
}
function dropPlayer() {
  try { yt.player?.destroy() } catch {}
  Object.assign(yt, {player: null, videoId: null})
  video.replaceChildren()
  stage.hidden = true
}
async function playerFor(videoId, volume) {
  if (yt.player && yt.videoId === videoId) return yt.player
  dropPlayer()
  const YTA = await loadApi()
  const mount = document.createElement('div')
  video.replaceChildren(mount)
  stage.hidden = false
  Object.assign(yt, {videoId, error: null})
  yt.player = await new Promise(done => {
    const p = new YTA.Player(mount, {videoId, width: 356, height: 200, playerVars: {playsinline: 1, rel: 0, origin: location.origin},
      events: {onReady: () => { p.unMute(); p.setVolume(Math.round(volume * 100)); done(p) }, onError: e => { yt.error = e.data }}})
  })
  return yt.player
}
let applying = Promise.resolve()
function applyPlayer(cmd) {
  if (!cmd || cmd.host !== client) { if (yt.player) dropPlayer(); yt.seq = cmd?.seq ?? -1; return }
  if (cmd.seq === yt.seq) return
  yt.seq = cmd.seq
  applying = applying.then(async () => {
    if (cmd.want === 'stop') return dropPlayer()
    const p = await playerFor(cmd.videoId, cmd.volume)
    if (cmd.want === 'play') { if (cmd.from != null) p.seekTo(cmd.from, true); p.playVideo() }
    else if (cmd.want === 'pause') p.pauseVideo()
  }).catch(error => console.warn(error))
}
setInterval(() => {                     // the song's clock, for the launcher to keep the show on
  const p = yt.player
  if (!p?.getCurrentTime) return
  const t = p.getCurrentTime(), s = p.getPlayerState(), now = performance.now()
  if (t !== yt.lastT || s !== yt.lastState) Object.assign(yt, {moved: now, lastT: t, lastState: s})
  const stalled = s === 1 && now - yt.moved > 700          // "playing" but the clock stands still: an ad or a stall
  fetch('/api/yt', {method: 'POST', headers: {'X-Shows': '1', 'Content-Type': 'application/json'},
    body: JSON.stringify({client, seq: ++yt.rseq, t, state: s, stalled, error: yt.error})}).catch(() => {})
}, 250)

const clock = s => s == null || !isFinite(s) ? '–:––' : Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0')
const musicLabel = m => m.source === 'youtube' ? 'YouTube' + (m.by ? ' · ' + m.by : '')
  : m.source === 'generated' ? 'Built-in music' : m.source === 'track' ? 'Your track' : 'Silent'
function sceneAt(show, t) {
  if (t == null) return ''
  if (show.solo && t >= show.solo[0] && t < show.solo[1]) return 'hero solo'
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
    info.append(h2, el('p', 'meta', [clock(Math.round(show.duration)), musicLabel(show.music), show.quick ? 'Quick show' : null].filter(Boolean).join('  ·  ')))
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
  // songs from the playlist that don't have a show yet
  const inbox = $('#inbox'), ilist = $('#inbox-list'), pl = lib.playlist
  ilist.replaceChildren()
  chips.clear()
  inbox.hidden = !pl
  if (pl) {
    $('#pl-name').textContent = pl.name || 'Claude'
    $('#inbox-hint').textContent = !pl.found
      ? 'Make a playlist called "Claude" on YouTube or YouTube Music and add songs. They show up here, and each one becomes a show.'
      : !lib.inbox.length ? 'Every song in the playlist has its show. Add more and they show up here.'
      : 'Waiting for their show. Each song is first listened to silently, so its show can follow the beats.'
    for (const song of lib.inbox) {
      const li = el('li', 'song'), info = el('div'), chip = el('span', 'chip')
      info.append(el('b', null, song.title), el('small', null, [song.artist, song.seconds ? clock(song.seconds) : null].filter(Boolean).join('  ·  ')))
      li.append(el('div', 'tile', (song.title || '?').trim()[0]?.toUpperCase() ?? '?'), info, chip)
      ilist.append(li)
      chips.set(song.videoId, {chip, song})
    }
  }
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
  $('#stage-title').textContent = current?.title ?? ''
  // one calm line of status
  let text = 'Pick a show. It plays on the projector.', cls = ''
  if (offline) { text = 'The launcher isn\'t running. Start it with Shows.cmd or npm run shows.'; cls = 'error' }
  else if (state.phase === 'starting') text = state.step || 'Getting ready'
  else if (state.phase === 'error') { text = (current ? current.title + ': ' : '') + state.error; cls = 'error' }
  else if (state.phase === 'playing') text = state.step || current.title + ' is playing on the projector'
  else if (state.phase === 'paused') text = current.title + ' is paused'
  else if (state.phase === 'ended') text = current.title + ' finished. Play it again or pick another.'
  if (state.warn && ['playing', 'paused'].includes(state.phase)) { text = state.warn; cls = 'warn' }
  if (state.warm && ['idle', 'ended'].includes(state.phase))
    text = 'Getting ' + state.warm.title + ' ready so it starts instantly (' + state.warm.left + ' left). You can press Play any time.'
  statusEl.className = 'status ' + cls
  statusEl.replaceChildren(document.createTextNode(text))
  if (state.phase === 'starting') statusEl.append(el('span', 'dots'))
  for (const r of rows.values()) r.button.disabled = offline || r.show.missing.length > 0
  for (const [id, {chip, song}] of chips) {
    const busy = state.job?.kind === 'analyse' && state.job.videoId === id
    chip.className = 'chip' + (busy ? ' busy' : song.analysed ? ' ready' : '')
    chip.textContent = busy ? 'Listening…' : song.analysed ? 'Ready for its show' : 'Waiting'
  }
}

async function toggle(id) {
  if (busy) return
  const show = lib.shows.find(s => s.id === id), mine = state.id === id
  if (embedded(show)) {                 // inside the click, so the browser lets YouTube play sound
    loadApi()
    if (mine && yt.player && state.player?.host === client) {
      if (state.phase === 'playing') yt.player.pauseVideo()
      else if (state.phase === 'paused') yt.player.playVideo()
    }
  }
  busy = true
  try {
    const playing = state.id === id && state.phase === 'playing'
    if (!playing) state = {...state, id, phase: 'starting', step: 'Getting ready', error: null}
    paint()
    state = await api(playing ? '/api/pause' : '/api/play', {id, client})
    applyPlayer(state.player)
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
    applyPlayer(next.player)
    // new launcher code: reload, unless this page is playing the music right now
    ui ??= next.ui
    if (next.ui !== ui && !(yt.player && yt.player.getPlayerState?.() === 1)) location.reload()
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
fetch('/api/refresh', {method: 'POST', headers: {'X-Shows': '1'}}).catch(() => {})   // look at the playlist soon
poll()
