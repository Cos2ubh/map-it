// "More Than You Know" (Axwell Λ Ingrosso): stadium architecture of light. A floating wireframe Λ prism hovers on
// the wall1, is drawn again by a laser out of the hero in the build, shatters into a laser fan on the drop;
// the wall1 becomes a hall of Λ arches you fly through; laser-drawn type; tungsten blinders.
// The choreography is recipe.json, written by make-recipe.mjs (edit that and run it from the repo root); the
// show's own effects are in fx.js. The music plays from YouTube (card.json), so the show itself is silent.
import song from './song.json'
import drums from './drums.json'
import recipe from './recipe.json'
import * as F from './features.js'
import {compose, STAND_IN} from '../effects/compose.js'
import * as P1 from './parts/s1-fx.js'
import * as P2 from './parts/s2-fx.js'
import * as P3 from './parts/s3-fx.js'   // section agents' effects
import {makeStage} from '../effects/stage.js'
import {fx, typeUniforms} from './fx.js'
/* global __LAYOUT__ */
export const DURATION = 243.36
export const title = "More Than You Know"

// anchors come from the scan at bundle time: params.anchor names a surface, the effect gets its id and reads its box
const ids = Object.fromEntries(__LAYOUT__.surfaces.map(s => [s.name, s.id]))
const anchor = name => ids[name] ?? ids[STAND_IN[name]] ?? -1
const cues = recipe.cues.map(c => typeof c.params?.anchor === 'string' ? {...c, params: {...c.params, anchor: anchor(c.params.anchor)}} : c)
const show = compose({recipe: {...recipe, cues}, song, drums, features: F, layout: __LAYOUT__, fx: {...fx, ...P1.fx, ...P2.fx, ...P3.fx}})

// the shared stage layer (effects/stage.js): two 5 s object solos in the second verse (the room between the two
// prisms) and two in the breakdown (the warm, sculpted ones), clear of the drops and the hero solo
const STAGE = makeStage({song, drums, F, plan: {top4: {style: 'arcade', lightAt: 8.24},
  quiet: [recipe.solo, ...recipe.cues.filter(c => c.solo).map(c => [c.from, c.to]), [201.5, DURATION + 1]],
  colors: ['#5cc8ff', '#eaf6ff', '#ffb347'],
  blocks: [{at: 54.12, identify: 0, beats: 10, solos: ['wall5', 'wall4']}, {at: 123.93, identify: 0, beats: 10, solos: ["wall3", "block3"]}]}})
export const duration = show.duration, seed = show.seed
export const uniforms = {...STAGE.uniforms, ...show.uniforms, ...typeUniforms(recipe.text)}
export function frame(args) {
  STAGE.frame(args.seconds, args.uniforms)
  return show.frame(args)
}
export const shader = STAGE.wrap(show.shader)
