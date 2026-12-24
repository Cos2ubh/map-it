// Analyse several YouTube songs at once, faster than real time, without touching the show's YouTube tab.
//   node tools/analyze-many.mjs <url-or-videoId...> [--rate 2] [--out .run/inbox] [--max 5] [--no-python]
// Each song gets its own window + tab in the Premium YouTube Chrome (DevTools 9334). The tab is silent by
// construction: from the page's first moment every <video>/<audio> is routed into a Web Audio graph that has
// no path to the speakers, so whatever YouTube does with its volume nothing is heard. The song plays at
// --rate (YouTube Premium allows up to 4x) with preservesPitch off, i.e. plain resampling; the graph runs at
// 48 kHz x rate, so an AudioWorklet sees exactly the samples a 1x pass sees at 48 kHz and computes the same
// features as tools/yt.mjs analyze (rms + 32 log bands, Blackman 2048-point FFT) every 10 ms of SONG time.
// Nothing is downloaded or recorded: only those features leave the page. Frames are stamped on the audio clock
// and mapped to song time through (audio clock, video.currentTime) pairs, so times are real song seconds.
// Writes <out>/<videoId>/features.json + info.json, then runs tools/analyze_features.py (song.json, drums.json,
// plot.png) for each song in parallel. One failing song doesn't stop the others; one line per song at the end.
// Safety: each tab is listed by its DevTools target id in .run/analysis-tabs/<pid>.json before it loads anything,
// and marked "visionai=analyze" in its URL (YouTube strips it while loading; the tab puts it back within ~0.1 s), so
// the launcher, ytsync, yt.mjs and playlist.mjs never take it for the show's tab (yt-busy.mjs isAnalysisPage).
// This tool never attaches to any tab but its own, so it may run while a show plays. Each page stops itself if
// this process dies; the next run closes such leftovers. The tabs never save YouTube's quality/volume choices.
import os from 'node:os'
import {spawn} from 'node:child_process'
import {existsSync, mkdirSync, readFileSync, writeFileSync, appendFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {ANALYSIS_MARK, alive, registerAnalysisTab, unregisterAnalysisTab, analysisTabs, dropAnalysisList} from './yt-busy.mjs'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const argv = process.argv.slice(2), flag = (name, def) => { const i = argv.indexOf(name); if (i < 0) return def; const v = argv[i + 1]; argv.splice(i, 2); return v }
const RATE = Number(flag('--rate', 2)), OUT = path.resolve(root, flag('--out', '.run/inbox')), MAX = Number(flag('--max', 5))
// extra time shift in seconds (a test knob). None is needed: against yt.mjs analyze 1x passes of 3 songs, the
// features line up within +3 ms at 1x, 1.5x, 2x and 3x (cross-correlation), beats 0-10 ms median.
const SHIFT = Number(flag('--shift', 0))
const PYTHON = !argv.includes('--no-python') ; if (!PYTHON) argv.splice(argv.indexOf('--no-python'), 1)
const CDP_URL = process.env.YT_CDP ?? 'http://127.0.0.1:9334'
const BASE = 48000, N = 2048, HOP = 480                       // = the 1x AnalyserNode at 48 kHz, a frame per 10 ms
const PY = path.join(root, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python')
const MARK = ANALYSIS_MARK + '-' + process.pid                 // "visionai=analyze-<pid>"
const sleep = ms => new Promise(r => setTimeout(r, ms))
const T0 = Date.now(), secs = () => ((Date.now() - T0) / 1000).toFixed(0) + 's'
const say = (...a) => console.log(`[${secs()}]`, ...a)

const ids = [...new Set(argv.map(a => {
  const m = a.match(/[?&]v=([\w-]{11})/) ?? a.match(/youtu\.be\/([\w-]{11})/) ?? a.match(/^([\w-]{11})$/)
  if (!m) { console.error('not a YouTube video: ' + a); process.exit(2) }
  return m[1]
}))]
if (!ids.length || !(RATE >= 1 && RATE <= 4)) {
  console.error('usage: node tools/analyze-many.mjs <url-or-videoId...> [--rate 1..4, default 2] [--out dir] [--max 5] [--no-python]'); process.exit(2)
}

// ---------- a tiny DevTools client: one browser connection, flat sessions for our own tabs only ----------
class CDP {
  static async connect(url) {
    const ver = await fetch(url + '/json/version', {signal: AbortSignal.timeout(3000)}).then(r => r.json())
    const c = new CDP(); c.ws = new WebSocket(ver.webSocketDebuggerUrl)
    await new Promise((res, rej) => { c.ws.onopen = res; c.ws.onerror = () => rej(Error('no DevTools connection to ' + url)) })
    c.ws.onmessage = m => {
      const msg = JSON.parse(m.data)
      if (msg.id && c.waiting.has(msg.id)) { const w = c.waiting.get(msg.id); c.waiting.delete(msg.id); clearTimeout(w.timer); msg.error ? w.rej(Error(msg.error.message)) : w.res(msg.result) }
      else if (msg.method) for (const f of c.handlers) f(msg)
    }
    c.ws.onclose = () => { c.closed = true; for (const w of c.waiting.values()) w.rej(Error('Chrome closed the DevTools connection')); c.waiting.clear() }
    return c
  }
  waiting = new Map(); handlers = []; id = 0; closed = false
  send(method, params = {}, sessionId, ms = 30000) {
    if (this.closed) return Promise.reject(Error('Chrome is gone'))
    return new Promise((res, rej) => {
      const id = ++this.id, timer = setTimeout(() => { this.waiting.delete(id); rej(Error(method + ' timed out')) }, ms)
      this.waiting.set(id, {res, rej, timer})
      this.ws.send(JSON.stringify({id, method, params, ...(sessionId ? {sessionId} : {})}))
    })
  }
}

// ---------- what runs inside each analysis tab ----------
// At document start, in every frame: keep the marker in the URL, and route every media element into Web Audio
// (no route to the speakers). Also the watchdog: a pass with no heartbeat from this process for 8 s stops itself.
const INIT = markValue => `(() => {
  if (window.__visionaiAnalysis) return
  window.__visionaiAnalysis = true
  if (window === window.top) {
    const mark = u => { try { const x = new URL(u, location.href); if (x.protocol === 'https:' && x.searchParams.get('visionai') !== ${JSON.stringify(markValue)}) x.searchParams.set('visionai', ${JSON.stringify(markValue)}); return x.href } catch { return u } }
    for (const k of ['replaceState', 'pushState']) { const f = History.prototype[k]; history[k] = function (s, t, u) { return f.call(this, s, t, mark(u == null ? location.href : u)) } }
    if (location.protocol === 'https:') try { history.replaceState(history.state, '', location.href) } catch {}
    // YouTube also rewrites the URL with a pristine replaceState (from a fresh iframe): put the mark back at once
    const native = History.prototype.replaceState
    const keep = () => { try { if (location.protocol === 'https:' && new URL(location.href).searchParams.get('visionai') !== ${JSON.stringify(markValue)}) native.call(history, history.state, '', mark(location.href)) } catch {} }
    window.navigation?.addEventListener('currententrychange', () => setTimeout(keep, 0))
    setInterval(keep, 1000)
  }
  // the shared player preferences stay as the shows left them: these tabs never save a quality, a volume or a
  // performance cap (YouTube caps later videos' quality after dropped frames, e.g. from a fast background pass)
  const setItem = Storage.prototype.setItem
  Storage.prototype.setItem = function (k, v) { if (/yt-player-(quality|volume|performance-cap)/.test(k) && this === window.localStorage) return; return setItem.call(this, k, v) }
  const srcs = window.__visionaiSrcs = new Map()
  const route = el => {
    if (!(el instanceof HTMLMediaElement) || srcs.has(el)) return
    try {
      const ac = window.__visionaiAC ?? (window.__visionaiAC = new AudioContext({sampleRate: ${Math.round(BASE * RATE)}, latencyHint: 'playback'}))
      srcs.set(el, ac.createMediaElementSource(el))
    } catch (e) { srcs.set(el, null); el.muted = true; window.__visionaiRouteError = String(e) }
  }
  window.__visionaiRoute = route
  const play = HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play = function () { route(this); return play.call(this) }
  for (const ev of ['loadstart', 'play', 'playing']) document.addEventListener(ev, e => route(e.target), true)
  const guard = () => { if (window.__visionaiPass && !window.__visionaiStopped && Date.now() - (window.__visionaiBeat ?? 0) > 8000) window.__visionaiStop?.('orphaned') }
  document.addEventListener('timeupdate', guard, true)
  setInterval(guard, 1000)
})()`

// The features, computed on the audio thread (not throttled in a background or minimised tab). Same numbers as
// an AnalyserNode (fftSize 2048, smoothing 0, Blackman window, |X|/N, stereo down-mixed to (L+R)/2) at 48 kHz:
// the graph runs at 48 kHz x rate and plays the song resampled by rate, so bin k is k x 48000/2048 Hz of the song.
// A frame every 480 graph samples = 10 ms of song, stamped with the graph frame of its newest sample.
const WORKLET = `
class VisionFeatures extends AudioWorkletProcessor {
  constructor(o) {
    super()
    const {base, N, hop} = o.processorOptions
    Object.assign(this, {N, hop, buf: new Float32Array(N), pos: 0, since: 0, out: [], re: new Float64Array(N), im: new Float64Array(N)})
    this.win = new Float64Array(N)
    for (let i = 0; i < N; i++) { const x = i / N; this.win[i] = 0.42 - 0.5 * Math.cos(2 * Math.PI * x) + 0.08 * Math.cos(4 * Math.PI * x) }
    const bits = Math.log2(N); this.rev = new Uint32Array(N)
    for (let i = 0; i < N; i++) { let r = 0; for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); this.rev[i] = r }
    this.wr = new Float64Array(N / 2); this.wi = new Float64Array(N / 2)
    for (let i = 0; i < N / 2; i++) { this.wr[i] = Math.cos(2 * Math.PI * i / N); this.wi[i] = -Math.sin(2 * Math.PI * i / N) }
    const nb = N / 2, edges = Array.from({length: 33}, (_, i) => 40 * Math.pow(11000 / 40, i / 32))
    this.bands = edges.slice(0, 32).map((lo, i) => [Math.max(1, Math.floor(lo / (base / 2) * nb)), Math.max(Math.floor(lo / (base / 2) * nb) + 1, Math.floor(edges[i + 1] / (base / 2) * nb))])
    this.port.onmessage = e => { if (e.data === 'flush') this.flush() }
  }
  flush() { if (this.out.length) { this.port.postMessage(this.out); this.out = [] } }
  frame(at) {
    const {N, re, im, buf, pos, win, rev, wr, wi} = this
    let e = 0
    for (let i = 0; i < N; i++) { const s = buf[(pos + i) % N]; e += s * s; re[rev[i]] = s * win[i]; im[rev[i]] = 0 }
    for (let size = 2; size <= N; size <<= 1) {
      const half = size >> 1, step = N / size
      for (let i = 0; i < N; i += size) for (let j = 0; j < half; j++) {
        const c = wr[j * step], s = wi[j * step], a = i + j, b = a + half
        const tr = re[b] * c - im[b] * s, ti = re[b] * s + im[b] * c
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti
      }
    }
    const row = [at, Math.round(Math.sqrt(e / N) * 10000) / 10000], k2 = 1 / (N * N)
    for (const [a, b] of this.bands) { let p = 0; for (let k = a; k < b; k++) p += (re[k] * re[k] + im[k] * im[k]) * k2; row.push(Math.round(10 * Math.log10(p / (b - a) + 1e-12) * 10) / 10) }
    this.out.push(row)
    if (this.out.length >= 50) this.flush()
  }
  process(inputs) {
    const ch = inputs[0] ?? [], L = ch[0], R = ch[1], n = L ? L.length : 128
    for (let i = 0; i < n; i++) {
      this.buf[this.pos] = L ? (R ? (L[i] + R[i]) * 0.5 : L[i]) : 0
      this.pos = (this.pos + 1) % this.N
      if (++this.since >= this.hop) { this.since = 0; this.frame(currentFrame + i + 1) }
    }
    return true
  }
}
registerProcessor('visionai-features', VisionFeatures)`

const PAGE = {
  // where the page is: video, duration, ad, routed into Web Audio
  look: () => {
    const mp = document.querySelector('#movie_player'), v = mp?.querySelector('video') ?? document.querySelector('video')
    if (v && !window.__visionaiSrcs?.has(v)) window.__visionaiRoute?.(v)
    const skip = document.querySelector('.ytp-skip-ad-button, .ytp-ad-skip-button-modern, .ytp-ad-skip-button, [class*="skip-ad-button"]')
    if (skip && skip.offsetParent) skip.click()
    window.__visionaiDoc = window.__visionaiDoc ?? Date.now()
    if (!window.__visionaiLow && mp?.getAvailableQualityLevels) {            // lowest video quality as early as possible:
      const low = mp.getAvailableQualityLevels().filter(q => q !== 'auto').pop() // only the sound matters
      if (low) { mp.setPlaybackQualityRange(low, low); mp.setPlaybackQuality?.(low); window.__visionaiLow = low }
    }
    const vd = mp?.getVideoData?.() ?? {}
    const ps = mp?.getPlayerResponse?.()?.playabilityStatus
    if (ps && ps.status && ps.status !== 'OK') return {unplayable: ps.status + (ps.reason ? ': ' + ps.reason : ''), doc: window.__visionaiDoc}
    return v ? {d: v.duration, rs: v.readyState, t: v.currentTime, ad: !!mp?.classList.contains('ad-showing'), routed: !!window.__visionaiSrcs?.get(v), routeError: window.__visionaiRouteError ?? null,
      doc: window.__visionaiDoc, title: vd.title, channel: vd.author, docTitle: document.title, player: !!mp?.getAvailableQualityLevels,
      loggedIn: window.ytcfg?.data_?.LOGGED_IN === true, premium: /PREMIUM/i.test(JSON.stringify(window.ytInitialData?.topbar?.desktopTopbarRenderer?.logo ?? {}))} : {none: true, doc: window.__visionaiDoc}
  },
  setup: async ({rate, base, N, hop, worklet}) => {
    const mp = document.querySelector('#movie_player'), v = mp?.querySelector('video') ?? document.querySelector('video')
    if (!v || !mp) throw Error('no YouTube player')
    window.__visionaiRoute(v)
    const src = window.__visionaiSrcs.get(v), ac = window.__visionaiAC
    if (!src || !ac) throw Error('could not route the video into Web Audio (' + (window.__visionaiRouteError ?? 'unknown') + ')')
    v.pause()
    // the lowest video quality (only the sound matters; the audio stream is the same at every video quality).
    // Set before the rate: YouTube drops a fast rate when a quality is too heavy for it.
    const low = mp.getAvailableQualityLevels().filter(q => q !== 'auto').pop()
    if (low) { mp.setPlaybackQualityRange(low, low); mp.setPlaybackQuality?.(low) }
    const note = {quality: mp.getPlaybackQuality(), wanted: low}
    // Stable volume (a compressed sound track) off, as for the shows (yt.mjs load does the same)
    if (mp.getDrcState?.() === 0 && mp.getDrcUserPreference?.() !== 0) mp.setDrcUserPreference(0)
    note.stableVolume = mp.getDrcState?.() === 0 ? (mp.getDrcUserPreference() === 0 ? 'off' : 'on') : 'n/a'
    await ac.audioWorklet.addModule(URL.createObjectURL(new Blob([worklet], {type: 'text/javascript'})))
    const node = new AudioWorkletNode(ac, 'visionai-features', {numberOfInputs: 1, numberOfOutputs: 0, processorOptions: {base, N, hop}})
    src.connect(node)
    const rows = [], pairs = []
    node.port.onmessage = e => { for (const r of e.data) rows.push(r) }
    // (graph clock, song time) pairs. The video routed into Web Audio is pulled by the graph, so its currentTime
    // follows the graph's render clock (ac.currentTime, the clock the worklet frames are stamped on) to ~3 ms;
    // the output clock (getOutputTimestamp) is kept for diagnosis only: it jitters and is a device latency behind.
    const pair = kind => {
      const o = ac.getOutputTimestamp(), now = performance.now()
      if (ac.currentTime > 0) pairs.push([ac.currentTime, v.currentTime, v.playbackRate, v.paused ? 1 : 0, v.readyState, v.muted || v.volume === 0 ? 1 : 0, v.seeking ? 1 : 0, kind,
        o.contextTime + (now - o.performanceTime) / 1000, ac.outputLatency, ac.baseLatency])
    }
    for (const ev of ['timeupdate', 'playing', 'waiting', 'pause', 'play', 'seeking', 'seeked', 'ratechange', 'volumechange', 'stalled']) v.addEventListener(ev, () => pair(ev))
    v.addEventListener('ended', () => { window.__visionaiEnded = true; pair('ended'); node.port.postMessage('flush') })
    window.__visionaiTake = () => { node.port.postMessage('flush'); pair('poll'); return {rows: rows.splice(0), pairs: pairs.splice(0)} }
    window.__visionaiStop = why => {
      window.__visionaiStopped = why ?? 'done'
      try { v.pause() } catch {}
      try { mp.mute() } catch {}
      v.muted = true
      try { src.disconnect() } catch {}
      ac.suspend().catch(() => {})
    }
    v.preservesPitch = false                                        // plain resampling: no time-stretch artefacts
    mp.setPlaybackRate(rate); if (v.playbackRate !== rate) v.playbackRate = rate
    mp.unMute(); mp.setVolume(100); v.muted = false                  // the signal must reach the graph (still silent)
    v.currentTime = 0
    window.__visionaiBeat = Date.now(); window.__visionaiPass = true; window.__visionaiEnded = false
    await ac.resume()
    await v.play()
    Object.assign(note, {rate: v.playbackRate, graphRate: ac.sampleRate, audio: ac.state, pitch: v.preservesPitch})
    return note
  },
  poll: rate => {
    window.__visionaiBeat = Date.now()
    const mp = document.querySelector('#movie_player'), v = mp?.querySelector('video') ?? document.querySelector('video')
    if (!window.__visionaiPass || !v) return {pass: false}
    const fixes = []
    const ended = v.ended || !!window.__visionaiEnded || v.currentTime >= v.duration - .05
    if (!window.__visionaiStopped && !ended) {
      if (v.playbackRate !== rate) { mp.setPlaybackRate(rate); if (v.playbackRate !== rate) v.playbackRate = rate; fixes.push('rate') }
      if (v.muted || v.volume === 0) { mp.unMute(); mp.setVolume(100); v.muted = false; fixes.push('unmute') }
      if (v.paused && !mp.classList.contains('ad-showing')) { v.play().catch(() => {}); fixes.push('play') }
    }
    const got = window.__visionaiTake()
    return {pass: true, stopped: window.__visionaiStopped ?? null, t: v.currentTime, d: v.duration, ended, rs: v.readyState, ad: !!mp.classList.contains('ad-showing'), fixes, ...got}
  },
  stop: () => { window.__visionaiStop?.('done') },
}
const call = (fn, arg) => `(${fn})(${JSON.stringify(arg ?? null)})`

// ---------- song time for each frame ----------
// Pairs say which song time the graph was rendering at which graph-clock time. While the song plays steadily,
// song = rate x clock + b; b is the median over a run of steady pairs (a stall, seek or pause starts a new run).
// Frames between runs (a stall) are dropped; analyze_features.py interpolates across such gaps.
function stamp(rows, pairs, graphRate, dur) {
  const median = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : NaN }
  const good = pairs.filter(p => !p[3] && p[4] >= 3 && !p[5] && !p[6] && Math.abs(p[2] - RATE) < 1e-6).sort((a, b) => a[0] - b[0])
  // offset of each pair, its rolling median (9 pairs, ~2 s); single late pairs are dropped, a lasting step is a new run
  const d = good.map(p => p[1] - RATE * p[0])
  const dm = d.map((_, i) => median(d.slice(Math.max(0, i - 4), i + 5)))
  const runs = []
  good.forEach((p, i) => {
    if (Math.abs(d[i] - dm[i]) > .03) return
    const r = runs.at(-1), last = r?.pairs.at(-1)
    if (r && p[0] - last[0] < 3 && Math.abs(dm[i] - r.dm) < .04) { r.pairs.push(p); r.dm = dm[i] }
    else runs.push({pairs: [p], dm: dm[i]})
  })
  const steady = runs.filter(r => r.pairs.length >= 3)
  for (const r of steady) {
    r.b = median(r.pairs.map(p => p[1] - RATE * p[0]))
    r.c0 = r.pairs[0][0]; r.c1 = r.pairs.at(-1)[0]
    r.spread = median(r.pairs.map(p => Math.abs(p[1] - RATE * p[0] - r.b))) * 1000
  }
  const frames = []
  steady.forEach((r, k) => {
    const lo = r.c0 - (k === 0 ? 2 : .15), hi = r.c1 + (k === steady.length - 1 ? 2 : .15)
    for (const row of rows) {
      const c = row[0] / graphRate
      if (c < lo || c > hi) continue
      const t = RATE * c + r.b + SHIFT
      if (t >= 0 && t <= dur) frames.push([Math.round(t * 10000) / 10000, ...row.slice(1)])
    }
  })
  frames.sort((a, b) => a[0] - b[0])
  const out = frames.filter((f, i) => i === 0 || f[0] > frames[i - 1][0] + 1e-4)
  return {frames: out, runs: steady.map(r => ({from: +(RATE * r.c0 + r.b).toFixed(2), to: +(RATE * r.c1 + r.b).toFixed(2), pairs: r.pairs.length, jitterMs: +r.spread.toFixed(1)}))}
}

// ---------- one song ----------
const tabs = new Set()                                         // {targetId, sessionId, windowId}
async function closeTab(cdp, tab) {
  if (!tab || tab.closed) return
  tab.closed = true; tabs.delete(tab)
  await cdp.send('Runtime.evaluate', {expression: call(PAGE.stop)}, tab.sessionId, 3000).catch(() => {})
  await cdp.send('Target.closeTarget', {targetId: tab.targetId}, undefined, 5000).catch(() => {})
  unregisterAnalysisTab(tab.targetId)
}
function slot(k) {                                              // small windows on the laptop screen (never the projector)
  return {left: Math.max(0, 1480 - 430 * (k % 4)), top: 780 - 280 * Math.floor(k / 4), width: 420, height: 270}
}
function python(dir, log) {
  return new Promise(resolve => {
    const f = n => path.join(dir, n)
    const child = spawn(PY, ['-I', path.join(root, 'tools', 'analyze_features.py'), f('features.json'), f('song.json'), f('drums.json'), f('plot.png')],
      {cwd: root, windowsHide: true, env: {...process.env, OPENBLAS_NUM_THREADS: '1', OMP_NUM_THREADS: '1', MKL_NUM_THREADS: '1'}})
    let out = ''
    child.stdout.on('data', d => { out += d }); child.stderr.on('data', d => { out += d })
    const timer = setTimeout(() => child.kill(), 300000)
    child.on('exit', code => { clearTimeout(timer); writeFileSync(f('features.log'), out); log(out.trim().split('\n').slice(-2).join(' | ')); resolve(code === 0 ? null : 'analyze_features.py failed: ' + out.trim().split('\n').pop()) })
  })
}

async function analyse(cdp, id, k) {
  const t0 = Date.now(), dir = path.join(OUT, id), res = {id, ok: false}
  mkdirSync(dir, {recursive: true})
  const logFile = path.join(dir, 'capture.log')
  writeFileSync(logFile, '')
  const log = m => { appendFileSync(logFile, new Date().toTimeString().slice(0, 8) + ' ' + m + '\n') }
  let tab = null
  try {
    for (let attempt = 1; ; attempt++) {
      // a tab of our own, in a window of its own (a tab opened in the background never loads its video)
      const {targetId} = await cdp.send('Target.createTarget', {url: 'about:blank#' + MARK, newWindow: true, background: true, ...slot(k)})
      registerAnalysisTab(targetId)                                   // listed before it ever shows YouTube
      const {sessionId} = await cdp.send('Target.attachToTarget', {targetId, flatten: true})
      tab = {targetId, sessionId}; tabs.add(tab)
      const S = (m, p, ms) => cdp.send(m, p, sessionId, ms)
      const ev = async (fn, arg, ms = 20000) => {
        const r = await S('Runtime.evaluate', {expression: call(fn, arg), awaitPromise: true, returnByValue: true, userGesture: true}, ms)
        if (r.exceptionDetails) throw Error((r.exceptionDetails.exception?.description ?? r.exceptionDetails.text).split('\n')[0])
        return r.result.value
      }
      await S('Page.enable'); await S('Page.setBypassCSP', {enabled: true})      // CSP would block the worklet module
      await S('Page.addScriptToEvaluateOnNewDocument', {source: INIT(MARK.split('=')[1])})
      await S('Page.navigate', {url: `https://www.youtube.com/watch?v=${id}&${MARK}`})
      // loaded, ads over, routed, and the page settled (YouTube sometimes reloads a fresh watch page once)
      let info = null, since = 0, doc = null
      const loadBy = Date.now() + 180000
      while (Date.now() < loadBy) {
        await sleep(500)
        const s = await ev(PAGE.look, null, 5000).catch(() => null)
        if (s?.unplayable) throw Error('YouTube won\'t play it (' + s.unplayable + ')')
        if (!s || s.none) { since = 0; continue }
        if (s.ad) { if (!res.ad) log('waiting for an ad'); res.ad = true; since = 0; continue }
        if (!(s.d > 0 && s.rs >= 1 && s.player)) { since = 0; continue }
        if (!s.routed) throw Error('the video could not be routed into Web Audio: ' + s.routeError)
        if (doc !== s.doc) { doc = s.doc; since = Date.now(); continue }
        if (Date.now() - since >= 1500) { info = s; break }
      }
      if (!info) throw Error('the video did not load')
      if (!info.loggedIn || !info.premium) log('warning: YouTube is ' + (info.loggedIn ? 'signed in without Premium' : 'not signed in') + ', so ads may play')
      Object.assign(res, {title: info.title, channel: info.channel, seconds: Math.round(info.d), dur: info.d})
      log(`loaded "${info.title}" (${info.d.toFixed(1)} s) in ${((Date.now() - t0) / 1000).toFixed(1)} s`)
      await S('Input.dispatchKeyEvent', {type: 'keyDown', key: 'Shift', code: 'ShiftLeft', windowsVirtualKeyCode: 16})   // a trusted gesture
      await S('Input.dispatchKeyEvent', {type: 'keyUp', key: 'Shift', code: 'ShiftLeft', windowsVirtualKeyCode: 16})
      const note = await ev(PAGE.setup, {rate: RATE, base: BASE, N, hop: HOP, worklet: WORKLET}, 30000)
      log('pass: ' + JSON.stringify(note))
      if (note.rate !== RATE) throw Error('YouTube would not play at ' + RATE + 'x (got ' + note.rate + 'x)')
      const passStart = Date.now(), rows = [], pairs = [], fixes = {}
      let minimised = false, reloaded = false, last = null, stuckSince = Date.now(), lastT = -1
      const deadline = passStart + (info.d / RATE + 90) * 1000      // per-song timeout
      for (;;) {
        await sleep(1000)
        if (Date.now() > deadline) throw Error('timed out at ' + (last?.t ?? 0).toFixed(1) + ' s of ' + info.d.toFixed(0))
        const p = await ev(PAGE.poll, RATE, 10000).catch(error => ({error: error.message}))
        if (p.error) { if (Date.now() - (last?.at ?? passStart) > 15000) throw Error('lost the tab: ' + p.error); continue }
        if (!p.pass) { reloaded = true; break }                       // YouTube reloaded the page: start over
        p.at = Date.now(); last = p
        rows.push(...p.rows); pairs.push(...p.pairs)
        for (const f of p.fixes) fixes[f] = (fixes[f] ?? 0) + 1
        if (p.stopped) throw Error('the pass stopped (' + p.stopped + ')')
        if (p.t > lastT + .05) { lastT = p.t; stuckSince = Date.now() } else if (Date.now() - stuckSince > 30000) throw Error('stuck at ' + p.t.toFixed(1) + ' s')
        if (!minimised && p.t > .5) {                                  // playing: get the window out of the way
          minimised = true
          const {windowId} = await cdp.send('Browser.getWindowForTarget', {targetId}).catch(() => ({}))
          if (windowId) await cdp.send('Browser.setWindowBounds', {windowId, bounds: {windowState: 'minimized'}}).catch(() => {})
        }
        if (p.ended) {
          await sleep(400)
          const end = await ev(PAGE.poll, RATE, 10000).catch(() => null)
          if (end?.pass) { rows.push(...end.rows); pairs.push(...end.pairs) }
          break
        }
      }
      if (reloaded) {
        log('YouTube reloaded the page during the pass')
        await closeTab(cdp, tab); tab = null
        if (attempt >= 2) throw Error('YouTube reloaded the page twice')
        continue
      }
      await closeTab(cdp, tab); tab = null
      const passS = (Date.now() - passStart) / 1000
      const {frames, runs} = stamp(rows, pairs, note.graphRate, info.d)
      writeFileSync(path.join(dir, 'clock.json'), JSON.stringify({rate: RATE, graphRate: note.graphRate, pairs}))   // for diagnosing the time mapping
      const covered = frames.length / (info.d * 100)
      log(`pass done in ${passS.toFixed(1)} s: ${rows.length} rows, ${pairs.length} clock pairs, runs ${JSON.stringify(runs)}, fixes ${JSON.stringify(fixes)}, coverage ${(covered * 100).toFixed(1)}%`)
      if (covered < .9) throw Error(`only ${(covered * 100).toFixed(0)}% of the song was captured (stalls?)`)
      const edges = Array.from({length: 33}, (_, i) => 40 * Math.pow(11000 / 40, i / 32))
      writeFileSync(path.join(dir, 'features.json'), JSON.stringify({duration: info.d, title: info.docTitle, url: 'https://www.youtube.com/watch?v=' + id, rate: BASE, edges, frames,
        capture: {tool: 'analyze-many', playbackRate: RATE, graphRate: note.graphRate, shift: SHIFT, runs, fixes, seconds: +passS.toFixed(1)}}))
      const infoFile = path.join(dir, 'info.json')
      let prev = {}; try { prev = JSON.parse(readFileSync(infoFile, 'utf8')) } catch {}
      writeFileSync(infoFile, JSON.stringify({...prev, videoId: id, title: info.title, artist: prev.artist ?? info.channel, channel: info.channel,
        url: 'https://www.youtube.com/watch?v=' + id, seconds: Math.round(info.d)}, null, 1))
      Object.assign(res, {passS, frames: frames.length, runs: runs.length, fixes})
      say(`${id} captured in ${passS.toFixed(0)} s (${frames.length} frames${runs.length > 1 ? ', ' + runs.length + ' runs' : ''})`)
      break
    }
    if (PYTHON) {
      const error = await python(dir, log)
      if (error) throw Error(error)
      const song = JSON.parse(readFileSync(path.join(dir, 'song.json'), 'utf8')), drums = JSON.parse(readFileSync(path.join(dir, 'drums.json'), 'utf8'))
      Object.assign(res, {tempo: song.tempo, beats: song.beats.length, sections: song.sections.length, kicks: drums.kicks.length, snares: drums.snares.length, hats: drums.hats.length})
    }
    res.ok = true
  } catch (error) {
    res.error = error.message.split('\n')[0]
    log('FAILED: ' + res.error)
  } finally {
    await closeTab(cdp, tab)
    res.totalS = (Date.now() - t0) / 1000
  }
  return res
}

// ---------- main ----------
const st = await fetch('http://127.0.0.1:8430/api/state', {signal: AbortSignal.timeout(1500)}).then(r => r.json()).catch(() => null)
if (st && ['starting', 'playing', 'paused', 'live'].includes(st.phase)) say(`the launcher is ${st.phase} "${st.id}": its tab is left alone, the analysis uses tabs of its own`)
const up = () => fetch(CDP_URL + '/json/version', {signal: AbortSignal.timeout(1200)}).then(() => true, () => false)
if (!(await up())) {                                            // no YouTube Chrome yet: yt.mjs starts it (signed-in profile)
  say('starting the YouTube Chrome')
  spawn(process.execPath, [path.join(root, 'tools', 'yt.mjs'), 'account'], {cwd: root, windowsHide: true, stdio: 'ignore'})
  for (let i = 0; i < 80 && !(await up()); i++) await sleep(250)
}
const cdp = await CDP.connect(CDP_URL)
// tabs left by an earlier run that died (its pid is gone): close them, then forget its list
const leftover = new Set(analysisTabs().filter(t => !t.alive).map(t => t.targetId))
for (const t of (await cdp.send('Target.getTargets')).targetInfos) {
  const m = t.type === 'page' && t.url.match(/visionai=analyze-(\d+)/)
  if ((m && !alive(Number(m[1]))) || leftover.has(t.targetId)) await cdp.send('Target.closeTarget', {targetId: t.targetId}).catch(() => {})
}
for (const pid of new Set(analysisTabs().filter(t => !t.alive).map(t => t.pid))) dropAnalysisList(pid)
const quit = async code => { for (const t of [...tabs]) await closeTab(cdp, t); process.exit(code) }
for (const sig of ['SIGINT', 'SIGTERM', 'SIGBREAK']) process.on(sig, () => quit(130))
const longest = Math.round(300 + 1800 / RATE)                    // global watchdog (each song also has its own timeout)
setTimeout(() => { console.error('analyze-many: watchdog, giving up after ' + longest + ' s'); quit(1) }, longest * 1000).unref()

say(`analysing ${ids.length} song${ids.length > 1 ? 's' : ''} at ${RATE}x, up to ${MAX} at once -> ${path.relative(root, OUT)}`)
const results = new Array(ids.length), running = new Set()
let next = 0
await new Promise(done => {
  const pump = async () => {
    while (next < ids.length && running.size < MAX) {
      // memory: each YouTube tab takes ~0.3-0.5 GB; don't open another one when the laptop is short
      if (running.size && os.freemem() < 1.5e9) { setTimeout(pump, 3000); return }
      const k = next++, job = analyse(cdp, ids[k], k).then(r => { results[k] = r; running.delete(job); if (next >= ids.length && !running.size) done(); else pump() })
      running.add(job)
      await sleep(400)
    }
  }
  pump()
})
const total = (Date.now() - T0) / 1000
console.log('')
for (const r of results) {
  console.log(r.ok
    ? `ok    ${r.id}  ${String(r.seconds).padStart(3)} s song, ${r.passS.toFixed(0)} s capture at ${RATE}x, ${r.totalS.toFixed(0)} s total  tempo ${r.tempo ?? '-'}  beats ${r.beats ?? '-'}  sections ${r.sections ?? '-'}  kicks ${r.kicks ?? '-'} snares ${r.snares ?? '-'} hats ${r.hats ?? '-'}  "${r.title}"`
    : `FAIL  ${r.id}  ${r.error}${r.title ? '  "' + r.title + '"' : ''}`)
}
console.log(`${results.filter(r => r.ok).length}/${results.length} done in ${total.toFixed(0)} s`)
cdp.ws.close()
process.exit(results.every(r => r.ok) ? 0 : 1)
