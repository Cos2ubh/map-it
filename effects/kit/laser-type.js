// Laser-projector type (from "More Than You Know", mtyk_type): the show's words drawn stroke by stroke by a beam head,
// then held, with a spark retracing the text once a bar. One line or two (split at the middle space).
// The original font only had the letters of MORE THAN YOU KNOW (+ I L V K W); the kit takes those strokes from the
// vendored typeUniforms() unchanged and adds the rest of A-Z, 0-9 and . , ! ? ' - + so any show's words can be drawn.
// A is drawn as Λ (the original look); recipe.laserPlainA = true gives it a crossbar.
// Text: recipe.laserText, else recipe.text, else recipe.title; upper-cased, at most 24 characters and 64 distinct strokes.
import * as T from 'three'
import {fx as MTYK, typeUniforms} from './src/mtyk-fx.js'
import {wrapFx, memo} from './util.js'

// the original glyphs, read back out of typeUniforms (one letter at a time)
const ORIGINAL = Object.fromEntries([...'MORETHANYUKWILV'].map(ch => {
  const u = typeUniforms(ch), n = u.mtykChr.value[0].y
  return [ch, u.mtykGly.value.slice(0, n).map(v => [v.x, v.y, v.z, v.w])]
}))
const O = ORIGINAL.O
// the added glyphs: straight strokes in the same 4 x 6 box, y down
const ADDED = {
  B: [[0, 0, 0, 6], [0, 0, 3, 0], [3, 0, 4, 1], [4, 1, 4, 2], [4, 2, 3, 3], [0, 3, 3, 3], [3, 3, 4, 4], [4, 4, 4, 5], [4, 5, 3, 6], [3, 6, 0, 6]],
  C: [[4, 0, 1, 0], [1, 0, 0, 1], [0, 1, 0, 5], [0, 5, 1, 6], [1, 6, 4, 6]],
  D: [[0, 0, 0, 6], [0, 0, 2.5, 0], [2.5, 0, 4, 1.5], [4, 1.5, 4, 4.5], [4, 4.5, 2.5, 6], [2.5, 6, 0, 6]],
  F: [[4, 0, 0, 0], [0, 0, 0, 6], [0, 3, 3, 3]],
  G: [[4, 1, 3, 0], [3, 0, 1, 0], [1, 0, 0, 1], [0, 1, 0, 5], [0, 5, 1, 6], [1, 6, 3, 6], [3, 6, 4, 5], [4, 5, 4, 3.4], [4, 3.4, 2.2, 3.4]],
  J: [[4, 0, 4, 5], [4, 5, 3, 6], [3, 6, 1, 6], [1, 6, 0, 5]],
  P: [[0, 6, 0, 0], [0, 0, 3, 0], [3, 0, 4, 1], [4, 1, 4, 2], [4, 2, 3, 3], [3, 3, 0, 3]],
  Q: [...O, [2.4, 4.4, 4.2, 6.2]],
  S: [[4, 1, 3, 0], [3, 0, 1, 0], [1, 0, 0, 1], [0, 1, 0, 2], [0, 2, 1, 3], [1, 3, 3, 3], [3, 3, 4, 4], [4, 4, 4, 5], [4, 5, 3, 6], [3, 6, 1, 6], [1, 6, 0, 5]],
  X: [[0, 0, 4, 6], [4, 0, 0, 6]],
  Z: [[0, 0, 4, 0], [4, 0, 0, 6], [0, 6, 4, 6]],
  0: [...O, [3.4, .6, .6, 5.4]],
  1: [[1, 1, 2, 0], [2, 0, 2, 6], [1, 6, 3, 6]],
  2: [[0, 1, 1, 0], [1, 0, 3, 0], [3, 0, 4, 1], [4, 1, 4, 2], [4, 2, 0, 6], [0, 6, 4, 6]],
  3: [[0, 0, 4, 0], [4, 0, 2, 2.6], [2, 2.6, 3, 2.6], [3, 2.6, 4, 3.6], [4, 3.6, 4, 5], [4, 5, 3, 6], [3, 6, 1, 6], [1, 6, 0, 5]],
  4: [[3, 6, 3, 0], [3, 0, 0, 4], [0, 4, 4, 4]],
  5: [[4, 0, 0, 0], [0, 0, 0, 2.6], [0, 2.6, 3, 2.6], [3, 2.6, 4, 3.6], [4, 3.6, 4, 5], [4, 5, 3, 6], [3, 6, 0, 6]],
  6: [[3.5, 0, 1.5, 0], [1.5, 0, 0, 2], [0, 2, 0, 5], [0, 5, 1, 6], [1, 6, 3, 6], [3, 6, 4, 5], [4, 5, 4, 4], [4, 4, 3, 3], [3, 3, 0, 3]],
  7: [[0, 0, 4, 0], [4, 0, 1.5, 6]],
  8: [[1, 0, 3, 0], [3, 0, 4, 1], [4, 1, 4, 2], [4, 2, 3, 3], [3, 3, 1, 3], [1, 3, 0, 2], [0, 2, 0, 1], [0, 1, 1, 0], [1, 3, 0, 4], [0, 4, 0, 5], [0, 5, 1, 6], [1, 6, 3, 6], [3, 6, 4, 5], [4, 5, 4, 4], [4, 4, 3, 3]],
  9: [[4, 3, 1, 3], [1, 3, 0, 2], [0, 2, 0, 1], [0, 1, 1, 0], [1, 0, 3, 0], [3, 0, 4, 1], [4, 1, 4, 4], [4, 4, 2.5, 6]],
  '!': [[2, 0, 2, 4.2], [2, 5.6, 2, 6]],
  '?': [[0, 1, 1, 0], [1, 0, 3, 0], [3, 0, 4, 1], [4, 1, 4, 2], [4, 2, 2, 3.4], [2, 3.4, 2, 4.2], [2, 5.6, 2, 6]],
  '.': [[2, 5.6, 2, 6]], ',': [[2, 5.4, 1.4, 6.6]], "'": [[2, 0, 2, 1.6]], '-': [[.6, 3, 3.4, 3]], '+': [[2, 1.5, 2, 4.5], [.5, 3, 3.5, 3]],
}
export const LASER_GLYPHS = {...ADDED, ...ORIGINAL}

