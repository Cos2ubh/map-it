// vision.ai show launcher: a local page that lists the shows in shows/ and plays one on the projector.
// Play always runs the library code on the newest approved scan: it copies the show into show/
// (tools/use-show.mjs), reloads the bench output so it rebuilds against scene/, moves it fullscreen
// onto the projector and starts it. YouTube shows play in the launcher page itself through YouTube's
// IFrame Player API (so in the browser you're signed into, e.g. with Premium), and the show is kept on
// the player's clock. A show can set music.player = "chrome" to use the older separate-Chrome path
// (tools/yt.mjs + tools/ytsync.mjs) instead, e.g. for a video that doesn't allow embedding.
// It starts the bench server and the output Edge itself when they aren't running.
//   npm run shows   (or double-click Shows.cmd)   ->   http://127.0.0.1:8430/   (this computer only)
// SHOWS_VOLUME=0..1 sets the playback level (default 1); OUT_X is the projector's left edge if the
// browser can't read the screen layout; SHOWS_WINDOWED=1 plays in the output window wherever it is
// (no projector needed, for checks).
import http from 'node:http'
import {spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync, existsSync, statSync, readdirSync, mkdirSync, writeFileSync} from 'node:fs'
import {performance} from 'node:perf_hooks'
import path from 'node:path'
import {createRequire} from 'node:module'
import {root, listShows, useShow} from '../tools/use-show.mjs'
import {tabHolder, isAnalysisPage} from '../tools/yt-busy.mjs'

const require = createRequire(path.join(root, 'package.json'))
const {chromium} = require('playwright-core')
const PORT = Number(process.env.SHOWS_PORT ?? 8430), HOST = '127.0.0.1:' + PORT
const BENCH = 'http://127.0.0.1:8420', CDP = 'http://127.0.0.1:9333'       // bench server, output Edge
const YT_CDP = process.env.YT_CDP ?? 'http://127.0.0.1:9334'                    // YouTube's Chrome (Premium profile)
const VOLUME = Math.min(1, Math.max(0, Number(process.env.SHOWS_VOLUME ?? 1)))
const WINDOWED = process.env.SHOWS_WINDOWED === '1'
const here = path.join(root, 'launcher')
const sleep = ms => new Promise(r => setTimeout(r, ms))
const readJson = f => { try { return JSON.parse(readFileSync(f, 'utf8')) } catch { return null } }
const log = (...a) => console.log(new Date().toTimeString().slice(0, 8), ...a)

