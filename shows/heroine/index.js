// "Heroine": a quick show composed from the effects library (effects/). The choreography is
// recipe.json (which effect plays on which surfaces, and when); edit it, or ask Claude to refine it.
// The music plays from YouTube (card.json), so the show itself is silent.
import song from './song.json'
import drums from './drums.json'
import recipe from './recipe.json'
import * as F from './features.js'
import {compose} from '../effects/compose.js'
import {makeStage} from '../effects/stage.js'
/* global __LAYOUT__ */
export const DURATION = 217.94
export const title = "Heroine"
const show = compose({recipe, song, drums, features: F, layout: __LAYOUT__})
// the shared stage layer: 5 s object solos (effects/stage.js), placed after the opening scan and in the
// calmest section, clear of the hero solo
const STAGE = makeStage({song, drums, F, plan: {top4: {style: 'glitter', lightAt: 1}, quiet: [recipe.solo, ...recipe.cues.filter(c => c.solo).map(c => [c.from, c.to])], colors: ["#fb7185","#fbbf24","#7c3aed"], blocks: [{"at":178.6,"identify":0,"beats":12,"solos":["slab","wall1","block1","block2","top1"]}]}})

export const duration = show.duration, seed = show.seed
export const uniforms = {...STAGE.uniforms, ...show.uniforms}
export function frame(args) {
  STAGE.frame(args.seconds, args.uniforms)
  return show.frame(args)
}
export const shader = STAGE.wrap(show.shader)
