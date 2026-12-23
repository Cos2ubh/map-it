// VENDORED from shows/marea/words.js by effects/kit/vendor.mjs: don't edit here (the kit's GLSL renames happen in the kit modules).
// "Marea": the typed words. Draws recipe.text in a monospace face, one letter per cell with a little
// typewriter wobble (a texture for fx.js marea_type), and plays recipe.typing: when each key is struck
// (timed on the voice by make-recipe.mjs), when letters wash away, when the words slide, when the cursor shows.
import * as T from 'three'

function texture(text) {
  const N = [...text].length
  if (typeof document === 'undefined' || !N) return {tex: new T.DataTexture(new Uint8Array(4), 1, 1, T.RGBAFormat), info: [6.4, 1, 0, 1]}
  const W = 2048, H = 320, cv = document.createElement('canvas')
  cv.width = W; cv.height = H
  const g = cv.getContext('2d'), face = px => `700 ${px}px Consolas, "Lucida Console", "Courier New", monospace`
  g.font = face(100)
  const per = g.measureText('m').width / 100
  const px = Math.min(200, W * .86 / N / per), adv = per * px, x0 = (W - adv * N) / 2
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const letters = [...text].map(ch => ({ch, dx: (rnd() - .5) * 4, dy: (rnd() - .5) * 7, a: .8 + .2 * rnd()}))
  const draw = (fill, blur) => {
    g.filter = blur ? `blur(${blur}px)` : 'none'
    g.font = face(px); g.textBaseline = 'middle'; g.textAlign = 'left'
    letters.forEach((l, i) => { g.globalAlpha = l.a; g.fillStyle = fill; g.fillText(l.ch, x0 + i * adv + l.dx, H / 2 + l.dy) })
  }
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H)
  draw('#00ff00', 16)                                            // g: the glow
  g.globalCompositeOperation = 'lighter'
  draw('#ff0000', 0)                                             // r: the letters
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'
  return {tex: new T.CanvasTexture(cv), info: [W / H, N, x0 / W, adv / W]}
}

export function makeWords(recipe) {
  const text = recipe.text ?? ''
  const {tex, info} = texture(text)
  const ty = recipe.typing ?? {}
  const keys = (ty.keys ?? []).slice().sort((a, b) => a[0] - b[0])      // [t, letters typed after this key]
  const ramp = list => t => {                                            // [t0, t1, from, to]: the latest one that started
    let v = 0
    for (const [t0, t1, a, b] of list ?? []) if (t >= t0) v = a + (b - a) * Math.min(1, Math.max(0, (t - t0) / Math.max(t1 - t0, 1e-3)))
    return v
  }
  const washed = ramp(ty.wash), slide = ramp(ty.slide)
  const cursorWin = ty.cursor ?? []
  const uniforms = {
    mtTex: {value: tex}, mtInfo: {value: new T.Vector4(...info)},
    mtA: {value: new T.Vector4()}, mtB: {value: new T.Vector4()},
  }
  function frame(t, u) {
    let i = -1
    for (let k = 0; k < keys.length && keys[k][0] <= t; k++) i = k
    const typed = i >= 0 ? keys[i][1] : 0, since = i >= 0 ? t - keys[i][0] : 99
    const win = cursorWin.some(([a, b]) => t >= a && t < b)
    const blink = since < .45 || (t % 1.06) < .58
    u.mtA.value.set(washed(t), typed, since, win && blink ? 1 : 0)
    u.mtB.value.set(slide(t) * info[3], 0, 0, 0)
  }
  return {uniforms, frame}
}
