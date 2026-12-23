// The Λ prism family (from "More Than You Know"): a floating wireframe prism in real perspective (kit_prism), its
// shatter into a laser fan (kit_burst) and a hall of arches you fly through (kit_hall). params.anchor names a surface
// ("wall1", "slab"...); prepare() turns it into the scan's surface id like more-than-you-know/index.js, so the effect
// reads that surface's box and follows the room after a rescan. kit_hall can fly a second hall in the same cue
// (params anchor2, size2: packed into anchor and size).
import {fx as MTYK} from './src/mtyk-fx.js'
import {wrapFx} from './util.js'
import {STAND_IN} from '../compose.js'

const opt = {prefixes: [['mtyk', 'kitMtyk']], guards: ['MTYK_LIB']}
const NAMES = ['kit_prism', 'kit_burst', 'kit_hall']

export function anchorCue(cue, layout) {
  if (typeof cue.params?.anchor !== 'string') return cue
  const ids = Object.fromEntries((layout?.surfaces ?? []).map(s => [s.name, s.id]))
  const anchor = name => ids[name] ?? ids[STAND_IN[name]] ?? -1
  const pack = ({anchor2, size2, ...p}) => {
    const a2 = anchor2 === undefined ? -1 : anchor(anchor2)
    if (a2 < 0) return p                                              // no second surface in this room: one hall
    if (p.anchor < 0) return {...p, anchor: a2, size: size2}          // no first one: just the second
    return {...p, anchor: p.anchor + 1000 * (a2 + 1), size: p.size + 100 * Math.round(10 * size2)}
  }
  return {...cue, params: pack({...cue.params, anchor: anchor(cue.params.anchor)})}
}

export const kit = {
  name: 'prism',
  about: 'Stadium architecture of light: a floating wireframe Λ prism, its shatter into a laser fan, a hall of arches to fly through.',
  fx: {
    kit_prism: wrapFx(MTYK.mtyk_prism, 'mtyk_prism', 'kit_prism', opt),
    kit_burst: wrapFx(MTYK.mtyk_burst, 'mtyk_burst', 'kit_burst', opt),
    kit_hall: wrapFx(MTYK.mtyk_hall, 'mtyk_hall', 'kit_hall', opt),
  },
  prepare: (cue, ctx) => NAMES.includes(cue.fx) ? anchorCue(cue, ctx.layout) : cue,
}
