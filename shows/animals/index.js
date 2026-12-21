// "Animals": a quick show composed from the effects library (effects/). The choreography is
// recipe.json (which effect plays on which surfaces, and when); edit it, or ask Claude to refine it.
// The music plays from YouTube (card.json), so the show itself is silent.
import song from './song.json'
import drums from './drums.json'
import recipe from './recipe.json'
import * as F from './features.js'
import {compose} from '../effects/compose.js'
import {makeStage} from '../effects/stage.js'
/* global __LAYOUT__ */
export const DURATION = 304.9
export const title = "Animals"
const show = compose({recipe, song, drums, features: F, layout: __LAYOUT__})

// the shared stage layer: 5 s object solos (effects/stage.js). The recipe's own scan opens the show
// (0.3-10 s), so the solos follow it in the intro and fill the breakdown, clear of the drops,
// the blackouts and the 20 s hero solo.
const STAGE = makeStage({song, drums, F, plan: {top4: {style: 'neon', lightAt: 1}, quiet: [recipe.solo, ...recipe.cues.filter(c => c.solo).map(c => [c.from, c.to])], colors: ['#22d3ee', '#a855f7', '#f43f5e'], blocks: [
  {at: 10.2, identify: 0, beats: 10, solos: ['slab', 'wall1', 'block1', 'block2']},
  {at: 62.9, identify: 0, beats: 10, solos: ['top1', 'ledges', 'wall3', 'wall5']},
]}})

export const duration = show.duration, seed = show.seed
export const uniforms = {...STAGE.uniforms, ...show.uniforms}
export function frame(args) {
  STAGE.frame(args.seconds, args.uniforms)
  return show.frame(args)
}
export const shader = STAGE.wrap(show.shader)