// The same packing as the original typeUniforms (more-than-you-know/fx.js), over the whole font, under kit names
export function laserUniforms(text = '', {plainA = false} = {}) {
  const G = plainA ? {...LASER_GLYPHS, A: [...LASER_GLYPHS.A, [1, 3.6, 3, 3.6]]} : LASER_GLYPHS
  text = text.toUpperCase().slice(0, 24)
  const seg = [], first = {}
  for (const ch of new Set(text)) if (G[ch] && seg.length + G[ch].length <= 64) { first[ch] = seg.length; seg.push(...G[ch]) }
  let drawn = 0
  const chr = [...text].map(ch => {
    const n = first[ch] === undefined ? 0 : G[ch].length, v = [first[ch] ?? 0, n, drawn, 0]
    drawn += n
    return v
  })
  const spaces = [...text].map((c, i) => c === ' ' ? i : -1).filter(i => i >= 0)
  const mid = spaces.length ? spaces.reduce((a, b) => Math.abs(b - text.length / 2) < Math.abs(a - text.length / 2) ? b : a) : text.length
  const V = a => new T.Vector4(...a)
  return {
    kitMtykGly: {value: Array.from({length: 64}, (_, i) => V(seg[i] ?? [0, 0, 0, 0]))},
    kitMtykChr: {value: Array.from({length: 24}, (_, i) => V(chr[i] ?? [0, 0, 0, 0]))},
    kitMtykTxt: {value: V([mid, Math.min(mid + 1, text.length), Math.max(0, text.length - mid - 1), drawn])},
  }
}

const uniformsFor = memo(ctx => {
  const r = ctx.recipe ?? {}
  return laserUniforms(String(r.laserText ?? r.text ?? r.title ?? ''), {plainA: !!r.laserPlainA})
})

export const kit = {
  name: 'laser-type',
  about: 'Laser-projector type: the show\'s words drawn stroke by stroke by a beam head, held, a spark retracing them each bar.',
  fx: {kit_laser_type: wrapFx(MTYK.mtyk_type, 'mtyk_type', 'kit_laser_type', {prefixes: [['mtyk', 'kitMtyk']], guards: ['MTYK_LIB']})},
  uniforms: ctx => uniformsFor(ctx),
}
