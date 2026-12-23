// Read a YouTube / YouTube Music playlist (default: the one named "Claude") from the signed-in YouTube
// Chrome profile (see tools/yt.mjs) and save it to .run/playlist.json. It fetches the playlist pages
// from inside an open www.youtube.com tab, so it uses that account (private playlists work) and no
// window opens. These are the songs waiting to become shows.
//   node tools/playlist.mjs [name]        (prints the songs; YT_CDP points at another browser)
//   node tools/playlist.mjs --all         (lists the playlists it can see)
import {createRequire} from 'node:module'
import {spawnSync} from 'node:child_process'
import {writeFileSync, mkdirSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const require = createRequire(new URL('../package.json', import.meta.url))
const {chromium} = require('playwright-core')

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const name = process.argv[2] ?? 'Claude'
const CDP_URL = process.env.YT_CDP ?? 'http://127.0.0.1:9334'
const up = () => fetch(CDP_URL + '/json/version', {signal: AbortSignal.timeout(1200)}).then(() => true, () => false)
if (!(await up())) spawnSync(process.execPath, [path.join(root, 'tools', 'yt.mjs'), 'account'], {stdio: 'ignore'})   // starts Chrome
const browser = await chromium.connectOverCDP(CDP_URL)
const ctx = browser.contexts()[0]
const host = u => { try { return new URL(u).hostname } catch { return '' } }
const {isAnalysisPage} = await import('./yt-busy.mjs')
let page = null, made = false                 // a www.youtube.com tab, not an analysis tab
for (const p of ctx.pages()) if (host(p.url()) === 'www.youtube.com' && !(await isAnalysisPage(p))) { page = p; break }
if (!page) {                                  // no YouTube tab: open one quietly in the background
  page = await ctx.newPage()
  made = true
  await page.goto('https://www.youtube.com/', {waitUntil: 'domcontentloaded'})
}

// In the page: fetch a YouTube URL with the account's cookies and return its ytInitialData.
const initialData = url => page.evaluate(async url => {
  const html = await (await fetch(url, {credentials: 'include'})).text()
  const at = html.indexOf('ytInitialData = ')
  if (at < 0) return null
  const start = html.indexOf('{', at)
  let depth = 0, inStr = false, esc = false
  for (let i = start; i < html.length; i++) {          // find the end of the JSON object
    const c = html[i]
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue }
    if (c === '"') inStr = true
    else if (c === '{') depth++
    else if (c === '}' && --depth === 0) return JSON.parse(html.slice(start, i + 1))
  }
  return null
}, url)
const text = t => t?.simpleText ?? t?.content ?? t?.runs?.map(r => r.text).join('') ?? ''
function* walk(o) {
  if (!o || typeof o !== 'object') return
  yield o
  for (const v of Object.values(o)) yield* walk(v)
}

// 1. find the playlist by name among the account's playlists
const feed = await initialData('/feed/playlists')
if (!feed) throw Error('could not read your playlists (signed in?)')
let found = null
const all = []
for (const o of walk(feed)) {
  const lock = o.lockupViewModel, grid = o.gridPlaylistRenderer ?? o.playlistRenderer
  const id = lock?.contentId ?? grid?.playlistId
  const title = lock ? text(lock.metadata?.lockupMetadataViewModel?.title) : text(grid?.title)
  if (id && title) all.push(title)
  if (id && title.trim().toLowerCase() === name.toLowerCase()) { found = {id, title}; break }
}
if (name === '--all') { console.log('your playlists: ' + (all.join(' | ') || '(none found)')); await browser.close(); process.exit(0) }
if (!found) {
  console.log(`no playlist named "${name}" yet`)
  writeOut({name, id: null, songs: []})
} else {
  // 2. read its songs
  const data = await initialData('/playlist?list=' + encodeURIComponent(found.id))
  const songs = [], seen = new Set()
  for (const o of walk(data)) {
    const r = o.playlistVideoRenderer
    if (!r?.videoId || seen.has(r.videoId)) continue
    seen.add(r.videoId)
    songs.push({videoId: r.videoId, title: text(r.title), artist: text(r.shortBylineText), seconds: Number(r.lengthSeconds) || null,
      playable: r.isPlayable !== false, url: 'https://www.youtube.com/watch?v=' + r.videoId})
  }
  writeOut({name: found.title, id: found.id, songs})
  console.log(`"${found.title}": ${songs.length} songs`)
  songs.forEach((s, i) => console.log(`${i + 1}. ${s.title} | ${s.artist} | ${s.seconds ? Math.floor(s.seconds / 60) + ':' + String(s.seconds % 60).padStart(2, '0') : '?'} | ${s.videoId}`))
}
if (made) await page.close()
await browser.close()

function writeOut(list) {
  mkdirSync(path.join(root, '.run'), {recursive: true})
  writeFileSync(path.join(root, '.run', 'playlist.json'), JSON.stringify({...list, fetchedAt: new Date().toISOString()}, null, 1))
}
