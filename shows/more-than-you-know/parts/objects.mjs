// The block1 and the block2 join the stadium (2026-12-24): the block2 gets tungsten blinders that slam with the
// towers', the block1 gets the ice outline pulsing on the beat, the climbing light of the builds and the breakdown's
// sculpting key light. Only targets are added to existing cues, so the shader (and its compile time) doesn't change.
const add = (c, ...names) => ({...c, on: [...new Set([...[].concat(c.on), ...names])]})
export default function objects(recipe) {
  return {cues: recipe.cues.map(c => {
    const on = [].concat(c.on ?? [])
    if (c.fx === 'mtyk_blinder' && (on.includes('wall2') || on.includes('wall4'))) c = add(c, 'block2')
    if (['outline', 'riser', 'keylight'].includes(c.fx) && (on.includes('block2') || on.includes('block3'))) c = add(c, 'block1')
    return c
  })}
}
