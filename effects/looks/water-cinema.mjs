// water-cinema: night water and sodium light, shot like a film (the language of "Marea"). A tide line rises and falls
// across the room with the song (everything under it is night water with caustics), light off the water climbs the
// walls, a sodium streetlamp strikes up over the wall1, the song's words are typed on the voice, the slab is a window onto
// a rolling sea, the hero is a vessel with its own water. Drops: a wave of light rushes out of the hero and a warm
// light leak burns across the room.
// For: melodic house, emotional EDM, cinematic pop, anything with a voice and a long build. Read effects/looks/README.md.
// Kits: water (tide, shimmer, glass, surge), film (streetlamp, light leak, dust), typed-words (library fallbacks otherwise).
// Signature kits, only with --kits: dancers (one dancer of light on the wall1, the whole room dancing at the peaks).
import {runLook} from './common.mjs'

const LOW = ['block3', 'top3', 'wall5', 'seat1', 'block1', 'block2']
const UP = ['wall2', 'wall4', 'ledge1', 'ledge2']

const SPEC = {
  name: 'water-cinema',
  about: 'Night water and sodium light, shot like a film: a tide that rises with the song, light off the water, a streetlamp, the words typed on the voice.',
  palette: {amber: '#ffa53a', ember: '#ff5a1f', paper: '#ffe6c4', deep: '#0a2a7a', sea: '#3d8bff', sky: '#8fd3ff', rose: '#ff6f61', red: '#c8243a'},
  roles: ['amber', 'sea', 'rose'],
  text: s => s.toLowerCase(),
  top4: 'beacon',
  solos: ['wall1', 'wall5', 'block2', 'slab', 'block1', 'wall3', 'seats'],
  stageColors: P => [P.amber, P.ember, P.sea],
  names: {drop: 'the tide comes in', peak: 'high water', breakdown: 'low tide', build: 'the tide rises', final: 'the last tide'},
  init: ctx => { ctx.tide = []; ctx.vessel = [] },

  // the hero: a vessel of light with its own water inside (kit), else a warm lantern
  hero(ctx, a, z) {
    const {cue, P} = ctx
    if (ctx.kit('water', 'kit_glass')) cue('kit_glass', ['hero'], a, z, {colors: [P.sky, P.amber, '#ffffff'], fadeIn: 2, fadeOut: .05})
    else cue('lamp', ['hero'], a, z, {params: {amount: .8}, colors: [P.amber, P.paper, P.paper], fadeIn: 2, fadeOut: .05})
  },

  // THE HERO SOLO: the tide in a vessel of light. The water inside rises from almost empty to the brim over the 20 s,
  // a lit rim round it; the last bar it boils over into the peak
  heroSolo(ctx, a, z) {
    const {cue, P, vessel} = ctx, solo = (fx, from, to, x) => cue(fx, ['hero'], from, to, {solo: true, ...x})
    vessel.push([a - .5, .05, .6], [a + 2, .07, .7], [a + 10, .4, 1], [z - 1.5, .82, 1.3], [z - .2, 1.02, 1.7])
    if (ctx.kit('water', 'kit_tide')) {
      solo('kit_tide', a, z, {params: {depth: -1}, colors: [P.deep, P.sea, P.amber], fadeIn: .8, fadeOut: .05})
      solo('kit_glass', a, z, {colors: [P.sky, P.amber, '#ffffff'], fadeIn: 1.5, fadeOut: .05})
      if (ctx.wants('dancers', 'kit_dancer')) solo('kit_dancer', a + 1, z, {params: {stages: 'hero'}, colors: [P.amber, P.ember, P.paper], fadeIn: .8, fadeOut: .05})
      return
    }
    solo('fill', a + .5, z, {params: {beats: (z - a - .5) / .6}, colors: [P.deep, P.sea, P.amber], fadeIn: .5, fadeOut: .05})
    solo('caustics', a + 4, z, {params: {scale: .35, speed: .8}, colors: [P.sea, P.sky], intensity: .8, fadeIn: 3, fadeOut: .05})
  },

  scenes: {
    // a sodium streetlamp strikes up red and warms to amber over the wall1; a thin line of water lies on the floor;
    // the slab is a window onto a calm night sea
    intro(ctx, s) {
      const {cue, P, tide, beat} = ctx
      tide.push([0, 0, .3], [s.from + 1, .03, .35], [s.to, .05, .4])
      lamp(ctx, s.from + .2, s.to, {fadeIn: .05})
      sea(ctx, s.from + 1, s.to, .7, .5)
      words(ctx, Math.min(beat(s.from, 8), s.from + s.len * .4), s.to)
      cue('caustics', ['block1', 'block2', 'wall5'], s.from + 1.5, s.to, {params: {scale: 1, speed: .4}, colors: [P.deep, P.sea], intensity: .8, fadeIn: 3})
      water(ctx, s.from, s.to)
    },
    // the verse: the water creeps up the room; water light on the low surfaces and the objects; the words typed again on the
    // voice under the streetlamp; dust drifting in the light up the side walls
    verse(ctx, s) {
      const {cue, P, tide} = ctx
      tide.push([s.from, .06 + .02 * s.n, .5], [s.to, .1 + .02 * s.n, .6])
      lamp(ctx, s.from, s.to)
      sea(ctx, s.from, s.to, .6, .75)
      s.ph.forEach(([a, b], i) => i % 2 === 0 && words(ctx, a, b))
      cue('caustics', ['block1', 'block2', 'wall5', 'block3', 'top3'], s.from, s.to, {params: {scale: 1.1, speed: .45}, colors: [P.deep, P.sea], intensity: .75, fadeIn: 2})
      dust(ctx, s.from, s.to, UP, .6)
      water(ctx, s.from, s.to)
      dancer(ctx, s.from, s.to, ['wall1'])
    },
    // the build: rain on the side walls and the wall1, the tide rises toward the floor line, the sea gets up, light climbs
    build(ctx, s) {
      const {cue, P, tide} = ctx
      tide.push([s.from, .1, .6], [s.to - .3, 'floor-.04', 1.2])
      cue('rain', ['wall2', 'wall4', 'wall1'], s.from, s.to, {params: {speed: .7, density: .7}, colors: [P.sea, P.sea, P.sea], intensity: .8, fadeIn: 2, fadeOut: .2})
      cue('caustics', ['block1', 'block2', 'wall5'], s.from, s.to, {params: {scale: 1, speed: .7}, colors: [P.deep, P.sky], intensity: .8, fadeIn: .5, fadeOut: .3})   // lit while the water is still low
      cue('riser', ['block1', 'block2', 'wall3', 'ledge1', 'ledge2'], s.from, s.to, {params: {seconds: s.len}, colors: [P.deep, P.amber], intensity: .6, fadeIn: .5, fadeOut: .05})
      sea(ctx, s.from, s.to, .5, 1.4)
      words(ctx, s.from, s.to, {gate: 'vocal'})
      water(ctx, s.from, s.to)
    },
    // the tide comes in: water to the floor line, light thrown up every wall from it, a warm leak and dust in the light;
    // the slab a rough sea; the words flash on the vocal chops; every 8 bars the water surges up and settles
    drop(ctx, s) {
      const {cue, P, tide} = ctx
      tide.push([s.from - .3, 'floor', 1], [s.from + 1.5, 'floor+.03', 1.5], [s.from + 4, 'floor', 1.2], [s.to, 'floor', 1.2])
      s.ph.forEach(([a], i) => i && tide.push([a - .2, 'floor', 1.1], [a + 1, 'floor+.02', 1.5], [a + 3, 'floor', 1.2]))
      shimmer(ctx, s.from, s.to)
      sea(ctx, s.from, s.to, .42, 1.3)
      dust(ctx, Math.min(s.to, s.from + 5.3), s.to, ['ledge1', 'ledge2', 'wall2'], .8)   // after the drop's light leak
      s.ph.forEach(([a, b], i) => (i % 2 ? cue('aurora', ['wall1'], a, b, {params: {speed: 1.1}, colors: [P.rose, P.amber, P.rose], intensity: .5, fadeIn: 2, fadeOut: .8}) : words(ctx, a, b, {gate: 'vocal'})))
      water(ctx, s.from, s.to)
      dancer(ctx, s.from, s.to, s.kind === 'peak' ? 'all' : ['wall1', 'wall2', 'wall4'])
    },
    // low tide: the water drains back, rain on the side walls, the streetlamp alone over the wall1, the words
    breakdown(ctx, s) {
      const {cue, P, tide} = ctx
      tide.push([s.from, 'floor', 1], [s.from + Math.min(3, s.len / 2), .05, .4], [s.to, .05, .4])
      lamp(ctx, s.from, s.to, {fadeIn: 1.2})
      words(ctx, s.from + Math.min(2, s.len * .2), s.to)
      sea(ctx, s.from, s.to, .78, .4)
      cue('rain', ['wall2', 'wall4'], s.from, s.to, {params: {speed: .5, density: .5}, colors: [P.sea, P.sea, P.sea], intensity: .7, fadeIn: 2})
      cue('caustics', ['block1', 'block2', 'wall5', 'block3'], s.from, s.to, {params: {scale: 1.2, speed: .35}, colors: [P.deep, P.sea], intensity: .6, fadeIn: 2})
      water(ctx, s.from, s.to)
      dancer(ctx, s.from, s.to, ['wall1'])
    },
  },

  // every drop: one wave of water light rushes out of the hero across the room, a warm light leak burns across it
  hit(ctx, t) {
    const {cue, P} = ctx
    if (ctx.kit('water', 'kit_surge')) cue('kit_surge', 'all', t, t + 4.5, {src: 'hero', params: {speed: 700, width: 24, fade: 2.2}, colors: [P.sea, '#7fdcff', P.amber], fadeIn: .02, fadeOut: .8})
    else cue('shock', 'all', t, t + 3, {src: 'hero', params: {speed: .8}, colors: [P.sky, P.sea, P.sea], fadeIn: .02, fadeOut: .6})
    if (ctx.kit('film', 'kit_leak')) cue('kit_leak', 'all', t, t + 5, {params: {mode: 1, x: .55, size: 5}, colors: [P.amber, P.red, P.paper], fadeIn: .2, fadeOut: 1})
  },
  // dead air before a drop: the room goes black, only the hero's water glows
  stop(ctx, a, b) {
    const {cue, P} = ctx
    if (ctx.kit('water', 'kit_glass')) cue('kit_glass', ['hero'], a, b, {solo: true, colors: [P.sky, P.amber, '#ffffff'], intensity: 1.6, fadeIn: .03, fadeOut: .03})
    else cue('lamp', ['hero'], a, b, {solo: true, params: {amount: .6}, colors: [P.amber, P.paper, P.paper], fadeIn: .03, fadeOut: .03})
  },
  // the final peak: the water rises higher than ever (the callback of the first drop's surge)
  callback(ctx, a, z) { ctx.tide.push([a + 1, 'floor+.06', 1.7], [a + 4, 'floor+.03', 1.4], [z, 'floor+.02', 1.3]) },
  // after the music: the water drains away and the streetlamp holds over the words a moment longer
  ending(ctx, a, z) {
    ctx.tide.push([a, 'floor', 1], [a + 3, .04, .4], [z, 0, .2])
    ctx.vessel.push([a, .5, .8], [z, .2, .4])
    lamp(ctx, a - 1, Math.min(z, a + 5), {fadeIn: 1, fadeOut: 2.5, intensity: .75})
  },
  fill: P => ({block1: {fx: 'caustics', params: {scale: 1, speed: .45}, colors: [P.deep, P.sea], intensity: .75},
    block2: {fx: 'caustics', params: {scale: 1, speed: .45}, colors: [P.deep, P.sea], intensity: .75}}),
  extra: ctx => ctx.kit('water', 'kit_tide') ? {tide: ctx.tide.sort((a, b) => a[0] - b[0]), vessel: [[0, .14, .5], ...ctx.vessel].sort((a, b) => a[0] - b[0])} : {},
}