// ---------- the library, read live from disk ----------
function signature() {
  const files = ['scene/verification.json', 'scene/layout.json', 'show/features.js'].map(f => path.join(root, f))
  for (const id of listShows()) for (const f of readdirSync(path.join(root, 'shows', id))) files.push(path.join(root, 'shows', id, f))
  files.push(path.join(root, '.run', 'playlist.json'))
  const inboxDir = path.join(root, '.run', 'inbox')
  if (existsSync(inboxDir)) for (const v of readdirSync(inboxDir)) files.push(path.join(inboxDir, v, 'song.json'))
  const h = createHash('sha1')
  for (const f of files) { try { const s = statSync(f); h.update(f + s.size + ':' + s.mtimeMs) } catch { h.update(f) } }
  return h.digest('hex').slice(0, 12)
}
function scenesOf(score) {
  const block = score.match(/export const SCENES\s*=\s*\{([\s\S]*?)\n\}/)?.[1] ?? ''
  return [...block.matchAll(/^\s*(\w+)\s*:\s*\[\s*([\d.]+)\s*,\s*([\d.]+)\s*\]/gm)].map(m => ({name: m[1], from: +m[2], to: +m[3]}))
}
function readLibrary() {
  const scan = readJson(path.join(root, 'scene', 'verification.json')) ?? {}
  const layout = readJson(path.join(root, 'scene', 'layout.json')) ?? {surfaces: []}
  // a show is listed once its folder has index.js and card.json; a half-built or broken folder is skipped, never fatal
  const shows = listShows().filter(id => ['index.js', 'card.json'].every(f => existsSync(path.join(root, 'shows', id, f)))).map(id => { try {
    const dir = path.join(root, 'shows', id), card = readJson(path.join(dir, 'card.json')) ?? {}
    const index = readFileSync(path.join(dir, 'index.js'), 'utf8')
    const score = existsSync(path.join(dir, 'score.js')) ? readFileSync(path.join(dir, 'score.js'), 'utf8') : ''
    const imports = [...new Set([...(index + score).matchAll(/from '\.\/([^']+)'/g)].map(m => m[1]))]
    const solo = score.match(/BSOLO\s*=\s*\[\s*([\d.]+)\s*,\s*([\d.]+)\s*\]/)
    const recipe = readJson(path.join(dir, 'recipe.json'))            // quick shows built from effects/
    return {
      id, order: card.order ?? 99,
      title: index.match(/export const title\s*=\s*['"]([^'"]+)/)?.[1] ?? id,
      subtitle: card.subtitle ?? '', glyph: card.glyph ?? '', tagline: card.tagline ?? '',
      colors: card.colors ?? ['#7dd3fc', '#a78bfa', '#f472b6'],
      duration: Number((score || index).match(/DURATION\s*=\s*([\d.]+)/)?.[1]) || recipe?.duration || null,
      scenes: recipe?.sections ?? scenesOf(score), solo: solo ? [+solo[1], +solo[2]] : recipe?.solo ?? null, quick: !!card.quick,
      music: card.music ?? {source: imports.includes('track.mp3') ? 'track' : /renderAudio/.test(index) ? 'generated' : 'silent'},
      missing: imports.filter(f => f !== 'features.js' && !existsSync(path.join(dir, f))),
    }
  } catch (error) { log('skipping show ' + id + ': ' + error.message); return null } })
    .filter(Boolean).sort((a, b) => a.order - b.order || a.title.localeCompare(b.title))
  const pl = readJson(path.join(root, '.run', 'playlist.json'))
  const withShow = new Set(shows.map(s => s.music.url && new URL(s.music.url).searchParams.get('v')).filter(Boolean))
  const inbox = (pl?.songs ?? []).filter(x => !withShow.has(x.videoId))
    .map(x => ({...x, analysed: existsSync(path.join(root, '.run', 'inbox', x.videoId, 'song.json'))}))
  return {shows, inbox, playlist: pl ? {name: pl.name, found: !!pl.id, fetchedAt: pl.fetchedAt} : null, scan: {series: scan.series ?? null, check: scan.check ?? null, approved: scan.approved === true,
    objects: layout.surfaces?.length ?? 0, texture: existsSync(path.join(root, 'show', 'features.js'))}}
}
let cache = {version: null, lib: null}
function library() {
  const version = signature()
  if (version !== cache.version) {
    cache = {version, lib: readLibrary()}
    if (cache.lib) log('library', version, cache.lib.shows.map(s => s.id).join(', '))
  }
  return {...cache.lib, version}
}

// ---------- the bench server (port 8420) ----------
async function benchStatus() {
  try { return await (await fetch(BENCH + '/status', {signal: AbortSignal.timeout(1500)})).json() } catch { return null }
}
async function command(action, extra = {}) {
  const res = await fetch(BENCH + '/command', {method: 'POST', signal: AbortSignal.timeout(35000),
    headers: {'X-Vision-AI': '1', 'Content-Type': 'application/json'}, body: JSON.stringify({action, ...extra})})
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw Error(body.error ?? action + ' failed')
  return body
}

// ---------- the output Edge (DevTools on 9333) ----------
const conns = {}
async function isUp(url) {
  try { await fetch(url + '/json/version', {signal: AbortSignal.timeout(1200)}); return true } catch { return false }
}
const cdpUp = () => isUp(CDP)
async function connect(url) {
  if (conns[url]?.isConnected()) return conns[url]
  const b = await chromium.connectOverCDP(url, {timeout: 8000})
  b.on('disconnected', () => { if (conns[url] === b) delete conns[url] })
  return (conns[url] = b)
}
const edge = () => connect(CDP), chrome = () => connect(YT_CDP)
const pages = async b => b.contexts().flatMap(c => c.pages())
const isOutput = u => (u.startsWith(BENCH + '/') && !u.includes('remote')) || u.startsWith('file:')
const outputPage = async () => (await pages(await edge())).find(p => isOutput(p.url())) ?? null
// the show's YouTube tab: never one of tools/analyze-many.mjs's own analysis tabs
async function youtubePage() {
  if (!(await isUp(YT_CDP))) return null
  for (const p of await pages(await chrome())) if (p.url().startsWith('https://www.youtube.com/watch') && !(await isAnalysisPage(p))) return p
  return null
}

function runProcess(label, cmd, args, ms) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {cwd: root, windowsHide: true, env: {...process.env, YT_LAUNCHER: '1'}})
    let out = ''
    child.stdout.on('data', d => { out += d })
    child.stderr.on('data', d => { out += d })
    const timer = setTimeout(() => { child.kill(); reject(Error(label + ' timed out')) }, ms)
    child.on('exit', code => {
      clearTimeout(timer)
      if (code === 0) return resolve(out)
      const lines = out.trim().split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('at ') && !l.startsWith('Node.js'))
      reject(Error(lines.find(l => /error/i.test(l)) ?? lines.pop() ?? 'exit ' + code))
    })
  })
}

