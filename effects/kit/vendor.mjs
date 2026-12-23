// Copy the signature effects' sources from shows/ into effects/kit/src/, verbatim except for import paths.
// Why copies: the live build (build.js) only bundles engine/, show/, effects/ and three, and a show's own imports
// ('../effects/core.js') only resolve once the show is copied to show/. So the kit can't import from shows/<id>/.
// The copies are a frozen snapshot: a show that keeps editing its own effects doesn't change (or break) the kit.
//   node effects/kit/vendor.mjs            refresh every copy whose show file changed (then re-check the kit renders)
//   node effects/kit/vendor.mjs --check    only list the differences
//   node effects/kit/vendor.mjs <name...>  refresh only these copies (e.g. pl-kiss.js)
import {readFileSync, writeFileSync, existsSync, mkdirSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..', '..')
export const SOURCES = [
  ['shows/no-broke-boys/fx.js', 'nbb-fx.js'],
  ['shows/marea/fx.js', 'marea-fx.js'],
  ['shows/marea/parts/s2-fx.js', 'marea-s2-fx.js', [["from '../fx.js'", "from './marea-fx.js'"]]],
  ['shows/marea/dancers.js', 'marea-dancers.js', [["from '../effects/core.js'", "from '../../core.js'"]]],
  ['shows/marea/words.js', 'marea-words.js'],
  ['shows/more-than-you-know/fx.js', 'mtyk-fx.js'],
  ['shows/pink-lips/fx-kiss.js', 'pl-kiss.js', [["from '../effects/", "from '../../"]]],
  ['shows/pink-lips/fx-girl.js', 'pl-girl.js', [["from '../effects/", "from '../../"]]],
  ['shows/pink-lips/fx-lipstick.js', 'pl-lipstick.js', [["from '../effects/", "from '../../"]]],
]
const head = src => `// VENDORED from ${src} by effects/kit/vendor.mjs: don't edit here (the kit's GLSL renames happen in the kit modules).\n`

function vendored([src, name, patches = []]) {
  let s = readFileSync(path.join(root, src), 'utf8')
  for (const [a, b] of patches) s = s.split(a).join(b)
  const bad = [...s.matchAll(/from '(\.\.?\/[^']+)'/g)].map(m => m[1]).filter(p => !existsSync(path.join(here, 'src', p)) && !existsSync(path.join(here, 'src', p + '.js')))
  return {text: head(src) + s, bad}
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), check = args.includes('--check'), only = args.filter(a => !a.startsWith('--'))
  mkdirSync(path.join(here, 'src'), {recursive: true})
  for (const entry of SOURCES) {
    const [src, name] = entry, out = path.join(here, 'src', name)
    if (only.length && !only.includes(name)) continue
    if (!existsSync(path.join(root, src))) { console.log(`${name}: ${src} is missing`); continue }
    const {text, bad} = vendored(entry)
    const same = existsSync(out) && readFileSync(out, 'utf8') === text
    if (same) { console.log(`${name}: up to date`); continue }
    if (check) { console.log(`${name}: ${existsSync(out) ? 'DIFFERS from' : 'not vendored yet, from'} ${src}`); continue }
    writeFileSync(out, text)
    console.log(`${name}: copied from ${src}${bad.length ? '  (unresolved imports: ' + bad.join(', ') + ')' : ''}`)
  }
  // the kit's renames expect pieces of the source: load the whole kit now so a drifted copy fails here, not in a show
  if (!check) {
    try { const {KITS} = await import('./index.js?' + Date.now()); console.log(`kit loads: ${Object.keys(KITS).length} kits`) }
    catch (e) { console.log('THE KIT NO LONGER LOADS (fix the kit module or restore the copy): ' + e.message); process.exitCode = 1 }
  }
}
