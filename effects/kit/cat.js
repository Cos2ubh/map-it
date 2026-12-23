// The dancing neon cat (from "No Broke Boys", nbb_cat): a neon-line cat in chrome shades standing beside the hero,
// dancing on the beat. prepare() stands it on the hero's base line, just left of it, about two thirds of its height,
// measured from the scan (fallback: the right end of the block3), exactly as no-broke-boys/index.js does.
import {fx as NBB} from './src/nbb-fx.js'
import {wrapFx, box} from './util.js'

// the moves by name (a cue may say "move": "drop" instead of 2)
export const CAT_MOVES = {intro: 0, groove: 1, 'two-step': 1, drop: 2, vogue: 3, present: 4, glide: 5, card: 6, shades: 7, goodbye: 8, windup: 9}

export function catAnchor(layout) {
  const bb = box(layout, 'hero'), cb = box(layout, 'block3')
  const anchor = bb ? {h: (bb[3] - bb[2]) * .68, y: bb[3] - (bb[3] - bb[2]) * .025, left: bb[0]}
    : cb ? {h: (cb[3] - cb[2]) * .55, y: cb[3] - 30, left: cb[1] - 140} : {h: 155, y: 1045, left: 898}
  return {x: Math.round(anchor.left - anchor.h * .4), y: Math.round(anchor.y), h: Math.round(anchor.h)}
}

export const kit = {
  name: 'cat',
  about: 'A neon-line cat in chrome shades dancing on the beat beside the hero (10 moves, from intro to goodbye).',
  fx: {
    kit_cat: wrapFx(NBB.nbb_cat, 'nbb_cat', 'kit_cat', {prefixes: [['nbb', 'kitNbb']], guards: ['NBB_LIB']}),
  },
  prepare(cue, ctx) {
    if (cue.fx !== 'kit_cat') return cue
    const p = {...cue.params}
    if (typeof p.move === 'string') p.move = CAT_MOVES[p.move] ?? 1
    return {...cue, params: {...catAnchor(ctx.layout), ...p}}   // x, y, h from the scan unless the cue sets them
  },
}
