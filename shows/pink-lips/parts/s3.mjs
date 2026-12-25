// Section s3 of pink-lips: 176.6-270.14 s (the second half: signature effects as callbacks). See .run/brief_pinklips_sections.md.
//   176.6 breakdown: blush water light; the girl (close-up) blows a kiss that flies out of the slab into the hero on the big kick (180.16)
//   181.2-201.2 the hero solo (pl_s3_pour): its outline drawn in light, pink light pouring in per beat, a lipstick
//         print pressed on it at the vocal peak (194), the fill charging to a white-hot flash
//   201.2 chorus 3: a kiss BURST out of the hero, then kisses rain on the walls; the girl: diva, groove, a pose
//   225.6 finale: the warp tunnel on the wall1, kisses stamped on the walls, chrome sheen on the furniture; the girl vogues
//   251 outro: "Pink Lips" written in lipstick on the wall1, the girl blows a last kiss onto it, the writing is smeared
//         away, and the slab's picture switches off on the last hit (270.02)
// block1 + block2: water light (breakdown), sheen + kick ripples (chorus 3, finale), keylight (outro), flashes on the final hits.
// (Finalizer: every effect keeps ONE shader slot: pl_kiss and lamp cues never overlap; no ribbons, shock, shatter or lips:
// they cost compile time the show couldn't afford.)
export default function part(base, {from, to, song, drums, owned}) {
  const beats = song.beats
  const firstBeat = t => beats.findIndex(b => b >= t)
  const GIRL = ['#ff0a78', '#b5179e', '#ffd1e8'], KISS = ['#ff0a78', '#e0115f', '#ffd1e8']
  const HOT = ['#ff0a78', '#ff5ec4', '#ffffff']
  const girl = (a, b, mode, move, extra = {}) => ({fx: 'pl_girl', on: ['slab'], from: a, to: b, fadeIn: .2, fadeOut: .2,
    params: {mode, move, at: 0, screen: 1, ...extra.params}, colors: GIRL, ...extra.cue})
  const walls = ['wall1', 'wall2', 'wall4', 'wall3', 'wall5']
  const cues = []

  // ---- breakdown 176.6-181.2: the kiss that lights the hero ----
  cues.push({fx: 'caustics', on: ['wall1', 'wall2', 'wall4', 'wall3', 'wall5', 'block3', 'ledge1', 'ledge2', 'seat1', 'seat2', 'block1', 'block2'],
    from: 176.6, to: 181.2, fadeIn: .6, fadeOut: 1, colors: ['#ff2d95', '#b5179e', '#ff8fc7'], params: {scale: .9, speed: .6}, intensity: .75})
  const k1 = 178.93                                     // the kiss leaves her lips (a snare, mid vocal phrase)
  cues.push(girl(176.6, 181.5, 1, 0, {params: {at: +(k1 - 176.6).toFixed(2)}, cue: {fadeIn: .3, fadeOut: .4}}))
  cues.push({fx: 'pl_kiss', on: 'all', src: 'slab', from: k1, to: 181.4, fadeIn: .05, fadeOut: .5,
    params: {mode: 2, a: 936, b: 930, c: +(180.16 - k1).toFixed(2)}, colors: KISS})   // lands on the hero on the big kick
  cues.push({fx: 'lamp', on: ['hero'], from: 180.16, to: 181.3, fadeIn: .03, fadeOut: .9, colors: ['#ff2d95', '#ff8fc7', '#ffffff'], intensity: 1.5})

  // ---- the hero solo 181.2-201.2 (hero only) ----
  cues.push({fx: 'pl_s3_pour', on: ['hero'], from: 181.2, to: 201.2, fadeIn: .4, fadeOut: .12, solo: true,
    params: {b0: firstBeat(181.2), beats: 22, kiss: +(194.0 - 181.2).toFixed(2), end: 19.88}, colors: ['#b5179e', '#ff0a78', '#ffd1e8']})

  // ---- chorus 3 201.2-225.6: the burst, then the rain ----
  cues.push({fx: 'pl_kiss', on: 'all', src: 'hero', from: 201.2, to: 204.4, fadeIn: .02, fadeOut: .8, params: {mode: 3, a: 8, b: 110, c: 520}, colors: KISS})
  cues.push({fx: 'pl_kiss', on: walls, from: 204.4, to: 225.6, fadeIn: .6, fadeOut: .8, params: {mode: 0, a: .9, b: 105, c: 1}, colors: KISS})
  cues.push({fx: 'caustics', on: ['wall1', 'wall2', 'wall4'], from: 202.2, to: 225.6, fadeIn: 2, fadeOut: .8, params: {scale: 1.2, speed: .8},
    colors: ['#b5179e', '#ff0a78', '#ff5ec4'], intensity: .65})   // a deep pink pool of light under the rain
  cues.push(girl(201.2, 215.3, 0, 2, {cue: {fadeIn: .1}}))           // diva: arms up, hair whips
  cues.push(girl(215.3, 222.5, 0, 1))                                // groove
  cues.push(girl(222.5, 225.6, 2, 2))                                // the vocal hold: pointing to the sky in a spotlight
  cues.push({fx: 'sheen', on: ['block3', 'top3', 'wall5', 'top1', 'top2', 'block1'], from: 201.2, to: 251, fadeIn: .5, fadeOut: 1, params: {tint: .8}, colors: ['#ff0a78', '#ff5ec4', '#b5179e'], intensity: .9})   // (finalizer: on the seats and ledges the chrome went flat)
  cues.push({fx: 'ripples', on: ['block2'], from: 201.2, to: 251, fadeIn: .3, fadeOut: 1, params: {speed: 1.3, rings: 3}, colors: ['#ff0a78', '#ff5ec4', '#ffd1e8']})
  cues.push({fx: 'lamp', on: ['hero'], from: 223.5, to: 223.75, fadeIn: .03, fadeOut: .03, colors: ['#ff2d95', '#ff8fc7', '#ffd1e8'], solo: true, intensity: 1.2})

  // ---- finale 225.6-251 ----
  cues.push({fx: 'tunnel', on: ['wall1'], from: 225.6, to: 251, fadeIn: .15, fadeOut: 1.2, params: {speed: 1.4, sides: 10}, colors: ['#ff0a78', '#ff5ec4', '#ffd1e8'], intensity: 1.05})
  cues.push({fx: 'pl_kiss', on: ['wall2', 'wall4', 'wall3', 'block3'], from: 225.6, to: 251, fadeIn: .5, fadeOut: 1, params: {mode: 1, a: .5, b: 110, c: 0}, colors: ['#ff2d95', '#e0115f', '#ffd1e8']})
  cues.push(girl(225.6, 239.7, 0, 3))                                // vogue: a new pose every beat
  cues.push(girl(239.7, 251, 0, 2))                                  // diva to the end of the finale

  // ---- outro 251-270.14 ----
  const k2 = 261.49                                     // the last kiss, in a gap of the vocal
  cues.push(girl(251, 258.9, 0, 0))                                  // sultry
  cues.push(girl(258.9, 264.1, 1, 0, {params: {at: +(k2 - 258.9).toFixed(2)}}))
  cues.push({fx: 'pl_kiss', on: 'all', src: 'slab', from: k2, to: 268.8, fadeIn: .05, fadeOut: 1.4, params: {mode: 2, a: 1745, b: 255, c: 1.5}, colors: KISS})
  cues.push(girl(264.1, 270.14, 3, 0, {params: {screen: 2, at: +(270.02 - 264.1).toFixed(2)}, cue: {fadeIn: .05, fadeOut: .05}}))   // the picture off on the last hit
  const LS = {size: .5, x: .4, y: .5}, LC = ['#e0115f', '#ff5ec4', '#ffd1e8']   // (finalizer: left of the wall1 as in s2, so the last kiss lands to its upper right, not on the k)
  cues.push({fx: 'pl_lipstick', on: ['wall1'], from: 251.62, to: 267.17, fadeIn: .3, fadeOut: .05, params: {...LS, write: 7.06}, colors: LC})
  cues.push({fx: 'pl_lipstick', on: ['wall1'], from: 267.17, to: 269.6, fadeIn: .05, fadeOut: .3, params: {...LS, write: -1.7}, colors: LC})
  cues.push({fx: 'keylight', on: ['furniture', 'block1'], from: 251, to: 268, fadeIn: 1, fadeOut: 4, colors: ['#ff8fc7', '#ffd1e8', '#ff5ec4'], intensity: .55})
  // the last drum hits (269.49-270.02): the hero, the block1 and the block2 flash on the kicks
  cues.push({fx: 'lamp', on: ['hero', 'block1'], from: 269.4, to: 270.14, fadeIn: .03, fadeOut: .1, gate: 'kick', colors: ['#ff2d95', '#ff8fc7', '#ffffff'], intensity: 1.4})
  cues.push({fx: 'ripples', on: ['block2'], from: 268.85, to: 270.14, fadeIn: .05, fadeOut: .1, params: {speed: 1.6, rings: 3}, colors: ['#ff0a78', '#ff5ec4', '#ffd1e8']})
  return {cues}
}
