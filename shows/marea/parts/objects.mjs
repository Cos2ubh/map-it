// The block1 and the block2 join the water (2026-12-24): wherever the room carries caustic water light or the
// tide's reflections, they carry it too, in the same colours and rhythm. Only targets are added to existing cues,
// so the shader (and its compile time) doesn't change.
const add = (c, ...names) => ({...c, on: [...new Set([...[].concat(c.on), ...names])]})
const WALLS = ['wall3', 'wall5', 'block3', 'wall2', 'wall4', 'ledge1', 'ledge2']
export default function objects(recipe) {
  return {cues: recipe.cues.map(c => {
    const on = [].concat(c.on ?? [])
    if (['caustics', 'marea_s2_shimmer'].includes(c.fx) && on.some(n => WALLS.includes(n))) c = add(c, 'block1', 'block2')
    return c
  })}
}
