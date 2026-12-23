// "Pink Lips": a glam neon club, composed from the effects library (effects/catalog.js and modern.js).
// The choreography is recipe.json, written by make-recipe.mjs (edit that and run it from the repo root).
// The music plays from YouTube (card.json), so the show itself is silent.
import song from './song.json'
import drums from './drums.json'
import recipe from './recipe.json'
import * as F from './features.js'
import {compose} from '../effects/compose.js'
import {fx as KISS} from './fx-kiss.js'
import {fx as GIRL} from './fx-girl.js'
import {fx as LIPSTICK} from './fx-lipstick.js'
import * as P1 from './parts/s1-fx.js'
import * as P2 from './parts/s2-fx.js'
import * as P3 from './parts/s3-fx.js'   // section agents' effects
const fx = {...KISS, ...GIRL, ...LIPSTICK, ...P1.fx, ...P2.fx, ...P3.fx}   // the show's own signature effects
import {makeStage} from '../effects/stage.js'
/* global __LAYOUT__ */
export const DURATION = 270.14
export const title = "Pink Lips"
const show = compose({recipe, song, drums, features: F, layout: __LAYOUT__, fx})
// the shared stage layer (effects/stage.js): three 5 s object solos in the intro, right after the sign
const STAGE = makeStage({song, drums, F, plan: {top4: {style: 'neon', lightAt: 1}, quiet: [recipe.solo, ...recipe.cues.filter(c => c.solo).map(c => [c.from, c.to])], colors: ["#ff2d95", "#ff8fc7", "#ffd1e8"],
  blocks: [{at: 8.4, identify: 0, beats: 11, solos: ["slab", "block1", "wall1"]}]}})
export const duration = show.duration, seed = show.seed
export const uniforms = {...STAGE.uniforms, ...show.uniforms}
export function frame(args) {
  STAGE.frame(args.seconds, args.uniforms)
  return show.frame(args)
}
export const shader = STAGE.wrap(show.shader)
