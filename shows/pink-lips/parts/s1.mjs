// Section s1 of pink-lips: 0-79.15 s. See .run/brief_sections.md and merge-parts.mjs.
// The first impression, a glam music video in three acts:
//   opening 0.47-8.31  the slab switches on like an old set: her silhouette in a spotlight, then she starts to move;
//                      meanwhile "Pink Lips" is written in lipstick across the wall1, signed with a kiss.
//   8.31-22.88         the stage layer's object solos (slab, block1, wall1): untouched.
//   pre-chorus 22.88   the slab switches back on in a close-up: she blows a kiss that flies down onto the light
//                      hero and lands just before the hero's flash (26.95), the room dark around it.
//   verse 30.29-49.45  she dances (sultry, groove, diva) in a hot-pink key-lit wall3 frame; the wall1 goes key light
//                      -> kisses drifting down it (36.55) -> kisses stamped on the snares, wall1 + left wall (44.27).
//   49.45-54.42        the music stops (51.9-53): she blows a kiss in the silence; it floats across to the wall1
//                      and lands ON the drop (54.42) with a flash and a ring, and the kisses start to rain.
//   chorus 54.42-79.15 kiss rain over the whole room (not the slab: she stays clean), "Pink Lips" written again on the
//                      wall1, smeared away at the chorus' second half (65.85) into a warp tunnel, her wall3 frame
//                      lit again; she grooves, then diva, then vogues. No glitter, neon washes or beams.
// The block1 and the block2 ring on the kicks outside the solos.
// (Finalizer: every heavy effect keeps ONE shader slot: pl_kiss and pl_lipstick cues abut, never overlap; no pulse/shock.)
export default function part(base, {from, to, song, drums, owned}) {
  const keep = owned.filter(c => c.fx === 'lamp')               // the hero's two solo flashes at 26.95 and 27.9
  const PINK = '#ff0a78', ROSE = '#ff5ec4', BLUSH = '#ffd1e8', MAG = '#b5179e', RED = '#e0115f'
  const GIRL = [PINK, MAG, BLUSH], KISS = [PINK, RED, BLUSH], STICK = [RED, ROSE, BLUSH]
  const girl = (from, to, params, extra = {}) => ({fx: 'pl_girl', on: ['slab'], from, to, fadeIn: .15, fadeOut: .15, colors: GIRL, params, ...extra})
  const NOSLAB = ['wall1', 'wall2', 'wall4', 'wall3', 'wall5', 'ledge1', 'ledge2', 'block3', 'block1', 'block2', 'top3',
    'seat1', 'seat2', 'top1', 'top2', 'hero']
  const WALLS = ['wall2', 'wall4', 'wall3', 'block3', 'wall5', 'ledge1', 'ledge2']
  const CURT = {size: .6, x: .5, y: .45}

  const cues = [
    // ---- opening: the switch-on and the writing
    girl(.47, 4.34, {mode: 3, move: 1, at: 0, screen: 2}, {fadeIn: .05}),         // silhouette, lifting her hair
    girl(4.34, 8.31, {mode: 0, move: 0, screen: 1}, {fadeOut: .05}),              // the light comes up: sultry
    {fx: 'pl_lipstick', on: ['wall1'], from: .77, to: 8.31, fadeIn: .05, fadeOut: .05, colors: STICK, params: {...CURT, write: 7.06}},

    // ---- pre-chorus: the kiss to the hero
    girl(22.88, 28.0, {mode: 1, move: 0, at: 2.62, screen: 2}, {fadeIn: .05}),     // kiss leaves her lips at 25.5
    {fx: 'pl_kiss', on: 'all', src: 'slab', from: 25.5, to: 29.6, fadeIn: .05, fadeOut: 1, colors: KISS,
      params: {mode: 2, a: 935, b: 905, c: 1.3}},                                // lands on the hero at 26.8
    girl(28.0, 30.29, {mode: 2, move: 2, screen: 1}),                               // pointing to the sky on the held note
    {fx: 'keylight', on: ['wall1'], from: 22.88, to: 30.29, fadeIn: 1, fadeOut: .05, colors: [PINK, MAG, ROSE], params: {speed: .8}, intensity: .6},

    // ---- verse 1: she dances
    girl(30.29, 36.55, {mode: 0, move: 0, screen: 1}),                              // sultry
    girl(36.55, 44.27, {mode: 0, move: 1, screen: 1}),                              // groove
    girl(44.27, 49.45, {mode: 0, move: 2, screen: 1}),                              // diva
    {fx: 'sheen', on: ['wall2', 'wall4', 'block1'], from: 30.29, to: 51.9, fadeIn: 1.5, fadeOut: .3,
      colors: [PINK, ROSE, BLUSH], params: {tint: .9, speed: .7}, intensity: .4},
    // one key light (global time, one speed) handed wall1 -> wall1 + wall3 -> wall3: abutting cues, one slot
    {fx: 'keylight', on: ['wall1', 'wall3'], from: 30.29, to: 36.55, fadeIn: .05, fadeOut: .05, colors: [PINK, MAG, ROSE], params: {speed: .8}, intensity: .65},
    {fx: 'keylight', on: ['wall3'], from: 36.55, to: 51.9, fadeIn: .05, fadeOut: .3, colors: [PINK, MAG, ROSE], params: {speed: .8}, intensity: .7},
    {fx: 'pl_kiss', on: ['wall1'], from: 36.55, to: 44.27, fadeIn: .15, fadeOut: .2, colors: [PINK, ROSE, BLUSH],
      params: {mode: 0, a: .65, b: 110, c: .6}},                                 // kisses drifting down the wall1
    {fx: 'pl_kiss', on: ['wall1', 'wall2'], from: 44.27, to: 51.9, fadeIn: .2, fadeOut: .3, colors: [ROSE, MAG, BLUSH],
      params: {mode: 1, a: .55, b: 110, c: 1}},                                  // stamped on the snares

    // ---- the drop kiss: blown in the silence, lands on the drop
    girl(49.45, 54.42, {mode: 1, move: 0, at: 2.5, screen: 1}),                    // kiss leaves at 51.95
    {fx: 'pl_kiss', on: 'all', src: 'slab', from: 51.95, to: 54.95, fadeIn: .05, fadeOut: .45, colors: KISS,
      params: {mode: 2, a: 1572, b: 430, c: 2.47}},                              // lands at 54.42 on the wall1 (flash, ring)

    // ---- chorus 1: the kiss rain
    {fx: 'pl_kiss', on: NOSLAB, from: 54.95, to: 79.15, fadeIn: .3, fadeOut: 1, colors: KISS, params: {mode: 0, a: .7}},
    {fx: 'pl_lipstick', on: ['wall1'], from: 55.3, to: 65.65, fadeIn: .05, fadeOut: .03, colors: STICK, params: {...CURT, write: 7.06}},
    {fx: 'pl_lipstick', on: ['wall1'], from: 65.65, to: 68.0, fadeIn: .03, fadeOut: .05, colors: STICK, params: {...CURT, write: -1.6}},
    {fx: 'tunnel', on: ['wall1'], from: 66.3, to: 79.15, fadeIn: 1.2, fadeOut: 1, colors: [PINK, MAG, ROSE], params: {speed: 1.1, sides: 10}, intensity: .7},
    {fx: 'keylight', on: ['wall3'], from: 65.85, to: 79.15, fadeIn: .8, fadeOut: 1, colors: [MAG, PINK, ROSE], params: {speed: 1.2}, intensity: .55},   // her frame lights up again
    girl(54.42, 60.4, {mode: 0, move: 1, screen: 1}, {fadeIn: .05}),                // groove
    girl(60.4, 65.85, {mode: 0, move: 2, screen: 1}),                               // diva, hair whips
    girl(65.85, 79.15, {mode: 0, move: 3, screen: 1}, {fadeOut: .2}),   // s2 abuts her silhouette at 79.15                // vogue

    // ---- the block1 and the block2 (outside the solos)
    {fx: 'ripples', on: ['block2', 'block1'], from: .47, to: 8.31, fadeIn: 1, fadeOut: .05, colors: [PINK, ROSE, BLUSH], params: {speed: 1, rings: 3}, intensity: .8},
    {fx: 'ripples', on: ['block2', 'block1'], from: 22.88, to: 79.15, fadeIn: .5, fadeOut: 1, colors: [PINK, ROSE, BLUSH], params: {speed: 1.2, rings: 3}, intensity: 1.15},
  ]
  return {cues: [...keep, ...cues]}
}
