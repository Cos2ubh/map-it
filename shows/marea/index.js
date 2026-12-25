// "Marea (we've lost dancing)" (Fred again.. & The Blessed Madonna): one dancer of light alone on the wall1,
// a tide that rises with the song, the words typed on the voice, the dancers hidden in the hero through the
// second breakdown, then spilling out across every wall until the whole room moves.
// Build: `node shows/marea/make-recipe.mjs && node shows/marea/merge-parts.mjs` (repo root). make-recipe.mjs writes
// the base choreography (recipe.base.json); merge-parts.mjs lays the three section parts (parts/s1-3.mjs, with their
// effects in parts/s*-fx.js) over it into recipe.json, which this file plays.
// The show's own effects are fx.js; dancers.js poses the dancers, words.js types the words.
// Everything placed relative to the room is computed here from the scan at bundle time, so a rescan needs no rebuild.
// The music plays from YouTube (card.json), so the show itself is silent.
import song from './song.json'
import drums from './drums.json'
import recipe from './recipe.json'
import * as F from './features.js'
import {compose} from '../effects/compose.js'
import {makeStage} from '../effects/stage.js'
import {fx} from './fx.js'
import * as P1 from './parts/s1-fx.js'
import * as P2 from './parts/s2-fx.js'
import * as P3 from './parts/s3-fx.js'
import * as T from 'three'
import {makeDancers, keyed} from './dancers.js'
import {makeWords} from './words.js'
/* global __LAYOUT__ */
export const DURATION = 285.4
export const title = "Marea"

const DANCERS = makeDancers({song, drums, recipe, layout: __LAYOUT__})
const WORDS = makeWords(recipe)
const H = __LAYOUT__.projector?.[1] ?? 1080
const boxOf = name => {
  const s = __LAYOUT__.surfaces.find(s => s.name === name)
  if (!s) return null
  const xs = s.outline.map(p => p[0]), ys = s.outline.map(p => p[1])
  return {x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys)}
}
// the wall1's floor line (the top of the seats in front of it): the dancers stand on it, the tide's "floor" level, the
// point the drop of light falls to, and the horizon the sun rises over
const cu = DANCERS.stages.wall1, cb = boxOf('wall1') ?? boxOf('door')
const floorLevel = cu ? (H - cu.floor) / H : .38
const spots = cu && cb ? {x: Math.round(cu.cx), y: Math.round(cu.floor), top: Math.round(cb.y0 + .06 * (cb.y1 - cb.y0)),
  horizon: +((cu.floor - cb.y0) / Math.max(1, cb.y1 - cb.y0)).toFixed(3)} : null
const cues = recipe.cues.map(c =>
  spots && c.fx === 'marea_s1_drop' ? {...c, params: {...c.params, x: spots.x, y: spots.y, top: spots.top}}
  : spots && c.fx === 'marea_s3_sun' ? {...c, params: {...c.params, y: spots.horizon}} : c)

const lv = v => typeof v === 'string' ? floorLevel + (Number(v.slice(5)) || 0) : v
const tide = keyed((recipe.tide ?? [[0, 0, 0]]).map(([t, l, a]) => [t, lv(l), a]))
const vessel = keyed(recipe.vessel ?? [[0, .3, 1]])
const TIDE = {mrTide: {value: new T.Vector4()}, mrVessel: {value: __LAYOUT__.surfaces.find(s => s.name === 'hero')?.id ?? -1}}
const show = compose({recipe: {...recipe, cues}, song, drums, features: F, layout: __LAYOUT__, fx: {...fx, ...P1.fx, ...P2.fx, ...P3.fx}})

// the shared stage layer: three 5 s object solos in the lull before the finale, a crescendo of the objects that
// read best on their own (the wall5 as live bars, the seats' heartbeat, then the whole wall1), the top4 as beacons
const STAGE = makeStage({song, drums, F, plan: {
  top4: {style: 'beacon', lightAt: 4.4},
  quiet: [[0, 4.2], recipe.solo, ...recipe.cues.filter(c => c.solo).map(c => [c.from, c.to])],
  colors: ['#ffa53a', '#ff8a3d', '#2f6bff'],
  blocks: [{at: 235.16, identify: 0, beats: 9, solos: ['wall5', 'seats', 'wall1']}],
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
