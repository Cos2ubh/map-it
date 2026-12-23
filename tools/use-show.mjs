// Make one of the shows in shows/ the active show (show/), which the bench and `npm run build` use.
// The room belongs to the scan, not to a show: show/features.js (the room's appearance, made by
// tools/features.py from the latest scan) is always kept, and the surfaces come from scene/ at build
// time. So after a rescan every show plays on the new geometry unchanged.
// If show/ holds edits that aren't saved in shows/, they are backed up to .run/ before switching.
// Usage: node tools/use-show.mjs <name>      (no name: list the shows)
import {readdirSync, cpSync, rmSync, statSync, readFileSync, existsSync, mkdirSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

export const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const lib = path.join(root, 'shows'), active = path.join(root, 'show')
const ROOM = 'features.js'                                   // per-scan, never part of a show
const skip = f => f.endsWith('.html') || f.endsWith('.md') || f === 'card.json' || f === ROOM

export const listShows = () => readdirSync(lib).filter(n => statSync(path.join(lib, n)).isDirectory()).sort()
const read = f => existsSync(f) ? readFileSync(f) : null
const same = (a, b) => a && b && a.equals(b)

// The library show whose code show/ currently holds, or null (empty, or edited and not saved yet).
export function activeShow() {
  const cur = ['index.js', 'score.js'].map(f => read(path.join(active, f)))
  if (!cur[0]) return null
  return listShows().find(n => ['index.js', 'score.js'].every((f, i) =>
    same(read(path.join(lib, n, f)), cur[i]) || (!cur[i] && !existsSync(path.join(lib, n, f))))) ?? null
}

export function useShow(name) {
  if (!listShows().includes(name)) throw Error('no show called ' + name)
  mkdirSync(active, {recursive: true})
  const mine = readdirSync(active).filter(f => f !== ROOM && f !== 'README.md')
  if (mine.length && !activeShow()) {                        // unsaved work in show/: keep a copy
    const backup = path.join(root, '.run', 'show-backup-' + new Date().toISOString().replace(/[:.]/g, '-'))
    mkdirSync(backup, {recursive: true})
    for (const f of mine) cpSync(path.join(active, f), path.join(backup, f), {recursive: true})
    console.log('backed up unsaved show/ to ' + path.relative(root, backup))
  }
  const src = path.join(lib, name)
  const files = readdirSync(src).filter(f => !skip(f))
  for (const f of mine) rmSync(path.join(active, f), {recursive: true, force: true})
  for (const f of files) cpSync(path.join(src, f), path.join(active, f), {recursive: true})   // shows may have folders (parts/)
  const code = files.filter(f => f.endsWith('.js')).map(f => readFileSync(path.join(active, f), 'utf8')).join('\n')
  const wanted = [...new Set([...code.matchAll(/from '\.\/([^']+)'/g)].map(m => m[1]))]
  return {files, missing: wanted.filter(f => !existsSync(path.join(active, f)))}
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const name = process.argv[2]
  if (!name || !listShows().includes(name)) {
    console.log('shows: ' + listShows().join(', '))
    process.exit(name ? 1 : 0)
  }
  const {files, missing} = useShow(name)
  console.log(`active show: ${name} (${files.join(', ')})`)
  if (missing.length) console.log('missing locally: ' + missing.join(', ') +
    '  (track.mp3 = your own audio file; features.js = tools/features.py on your latest scan)')
}
