// chrome-club: a black-card chrome club (the language of "No Broke Boys"). Black space, chrome type, one acid accent.
// The wall1 carries the words as kinetic liquid-chrome type; the slab is an LED wall; marquee bulbs run round the slab
// wall and the block1; architectural LED strips on the side walls and the block2 stack up on the kick; the wall5 are a
// level meter; the hero is chrome all night; every drop lands with the wall1 breaking like dark glass.
// For: club / house / pop-EDM with a swagger, rap hooks, anything "expensive". Read effects/looks/README.md for the contract.
// Kits: strips, chrome-type, chrome-hero (the language, used when they exist; library fallbacks otherwise).
// Signature kits, only with --kits: cat (the neon cat dances beside the hero), card (the black card spins in breakdowns).
import {runLook, dim} from './common.mjs'

const SIDE = ['wall2', 'wall4']
const EDGES = ['wall2', 'wall4', 'wall3', 'wall5', 'ledge1', 'ledge2', 'block3', 'block1', 'block2']
// look_type colours: chrome with a lime rim (mode 0), acid neon (mode 1), punch (mode 2)
const CHROME = P => [P.lime, P.chrome, P.steel], LIME = P => [P.lime, P.chrome, P.lime]
const TYPE_MODE = {slice: 1, ticker: 2, stamp: 0, huge: 3}

// the words: the kit's kinetic chrome type if it exists, else look_type
function words(ctx, how, a, b, {y = .45, size = .86, extra = {}} = {}) {
  const {cue, P, S} = ctx
  if (ctx.kit('chrome-type', 'kit_chrome_type')) {
    const i = S.beatIdx(a)
    return cue('kit_chrome_type', ['wall1'], a, b, {params: {mode: TYPE_MODE[how], y, size, beat: (4 - i % 4) % 4}, colors: [P.lime, P.chrome, P.steel], fadeIn: .05, fadeOut: .1, ...extra})
  }
  const mode = how === 'huge' ? 2 : how === 'stamp' ? 1 : 0
  return cue('look_type', ['wall1'], a, b, {params: {width: Math.min(.94, size + .06), y: Math.min(.6, y), mode}, colors: mode ? LIME(P) : CHROME(P), intensity: .88, fadeIn: .1, fadeOut: .1, ...extra})
}
// LED strips on the side walls and the block2 (kit), else thin neon edges and the meter
function strips(ctx, a, b, mode, extra = {}) {
  const {cue, P} = ctx, L3 = [P.lime, P.lime, P.lime]
  if (ctx.kit('strips', 'kit_strips')) {
    cue('kit_strips', ['wall2', 'block2', 'wall4'], a, b, {params: {lines: 16, vertical: 0, mode, width: 1.6}, colors: L3, fadeIn: .05, fadeOut: .1, ...extra})
  } else {
    cue('neon', SIDE, a, b, {params: {radius: 1.8, buzz: .5}, colors: [P.lime, P.lime, P.chrome], intensity: .55, fadeIn: .1, fadeOut: .1, ...extra})
    cue('eq', ['block2'], a, b, {colors: [P.lime, P.chrome, P.lime], intensity: .75, fadeIn: .1, fadeOut: .1, ...extra})
  }
}
// the cat (signature kit, --kits cat): one cue per stretch, beside the hero
const cat = (ctx, move, a, b, extra = {}) => ctx.wants('cat', 'kit_cat') && ctx.cue('kit_cat', ['block3', 'top3'], a, b, {params: {move}, colors: [ctx.P.lime, ctx.P.chrome, ctx.P.lime], fadeIn: .05, fadeOut: .05, ...extra})

