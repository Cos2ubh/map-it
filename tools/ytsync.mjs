// Play a silent map-it show in sync with the YouTube video in the output Edge.
// YouTube supplies the sound (through the soundbar); the show follows the video's own clock.
// How: the show is seeked to the video's time and started; from then on both run in real time, so
// the video is checked against the wall clock (NOT against the bench's /status, which the page
// only reports every 400 ms; v1/v2 chased that staleness and re-seeked hundreds of times).
// If the video jumps or stalls by more than DRIFT, the show is re-seeked and the baseline reset.
// Pauses, buffering and ads hold the show; ads are muted and skipped when allowed.
//   node ytsync.mjs [startAt=0] [offset=0] [mute] [stopAfterSeconds]     (YT_VOLUME=0..1 sets the player level)
import {createRequire} from 'node:module'
const require = createRequire(new URL('../package.json', import.meta.url))
const {chromium} = require('playwright-core')
const startAt = Number(process.argv[2] ?? 0), OFFSET = Number(process.argv[3] ?? 0), DRIFT = .08
const TEST_MUTE = process.argv[4] === 'mute', STOP_AFTER = Number(process.argv[5] ?? 1e9)
const VOLUME = Math.min(1, Math.max(0, Number(process.env.YT_VOLUME ?? 1)))   // YouTube player level, 0..1

const cmd = async (action, extra = {}) => {
  const res = await fetch('http://127.0.0.1:8420/command', {method: 'POST', headers: {'X-Map-It': '1', 'Content-Type': 'application/json'},
    body: JSON.stringify({action, ...extra})})
  return res.json()
}
const status = async () => (await fetch('http://127.0.0.1:8420/status', {headers: {'X-Map-It': '1'}})).json()

const browser = await chromium.connectOverCDP(process.env.YT_CDP ?? 'http://127.0.0.1:9334')   // YouTube's Chrome (tools/yt.mjs)
const page = browser.contexts()[0].pages().find(p => p.url().startsWith('https://www.youtube.com/watch'))   // not YouTube Music
if (!page) { console.error('no YouTube watch page'); process.exit(1) }
const yt = () => page.evaluate(() => { const v = document.querySelector('video'), mp = document.querySelector('#movie_player')
  return {t: v.currentTime, d: v.duration, paused: v.paused, ended: v.ended, ad: !!mp?.classList.contains('ad-showing'), wait: v.readyState < 3} })

await page.evaluate(([t, m, vol]) => {
  const v = document.querySelector('video'), mp = document.querySelector('#movie_player')
  // Set the level through YouTube's player: it re-applies its own volume to the <video>. Volume 0 means
  // mute, because unMute() at 0 jumps back to 5 %.
  if (mp?.setVolume) { if (m || vol === 0) mp.mute(); else { mp.setVolume(Math.round(vol * 100)); mp.unMute() } }
  else { v.muted = m || vol === 0; v.volume = vol }
  v.pause(); v.currentTime = t
}, [startAt, TEST_MUTE, VOLUME])
await cmd('pause'); await cmd('seek', {value: startAt})
await page.waitForTimeout(400)
await page.evaluate(() => document.querySelector('video').play())
let seeks = 0, maxDrift = 0, playing = false, ema = null, inAd = false, base = null
const t0 = Date.now(), drifts = []
async function lockTo(v, mid) {                    // seek + play the show at the video's time, reset the baseline
  const target = v.t + (performance.now() - mid) / 1000
  await cmd('seek', {value: target + OFFSET})
  if (!playing) await cmd('play')
  const w = performance.now()
  base = {wall: w, yt: v.t + (w - mid) / 1000}
  playing = true; ema = null
}
for (;;) {
  const a0 = performance.now(), v = await yt(), a1 = performance.now(), mid = (a0 + a1) / 2
  if (v.ended || v.t >= v.d - .05 || (Date.now() - t0) / 1000 > STOP_AFTER) break
  if (v.ad) { await page.evaluate(() => { const x = document.querySelector('video'); x.muted = true; if (x.paused) x.play().catch(() => {})
    document.querySelector('.ytp-skip-ad-button, .ytp-ad-skip-button-modern, .ytp-ad-skip-button')?.click() }); inAd = true }
  else if (inAd) { await page.evaluate(m => { const mp = document.querySelector('#movie_player'); if (mp?.mute) { if (m) mp.mute(); else mp.unMute() }
    document.querySelector('video').muted = m }, TEST_MUTE || VOLUME === 0); inAd = false }
  const live = !v.paused && !v.ad && !v.wait
  if (live && !playing) { await lockTo(v, mid); continue }
  if (!live && playing) { await cmd('pause'); playing = false; base = null }
  if (live && base) {
    const d = v.t - (base.yt + (mid - base.wall) / 1000)          // + means the video is ahead of the show
    ema = ema === null ? d : ema * .6 + d * .4
    drifts.push(d); maxDrift = Math.max(maxDrift, Math.abs(ema))
    if (Math.abs(ema) > DRIFT) { await lockTo(v, mid); seeks++ }
  }
  await page.waitForTimeout(250)
}
await cmd('pause'); await page.evaluate(() => document.querySelector('video')?.pause()).catch(() => {})   // no YouTube autoplay of the next video
const s = await status()
if (drifts.length) { const ds = drifts.map(Math.abs).sort((x, y) => x - y); console.log('drift median', ds[ds.length >> 1].toFixed(3), 'p90', ds[Math.floor(ds.length * .9)].toFixed(3)) }
console.log(JSON.stringify({done: true, seconds: Math.round((Date.now() - t0) / 1000), seeks, maxDrift: +maxDrift.toFixed(3), fps: s.fps, showTime: s.time}))
await browser.close()
