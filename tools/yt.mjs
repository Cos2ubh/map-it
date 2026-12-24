// YouTube helper. YouTube runs in its own Google Chrome profile (.run/chrome-youtube-profile, DevTools
// on 9334), started here when needed. Sign in to YouTube in that window once with a YouTube Premium
// account and it stays signed in, so there are no ads. YT_CDP points the tools at another browser.
// The YouTube window lives on the LAPTOP screen.
// Nothing is downloaded or recorded: the analysis pass only stores music features (band levels,
// loudness) sampled while the video plays, silently, through Web Audio inside the YouTube page.
//   node yt.mjs account                 -> {loggedIn, premium} for the YouTube window (opens Chrome if needed)
//   node yt.mjs signin                  -> shows the window on Google's sign-in page for YouTube
//   node yt.mjs search "<query>"        -> top results (title | channel | length | url)
//   node yt.mjs load <watch-url>        -> open/navigate the YouTube window, wait out ads, pause at 0, then the
//                                          best settings (highest quality, Stable volume off; one "settings:" line)
//   node yt.mjs best                    -> the same best settings for the open video, only while it's paused
//   node yt.mjs analyze <out.json>      -> silent full pass, writes ~100 Hz features (one song in this tab, 1x;
//                                          tools/analyze-many.mjs does several at once in their own tabs, 2x)
//   node yt.mjs state | play | pause | seek <s> | mute | unmute
import {createRequire} from 'node:module'
import {writeFileSync, existsSync, mkdirSync} from 'node:fs'
import {spawn} from 'node:child_process'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const require = createRequire(new URL('../package.json', import.meta.url))
const {chromium} = require('playwright-core')

const [cmd, arg] = process.argv.slice(2)
// Don't pull the tab from under a running show or another tool (the launcher's own calls are allowed).
if (cmd !== 'state' && process.env.YT_LAUNCHER !== '1') {
  const { tabHolder } = await import('./yt-busy.mjs')
  const h = tabHolder()
  if (h) { console.error(`YouTube is busy (${h.what}, pid ${h.pid}), so I'm not touching it`); process.exit(3) }
  const st = await fetch('http://127.0.0.1:8430/api/state', {signal: AbortSignal.timeout(1500)}).then(r => r.json()).catch(() => null)
  if (st?.ytTab && ['starting', 'playing', 'paused'].includes(st.phase)) {
    console.error(`the launcher is ${st.phase} "${st.id}" from this YouTube tab, so I'm not touching it`); process.exit(3)
  }
}
if (['load', 'analyze', 'search'].includes(cmd)) (await import('./yt-busy.mjs')).holdTab(cmd)
const CDP_URL = process.env.YT_CDP ?? 'http://127.0.0.1:9334'
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const up = () => fetch(CDP_URL + '/json/version', {signal: AbortSignal.timeout(1200)}).then(() => true, () => false)
async function startChrome() {
  const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', process.env.LOCALAPPDATA + '/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(existsSync)
  if (!exe) throw Error('Google Chrome not found')
  const profile = path.join(root, '.run', 'chrome-youtube-profile')   // never the everyday profile: Chrome
  mkdirSync(profile, {recursive: true})                               // refuses DevTools on that one
  spawn(exe, ['--user-data-dir=' + profile, '--remote-debugging-port=' + new URL(CDP_URL).port, '--no-first-run',
    '--no-default-browser-check', '--window-position=80,60', '--window-size=1280,820', 'https://www.youtube.com/'],
    {detached: true, stdio: 'ignore'}).unref()
  for (let i = 0; i < 80 && !(await up()); i++) await new Promise(r => setTimeout(r, 250))
  if (!(await up())) throw Error('Chrome did not open')
}
if (!(await up())) {
  if (process.env.YT_CDP) throw Error('no browser on ' + CDP_URL)
  await startChrome()
}
const browser = await chromium.connectOverCDP(CDP_URL)
const ctx = browser.contexts()[0]
const host = u => { try { return new URL(u).hostname } catch { return '' } }
const {isAnalysisPage} = await import('./yt-busy.mjs')
let page = null                                                      // not music.youtube.com, not an analysis tab
for (const p of ctx.pages()) if (host(p.url()) === 'www.youtube.com' && !(await isAnalysisPage(p))) { page = p; break }