const SPEC = {
  name: 'chrome-club',
  about: 'Black-card chrome club: kinetic chrome words on the wall1, an LED wall on the slab, LED strips, marquee bulbs and meters, one acid accent.',
  palette: {lime: '#c6ff00', chrome: '#c9d2dc', steel: '#5b6b7d', gun: '#2a333e'},
  roles: ['lime', 'chrome', 'steel'],
  text: s => s.toUpperCase(),
  top4: 'spark',
  solos: ['block2', 'wall1', 'wall5', 'slab', 'block1', 'wall3', 'block3'],
  stageColors: P => [P.lime, P.chrome, P.lime],
  names: {peak: 'drop'},

  // the hero is chrome all night (kit), else a holographic sheen with a specular band gliding across it
  hero(ctx, a, z) {
    const {cue, P} = ctx
    if (ctx.kit('chrome-hero', 'kit_chrome_hero')) cue('kit_chrome_hero', ['hero'], a, z, {params: {mode: 0}, colors: [P.lime, P.chrome], fadeIn: 2, fadeOut: .05})
    else cue('sheen', ['hero'], a, z, {params: {tint: 1, scale: 1.6, speed: 1.4}, colors: [P.steel, P.chrome, P.gun], fadeIn: 2, fadeOut: .05})
  },

  // THE HERO SOLO: a laser scans it, then it charges with the accent a notch a beat and boils on every kick into the
  // peak (kit), or: its chrome outline holds while it fills a notch at a time, then flashes on the kicks
  heroSolo(ctx, a, z) {
    const {cue, P} = ctx, solo = (fx, from, to, x) => cue(fx, ['hero'], from, to, {solo: true, ...x})
    solo('scan', a, a + 3.5, {params: {seconds: 2.4, grid: 5}, colors: [P.lime, P.steel, P.steel], fadeIn: .05, fadeOut: 1})
    cat(ctx, 'present', a - 1.2, a + .6, {fadeOut: .5})
    if (ctx.kit('chrome-hero', 'kit_chrome_hero')) {
      solo('kit_chrome_hero', a + 1.5, z, {params: {mode: 1, seconds: z - a - 3}, colors: [P.lime, P.chrome], fadeIn: .6, fadeOut: .05})
      return
    }
    solo('neon', a + .6, z, {params: {radius: 2, buzz: .4}, colors: [P.chrome, P.steel, P.chrome], intensity: .8, fadeIn: 1.2, fadeOut: .1})
    solo('fill', a + 2, z - 2.8, {params: {beats: Math.max(4, (z - a - 4.8) / .6)}, colors: [P.lime, P.chrome, P.chrome], fadeIn: .5, fadeOut: .2})
    solo('pulse', z - 2.8, z, {params: {amount: 1.6}, colors: [P.lime, P.lime, P.chrome], fadeIn: .05, fadeOut: .05})
  },

  scenes: {
    // a laser sweep finds the room and leaves its wireframe; the words surface in chrome; the meters wake up
    intro(ctx, s) {
      const {cue, P, beat} = ctx
      cue('scan', 'all', .2, Math.min(s.to, .2 + Math.max(6, s.len * .7)), {params: {seconds: Math.min(5, s.len * .45), grid: 7}, colors: [P.lime, P.steel, P.steel], intensity: .85, fadeIn: .05, fadeOut: 1.5})
      words(ctx, 'slice', Math.min(beat(s.from, 8), s.from + s.len * .4), s.to, {y: .45})
      cue('chase', ['slab', 'block1'], Math.min(beat(s.from, 4), s.from + 2), s.to, {params: {bulbs: 40, speed: .25}, colors: [P.lime, P.chrome], intensity: .75, fadeIn: 1.5})
      cue('eq', ['block2'], s.from + 1, s.to, {colors: [P.lime, P.chrome, P.lime], intensity: .6, fadeIn: 2})
      cat(ctx, 'intro', s.from + .4, s.to)
    },
    // the groove: chrome words (a ticker, then the phrase sliced on the snare), the slab an LED wall of slow dots, marquee
    // round the slab wall and the block1, the wall5 a meter, LED strips scanning the side walls and the block2
    verse(ctx, s) {
      const {cue, P} = ctx
      s.ph.forEach(([a, b], i) => {
        words(ctx, i % 2 ? 'slice' : 'ticker', a, b, i % 2 ? {y: .45} : {y: .5, size: .9})
        strips(ctx, a, b, i % 2 ? 1 : 2, {intensity: .8})
      })
      cue('led', ['slab'], s.from, s.to, {params: {cell: 11, plasma: 1}, colors: [P.steel, P.lime, P.chrome], intensity: .75, fadeIn: .8})
      cue('chase', ['wall3', 'block1'], s.from, s.to, {params: {bulbs: 44, speed: .25}, colors: [P.lime, P.chrome], intensity: .7, fadeIn: .8})
      cue('eq', ['wall5'], s.from, s.to, {colors: [P.lime, P.chrome, P.lime], intensity: .75, fadeIn: .8})
      cat(ctx, s.n % 2 ? 'groove' : 'vogue', s.from, s.to)
    },
    // the build: light climbs every wall and the objects, the LED wall runs hot, the words stamp in, a strobe on the last bar
    build(ctx, s) {
      const {cue, P, bar} = ctx, last = Math.max(s.from, bar(s.to, -1))
      cue('riser', EDGES, s.from, s.to, {params: {seconds: s.len}, colors: [P.steel, P.lime, P.lime], intensity: .8, fadeIn: .3, fadeOut: .05})
      cue('led', ['slab'], s.from, s.to, {params: {cell: 9, plasma: .4}, colors: [P.steel, P.lime, P.lime], intensity: .9, fadeIn: .3, fadeOut: .05})
      words(ctx, 'stamp', s.from, s.to, {y: .45})
      cue('strobe', ['wall1', 'slab'], last, s.to, {params: {amount: .6, tint: .6}, colors: [P.lime, P.chrome, P.lime], fadeIn: .05, fadeOut: .05})
      cat(ctx, 'windup', s.from, s.to)
    },
    // the drop: LED strips stacking on the kick, the slab a lime LED wall of the bands, the wall5 meter, the marquee racing
    // round the slab wall and the block1, lime edges on the ledges and the block3; the wall1 changes every 8 bars (one huge
    // word a beat, an LED wall of dots under a small chrome headline, the words stamped on the beat over a snare strobe)
    drop(ctx, s) {
      const {cue, hit, P} = ctx
      cue('neon', ['ledge1', 'ledge2', 'block3'], s.from, s.to, {params: {radius: 2.2, buzz: .5}, colors: [P.lime, P.lime, P.chrome], intensity: .7, fadeIn: .02})
      cue('eq', ['wall5'], s.from, s.to, {colors: [P.lime, P.chrome, P.lime], intensity: .9, fadeIn: .02})
      cue('chase', ['wall3', 'block1'], s.from, s.to, {params: {bulbs: 48, speed: .8}, colors: [P.lime, P.chrome], intensity: .85, fadeIn: .02})
      s.ph.forEach(([a, b], i) => {
        if (i) hit(a, ['wall2', 'wall4', 'wall5', 'ledge1', 'ledge2'], 'pulse', {colors: [P.lime, P.lime, P.lime], params: {amount: 1.1}})
        strips(ctx, a, b, i % 2 ? 1 : 0)
        const m = (i + s.n - 1) % 3
        cue('led', m === 1 ? ['slab', 'wall1'] : ['slab'], a, b, {params: {cell: 12, plasma: .25}, colors: [P.lime, P.chrome, P.lime], intensity: m === 1 ? .75 : 1, fadeIn: .02, fadeOut: .02})
        if (m === 0) words(ctx, 'huge', a, b, {y: .45, size: .86})
        if (m === 1) words(ctx, 'slice', a, b, {y: .12, size: .55})
        if (m === 2) {
          words(ctx, 'stamp', a, b, {y: .45})
          cue('strobe', ['wall1'], a, b, {params: {amount: .35, tint: .55}, colors: [P.lime, P.chrome, P.lime], fadeIn: .02, fadeOut: .05})
        }
      })
      cat(ctx, s.n % 2 ? 'drop' : 'vogue', s.from, s.to)
    },
    // black space: a key light circles the room and the wall1's folds catch it like a product shot (or, with --kits
    // card, the black card turns slowly); slow marquee; the strips scan
    breakdown(ctx, s) {
      const {cue, P} = ctx
      if (ctx.wants('card', 'kit_card')) cue('kit_card', ['wall1'], s.from, s.to, {params: {size: .7, y: .42, mode: 0, tilt: .3}, colors: [P.lime, P.chrome], fadeIn: 1.2, fadeOut: .4})
      else {
        cue('keylight', ['wall1', 'seat1', 'seat2', 'wall3'], s.from, s.to, {params: {relief: .9, speed: .5, height: 340}, colors: [P.chrome, P.chrome, P.chrome], intensity: .55, fadeIn: 1.2})
        words(ctx, 'slice', s.from + Math.min(4, s.len * .3), s.to, {y: .3, size: .6})
      }
      cue('chase', ['slab', 'block1'], s.from, s.to, {params: {bulbs: 32, speed: .12}, colors: [P.lime, P.steel], intensity: .6, fadeIn: 1})
      strips(ctx, s.from, s.to, 2, {intensity: .55})
      cat(ctx, 'glide', s.from, s.to)
    },
  },

  // every drop: a lime hit on the architecture and the wall1 breaks like dark glass
  hit({cue, hit, P}, t) {
    hit(t, EDGES, 'pulse', {colors: [P.lime, P.lime, P.chrome], params: {amount: 1}})
    cue('shatter', ['wall1'], t, t + 2.6, {params: {seconds: 2.4, shard: 90}, colors: [dim(P.gun, .25), dim(P.gun, .5), P.lime], fadeIn: .02, fadeOut: .3})
  },
  // the final peak calls back the reveal: the laser sweep again, at speed
  callback({cue, P}, a) {
    cue('scan', 'all', a + .05, a + 3.5, {params: {seconds: 1.6, grid: 7}, colors: [P.lime, P.chrome, P.steel], intensity: .9, fadeIn: .02, fadeOut: 1})
  },
  // the stop before a drop: everything cuts, a laser line runs down the hero alone
  stop({cue, P}, a, b) {
    cue('scan', ['hero'], a, b, {solo: true, params: {seconds: Math.max(.3, b - a), grid: 5}, colors: [P.lime, P.chrome, P.chrome], fadeIn: .02, fadeOut: .02})
  },
  // after the music: the words fade with it (every cue still playing at the end fades over 2.5 s); the cat waves
  ending(ctx, a) { cat(ctx, 'goodbye', a - .5, a + 4.5, {fadeOut: .5}) },
  fill: P => ({block1: {fx: 'chase', params: {bulbs: 40, speed: .3}, colors: [P.lime, P.chrome, P.lime], intensity: .7},
    block2: {fx: 'eq', colors: [P.lime, P.chrome, P.lime], intensity: .7}}),
}

export default (song, drums, opts) => runLook(song, drums, opts, SPEC)
export {SPEC}