// ---------- one play at a time ----------
const CANCEL = Symbol('cancel')
const run = {id: null, phase: 'idle', step: '', error: null, token: 0, warn: null}
let benchChild = null, ytChild = null, ytEndedAt = 0, ytLast = ''

async function until(token, fn, ms, message) {
  const end = Date.now() + ms
  for (;;) {
    if (token !== run.token) throw CANCEL
    const v = await fn()
    if (v) return v
    if (Date.now() > end) throw Error(message)
    await sleep(300)
  }
}

async function ensureBench(token) {
  if (await benchStatus()) return
  benchChild = spawn(process.execPath, ['server.js'], {cwd: root, stdio: 'ignore', windowsHide: true})
  benchChild.on('exit', () => { benchChild = null })
  await until(token, async () => !!(await benchStatus()), 15000, 'The show server did not start')
}

async function ensureOutput(token) {
  if (!(await cdpUp())) {
    if (process.platform !== 'win32') throw Error('Start the output browser with DevTools on port 9333 (see tools/open-output.ps1)')
    await runProcess('Opening the projector window', 'powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(root, 'tools', 'open-output.ps1')], 60000)
    await until(token, cdpUp, 20000, 'The projector window did not open')
  }
  let page = await outputPage()
  if (!page) {
    const s = await (await edge()).newBrowserCDPSession()
    await s.send('Target.createTarget', {url: BENCH + '/', newWindow: true})
    await s.detach()
    page = await until(token, outputPage, 10000, 'The projector window did not open')
  }
  return page
}

// The projector is the screen that isn't the laptop's. Ask the browser for the screen layout
// (Window Management API, granted over DevTools); fall back to OUT_X.
async function screens(page) {
  const s = await (await edge()).newBrowserCDPSession()
  for (const p of ['windowManagement', 'windowPlacement']) {
    try { await s.send('Browser.grantPermissions', {permissions: [p], origin: BENCH}); break } catch {}
  }
  await s.detach()
  return page.evaluate(async () => {
    try {
      const d = await Promise.race([getScreenDetails(), new Promise((_, no) => setTimeout(no, 3000))])
      return d.screens.map(x => ({left: x.left, top: x.top, width: x.width, height: x.height, primary: x.isPrimary,
        availLeft: x.availLeft, availTop: x.availTop, availWidth: x.availWidth, availHeight: x.availHeight}))
    } catch { return screen.isExtended === false ? [] : null }
  })
}

async function toProjector(page, list) {
  const proj = list?.find(s => !s.primary)
  if (list && !proj) throw Error('The projector screen isn\'t connected. Turn it on, press Win+P and pick Extend.')
  const left = proj?.left ?? Number(process.env.OUT_X ?? 1920), top = proj?.top ?? 0
  const ps = await page.context().newCDPSession(page)
  const {targetInfo} = await ps.send('Target.getTargetInfo')
  await ps.detach()
  const s = await (await edge()).newBrowserCDPSession()
  const {windowId} = await s.send('Browser.getWindowForTarget', {targetId: targetInfo.targetId})
  await page.bringToFront()
  await page.evaluate(() => document.fullscreenElement && document.exitFullscreen()).catch(() => {})
  await s.send('Browser.setWindowBounds', {windowId, bounds: {windowState: 'normal'}})
  await s.send('Browser.setWindowBounds', {windowId, bounds: {left: left + 40, top: top + 40, width: 1280, height: 720}})
  await sleep(700)
  await page.keyboard.press('KeyF')          // a trusted key: page fullscreen, and it unlocks audio
  await sleep(400)
  await s.send('Browser.setWindowBounds', {windowId, bounds: {windowState: 'fullscreen'}})
  await sleep(700)
  await s.detach()
  const x = await page.evaluate(() => screenX)
  if (proj && Math.abs(x - left) > 8) throw Error('The show window did not move onto the projector (it is at x=' + x + ').')
}

// YouTube plays in Chrome, in a profile signed in with a Premium account (no ads). Once the video is
// ready its window is minimised out of the way; the sound keeps playing and ytsync reads the clock.
async function ensureYouTube(token, url) {
  const id = new URL(url).searchParams.get('v')
  const yt = (...args) => runProcess('Opening YouTube in Chrome', process.execPath, [path.join(root, 'tools', 'yt.mjs'), ...args], 60000)
  const account = JSON.parse((await yt('account')).trim().split('\n').pop())
  if (token !== run.token) throw CANCEL
  if (!account.loggedIn) {
    await yt('signin')
    throw Error('Sign in to YouTube in the Chrome window with your Premium account (only once), then press Play again.')
  }
  if (!account.premium) run.warn = 'This YouTube account has no Premium, so ads may play.'
  const open = await youtubePage()
  if (!open || !open.url().includes(id)) {
    const watch = setInterval(async () => {                // say so when YouTube makes us wait for an ad
      const v = await ytState().catch(() => null)
      if (token === run.token && run.phase === 'starting')
        run.step = v?.ad ? 'YouTube is playing an ad (muted). The show starts right after it' : 'Opening the song on YouTube'
    }, 1000)
    const load = () => runProcess('Loading YouTube', process.execPath, [path.join(root, 'tools', 'yt.mjs'), 'load', url], 200000)
    try {
      const out = await load().catch(error => { log('YouTube load failed (' + error.message + '), trying once more'); return load() })
      const line = out.split('\n').find(l => l.startsWith('settings:'))
      if (line) log('YouTube ' + line.trim())
    } finally { clearInterval(watch) }
  } else {                                                 // already open (paused by stopAll): best quality, Stable volume off
    const line = (await yt('best').catch(error => 'settings: not applied (' + error.message + ')')).split('\n').find(l => l.startsWith('settings:'))
    if (line) log('YouTube ' + line.trim())
  }
  const page = await until(token, youtubePage, 15000, 'YouTube did not open')
  const ps = await page.context().newCDPSession(page)
  const {targetInfo} = await ps.send('Target.getTargetInfo')
  await ps.detach()
  const s = await (await chrome()).newBrowserCDPSession()
  const {windowId} = await s.send('Browser.getWindowForTarget', {targetId: targetInfo.targetId})
  await s.send('Browser.setWindowBounds', {windowId, bounds: {windowState: 'minimized'}})
  await s.detach()
  return page
}

function startSync(from = 0) {
  ytChild?.kill()
  const child = spawn(process.execPath, [path.join(root, 'tools', 'ytsync.mjs'), String(from)],
    {cwd: root, windowsHide: true, env: {...process.env, YT_VOLUME: String(VOLUME)}})
  ytLast = ''
  child.stdout.on('data', d => log('ytsync', String(d).trim()))
  child.stderr.on('data', d => { ytLast = String(d).trim().split('\n').pop(); log('ytsync', ytLast) })
  child.on('exit', () => { if (ytChild === child) { ytChild = null; ytEndedAt = Date.now() } })
  ytChild = child
}

// ---------- YouTube inside the launcher page ----------
// The page that pressed Play hosts the player and reports its clock about 4 times a second. The bench
// is kept on that clock like ytsync does: locked when the song plays, re-locked only on a real jump or
// stall (> 80 ms, smoothed), and paused whenever the player pauses, buffers or shows an ad.
const YT = {UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5}
const embedded = show => show?.music.source === 'youtube' && show.music.player !== 'chrome'
let player = null                       // what the hosting page should do: {host, videoId, seq, want, from, volume}
let report = null                       // its last report: {seq, t, state, stalled, at (performance.now)}
let pseq = 0
const sync = {playing: false, base: null, ema: null, lastSeq: -1, busy: false, seeks: 0}
const fresh = (ms = 1500) => report && performance.now() - report.at < ms
const resetSync = () => Object.assign(sync, {playing: false, base: null, ema: null})
function tell(want, extra = {}) { if (player) player = {...player, ...extra, want, seq: ++pseq} }

async function lockTo(r) {
  if (!sync.playing) await command('play')
  await command('seek', {value: r.t + (performance.now() - r.at) / 1000})
  const w = performance.now()
  Object.assign(sync, {playing: true, base: {wall: w, yt: r.t + (w - r.at) / 1000}, ema: null})
}
async function syncTick() {
  if (sync.busy || !['live', 'starting'].includes(run.phase) || !run.embedded || !player || player.want === 'stop') return
  sync.busy = true
  try {
    const r = report, live = fresh() && r.state === YT.PLAYING && !r.stalled
    if (live && !sync.playing) return await lockTo(r)
    if (!live && sync.playing) { await command('pause'); resetSync(); return }
    if (live && sync.base && r.seq !== sync.lastSeq) {
      sync.lastSeq = r.seq
      const d = (r.t - r.at / 1000) - (sync.base.yt - sync.base.wall / 1000)   // + = the song is ahead
      sync.ema = sync.ema === null ? d : sync.ema * .6 + d * .4
      if (Math.abs(sync.ema) > .08) { await lockTo(r); sync.seeks++ }
    }
  } catch (error) { log('sync:', error.message) } finally { sync.busy = false }
}
setInterval(syncTick, 120)

async function stopAll() {
  tell('stop')
  report = null
  resetSync()
  if (ytChild) { const c = ytChild; ytChild = null; c.kill() }
  const yt = await youtubePage().catch(() => null)
  await yt?.evaluate(() => document.querySelector('video')?.pause()).catch(() => {})
  if ((await benchStatus())?.live) await command('stop').catch(() => {})
}

async function play(id, client) {
  const show = library().shows.find(s => s.id === id)
  const token = ++run.token
  Object.assign(run, {id, phase: 'starting', step: 'Getting ready', error: null, warn: null, embedded: embedded(show)})
  const step = text => { if (token !== run.token) throw CANCEL; run.step = text; log(show.title + ':', text) }
  try {
    await stopAll()
    step('Starting the show server')
    await ensureBench(token)
    step('Opening the projector window')
    const page = await ensureOutput(token)
    step('Loading ' + show.title + ' on the latest scan')
    const {missing} = useShow(id)
    if (missing.length) throw Error('Missing ' + missing.join(', '))
    await page.goto(BENCH + '/', {waitUntil: 'load', timeout: 60000})          // fresh: new code, newest scan
    await until(token, async () => {
      const st = await benchStatus()
      if (!st?.live) return false
      if (st.title === 'Empty stage') throw Error('No approved scan. Ask Claude to rescan and verify the room.')
      if (st.error) throw Error(st.error)
      return st.title === show.title && st.ready
    }, 120000, 'The show took too long to load')
    if (WINDOWED) await page.keyboard.press('Shift')                         // a trusted key unlocks audio
    else {
      step('Finding the projector')
      const list = await screens(page)
      step('Going full screen on the projector')
      await toProjector(page, list)
    }
    await command('off').catch(() => {})                                      // camera off, just in case
    await command('volume', {value: VOLUME})
    if (run.embedded) {
      step('Starting the song on YouTube')
      report = null
      resetSync()
      player = {host: client, videoId: new URL(show.music.url).searchParams.get('v'), seq: ++pseq, want: 'play', from: 0, volume: VOLUME}
      const asked = Date.now()
      const outcome = await until(token, async () => {
        const r = fresh() ? report : null
        if (r?.error) return 'refused'                 // e.g. 150: the owner doesn't allow embedding
        if (r?.state === YT.PLAYING && !r.stalled) return 'playing'
        run.step = r?.stalled ? 'Waiting for YouTube (an ad or buffering). The show starts with the song'
          : r && Date.now() - asked > 6000 && [YT.UNSTARTED, YT.CUED].includes(r.state) ? 'Press play on the video once. The browser wants a click before it plays sound'
          : 'Starting the song on YouTube'
        return false
      }, 150000, 'YouTube did not start. Keep the launcher page open and press Play again.')
      if (outcome === 'refused') {
        log(show.title + ': YouTube will not play this video embedded (error ' + report.error + '), using Chrome instead')
        tell('stop')
        report = null
        run.embedded = false
      } else await until(token, async () => sync.playing || (await syncTick(), sync.playing), 5000, 'The show did not follow YouTube')
    }
    if (!run.embedded && show.music.source === 'youtube') {
      if (job) stopJob()
      const holder = tabHolder()
      if (holder && holder.pid !== ytChild?.pid) {               // e.g. a song analysis from another session
        step('Stopping a song analysis so the show can use YouTube')
        try { process.kill(holder.pid) } catch {}
        log('stopped ' + holder.what + ' (pid ' + holder.pid + ') to play the show')
        await sleep(1500)
      }
      step('Opening the song on YouTube (Chrome)')
      await ensureYouTube(token, show.music.url)
      step('Syncing to YouTube')
      startSync(0)
      await until(token, async () => {
        if (!ytChild) throw Error('The YouTube sync stopped' + (ytLast ? ': ' + ytLast.replace(/^ytsync: /, '') : '') + '. Press Play again.')
        return (await benchStatus())?.mode === 'playing'
      }, 60000, 'YouTube did not start')
    } else if (show.music.source !== 'youtube') {
      await command('restart')
      await until(token, async () => (await benchStatus())?.mode === 'playing', 5000, 'The show did not start')
      const st = await benchStatus()
      if (st.audio && st.audio !== 'running' && show.music.source !== 'silent') run.warn = 'Sound is ' + st.audio + '. Click the projector window once.'
    }
    if (token !== run.token) return
    Object.assign(run, {phase: 'live', step: '', warn: run.warn})
    if (run.embedded) syncTick()
    log(show.title + ': playing')
  } catch (error) {
    if (error === CANCEL) return
    Object.assign(run, {phase: 'error', step: '', error: error.message})
    log(show.title + ': failed:', error.message)
  }
}

async function pause() {
  const show = library().shows.find(s => s.id === run.id)
  if (!show || run.phase !== 'live') return
  if (run.embedded) tell('pause')
  else if (show.music.source === 'youtube') await (await youtubePage())?.evaluate(() => document.querySelector('video')?.pause())
  else await command('pause')
}

async function resume(client) {
  const show = library().shows.find(s => s.id === run.id)
  if (run.embedded) {
    if (!fresh(2500) || player?.host !== client) { play(show.id, client); return }  // the old page is gone: start over here
    tell('play', {from: null})
  } else if (show.music.source === 'youtube') {
    const yt = await youtubePage()
    if (!yt) return play(show.id)
    if (!ytChild) startSync(await yt.evaluate(() => document.querySelector('video')?.currentTime ?? 0))
    else await yt.evaluate(() => document.querySelector('video')?.play())
  } else await command('play')
}

// What the page shows: derived from the bench and YouTube each time, so pressing Space on the
// projector or closing a window is reflected too.
let ytCache = {at: 0, v: null}
async function ytState() {
  if (Date.now() - ytCache.at < 300) return ytCache.v
  const yt = await youtubePage().catch(() => null)
  const v = yt ? await yt.evaluate(() => {
    const v = document.querySelector('video'), mp = document.querySelector('#movie_player')
    return v ? {t: v.currentTime, paused: v.paused, ad: !!mp?.classList.contains('ad-showing')} : null
  }).catch(() => null) : null
  ytCache = {at: Date.now(), v}
  return v
}
// The page reloads itself when the launcher's own code changes (or the launcher restarts).
const BOOT = Date.now()
const uiVersion = () => BOOT + ':' + ['index.html', 'app.js'].map(f => { try { return statSync(path.join(here, f)).mtimeMs } catch { return 0 } }).join(':')
async function state() {
  const lib = library(), show = lib.shows.find(s => s.id === run.id)
  const out = {id: run.id, phase: run.phase, step: run.step, error: run.error, warn: run.warn, time: null,
    version: lib.version, ui: uiVersion(), ytTab: !!(show?.music.source === 'youtube' && !run.embedded), player, job: job ? {kind: job.kind, videoId: job.videoId, since: job.since} : null,
    warm: warm && {title: warm.title, left: warm.left}}
  if (run.embedded) out.sync = {seeks: sync.seeks, drift: sync.ema === null ? null : +sync.ema.toFixed(3)}
  if (!show || run.phase !== 'live') return out
  if (run.embedded) {
    const r = report
    if (!fresh(2500)) {
      out.phase = 'paused'
      out.time = r?.t ?? null
      out.step = 'The page playing the music was closed. Press Play to start again.'
    } else {
      out.phase = r.state === YT.ENDED ? 'ended' : [YT.PLAYING, YT.BUFFERING].includes(r.state) ? 'playing' : 'paused'
      out.time = r.t
      if (out.phase === 'playing' && (r.stalled || r.state === YT.BUFFERING)) out.step = 'Waiting for YouTube. The show holds.'
    }
  } else if (show.music.source === 'youtube') {
    const v = ytChild ? await ytState() : null
    out.phase = !ytChild ? 'ended' : v?.paused && !v.ad ? 'paused' : 'playing'
    out.time = v?.t ?? null
    if (v?.ad) out.step = 'A YouTube ad is on. The show waits.'
  } else {
    const st = await benchStatus()
    if (!st?.live || st.title !== show.title) out.phase = 'idle'
    else {
      out.phase = {playing: 'playing', paused: 'paused', finished: 'ended'}[st.mode] ?? 'idle'
      out.time = st.time
    }
  }
  return out
}

// ---------- warm-up: every show compiled once in the projector's browser while nothing plays ----------
// Edge keeps compiled GPU programs on disk, keyed by their source, so a show that has been loaded once
// starts in a fraction of a second next time instead of 5-30 s. While nothing is playing and the projector
// is dark, load each show whose code, effects or scan changed since its last warm-up: the page compiles a
// show as it loads and draws nothing until Play, so the wall stays black. Pressing Play cancels it at once.
const WARM_FILE = path.join(root, '.run', 'warm.json')
let warm = null, warming = false
const stamp = p => { try { const s = statSync(p); return s.isDirectory() ? readdirSync(p).sort().map(f => f + '=' + stamp(path.join(p, f))).join(',') : s.size + ':' + Math.round(s.mtimeMs) } catch { return '' } }
const warmKey = id => createHash('sha1').update([path.join('shows', id), 'effects', 'engine', 'scene/layout.json', 'scene/map.bin', 'show/features.js']
  .map(p => stamp(path.join(root, p))).join('|')).digest('hex').slice(0, 16)
async function warmTick() {
  if (warming || !['idle', 'live'].includes(run.phase)) return
  warming = true
  const token = run.token
  try {
    const st = await benchStatus()
    if (!st?.live || st.busy || st.camera || !['stopped', 'finished', 'paused'].includes(st.mode) || !['black', 'show'].includes(st.view)) return
    if (!['idle', 'ended'].includes((await state()).phase) || !(await cdpUp())) return
    const page = await outputPage()
    if (!page) return
    const done = readJson(WARM_FILE) ?? {}
    const newest = d => { try { return Math.max(0, ...readdirSync(d).map(f => statSync(path.join(d, f)).mtimeMs)) } catch { return Date.now() } }
    // skip shows still being written (changed in the last 2 minutes) or missing files
    const todo = library().shows.filter(s => !s.missing.length && Date.now() - newest(path.join(root, 'shows', s.id)) > 120000 && done[s.id] !== warmKey(s.id))
    if (!todo.length || token !== run.token) return
    const show = todo[0], key = warmKey(show.id), t0 = Date.now()
    warm = {id: show.id, title: show.title, left: todo.length}
    log('warming up', show.title + ',', todo.length, 'to go')
    const {missing} = useShow(show.id)
    if (!missing.length) {
      await page.goto(BENCH + '/', {waitUntil: 'load', timeout: 60000})
      await until(token, async () => {
        const s = await benchStatus()
        return s?.live && s.title === show.title && (s.ready || s.error)
      }, 120000, 'warm-up of ' + show.title + ' timed out')
    }
    done[show.id] = key
    writeFileSync(WARM_FILE, JSON.stringify(done, null, 1))
    log('warm:', show.title, 'in', Math.round((Date.now() - t0) / 1000), 's')
  } catch (error) {
    if (error !== CANCEL && token === run.token) log('warm-up:', error.message)
  } finally { warm = null; warming = false }
}
setInterval(warmTick, 6000)

// ---------- the playlist: refreshed every few minutes; new songs analysed while YouTube is free ----------
// Analysis is the silent feature pass from tools/yt.mjs (Web Audio, nothing reaches the speakers, nothing
// is recorded), then tools/analyze_features.py. Results go to .run/inbox/<videoId>/ for building a show.
const PLAYLIST = process.env.SHOWS_PLAYLIST ?? 'Claude'
const PY = path.join(root, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python')
let job = null                                        // {kind: 'playlist' | 'analyse', videoId, child, since}
const chromeShowBusy = () => {                         // a separate-Chrome YouTube show needs the YouTube tab
  const show = run.id && library().shows.find(x => x.id === run.id)
  return show?.music.source === 'youtube' && !run.embedded && ['starting', 'live'].includes(run.phase)
}
function stopJob() { if (job?.child) { preempted = true; job.child.kill(); log('stopped ' + job.kind + ' to free YouTube') } job = null }
function jobStep(kind, videoId, args, ms, cmd = process.execPath) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {cwd: root, windowsHide: true, env: {...process.env, YT_LAUNCHER: '1'}})
    job = {kind, videoId, child, since: Date.now()}
    let out = ''
    child.stdout.on('data', d => { out += d })
    child.stderr.on('data', d => { out += d })
    const timer = setTimeout(() => child.kill(), ms)
    child.on('exit', code => {
      clearTimeout(timer)
      if (job?.child === child) job = null
      code === 0 ? resolve(out) : reject(Error(out.trim().split('\n').filter(l => /error/i.test(l))[0] || kind + ' failed'))
    })
  })
}
let lastPlaylist = 0, ticking = false
async function backgroundTick() {
  if (ticking || job || run.phase === 'starting' || chromeShowBusy() || tabHolder()) return
  ticking = true
  try { if (await isUp(YT_CDP)) await backgroundWork() } finally { ticking = false }
}
async function backgroundWork() {
  let song = null
  try {
    if (Date.now() - lastPlaylist > 3 * 60000) {
      lastPlaylist = Date.now()
      await jobStep('playlist', null, [path.join(root, 'tools', 'playlist.mjs'), PLAYLIST], 60000)
      return
    }
    song = library().inbox.find(x => !x.analysed && x.playable !== false && !failed.has(x.videoId))
    if (!song) return
    const dir = path.join(root, '.run', 'inbox', song.videoId)
    mkdirSync(dir, {recursive: true})
    writeFileSync(path.join(dir, 'info.json'), JSON.stringify(song, null, 1))
    log('analysing "' + song.title + '" (silent, about ' + Math.round((song.seconds ?? 240) / 60) + ' min)')
    const ms = ((song.seconds ?? 600) + 180) * 1000
    await jobStep('analyse', song.videoId, [path.join(root, 'tools', 'yt.mjs'), 'load', song.url], 200000)
    await jobStep('analyse', song.videoId, [path.join(root, 'tools', 'yt.mjs'), 'analyze', path.join(dir, 'features.json')], ms)
    await jobStep('analyse', song.videoId, ['-I', path.join(root, 'tools', 'analyze_features.py'), path.join(dir, 'features.json'),
      path.join(dir, 'song.json'), path.join(dir, 'drums.json'), path.join(dir, 'plot.png')], 300000, PY)
    log('analysed "' + song.title + '"')
  } catch (error) {
    log('background:', error.message)
    if (song && !preempted) failed.add(song.videoId)  // stopped for a show: try again later; failed: skip this run
    preempted = false
  }
}
const failed = new Set()                              // songs whose analysis failed this run (retried after a restart)
let preempted = false
setInterval(backgroundTick, 5000)

