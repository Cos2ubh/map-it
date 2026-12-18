// A small lock for the YouTube tab (.run/yt-busy.json): which process is using it right now, a show's
// sync (tools/ytsync.mjs) or a load / analysis (tools/yt.mjs), so one can't pull the tab from under
// another. A holder that died without cleaning up doesn't count (its pid is checked).
import {readFileSync, writeFileSync, rmSync, mkdirSync} from 'node:fs'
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