async function ensurePage() {
  if (page) return page
  const cdp = await browser.newBrowserCDPSession()
  const {targetId} = await cdp.send('Target.createTarget', {url: 'about:blank', newWindow: true})
  const {windowId} = await cdp.send('Browser.getWindowForTarget', {targetId})
  await cdp.send('Browser.setWindowBounds', {windowId, bounds: {windowState: 'normal'}})
  await cdp.send('Browser.setWindowBounds', {windowId, bounds: {left: 60, top: 40, width: 1280, height: 820}})
  for (let i = 0; i < 20 && !page; i++) { await new Promise(r => setTimeout(r, 200)); page = ctx.pages().find(p => p.url() === 'about:blank') }
  return page
}
const vid = () => page.evaluate(() => {
  const v = document.querySelector('video'), mp = document.querySelector('#movie_player')
  return v ? {t: v.currentTime, d: v.duration, paused: v.paused, muted: v.muted, ad: !!mp?.classList.contains('ad-showing'),
    title: document.title, url: location.href} : null
})
// Ads are muted while they run, skipped when YouTube allows it, and kept playing if they get paused
// (a paused ad never ends).
const SKIP = '.ytp-skip-ad-button, .ytp-ad-skip-button-modern, .ytp-ad-skip-button, [class*="skip-ad-button"]'
async function waitAds(maxS = 150) {
  for (let i = 0; i < maxS * 2; i++) {
    const s = await vid().catch(() => null)          // the page may be mid-navigation: just look again
    if (!s) { await page.waitForTimeout(500); continue }
    if (s && !s.ad && s.d > 0) {
      return s
    }
    await page.evaluate(() => {
      const v = document.querySelector('video')
      if (v && document.querySelector('#movie_player')?.classList.contains('ad-showing')) { v.muted = true; if (v.paused) v.play().catch(() => {}) }
    }).catch(() => {})
    // a real (trusted) click: YouTube may ignore a scripted .click() on Skip
    const skip = page.locator(SKIP).first()
    if (await skip.isVisible().catch(() => false)) await skip.click({timeout: 1500}).catch(() => {})
    await page.waitForTimeout(500)
  }
  throw Error('ad did not finish')
}

// Best playback settings for a show, applied while the video is paused before it starts (never while it
// plays): the highest video quality offered (not "auto") and YouTube's "Stable volume" OFF (it squashes the
// music's dynamics; setDrcUserPreference(0) is what its menu toggle calls, saved in yt-player-drc-pref).
// Prints one line: quality before -> after, Stable volume before -> after.
async function bestSettings() {
  const before = await page.evaluate(() => {
    const mp = document.querySelector('#movie_player'), v = document.querySelector('video')
    if (!mp?.getAvailableQualityLevels || !v) return {error: 'no YouTube player'}
    if (!v.paused) return {error: 'the video is playing, so its settings are left alone'}
    const levels = mp.getAvailableQualityLevels().filter(q => q !== 'auto'), best = levels[0]
    const out = {quality: mp.getPlaybackQuality(), label: mp.getPlaybackQualityLabel?.(), levels, best, drc: mp.getDrcUserPreference?.(), drcState: mp.getDrcState?.(),
      hqa: mp.hasHqaAudioTrack?.() ?? false}
    if (best) { mp.setPlaybackQualityRange(best, best); mp.setPlaybackQuality?.(best) }
    if (mp.setDrcUserPreference && mp.getDrcUserPreference() !== 0) mp.setDrcUserPreference(0)
    return out
  })
  if (before.error) return console.log('settings: ' + before.error)
  let after
  for (let i = 0; i < 16; i++) {                                     // the switch lands once the new format is buffered
    await page.waitForTimeout(500)
    after = await page.evaluate(() => { const mp = document.querySelector('#movie_player')
      return {quality: mp.getPlaybackQuality(), label: mp.getPlaybackQualityLabel?.(), drc: mp.getDrcUserPreference?.(), drcState: mp.getDrcState?.(), paused: document.querySelector('video').paused} })
    if (after.quality === before.best) break
  }
  const sv = p => p === 0 ? 'off' : p === 1 ? 'on' : String(p)
  console.log(`settings: quality ${before.quality}${before.label ? ' (' + before.label + ')' : ''} -> ${after.quality}${after.label ? ' (' + after.label + ')' : ''}` +
    ` (best of ${before.levels.join(',')}), stable volume ${sv(before.drc)} -> ${sv(after.drc)}` +
    (after.drcState === 1 ? ' (this video has no Stable volume track)' : after.drcState === 0 ? ' (applies to this video)' : '') +
    `, audio ${before.hqa ? 'high-quality track offered' : 'standard (no high-quality track offered)'}`)
}