// ---- the pieces (each a kit with a library fallback) ----
// the room's tide (one long cue per section; the level and the waves come from recipe.tide)
function water(ctx, a, b) {
  const {cue, P} = ctx
  for (const [p, q] of ctx.clear(a, b)) {                     // not under the hero solo (its vessel uses kit_tide)
    if (ctx.kit('water', 'kit_tide')) cue('kit_tide', 'all', p, q, {params: {depth: 1}, colors: [P.deep, P.sea, P.amber], fadeIn: .05, fadeOut: .05})
    else cue('caustics', LOW, p, q, {params: {scale: 1.1, speed: .5}, colors: [P.deep, P.sea], intensity: .6, fadeIn: .5, fadeOut: .5})
  }
}
// light thrown up the walls off the water
function shimmer(ctx, a, b) {
  const {cue, P} = ctx
  if (ctx.kit('water', 'kit_shimmer')) cue('kit_shimmer', ['wall1', 'wall2', 'wall4', 'ledge1', 'ledge2', 'wall3'], a, b, {params: {reach: 190, speed: 1.2, amount: 1}, colors: [P.sea, P.sea, P.amber], fadeIn: .3, fadeOut: .5})
  else cue('caustics', ['wall2', 'wall4', 'wall3', 'ledge1', 'ledge2'], a, b, {params: {scale: 1.3, speed: .7}, colors: [P.deep, P.sky], intensity: .55, fadeIn: .5, fadeOut: .5})
}
// the sodium streetlamp over the wall1
function lamp(ctx, a, b, extra = {}) {
  const {cue, P} = ctx
  if (ctx.kit('film', 'kit_leak')) cue('kit_leak', ['wall1'], a, b, {params: {mode: 0, x: .5, y: .06, size: .5}, colors: [P.amber, P.red, P.paper], gate: 'energy', fadeIn: .8, fadeOut: 1, ...extra})
  else cue('keylight', ['wall1', 'seat2'], a, b, {params: {relief: .8, speed: .1, height: 260}, colors: [P.amber, P.paper], intensity: .6, fadeIn: .8, fadeOut: 1, ...extra})
}
// dust drifting in the light
function dust(ctx, a, b, on, x) {
  const {cue, P} = ctx
  if (ctx.kit('film', 'kit_leak')) cue('kit_leak', on, a, b, {params: {mode: 2, x, size: 36}, colors: [P.amber, P.paper, P.ember], fadeIn: 2, fadeOut: .8})
  else cue('fireflies', on, a, b, {params: {count: 18, amount: .6}, colors: [P.amber, P.paper], fadeIn: 2, fadeOut: .8})
}
// the song's words typed on the voice at the top of the wall1 (each cue types them, then they wash away)
function words(ctx, a, b, extra = {}) {
  const {cue, P} = ctx
  if (b - a < 3) return
  if (ctx.kit('typed-words', 'kit_typed')) cue('kit_typed', ['wall1'], a, b, {params: {width: .78, x: .5, y: .16}, colors: [P.paper, P.amber, '#fff1d6'], fadeIn: .3, fadeOut: .6, ...extra})
  else cue('look_type', ['wall1'], a, b, {params: {width: .72, y: .16, mode: 1}, colors: [P.amber, P.paper, P.amber], intensity: .8, fadeIn: .4, fadeOut: .6, ...extra})
}
// the slab: a window onto the night sea (waterline height, swell)
function sea(ctx, a, b, level, swell) {
  const {cue, P} = ctx
  cue('waves', ['slab'], a, b, {params: {scale: 2.6, speed: .6 + .4 * swell, level}, colors: [P.deep, P.sea, P.amber], intensity: .75 + .25 * Math.min(1, swell), fadeIn: 1, fadeOut: .6})
}
// one dancer of light on the wall1, a crowd at the peaks (signature kit: --kits dancers)
function dancer(ctx, a, b, stages) {
  if (!ctx.wants('dancers', 'kit_dancer')) return
  ctx.cue('kit_dancer', stages === 'all' ? 'all' : stages, a, b, {params: {stages, count: 0, move: -1, look: 0}, colors: [ctx.P.amber, ctx.P.ember, ctx.P.paper], fadeIn: .5, fadeOut: .3})
}

export default (song, drums, opts) => runLook(song, drums, opts, SPEC)
export {SPEC}
