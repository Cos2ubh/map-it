// Make one of the shows in shows/ the active show (show/), which the bench and `npm run build` use.
// Local-only files (track.mp3, features.js) are copied when the show folder has them; the room's
// features.js already in show/ is kept if the chosen show has none.
// Usage: node tools/use-show.mjs <name>      (no name: list the shows)
import {readdirSync, copyFileSync, rmSync, statSync, readFileSync, existsSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const lib = path.join(root, 'shows'), active = path.join(root, 'show')
const names = readdirSync(lib).filter(n => statSync(path.join(lib, n)).isDirectory())
const name = process.argv[2]
if (!name || !names.includes(name)) {
  console.log('shows: ' + names.join(', '))
  process.exit(name ? 1 : 0)
}
const src = path.join(lib, name)
const files = readdirSync(src).filter(f => !f.endsWith('.html') && !f.endsWith('.md'))
for (const f of readdirSync(active)) {
  if (f === 'features.js' && !files.includes('features.js')) continue
  rmSync(path.join(active, f))
}
for (const f of files) copyFileSync(path.join(src, f), path.join(active, f))

// warn about local files the show imports but this machine doesn't have
const code = files.filter(f => f.endsWith('.js')).map(f => readFileSync(path.join(active, f), 'utf8')).join('\n')
const wanted = [...code.matchAll(/from '\.\/([^']+)'/g)].map(m => m[1])
const missing = [...new Set(wanted)].filter(f => !existsSync(path.join(active, f)))
console.log(`active show: ${name} (${files.join(', ')})`)
if (missing.length) console.log('missing locally: ' + missing.join(', ') + '  (track.mp3 = your own audio file; features.js = tools/features.py on your scan)')
