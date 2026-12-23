// Build recipe.json = recipe.base.json (the frozen draft) + the section parts in parts/.
// Each section agent owns ONE time window (parts/windows.json) and ONE file, parts/s<k>.mjs:
//   export default function part(base, {from, to, song, drums, owned}) {
//     return {cues: [...], keys: {name: [[t, ...], ...]}}
//   }
// - `owned` = the base cues that START inside the window (and don't span other windows): your returned `cues`
//   REPLACE them. Return owned cues you want to keep (edited or not) plus your new ones. Cues must start in your
//   window; new ones should end by its end (+3 s for a crossfade).
// - Cues spanning several windows (e.g. a glow all night) are global: kept as they are, owned by the finalizer.
// - `keys` (optional): recipe-level timelines (arrays of [time, ...]); entries whose time is in your window are replaced.
// - Your own effects go in parts/s<k>-fx.js (`export const fx = {...}`), named <prefix>_s<k>_*.
// A broken part is skipped with a warning, so the others keep working.
// usage (repo root): node shows/<id>/merge-parts.mjs
import {readFileSync, writeFileSync, existsSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'
const dir = path.dirname(fileURLToPath(import.meta.url))
const read = f => JSON.parse(readFileSync(path.join(dir, f), 'utf8'))
const base = read('recipe.base.json'), song = read('song.json'), drums = read('drums.json')
const windows = read('parts/windows.json')
const winOf = t => windows.findIndex(w => t >= w.from && t < w.to)
const spans = c => windows.filter(w => Math.min(c.to ?? base.duration, w.to) - Math.max(c.from ?? 0, w.from) > 2).length > 1
const recipe = structuredClone(base)
let cues = recipe.cues.map(c => ({...c}))
const log = []
for (const [k, w] of windows.entries()) {
  const file = path.join(dir, 'parts', 's' + (k + 1) + '.mjs')
  if (!existsSync(file)) continue
  const owned = cues.filter(c => !spans(c) && winOf(c.from ?? 0) === k)
  let out
  try {
    const mod = await import(pathToFileURL(file).href + '?t=' + Date.now())
    out = mod.default(structuredClone(base), {from: w.from, to: w.to, song, drums, owned: structuredClone(owned)})
  } catch (error) { log.push(`s${k + 1}: SKIPPED (${error.message})`); continue }
  if (!out?.cues) { log.push(`s${k + 1}: returned no cues, left as is`); continue }
  const ok = out.cues.filter(c => (c.from ?? 0) >= w.from - .01 && (c.from ?? 0) < w.to)   // a cue must START in the window
  if (ok.length < out.cues.length) log.push(`s${k + 1}: dropped ${out.cues.length - ok.length} cue(s) outside ${w.from}-${w.to}`)
  cues = cues.filter(c => !owned.includes(c)).concat(ok)
  for (const [name, list] of Object.entries(out.keys ?? {})) {
    if (!Array.isArray(recipe[name])) { log.push(`s${k + 1}: no timeline "${name}" in the recipe`); continue }
    recipe[name] = recipe[name].filter(e => !(Array.isArray(e) && e[0] >= w.from && e[0] < w.to))
      .concat(list.filter(e => Array.isArray(e) && e[0] >= w.from && e[0] < w.to)).sort((a, b) => a[0] - b[0])
  }
  log.push(`s${k + 1}: ${owned.length} owned -> ${ok.length} cues`)
}
// last: parts/objects.mjs may extend any cue (e.g. add surfaces to a cue's targets) and add cues; it gets the
// merged recipe and returns the full cue list (used for the block1 + block2 layer, 2026-12-24)
const objFile = path.join(dir, 'parts', 'objects.mjs')
if (existsSync(objFile)) {
  try {
    const mod = await import(pathToFileURL(objFile).href + '?t=' + Date.now())
    const out = mod.default({...recipe, cues}, {song, drums})
    if (Array.isArray(out?.cues)) { log.push(`objects: ${cues.length} -> ${out.cues.length} cues`); cues = out.cues }
  } catch (error) { log.push(`objects: SKIPPED (${error.message})`) }
}
recipe.cues = cues.sort((a, b) => (a.from ?? 0) - (b.from ?? 0))
writeFileSync(path.join(dir, 'recipe.json'), JSON.stringify(recipe, null, 1))
console.log(path.basename(dir) + ': ' + recipe.cues.length + ' cues | ' + log.join(' | '))
