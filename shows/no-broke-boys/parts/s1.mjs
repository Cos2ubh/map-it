// Section s1 of no-broke-boys: 0-45.92 s. See .run/brief_sections.md and merge-parts.mjs.
// The song: an intro hit (1.5, 1.95), the vocal groove from beat 7 (3.81) in 4-beat bars, the stage object solos
// (18.68-38.83, drawn by the stage layer: nothing of the show shows there), the hook back at beat 83 (38.83),
// the held vocal from beat 91 (42.72) and the stop into drop 1 (45.92).
// The idea: the cat lights up and owns the floor; the wall1's type grows up with it, from a ticker (A) to a
// justified NO / BROKE / BOYS block that scans in chrome (B), is stamped a word a beat (hook) and crumbles (hold).
export default function part(base, {from, to, song, drums, owned}) {
  const b = i => +song.beats[i].toFixed(3)
  const LIME = '#c6ff00', CHROME = '#c9d2dc', STEEL = '#5b6b7d'
  const CAT = [LIME, CHROME, LIME], TYPE = [LIME, CHROME, STEEL], WALL = [LIME, LIME, LIME], MARQ = [LIME, CHROME, LIME]
  const cues = []
  const cue = (fx, on, a, z, extra = {}) => cues.push({fx, on, from: +a.toFixed(3), to: +z.toFixed(3), fadeIn: .3, fadeOut: .3, ...extra})
  const cat = (move, a, z, extra = {}) => cue('nbb_cat', ['block3', 'top3'], a, z, {params: {move}, colors: CAT, fadeIn: .05, fadeOut: .05, ...extra})
  const stack = (mode, a, z, beat, params = {}, extra = {}) =>
    cue('nbb_s1_stack', ['wall1'], a, z, {params: {mode, y: .4, size: .76, beat, ...params}, colors: TYPE, fadeIn: .02, ...extra})
  const strips = (on, a, z, params, extra = {}) => cue('nbb_strips', [on], a, z, {params, colors: WALL, ...extra})

  // INTRO 0-3.81: black; the cat switches on from its feet up beside the chrome hero; the words surface in chrome
  cat(0, .6, b(7))
  cue('nbb_type', ['wall1'], 1.2, b(7), {params: {mode: 1, y: .42, size: .86}, colors: TYPE, fadeIn: 1.8, fadeOut: .05})

  // GROOVE A 3.81-11.37 (beats 7-23): the two-step; the wall1 a wall of type ticking a notch a beat; the lime marquee
  cat(1, b(7), b(23))
  cue('nbb_type', ['wall1'], b(7), b(23), {params: {mode: 2, y: .42, size: .9}, colors: TYPE, fadeIn: .05, fadeOut: .05})
  cue('chase', ['wall3'], b(7), b(39), {params: {bulbs: 40, speed: .25}, colors: MARQ, intensity: .6, fadeIn: 1, fadeOut: .1})
  strips('wall4', b(7), b(39), {lines: 3, vertical: 1, mode: 2, width: 1.4}, {intensity: .7, fadeIn: 1, fadeOut: .1})

  // GROOVE B 11.37-18.68 (beats 23-39): a bar of vogue at the turn, the two-step again, then it turns to the hero and
  // freezes as the room takes the solos. The wall1 locks into the justified block, lime outlines scanned in chrome
  // once a bar; the left wall joins with one line climbing a half beat
  cat(3, b(23), b(27))
  cat(1, b(27), b(35))
  cat(4, b(35), b(39))
  stack(1, b(23), b(39), 23, {}, {fadeOut: .1})
  strips('wall2', b(27), b(39), {lines: 18, vertical: 0, mode: 2, width: 1.4}, {intensity: .55, fadeIn: 1.5, fadeOut: .1})

  // OBJECT SOLOS 18.68-38.83: the stage layer (block2, wall5, wall4, ledges); nothing of ours is drawn

  // THE HOOK 38.83-42.72 (beats 83-91): the cat vogues a pose a beat; NO, BROKE, BOYS stamp in, flash, hold in chrome;
  // the left wall stacks on the kicks, dashes up the wall4, the marquee doubles speed
  cat(3, b(83), b(91))
  stack(0, b(83), b(91), 83, {}, {fadeOut: .05})
  strips('wall2', b(83), b(91), {lines: 18, vertical: 0, mode: 0, width: 1.6}, {fadeIn: .02})
  strips('wall4', b(83), b(91), {lines: 3, vertical: 1, mode: 1, width: 1.8}, {fadeIn: .02})
  cue('chase', ['wall3'], b(83), b(91), {params: {bulbs: 40, speed: .5}, colors: MARQ, intensity: .7, fadeIn: .02})

  // HOLD 42.72-45.92: the vocal hangs (the hats stop at 42.72), the cat winds up low; the block slices harder, then
  // switches off like an old slab as the energy drops (squashed to a hot line by 44.1, a point by 44.5); the point beats
  // with the kick roll (44.32-45.71) and goes out just before drop 1: near-black, only the cat, the hero and that point
  cat(9, b(91), 45.92)
  stack(2, b(91), 45.8, 91, {}, {fadeOut: .1})
  return {cues}
}
