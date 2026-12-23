// "Marea (we've lost dancing)" (Fred again.. & The Blessed Madonna): one dancer of light alone on the wall1,
// a tide that rises with the song, the words typed on the voice, the dancers hidden in the hero through the
// second breakdown, then spilling out across every wall until the whole room moves.
// The choreography is recipe.json, written by make-recipe.mjs (edit that and run it from the repo root).
// The show's own effects are fx.js; dancers.js poses the dancers, words.js types the words.
// The music plays from YouTube (card.json), so the show itself is silent.
import song from './song.json'
import drums from './drums.json'
import recipe from './recipe.json'
import * as F from './features.js'
import {compose} from '../effects/compose.js'
import * as P1 from './parts/s1-fx.js'
import * as P2 from './parts/s2-fx.js'
import * as P3 from './parts/s3-fx.js'   // section agents' effects
import {makeStage} from '../effects/stage.js'
import {fx} from './fx.js'
import * as T from 'three'
import {makeDancers, keyed} from './dancers.js'
import {makeWords} from './words.js'
/* global __LAYOUT__ */
export const DURATION = 285.4
export const title = "Marea"

const DANCERS = makeDancers({song, drums, recipe, layout: __LAYOUT__})
const WORDS = makeWords(recipe)
// the tide's "floor" level is the line the wall1's dancers stand on (the seats back), read from the scan
const H = __LAYOUT__.projector?.[1] ?? 1080
const floorLevel = DANCERS.stages.wall1 ? (H - DANCERS.stages.wall1.floor) / H : .38
const lv = v => typeof v === 'string' ? floorLevel + (Number(v.slice(5)) || 0) : v
const tide = keyed((recipe.tide ?? [[0, 0, 0]]).map(([t, l, a]) => [t, lv(l), a]))
const vessel = keyed(recipe.vessel ?? [[0, .3, 1]])
const TIDE = {mrTide: {value: new T.Vector4()}, mrVessel: {value: __LAYOUT__.surfaces.find(s => s.name === 'hero')?.id ?? -1}}
const show = compose({recipe, song, drums, features: F, layout: __LAYOUT__, fx: {...fx, ...P1.fx, ...P2.fx, ...P3.fx}})

// the shared stage layer: three 5 s object solos in the lull before the finale, the top4 as beacons
const STAGE = makeStage({song, drums, F, plan: {
  top4: {style: 'beacon', lightAt: 4.4},
  quiet: [[0, 4.2], recipe.solo, ...recipe.cues.filter(c => c.solo).map(c => [c.from, c.to])],
  colors: ['#ffa53a', '#ff8a3d', '#2f6bff'],
  blocks: [{at: 235.16, identify: 0, beats: 9, solos: ['block2', 'top1', 'wall3']}],
}})
export const duration = show.duration, seed = show.seed
export const uniforms = {...STAGE.uniforms, ...show.uniforms, ...DANCERS.uniforms, ...WORDS.uniforms, ...TIDE}
export function frame(args) {
  STAGE.frame(args.seconds, args.uniforms)
  DANCERS.frame(args.seconds, args.uniforms)
  WORDS.frame(args.seconds, args.uniforms)
  args.uniforms.mrTide.value.set(...tide(args.seconds), ...vessel(args.seconds))
  return show.frame(args)
}
export const shader = STAGE.wrap(show.shader)
