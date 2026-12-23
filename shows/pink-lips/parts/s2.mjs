// Section s2 of pink-lips: 79.15-176.6 s (break, verse 2, build, chorus 2, hook). See .run/brief_pinklips_sections.md.
// The idea: the girl on the slab leads every phrase. The break is her silhouette in pink water light; verse 2 she dances
// (sultry, groove, diva) while kisses stamp the wall1 on the snares; the build writes "Pink Lips" in lipstick on the
// wall1 mirror while she vogues, then she blows a kiss that flies out of the slab and lands on the wall1 ON the drop
// (116.39) with a flash, and chorus 2 rains kisses (walls, then the whole wall1), then stamps them on every beat.
// After the midpoint (~135) the signature effects are accents (a burst of kisses out of the slab on the hook hit, stamps
// once a bar in the vocal hook), carried by caustics, sheen, tunnel and keylight. No glitter, neon or beams.
// (Finalizer: every effect keeps ONE shader slot: pl_girl, pl_kiss and pl_lipstick cues abut, never overlap; no riser,
// shatter or lips: they cost compile time the show couldn't afford.)
const PINK = ['#ff2d95', '#ff8fc7', '#ffd1e8'], HOT = ['#ff0a78', '#ff5ec4', '#ffffff'], VIOLET = ['#f72585', '#b5179e', '#7209b7']
const BLUSH = ['#ffd1e8', '#ffffff', '#ff8fc7']
const GIRL = ['#ff0a78', '#b5179e', '#ffd1e8'], GIRL_V = ['#ff5ec4', '#7209b7', '#ffd1e8'], GIRL_HOT = ['#ff0a78', '#e0115f', '#ffffff']
const KISS = ['#ff0a78', '#e0115f', '#ffd1e8'], RED = ['#e0115f', '#b5179e', '#ffd1e8']
const WALLS = ['wall2', 'wall4', 'wall3']
const FURN = ['block3', 'top3', 'wall5', 'ledge1', 'ledge2', 'seat1', 'seat2', 'top1', 'top2']
const OBJ = ['block1', 'block2']                                   // keep the block1 and the block2 alive all window
const ROOM = [...WALLS, 'wall1', ...FURN, ...OBJ]               // never the slab (the girl's) or the hero (its lamp)
const GLOSS = ['block3', 'top3', 'wall5', 'top1', 'top2', ...OBJ]   // where the chrome sheen reads as gloss (on the seats and ledges it went flat grey)
const KEY = ['#ff2d95', '#ffd1e8', '#b5179e']                     // key light: saturated diffuse, blush highlights (pale pink read grey)
const LIP = {size: .5, x: .4, y: .5}                              // lipstick on the left of the wall1; the blown kiss lands to its upper right
const KISS_AT = [1770, 255]

