// The block1 and the block2 join the room's lime language (2026-12-24): the block2 carries the left wall's
// LED strips (stacking on the kick like a level meter), the block1 gets the slab wall's marquee chase, and both flash
// on the drop hits. Mostly targets added to existing cues; the few gaps get their own cues of the same effects,
// timed so no effect has more cues playing at once than before (same shader, same compile time).
const add = (c, ...names) => ({...c, on: [...new Set([...[].concat(c.on), ...names])]})
const LIME = ['#c6ff00', '#c6ff00', '#c6ff00'], MARQUEE = ['#c6ff00', '#c9d2dc', '#c6ff00']
const cue = (fx, on, from, to, params, colors) => ({fx, on, from, to, fadeIn: .05, fadeOut: .3, params, colors})
export default function objects(recipe) {
  const cues = recipe.cues.map(c => {
    const on = [].concat(c.on ?? [])
    if (c.fx === 'nbb_strips' && on.includes('wall2')) c = add(c, 'block2')
    if (c.fx === 'chase' && on.includes('wall3')) c = add(c, 'block1')
    if (c.fx === 'pulse' && on.includes('wall2')) c = add(c, 'block1', 'block2')
    return c
  })
  cues.push(
    // block1: the marquee keeps running through drop 1 (the room drops out 59.21-60.12) and slows for the breakdown
    cue('chase', ['block1'], 45.92, 59.21, {bulbs: 40, speed: .8}, MARQUEE),
    cue('chase', ['block1'], 67.45, 74.33, {bulbs: 40, speed: 1.1}, MARQUEE),
    cue('chase', ['block1'], 74.77, 82.8, {bulbs: 32, speed: .25}, MARQUEE),
    // block2: a slow scan in the groove and the breakdown, running dashes in verse 2
    cue('nbb_strips', ['block2'], 3.81, 13.19, {lines: 12, vertical: 0, mode: 2, width: 1.4}, LIME),
    cue('nbb_strips', ['block2'], 74.77, 81.43, {lines: 12, vertical: 0, mode: 2, width: 1.4}, LIME),
    cue('nbb_strips', ['block2'], 82.8, 90.13, {lines: 12, vertical: 0, mode: 1, width: 1.6}, LIME),
  )
  return {cues}
}
