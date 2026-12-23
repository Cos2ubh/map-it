// Pink Lips finalizer pass (run last by merge-parts.mjs): keep every effect at ONE shader slot.
// Each cue of an effect that overlaps another of the same effect adds a copy of that effect to the shader, and D3D's
// compile time grows much faster than the shader: the merged show took 35 s to compile. So:
// - the hero's all-night lamp (a global cue from make-recipe.mjs) is cut around the other lamp cues (the solo blackouts
//   and the flashes), abutting them, instead of playing under them;
// - any effect that still has overlapping cues is reported here, so a part can be fixed (abut cues: to == from).
export default function objects(recipe) {
  const D = recipe.duration
  let cues = recipe.cues.map(c => ({...c}))
  const base = cues.find(c => c.fx === 'lamp' && (c.from ?? 0) <= .01 && (c.to ?? D) >= D - .01)
  if (base) {
    const holes = cues.filter(c => c !== base && c.fx === 'lamp').map(c => [c.from ?? 0, c.to ?? D]).sort((a, b) => a[0] - b[0])
    const parts = []
    let t = base.from ?? 0
    for (const [a, b] of holes) {
      if (a > t + .05) parts.push({...base, from: t, to: a, fadeIn: parts.length ? .03 : base.fadeIn, fadeOut: .03})
      t = Math.max(t, b)
    }
    if (t < (base.to ?? D) - .05) parts.push({...base, from: t, to: base.to ?? D, fadeIn: .03})
    cues = cues.filter(c => c !== base).concat(parts)
  }
  // report overlaps (compose.js gives an effect as many slots as it has cues playing at once)
  const by = {}
  for (const c of cues) (by[c.fx] ??= []).push(c)
  for (const [fx, list] of Object.entries(by)) {
    const ev = list.flatMap(c => [[c.from ?? 0, 1], [c.to ?? D, -1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1])
    let now = 0, most = 0, at = 0
    for (const [t, d] of ev) { now += d; if (now > most) { most = now; at = t } }
    if (most > 1) console.log(`objects: ${fx} needs ${most} shader slots (overlap at ${at.toFixed(2)} s): abut its cues`)
  }
  return {cues}
}