async function showWindow() {
  const s = await browser.newBrowserCDPSession(), ps = await ctx.newCDPSession(page)
  const {targetInfo} = await ps.send('Target.getTargetInfo')
  const {windowId} = await s.send('Browser.getWindowForTarget', {targetId: targetInfo.targetId})
  await s.send('Browser.setWindowBounds', {windowId, bounds: {windowState: 'normal'}})
  await page.bringToFront()
}

if (cmd === 'account') {
  await ensurePage()
  if (new URL(page.url()).hostname !== 'www.youtube.com') await page.goto('https://www.youtube.com/', {waitUntil: 'domcontentloaded'})
  await page.waitForFunction(() => window.ytcfg?.data_?.LOGGED_IN !== undefined, null, {timeout: 20000}).catch(() => {})
  console.log(JSON.stringify(await page.evaluate(() => ({
    loggedIn: window.ytcfg?.data_?.LOGGED_IN === true,
    premium: /PREMIUM/i.test(JSON.stringify(window.ytInitialData?.topbar?.desktopTopbarRenderer?.logo ?? {})),
  }))))
} else if (cmd === 'signin') {
  await ensurePage()
  await page.goto('https://accounts.google.com/ServiceLogin?service=youtube&continue=' + encodeURIComponent('https://www.youtube.com/'))
  await showWindow()
  console.log('sign in to YouTube in the Chrome window')
} else if (cmd === 'search') {
  await ensurePage()
  await page.goto('https://www.youtube.com/results?search_query=' + encodeURIComponent(arg), {waitUntil: 'domcontentloaded'})
  await page.waitForSelector('ytd-video-renderer', {timeout: 20000})
  const rows = await page.evaluate(() => [...document.querySelectorAll('ytd-video-renderer')].slice(0, 10).map(r => [
    r.querySelector('#video-title')?.textContent.trim(), r.querySelector('#channel-name a, ytd-channel-name a')?.textContent.trim(),
    r.querySelector('badge-shape .yt-badge-shape__text, ytd-thumbnail-overlay-time-status-renderer #text, .badge-shape-wiz__text')?.textContent.trim(),
    r.querySelector('a#thumbnail')?.href?.split('&')[0]]))
  rows.forEach((r, i) => console.log(i, r.join(' | ')))
} else if (cmd === 'load') {
  await ensurePage()
  const quiet = () => page.evaluate(() => {                         // start muted: no blip through the speakers
    const now = Date.now()
    try { localStorage.setItem('yt-player-volume', JSON.stringify({data: JSON.stringify({volume: 100, muted: true}), expiration: now + 2592e6, creation: now})) } catch {}
    const v = document.querySelector('video'), mp = document.querySelector('#movie_player')
    mp?.mute?.(); if (v) v.muted = true
  }).catch(() => {})
  if (host(page.url()) === 'www.youtube.com') await quiet()
  await page.goto(arg, {waitUntil: 'domcontentloaded'})
  await page.waitForSelector('video', {timeout: 30000})
  await quiet()
  await page.keyboard.press('Shift').catch(() => {})                 // a trusted gesture so audio may start
                                                                     // (a click on the player would pause it, or open an ad)
  const s = await waitAds()
  for (let i = 0; i < 5; i++) {
    try { await page.evaluate(() => { const v = document.querySelector('video'); v.pause(); v.currentTime = 0 }); break }
    catch { await page.waitForTimeout(400) }
  }
  await bestSettings().catch(error => console.log('settings: not applied (' + error.message.split('\n')[0] + ')'))
  console.log(JSON.stringify(await vid()))
} else if (cmd === 'best') {                                         // the show's video is already open and paused
  if (!page) throw Error('no YouTube window')
  await bestSettings()
} else if (cmd === 'analyze') {
  if (!page) throw Error('load a video first')
  await waitAds()
  const beat = () => page.evaluate(() => { window.__visionaiBeat = Date.now() }).catch(() => {})
  await beat()
  const heart = setInterval(beat, 1000)                              // the page stops by itself if this process dies
  const res = await page.evaluate(async () => {
    const v = document.querySelector('video')
    v.pause(); v.currentTime = 0
    const ac = window.__visionaiAC ?? (window.__visionaiAC = new AudioContext())
    const src = window.__visionaiSrc ?? (window.__visionaiSrc = ac.createMediaElementSource(v))
    const an = ac.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = 0
    src.disconnect(); src.connect(an)                                  // NOT to the speakers: a silent pass
    document.querySelector('#movie_player')?.unMute?.(); v.muted = false; v.volume = 1   // the analyser needs the real signal
    await ac.resume()
    const sr = ac.sampleRate, nb = an.frequencyBinCount, bins = new Float32Array(nb), td = new Float32Array(an.fftSize)
    const edges = Array.from({length: 33}, (_, i) => 40 * Math.pow(11000 / 40, i / 32))
    const bandBins = edges.slice(0, 32).map((lo, i) => [Math.max(1, Math.floor(lo / (sr / 2) * nb)), Math.max(Math.floor(lo / (sr / 2) * nb) + 1, Math.floor(edges[i + 1] / (sr / 2) * nb))])
    const frames = []
    await new Promise(r => setTimeout(r, 300))
    await v.play()
    await new Promise(done => {
      const iv = setInterval(() => {
        if (v.ended || v.currentTime >= v.duration - .05) { clearInterval(iv); done() }
        if (Date.now() - (window.__visionaiBeat ?? Date.now()) > 5000) { v.pause(); clearInterval(iv); done(); return }   // orphaned
        if (v.paused) { v.play().catch(() => {}); return }
        an.getFloatFrequencyData(bins); an.getFloatTimeDomainData(td)
        let e = 0; for (let i = 0; i < td.length; i++) e += td[i] * td[i]
        const row = [Math.round(v.currentTime * 1000) / 1000, Math.round(Math.sqrt(e / td.length) * 10000) / 10000]
        for (const [a, b] of bandBins) { let p = 0; for (let k = a; k < b; k++) p += Math.pow(10, bins[k] / 10); row.push(Math.round(10 * Math.log10(p / (b - a) + 1e-12) * 10) / 10) }
        frames.push(row)
      }, 10)
    })
    v.pause()
    v.muted = true; document.querySelector('#movie_player')?.mute?.()   // stays quiet until a show sets its level
    src.disconnect(); src.connect(ac.destination)                      // back to normal playback
    return {duration: v.duration, title: document.title, url: location.href, rate: sr, edges, frames}
  })
  clearInterval(heart)
  writeFileSync(arg, JSON.stringify(res))
  console.log('frames', res.frames.length, 'duration', res.duration, res.title)
} else {
  if (!page) throw Error('no YouTube window')
  if (cmd === 'play') await page.evaluate(() => document.querySelector('video').play())
  if (cmd === 'pause') await page.evaluate(() => document.querySelector('video').pause())
  if (cmd === 'seek') await page.evaluate(t => { document.querySelector('video').currentTime = t }, Number(arg))
  if (cmd === 'mute' || cmd === 'unmute') await page.evaluate(m => { document.querySelector('video').muted = m }, cmd === 'mute')
  console.log(JSON.stringify(await vid()))
}
await browser.close()