export default function part(base, {from, to}) {
  const cues = []
  const cue = (fx, on, a, b, extra = {}) => cues.push({fx, on, from: a, to: b, fadeIn: 1, fadeOut: 1, ...extra})
  const girl = (a, b, mode, move, colors = GIRL, extra = {}) =>
    cue('pl_girl', ['slab'], a, b, {params: {mode, move, at: 0, screen: 1}, colors, fadeIn: .2, fadeOut: .2, ...extra})

  // ---- BREAK 79.15-86.65: her silhouette lifting her hair in a hot spotlight, pink water light over the room
  girl(79.15, 86.65, 3, 1, GIRL)
  cue('caustics', ROOM, 79.15, 86.65, {colors: VIOLET, intensity: .9, fadeIn: 1})
  cue('keylight', ROOM, 79.15, 86.65, {colors: BLUSH, intensity: .55, fadeIn: 1})

  // ---- VERSE 2 86.65-107.7: she dances a new move each phrase; the key light sculpts the room
  girl(86.65, 93.95, 0, 0, GIRL_V)                                  // sultry
  girl(93.95, 100.98, 0, 1, GIRL_V)                                 // groove
  girl(100.98, 107.7, 0, 2, GIRL)                                   // diva: arms up, hair whip
  cue('keylight', ROOM, 86.65, 109.56, {colors: KEY, intensity: .7, fadeOut: 1.8})   // (finalizer: .9 washed out her slab frame)   // fades through the build's first bar
  cue('sheen', ['wall1'], 86.65, 93.95, {params: {tint: .95, speed: .6}, colors: ['#b5179e', '#ff2d95', '#ffd1e8'], intensity: .45})
  // second half of the verse: lipstick kisses stamp the wall1 and the wall3 on the snares (beats 2 and 4)
  cue('pl_kiss', ['wall1', 'wall3', ...OBJ], 93.95, 107.7, {params: {mode: 1, a: .5, b: 110, c: 1}, colors: RED, fadeIn: .3, fadeOut: 1.2})
  cue('sheen', GLOSS, 93.95, 107.7, {params: {tint: .95, speed: .8}, colors: PINK, intensity: .5})

  // ---- BUILD 107.7-116.4: "Pink Lips" is written in lipstick on the wall1 mirror (4 bars) while she vogues,
  // then the camera pushes in on the big kick (112.67), she blows the kiss at 114.85 and it lands on the wall1 at the drop
  girl(107.7, 111.32, 0, 3, GIRL)                                   // vogue
  girl(111.32, 117.73, 1, 0, GIRL_HOT, {params: {mode: 1, move: 0, at: 3.53, screen: 1}})
  cue('pl_lipstick', ['wall1'], 107.7, 123.43, {params: {...LIP, write: 7.06}, colors: ['#e0115f', '#ff5ec4', '#ffd1e8'], fadeIn: .05, fadeOut: .03})
  // the build's drive: the key light circles faster, pumping on the beat, into the drop
  cue('keylight', [...WALLS, 'block3', 'wall5', 'ledge1', 'ledge2', ...OBJ], 109.56, 116.4, {params: {speed: 2.4}, colors: ['#ff0a78', '#ffd1e8', '#b5179e'], gate: 'beat', intensity: 1.1, fadeIn: .3, fadeOut: .1})
  cue('pl_kiss', 'all', 114.85, 116.95, {src: 'slab', params: {mode: 2, a: KISS_AT[0], b: KISS_AT[1], c: 1.54}, colors: KISS, fadeIn: .02, fadeOut: .45})

  // ---- CHORUS 2 116.4-141.1: the kiss hits, the room shatters, kisses rain
  girl(117.73, 123.43, 0, 2, GIRL_HOT)                              // diva
  girl(123.43, 130.47, 0, 1, GIRL)                                  // groove
  girl(130.47, 137.51, 0, 3, GIRL_HOT)                              // vogue
  girl(137.51, 141.1, 2, 2, GIRL)                                   // the dip: a still pose, pointing to the sky
  // kisses rain on the walls around the slab while the lipstick holds, then the lipstick is swiped away and the rain takes the wall1
  cue('pl_kiss', [...WALLS, ...FURN, ...OBJ], 116.95, 123.43, {params: {mode: 0, a: .75, b: 90, c: 1}, colors: KISS, fadeIn: .3, fadeOut: .2})
  cue('pl_lipstick', ['wall1'], 123.43, 125.6, {params: {...LIP, write: -1.5}, colors: ['#e0115f', '#ff5ec4', '#ffd1e8'], fadeIn: .03, fadeOut: .3})
  cue('pl_kiss', ROOM, 123.43, 130.47, {params: {mode: 0, a: 1, b: 105, c: 1.1}, colors: KISS, fadeIn: .2, fadeOut: .4})
  // then kisses stamp on every beat (they build up over the phrase) on the wall1, the wall3 and the walls
  cue('pl_kiss', ['wall1', 'wall3', 'wall2', 'wall4', 'block3', ...OBJ], 130.47, 137.51, {params: {mode: 1, a: .8, b: 115, c: 0}, colors: RED, fadeIn: .2, fadeOut: 1})
  cue('sheen', GLOSS, 116.4, 137.51, {params: {tint: .95}, colors: ['#b5179e', '#ff2d95', '#ffd1e8'], intensity: .55})
  cue('keylight', ROOM, 137.51, 141.1, {colors: KEY, intensity: .75, fadeIn: .4, fadeOut: .2})

  // ---- HOOK 141.1-176.6 (after the midpoint: the base effects carry it, kisses are accents, the girl stays on the slab)
  cue('pl_kiss', 'all', 141.1, 151.6, {src: 'slab', params: {mode: 3, a: 7, b: 100, c: 420}, colors: KISS, fadeIn: .02, fadeOut: 1.5})
  girl(141.1, 148.07, 0, 2, GIRL_HOT)                               // diva
  girl(148.07, 155.11, 0, 1, GIRL)                                  // groove
  girl(155.11, 165.55, 0, 3, GIRL_HOT)                              // vogue
  girl(165.55, 176.6, 0, 0, GIRL_V)                                 // sultry for the vocal hook
  cue('caustics', [...WALLS, 'wall1', ...OBJ], 141.1, 153.35, {colors: HOT, intensity: .8})
  cue('sheen', GLOSS.filter(n => !OBJ.includes(n)), 141.1, 153.35, {params: {tint: .95}, colors: ['#b5179e', '#ff2d95', '#ffd1e8'], intensity: .6})
  cue('tunnel', ['wall1'], 153.35, 165.55, {params: {speed: 1.2, sides: 10}, colors: ['#ff0a78', '#b5179e', '#ff8fc7'], intensity: .85, fadeIn: 1})
  cue('keylight', [...WALLS, ...FURN, ...OBJ], 153.35, 165.55, {colors: KEY, intensity: .8})
  // the vocal hook: intimate, the whole room sculpted by a slow pink key light, a kiss stamped once a bar
  cue('keylight', ROOM, 165.55, 176.6, {params: {speed: .7}, colors: ['#e0115f', '#ffd1e8', '#7209b7'], intensity: .85, fadeIn: .6})
  cue('pl_kiss', ['wall1', 'wall3'], 165.55, 176.6, {params: {mode: 1, a: .4, b: 120, c: 2}, colors: RED, fadeIn: .3, fadeOut: 1})
  return {cues}
}
