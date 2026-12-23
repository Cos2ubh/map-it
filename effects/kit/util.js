// Helpers the kit modules share: GLSL renaming, per-show memos, boxes from the scan, keyframe timelines.
import * as T from 'three'

// Rewrite a vendored GLSL string. pairs: [from, to]; a string `from` must be found (else the vendored source changed
// under the kit and the wrap would silently drift: fail loudly instead) and is replaced everywhere; a RegExp is free.
export function rewrite(glsl, pairs) {
  for (const [from, to] of pairs) {
    if (typeof from === 'string') {
      if (!glsl.includes(from)) throw Error(`effects/kit: "${from.slice(0, 50)}" not found in the vendored GLSL`)
      glsl = glsl.split(from).join(to)
    } else glsl = glsl.replace(from, to)
  }
  return glsl
}

// Wrap one vendored effect as a kit effect: rename its fx_ function and its helpers/uniforms/guards by prefix.
//   prefixes: [['nbb', 'kitNbb']] renames nbbSeg -> kitNbbSeg (a prefix followed by a capital letter)
//   guards:   ['NBB_LIB'] -> KIT_NBB_LIB
export function wrapFx(def, from, to, {prefixes = [], guards = [], pairs = [], ...over} = {}) {
  let glsl = rewrite(def.glsl, pairs)
  glsl = rewrite(glsl, [[`fx_${from}(`, `fx_${to}(`]])
  for (const [a, b] of prefixes) glsl = glsl.replace(new RegExp(`\\b${a}(?=[A-Z])`, 'g'), b)
  for (const g of guards) glsl = glsl.replace(new RegExp(`\\b${g}\\b`, 'g'), 'KIT_' + g)
  return {...def, ...over, glsl}
}

// One value per show (per ctx object): textures and timelines are built once however many kits ask for them.
export function memo(fn) {
  const m = new WeakMap()
  return ctx => { if (!m.has(ctx)) m.set(ctx, fn(ctx)); return m.get(ctx) }
}

// A surface's bounding box from the scan: [x0, x1, y0, y1], or null when the room has no such surface.
export function box(layout, name) {
  const s = layout?.surfaces?.find(s => s.name === name)
  if (!s) return null
  const xs = s.outline.map(p => p[0]), ys = s.outline.map(p => p[1])
  return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
}
export const surfaceId = (layout, name) => layout?.surfaces?.find(s => s.name === name)?.id

// Map a shader-uniform object under new names for a vendored frame() that writes u.<oldName>.value
export const alias = (u, names) => Object.fromEntries(Object.entries(names).map(([old, now]) => [old, u[now]]))

// The kit's cues of some effects in a recipe, sorted by start
export const cuesOf = (recipe, ...fx) => (recipe?.cues ?? []).filter(c => fx.includes(c.fx)).slice().sort((a, b) => (a.from ?? 0) - (b.from ?? 0))

export const blankTexture = () => new T.DataTexture(new Uint8Array(4), 1, 1, T.RGBAFormat)