// ---------- http ----------
const files = {'/': ['index.html', 'text/html; charset=utf-8'], '/app.js': ['app.js', 'text/javascript; charset=utf-8']}
const server = http.createServer(async (req, res) => {
  const send = (code, body, type = 'application/json; charset=utf-8') => {
    res.writeHead(code, {'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
      // YouTube refuses embeds from pages that send no referrer, so send the origin (it's localhost)
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Content-Security-Policy': "default-src 'self'; script-src 'self' https://www.youtube.com https://s.ytimg.com; " +
        "frame-src https://www.youtube.com; img-src 'self' data: https://i.ytimg.com; style-src 'self' 'unsafe-inline'; " +
        "connect-src 'self'; frame-ancestors 'none'"})
    res.end(type.startsWith('application/json') ? JSON.stringify(body) : body)
  }
  if (![HOST, 'localhost:' + PORT].includes(req.headers.host) || req.headers['sec-fetch-site'] === 'cross-site')
    return send(403, {error: 'forbidden'})
  const url = new URL(req.url, 'http://' + HOST)
  try {
    if (req.method === 'GET') {
      if (files[url.pathname]) return send(200, readFileSync(path.join(here, files[url.pathname][0])), files[url.pathname][1])
      if (url.pathname === '/api/library') return send(200, library())
      if (url.pathname === '/api/state') return send(200, await state())
      return send(404, {error: 'not found'})
    }
    if (req.method !== 'POST' || req.headers['x-shows'] !== '1') return send(403, {error: 'forbidden'})
    let body = ''
    for await (const chunk of req) { body += chunk; if (body.length > 4096) return send(413, {error: 'too large'}) }
    const msg = body ? JSON.parse(body) : {}, {id} = msg
    const client = typeof msg.client === 'string' ? msg.client.slice(0, 64) : null
    if (url.pathname === '/api/yt') {                  // the hosting page's player clock
      if (player && client === player.host && Number.isFinite(msg.t) && Number.isInteger(msg.state))
        report = {seq: msg.seq, t: msg.t, state: msg.state, stalled: !!msg.stalled, error: Number.isInteger(msg.error) ? msg.error : null,
          at: performance.now()}
      return send(200, {ok: true})
    }
    if (url.pathname === '/api/play') {
      const show = library().shows.find(s => s.id === id)
      if (!show) return send(404, {error: 'no show called ' + id})
      if (show.missing.length) return send(409, {error: 'Missing ' + show.missing.join(', ')})
      const now = await state()
      if (now.id === id && now.phase === 'paused') await resume(client)
      else play(id, client)                           // runs in the background; the page follows /api/state
      return send(200, await state())
    }
    if (url.pathname === '/api/pause') { await pause(); return send(200, await state()) }
    if (url.pathname === '/api/refresh') { lastPlaylist = Math.min(lastPlaylist, Date.now() - 2.75 * 60000); return send(200, {ok: true}) }
    return send(404, {error: 'not found'})
  } catch (error) {
    log('error', error.message)
    send(500, {error: error.message})
  }
})

