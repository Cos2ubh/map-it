// The words for the chrome type and the black card: the kit draws its OWN copy of the text texture (the same drawing
// as compose.js's textTexture, so "NO BROKE BOYS" comes out identical) under its own uniform names, so a show can use
// these kits next to its own text effects without a clash. It also measures where the words sit, which No Broke Boys
// had hard-coded (.run/nbb_textmeasure.mjs, rounded to 3 decimals): the stamp and one-word-a-beat modes need them.
// Text: recipe.chromeText, else recipe.text, else recipe.title. Up to 3 word groups (longer texts are grouped evenly).
import * as T from 'three'
import {memo, blankTexture} from './util.js'

const W = 1024, H = 256
const r3 = x => Math.round(x * 1000) / 1000
// 3 groups of words for the stamp / word modes: 1 word = itself three times; 2 = each word, then both; 4+ = evenly
function groups(words) {
  if (words.length <= 1) return [0, 0, 0].map(() => [0, words.length])
  if (words.length === 2) return [[0, 1], [1, 2], [0, 2]]
  if (words.length === 3) return [[0, 1], [1, 2], [2, 3]]
  let best = null
  for (let a = 1; a < words.length - 1; a++) for (let b = a + 1; b < words.length; b++) {
    const len = (i, j) => words.slice(i, j).join(' ').length, worst = Math.max(len(0, a), len(a, b), len(b, words.length))
    if (!best || worst < best[0]) best = [worst, a, b]
  }
  return [[0, best[1]], [best[1], best[2]], [best[2], words.length]]
}

export const chromeText = memo(ctx => {
  const r = ctx.recipe ?? {}, text = String(r.chromeText ?? r.text ?? r.title ?? '')
  // No Broke Boys' measured numbers: the fallback without a browser
  let tex = null, aspect = 4, letters = 1, words = [[.05, .223], [.254, .625], [.656, .95]], phrase = [.05, .95]
  if (typeof document !== 'undefined' && text) {
    const canvas = document.createElement('canvas')
    canvas.width = W; canvas.height = H
    const g = canvas.getContext('2d'), font = px => `800 ${px}px "Segoe UI", "Nirmala UI", Arial, sans-serif`
    g.font = font(160)
    const px = Math.min(190, 160 * W * .9 / Math.max(1, g.measureText(text).width))
    g.font = font(px); g.textAlign = 'center'; g.textBaseline = 'middle'
    g.filter = 'blur(14px)'; g.fillStyle = '#00ff00'; g.fillText(text, W / 2, H / 2)
    g.filter = 'none'; g.globalCompositeOperation = 'lighter'; g.fillStyle = '#ff0000'; g.fillText(text, W / 2, H / 2)
    tex = new T.CanvasTexture(canvas); aspect = W / H; letters = [...text].length
    // where the words sit (advance widths, as .run/nbb_textmeasure.mjs measured them)
    const total = g.measureText(text).width, x0 = W / 2 - total / 2, ws = text.split(' ')
    const at = (i, j) => {
      const pre = i ? g.measureText(ws.slice(0, i).join(' ') + ' ').width : 0
      return [r3((x0 + pre) / W), r3((x0 + pre + g.measureText(ws.slice(i, j).join(' ')).width) / W)]
    }
    words = groups(ws).map(([i, j]) => at(i, j))
    phrase = [r3(x0 / W), r3((x0 + total) / W)]
  }
  return {
    kitTextTex: {value: tex ?? blankTexture()}, kitTextInfo: {value: new T.Vector2(aspect, letters)},
    kitTW: {value: [new T.Vector4(...words[0], ...words[1]), new T.Vector4(...words[2], ...phrase)]},
  }
})

// The renames every kit made from No Broke Boys' text effects needs
export const CHROME_TEXT_PAIRS = [
  ['vec2(.050, .223) : i < 1.5 ? vec2(.254, .625) : i < 2.5 ? vec2(.656, .950) : vec2(.05, .95)',
   'kitTW[0].xy : i < 1.5 ? kitTW[0].zw : i < 2.5 ? kitTW[1].xy : kitTW[1].zw'],
  ['uniform vec2 textInfo;', 'uniform vec2 textInfo;\nuniform vec4 kitTW[2];      // the kit: word groups 1-2 (start, end), word group 3 and the whole phrase'],
  [/\btextTex\b/g, 'kitTextTex'], [/\btextInfo\b/g, 'kitTextInfo'],
]
