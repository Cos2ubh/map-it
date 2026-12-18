// YouTube helper for the output Edge (CDP 9333). The YouTube window lives on the LAPTOP screen.
// Nothing is downloaded or recorded: the analysis pass only stores music features (band levels,
// loudness) sampled while the video plays, silently, through Web Audio inside the YouTube page.
//   node yt.mjs search "<query>"        -> top results (title | channel | length | url)
//   node yt.mjs load <watch-url>        -> open/navigate the YouTube window, wait out ads, pause at 0
//   node yt.mjs analyze <out.json>      -> silent full pass, writes ~100 Hz features
//   node yt.mjs state | play | pause | seek <s> | mute | unmute
import {createRequire} from 'node:module'
import {writeFileSync} from 'node:fs'
const require = createRequire(new URL('../package.json', import.meta.url))
const {chromium} = require('playwright-core')

const [cmd, arg] = process.argv.slice(2)
const browser = await chromium.connectOverCDP('http://127.0.0.1:9333')
const ctx = browser.contexts()[0]
let page = ctx.pages().find(p => p.url().includes('youtube.com'))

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
async function waitAds(maxS = 120) {
  for (let i = 0; i < maxS * 2; i++) {
    const s = await vid()
    if (s && !s.ad && s.d > 0) return s
    await page.evaluate(() => document.querySelector('.ytp-skip-ad-button, .ytp-ad-skip-button-modern, .ytp-ad-skip-button')?.click())
    await page.waitForTimeout(500)
  }
  throw Error('ad did not finish')
}

if (cmd === 'search') {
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
  await page.goto(arg, {waitUntil: 'domcontentloaded'})
  await page.waitForSelector('video', {timeout: 30000})
  await page.mouse.click(640, 300).catch(() => {})                   // a trusted gesture so audio may start
  const s = await waitAds()
  await page.evaluate(() => { const v = document.querySelector('video'); v.pause(); v.currentTime = 0 })
  console.log(JSON.stringify(await vid()))
} else if (cmd === 'analyze') {
  if (!page) throw Error('load a video first')
  await waitAds()
  const res = await page.evaluate(async () => {
    const v = document.querySelector('video')
    v.pause(); v.currentTime = 0
    const ac = window.__mapitAC ?? (window.__mapitAC = new AudioContext())
    const src = window.__mapitSrc ?? (window.__mapitSrc = ac.createMediaElementSource(v))
    const an = ac.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = 0
    src.disconnect(); src.connect(an)                                  // NOT to the speakers: a silent pass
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
        if (v.paused) { v.play().catch(() => {}); return }
        an.getFloatFrequencyData(bins); an.getFloatTimeDomainData(td)
        let e = 0; for (let i = 0; i < td.length; i++) e += td[i] * td[i]
        const row = [Math.round(v.currentTime * 1000) / 1000, Math.round(Math.sqrt(e / td.length) * 10000) / 10000]
        for (const [a, b] of bandBins) { let p = 0; for (let k = a; k < b; k++) p += Math.pow(10, bins[k] / 10); row.push(Math.round(10 * Math.log10(p / (b - a) + 1e-12) * 10) / 10) }
        frames.push(row)
      }, 10)
    })
    v.pause()
    src.disconnect(); src.connect(ac.destination)                      // back to normal playback
    return {duration: v.duration, title: document.title, url: location.href, rate: sr, edges, frames}
  })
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
