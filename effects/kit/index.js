// The kit registry (see README.md): every kit module, and useKits() which merges the kits a show uses into
// {fx, prepare(cues), uniforms, frame(seconds, uniforms)} for compose.js and the show's frame().
import {kit as cat} from './cat.js'
import {kit as strips} from './strips.js'
import {kit as chromeType} from './chrome-type.js'
import {kit as card} from './card.js'
import {kit as chromeHero} from './chrome-hero.js'
import {kit as prism} from './prism.js'
import {kit as blinder} from './blinder.js'
import {kit as laserType} from './laser-type.js'
import {kit as dancers} from './dancers.js'
import {kit as water} from './water.js'
import {kit as typedWords} from './typed-words.js'
import {kit as film} from './film.js'
import {kit as kisses} from './kisses.js'
import {kit as slabGirl} from './slab-girl.js'
import {kit as lipstick} from './lipstick.js'

export const KITS = Object.fromEntries([cat, strips, chromeType, card, chromeHero, prism, blinder, laserType, dancers, water, typedWords, film,
  kisses, slabGirl, lipstick]
  .map(k => [k.name, k]))

// names: recipe.kits. A kit whose effects the cues use is added even when the list forgets it (so a recipe never
// compiles a kit_ effect without its uniforms); unknown names are reported and skipped.
// ctx = {layout, song, drums, recipe}
export function useKits(names = [], ctx = {}) {
  const fxName = Object.fromEntries(Object.values(KITS).flatMap(k => Object.keys(k.fx ?? {}).map(f => [f, k.name])))
  const wanted = new Set(names)
  for (const c of ctx.recipe?.cues ?? []) if (fxName[c.fx]) wanted.add(fxName[c.fx])
  for (const n of wanted) if (!KITS[n]) console.warn(`effects/kit: no kit called "${n}" (kits: ${Object.keys(KITS).join(', ')})`)
  const used = [...wanted].map(n => KITS[n]).filter(Boolean)
  const fx = Object.assign({}, ...used.map(k => k.fx ?? {}))
  const uniforms = Object.assign({}, ...used.map(k => k.uniforms?.(ctx) ?? {}))
  return {
    fx, uniforms, kits: used.map(k => k.name),
    prepare: cues => cues.map(c => used.reduce((cue, k) => k.prepare ? k.prepare(cue, ctx) : cue, c)),
    frame: (seconds, u) => { for (const k of used) k.frame?.(seconds, u, ctx) },
  }
}