// Open the page in Google Chrome so YouTube plays with your signed-in account (e.g. Premium, no ads).
// .run/launcher.json can name the Chrome profile folder: {"chromeProfile": "Default"}. Falls back to the
// default browser. SHOWS_BROWSER=default forces the default browser.
function openPage() {
  if (process.platform !== 'win32' || process.argv.includes('--no-open')) return
  const url = 'http://' + HOST + '/', cfg = readJson(path.join(root, '.run', 'launcher.json')) ?? {}
  const chromeExe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', process.env.LOCALAPPDATA + '/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(existsSync)
  if (chromeExe && process.env.SHOWS_BROWSER !== 'default')
    spawn(chromeExe, [...(cfg.chromeProfile ? ['--profile-directory=' + cfg.chromeProfile] : []), url], {stdio: 'ignore', detached: true}).unref()
  else spawn('cmd.exe', ['/c', 'start', '', url], {stdio: 'ignore', detached: true, windowsHide: true}).unref()
}
server.on('error', error => {
  if (error.code !== 'EADDRINUSE') throw error
  log('already running on http://' + HOST + '/')
  openPage()
  setTimeout(() => process.exit(0), 500)
})
server.listen(PORT, '127.0.0.1', () => {
  log('vision.ai shows on http://' + HOST + '/  (Ctrl+C or close this window to stop)')
  library()
  openPage()
})
