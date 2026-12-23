// Typed words (from "Marea", marea_type + words.js): lowercase monospace words typed one key at a time on the voice,
// like a note on a phone in lockdown, with a blinking block cursor; washed letters sink and blur like ink in water.
// The vendored words.js draws the text and plays the typing timeline, unchanged.
//
// Text: recipe.typing.text, else recipe.text, else recipe.title (typed as written: lowercase reads best).
// Timeline (Marea's format, recipe.typing): keys [[t, letters typed]...], wash [[t0, t1, from, to]...] (letters washed
// away), slide [[t0, t1, from, to]...] (letters to slide left), cursor [[from, to]...] (when the cursor shows).
// Missing typing.keys: each kit_typed cue types the whole text on the voice (song.vocal; evenly without one) over its
// first params.type seconds (0 = auto: .3 s a letter, at most 60% of the cue), the cursor blinks through the cue, and
// the words wash away over the last 1.2 s (cues of 6 s or more).
import * as T from 'three'
import {fx as MAREA} from './src/marea-fx.js'
import {makeWords} from './src/marea-words.js'
import {wrapFx, memo, alias, cuesOf} from './util.js'

const NAMES = {mtTex: 'kitMtTex', mtInfo: 'kitMtInfo', mtA: 'kitMtA', mtB: 'kitMtB'}

// keys for letters 0..N struck where the voice is (cumulative voice above a threshold), spaces right after the letter
// before them: the same rule as shows/marea/make-recipe.mjs typeOnVoice()
function typeOnVoice(song, text, t0, t1, {thr = .18, gap = .085} = {}) {
  const N = [...text].length, letters = [...text]
  if (!song.vocal?.length) return Array.from({length: N}, (_, i) => [+(t0 + (t1 - t0) * (i + .5) / N).toFixed(3), i + 1])
  const rate = song.rate ?? 20, vocalAt = t => song.vocal[Math.max(0, Math.min(song.vocal.length - 1, Math.round(t * rate)))]
  const w = []
  for (let t = t0; t < t1; t += 1 / rate) w.push([t, Math.max(0, vocalAt(t) - thr)])
  const total = w.reduce((s, x) => s + x[1], 0) || 1
  const keys = []
  let cum = 0, n = 0, last = t0 - 1
  for (const [t, v] of w) {
    cum += v
    while (n < N && cum >= (n + .5) / N * total) {
      const tk = Math.max(t, last + gap)
      keys.push([+tk.toFixed(3), ++n]); last = tk
      if (n < N && letters[n] === ' ') { keys.push([+(tk + .12).toFixed(3), ++n]); last = tk + .12 }
    }
  }
  while (n < N) { last += gap; keys.push([+last.toFixed(3), ++n]) }
  return keys
}

export function typingPlan({song, recipe = {}}) {
  const text = String(recipe.typing?.text ?? recipe.text ?? recipe.title ?? '')
  if (recipe.typing?.keys) return {text, typing: recipe.typing}
  const N = [...text].length, typing = {keys: [], wash: [], slide: recipe.typing?.slide ?? [], cursor: []}
  for (const c of cuesOf(recipe, 'kit_typed')) {
    const a = c.from ?? 0, b = c.to ?? song.duration, len = b - a
    const dur = Number(c.params?.type) > 0 ? c.params.type : Math.min(N * .3, len * .6)
    typing.keys.push([a - .01, 0], ...typeOnVoice(song, text, a + .1, a + .1 + dur))
    typing.wash.push([a - .01, a - .01, 0, 0])
    if (len >= 6) typing.wash.push([b - 1.3, b - .1, 0, N + 1])
    typing.cursor.push([a, len >= 6 ? b - 1.3 : b])
  }
  return {text, typing}
}

const wordsFor = memo(ctx => makeWords(typingPlan(ctx)))

export const kit = {
  name: 'typed-words',
  about: 'Lowercase words typed key by key on the voice with a blinking cursor; they wash away like ink in water.',
  fx: {kit_typed: wrapFx(MAREA.marea_type, 'marea_type', 'kit_typed', {prefixes: [['mt', 'kitMt']], params: {width: .78, x: .5, y: .17, type: 0}})},
  uniforms(ctx) {
    const Wd = wordsFor(ctx)
    return Object.fromEntries(Object.entries(NAMES).map(([a, b]) => [b, Wd.uniforms[a]]))
  },
  frame(seconds, u, ctx) { wordsFor(ctx).frame(seconds, alias(u, NAMES)) },
}
