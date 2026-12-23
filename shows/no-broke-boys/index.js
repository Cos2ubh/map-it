// "No Broke Boys" (Disco Lines & Tinashe): a black-card chrome club. A neon-line cat in chrome shades dances on the
// beat beside the hero, NO BROKE BOYS runs as kinetic chrome type, a black card spins on the wall1.
// The choreography is recipe.json, written by make-recipe.mjs (edit that and run it from the repo root); the show's own
// effects are in fx.js. The music plays from YouTube (card.json), so the show itself is silent.
import song from './song.json'
import drums from './drums.json'
import recipe from './recipe.json'
import * as F from './features.js'
import {fx} from './fx.js'
import {compose} from '../effects/compose.js'
import * as P1 from './parts/s1-fx.js'
import * as P2 from './parts/s2-fx.js'
import * as P3 from './parts/s3-fx.js'   // section agents' effects
import {makeStage} from '../effects/stage.js'
/* global __LAYOUT__ */
export const DURATION = 170.96
export const title = "No Broke Boys"

// The cat stands on the hero's base line, just left of it, about two thirds of its height. Measured from the scan
// at bundle time, so it follows the hero after a rescan (fallback: the right end of the block3, then fixed numbers).
const box = name => {
  const s = __LAYOUT__.surfaces.find(s => s.name === name)
  if (!s) return null
  const xs = s.outline.map(p => p[0]), ys = s.outline.map(p => p[1])
  return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
}
const bb = box('hero'), cb = box('block3')
const anchor = bb ? {h: (bb[3] - bb[2]) * .68, y: bb[3] - (bb[3] - bb[2]) * .025, left: bb[0]}
  : cb ? {h: (cb[3] - cb[2]) * .55, y: cb[3] - 30, left: cb[1] - 140} : {h: 155, y: 1045, left: 898}
const CAT = {x: Math.round(anchor.left - anchor.h * .4), y: Math.round(anchor.y), h: Math.round(anchor.h)}
const cues = recipe.cues.map(c => c.fx === 'nbb_cat' ? {...c, params: {...c.params, ...CAT}} : c)

const show = compose({recipe: {...recipe, cues}, song, drums, features: F, layout: __LAYOUT__, fx: {...fx, ...P1.fx, ...P2.fx, ...P3.fx}})
// the shared stage layer (effects/stage.js): four 5 s object solos in the first verse; spark top4
const STAGE = makeStage({song, drums, F, plan: {
  top4: {style: 'spark', lightAt: recipe.top4At ?? 4},
  quiet: [recipe.solo, ...recipe.quiet ?? [], ...recipe.cues.filter(c => c.solo).map(c => [c.from, c.to])],
  colors: recipe.stageColors ?? recipe.colors,
  blocks: recipe.stage ?? []}})
export const duration = show.duration, seed = show.seed
export const uniforms = {...STAGE.uniforms, ...show.uniforms}
export function frame(args) {
  STAGE.frame(args.seconds, args.uniforms)
  return show.frame(args)
}
export const shader = STAGE.wrap(show.shader)
