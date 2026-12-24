// A small lock for the YouTube tab (.run/yt-busy.json): which process is using it right now, a show's
// sync (tools/ytsync.mjs) or a load / analysis (tools/yt.mjs), so one can't pull the tab from under
// another. A holder that died without cleaning up doesn't count (its pid is checked).
import {readFileSync, writeFileSync, rmSync, mkdirSync, readdirSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
export const LOCK = path.join(root, '.run', 'yt-busy.json')

export const alive = pid => { try { process.kill(pid, 0); return true } catch (error) { return error.code === 'EPERM' } }

// the live process holding the tab (not this one), or null
export function tabHolder() {
  try {
    const h = JSON.parse(readFileSync(LOCK, 'utf8'))
    return h.pid && h.pid !== process.pid && alive(h.pid) ? h : null
  } catch { return null }
}
export function holdTab(what) {
  mkdirSync(path.dirname(LOCK), {recursive: true})
  writeFileSync(LOCK, JSON.stringify({pid: process.pid, what, since: new Date().toISOString()}))
  process.on('exit', releaseTab)
}
export function releaseTab() {
  try { if (JSON.parse(readFileSync(LOCK, 'utf8')).pid === process.pid) rmSync(LOCK) } catch {}
}

// tools/analyze-many.mjs runs its silent analysis passes in tabs of their own. They are never "the" YouTube tab:
// the launcher, ytsync, yt.mjs and playlist.mjs skip them (isAnalysisPage), and the analysis never touches any
// other tab. Two marks: the DevTools target id, listed in .run/analysis-tabs/<pid>.json from the moment the tab
// is created until it is closed (a crashed run's list stays until the next run closes its tabs), and
// "visionai=analyze" in the URL, which YouTube strips while loading and the tab puts back within ~0.1 s.
export const ANALYSIS_MARK = 'visionai=analyze'
export const TABS_DIR = path.join(root, '.run', 'analysis-tabs')
export const isAnalysisTab = url => String(url).includes(ANALYSIS_MARK)
const tabsFile = (pid = process.pid) => path.join(TABS_DIR, pid + '.json')
const readList = f => { try { return JSON.parse(readFileSync(f, 'utf8')) } catch { return [] } }
export function registerAnalysisTab(targetId) {
  mkdirSync(TABS_DIR, {recursive: true})
  writeFileSync(tabsFile(), JSON.stringify([...new Set([...readList(tabsFile()), targetId])]))
}
export function unregisterAnalysisTab(targetId) {
  const left = readList(tabsFile()).filter(t => t !== targetId)
  try { left.length ? writeFileSync(tabsFile(), JSON.stringify(left)) : rmSync(tabsFile()) } catch {}
}
// every listed tab: {targetId, pid, alive}
export function analysisTabs() {
  let names = []
  try { names = readdirSync(TABS_DIR).filter(n => /^\d+\.json$/.test(n)) } catch {}
  return names.flatMap(n => { const pid = Number(n.slice(0, -5)); return readList(path.join(TABS_DIR, n)).map(targetId => ({targetId, pid, alive: alive(pid)})) })
}
export const dropAnalysisList = pid => { try { rmSync(tabsFile(pid)) } catch {} }
const ids = new WeakMap()
async function targetIdOf(page) {                     // a Playwright page's DevTools target id (asked once per page)
  if (ids.has(page)) return ids.get(page)
  try {
    const s = await page.context().newCDPSession(page)
    const {targetInfo} = await s.send('Target.getTargetInfo')
    await s.detach().catch(() => {})
    ids.set(page, targetInfo.targetId)
    return targetInfo.targetId
  } catch { return null }
}
// is this Playwright page one of analyze-many's tabs?
export async function isAnalysisPage(page) {
  if (isAnalysisTab(page.url())) return true
  const listed = analysisTabs()
  if (!listed.length) return false
  const id = await targetIdOf(page)
  return !!id && listed.some(t => t.targetId === id)
}
