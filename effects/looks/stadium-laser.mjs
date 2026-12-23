// stadium-laser: stadium architecture of light in a room (the language of "More Than You Know"). Clean ice white
// and blue, one warm accent (amber) only at the peaks. A laser finds the room and writes the words along the slab wall;
// the wall1 is a hall of arches you fly through, an arch a beat; the slab an LED screen; tungsten blinders slam on the
// wall4, the left wall and the block2; moving heads sweep through haze, a laser fan fires out of the hero.
// For: big-room / progressive house, festival anthems, anything with a huge drop. Read effects/looks/README.md.
// Kits: blinder, laser-type, prism (the hall of arches only); library fallbacks otherwise.
// Signature kit, only with --kits prism: the floating wireframe prism on the wall1 (drawn by a laser out of the hero in
// the builds, shattering into a laser fan on the drops) and a tiny prism inside the hero in its solo.
import {runLook} from './common.mjs'

const WALLS = ['wall3', 'wall4', 'wall2', 'wall5', 'ledge1', 'ledge2', 'block3', 'block2', 'block1']
const TOWERS = ['wall4', 'wall2', 'block2']

const SPEC = {
  name: 'stadium-laser',
  about: 'Stadium architecture of light: laser-written words, a hall of arches on the wall1, an LED screen, tungsten blinders, moving heads and a laser fan.',
  palette: {blue: '#5cc8ff', ice: '#eaf6ff', amber: '#ffb347', deep: '#2f86ff', wire: '#3d9dff', tungsten: '#ffab3d', ember: '#ff5a1a', haze: '#9fdcff'},
  roles: ['blue', 'ice', 'amber'],
  text: s => s.toUpperCase(),
  top4: 'beacon',
  solos: ['wall5', 'wall1', 'block2', 'slab', 'block3', 'block1', 'wall3'],
  stageColors: P => [P.blue, P.ice, P.amber],
  names: {peak: 'drop', final: 'final drop'},

  // the hero: a thin ice outline that pulses on the beat
  hero({cue, P}, a, z) { cue('outline', ['hero'], a, z, {params: {width: 2, kick: .8}, colors: [P.ice, P.haze, P.ice], intensity: .7, fadeIn: 2, fadeOut: .05}) },

  // THE HERO SOLO: a laser line scans it and leaves its outline; a spinning double helix of ice light (or, with --kits
  // prism, a tiny prism drawn inside it by a laser out of its own neck); a cold key light circles the glass; the last
  // bars it fills with light, cold to amber, stuttering into the peak
  heroSolo(ctx, a, z) {
    const {cue, P, beat} = ctx, solo = (fx, from, to, x) => cue(fx, ['hero'], from, to, {solo: true, ...x})
    const rise = Math.max(a + 8, beat(z, -16))
    solo('scan', a, a + 4, {params: {seconds: 2.5, grid: 5}, colors: [P.ice, P.blue, P.blue], fadeOut: 1})
    solo('outline', a + .5, z, {params: {width: 2.5, kick: 1}, colors: [P.ice, P.haze, P.ice], intensity: .8, fadeIn: 1.5, fadeOut: .2})
    if (ctx.wants('prism', 'kit_prism')) solo('kit_prism', a + 2, z, {params: {size: 1.05, spin: .9, build: 4, anchor: -1}, colors: [P.ice, P.blue, P.haze], fadeOut: .2})
    else solo('helix', a + 2, rise + 2, {params: {turns: 3, speed: 2.2}, colors: [P.ice, P.blue, P.ice], intensity: .9, fadeIn: 1.5, fadeOut: 1.5})
    solo('keylight', a + 2, rise, {params: {relief: 1.5, speed: 1.4, height: 300}, colors: [P.haze, '#ffffff', P.blue], intensity: .8, fadeIn: 2, fadeOut: 1})
    solo('riser', rise, z, {params: {seconds: z - rise}, colors: [P.deep, P.amber], intensity: .95, fadeIn: .5, fadeOut: .05})
  },

  scenes: {
    // six points of light, then a laser scans the room and leaves its wireframe; the words are written along the slab wall
    intro(ctx, s) {
      const {cue, P, beat} = ctx
      cue('scan', 'all', Math.min(s.from + 1, beat(s.from, 4)), Math.min(s.to, s.from + 1 + Math.max(6, s.len * .7)), {params: {seconds: Math.min(4.5, s.len * .45), grid: 6}, colors: [P.ice, P.deep, P.deep], intensity: .8, fadeIn: .05, fadeOut: 1})
      words(ctx, Math.min(beat(s.from, 8), s.from + s.len * .35), s.to, 'band', Math.max(3, s.len * .4))
      screen(ctx, s.from + 1, s.to, 'ice')
      cue('outline', ['block1', 'block2'], s.from + 1, s.to, {params: {width: 2, kick: .6}, colors: [P.wire, P.haze, P.wire], intensity: .5, fadeIn: 2})
      prism(ctx, s.from, s.to, {spin: .35, build: 1e4})
    },
    // the architecture glows thin and cold, a cold key light sculpts the room, the hall drifts on the wall1, the words
    // along the slab wall, the LED screen
    verse(ctx, s) {
      const {cue, P} = ctx
      const FURN = ['block3', 'ledge1', 'ledge2', 'seat1', 'seat2', 'block1', 'block2']
      for (const [a, b] of ctx.clear(s.from, s.to)) cue('outline', WALLS, a, b, {params: {width: 2, kick: .6}, colors: [P.wire, P.haze, P.wire], intensity: .42, fadeIn: 1.5})
      // the wall1 alternates by phrase: the hall drifting toward you, then the cold key light raking its folds
      const wall1 = ctx.wants('prism', 'kit_prism') ? null : s.ph
      if (!wall1) prism(ctx, s.from, s.to, {spin: .35})
      for (const [i, [a, b]] of (wall1 ?? [[s.from, s.to]]).entries()) {
        const rake = wall1 && i % 2 === 1
        if (wall1 && !rake) hall(ctx, a, b, {speed: .3}, {intensity: .7, fadeIn: 1.5, fadeOut: 1})
        for (const [p, q] of ctx.clear(a, b)) cue('keylight', rake ? [...FURN, 'wall1'] : FURN, p, q, {params: {relief: 1, speed: .5, height: 420}, colors: [P.haze, '#ffffff', P.blue], intensity: rake ? .55 : .45, fadeIn: 1.5, fadeOut: 1})
      }
      words(ctx, s.from, s.to, 'band', 6)
      screen(ctx, s.from, s.to, 'ice')
    },
    // light climbs every wall in blue, turning amber; the moving heads speed up; the words are rewritten; the hall rushes
    build(ctx, s) {
      const {cue, P, beat} = ctx
      cue('riser', WALLS, s.from, s.to, {params: {seconds: s.len}, colors: [P.deep, P.amber], intensity: .5, fadeIn: .5, fadeOut: .05})
      cue('beams', 'all', Math.max(s.from, beat(s.to, -16)), s.to, {params: {fixtures: 4, speed: 2.2}, colors: [P.haze, P.ice, P.blue], intensity: .55, fadeIn: 2, fadeOut: .05})
      if (!prism(ctx, s.from, s.to, {spin: .5, build: s.len - .2}, {colors: [P.ice, P.blue, P.amber]})) hall(ctx, s.from, s.to, {speed: 1.6}, {intensity: .8, fadeOut: .05})
      words(ctx, s.from, s.to, 'band', Math.max(2, s.len * .8))
      screen(ctx, s.from, s.to, 'hot')
    },
    // the drop: blinders slam (the hit), then every 8 bars a new stadium picture: moving heads over the hall of arches;
    // the laser fan out of the hero with the hall flying round the slab too; the warm peak with the blinders chasing up
    drop(ctx, s) {
      const {cue, P} = ctx
      screen(ctx, s.from, s.to, 'drop')
      cue('outline', ['block1', 'block2', 'block3', 'ledge1', 'ledge2'], s.from, s.to, {params: {width: 2, kick: 1.2}, colors: [P.wire, P.haze, P.wire], intensity: .6, fadeIn: .05})
      s.ph.forEach(([a, b], i) => {
        const m = (i + s.n - 1 + (s.kind === 'peak' ? 1 : 0)) % 3
        if (m === 0) {
          cue('beams', 'all', a, b, {params: {fixtures: 6, speed: 1}, colors: [P.haze, P.ice, P.blue], intensity: .7, fadeIn: .3, fadeOut: .2})
          hall(ctx, a, b, {speed: 1}, {fadeIn: .5})
          if (i) blinders(ctx, a, a + 4 * ctx.S.period, 0)
          blinders(ctx, a + (i ? 4 : 8) * ctx.S.period, b, 2, {on: ['block2'], intensity: .75})   // the block2's rows keep chasing
        }
        if (m === 1) {
          cue('lasers', 'all', a, b, {src: 'hero', params: {beams: 7, speed: 1.1}, colors: [P.ice, P.blue, P.ice], intensity: .8, fadeIn: .3, fadeOut: .2})
          hall(ctx, a, b, {speed: 1, anchor2: 'slab', size2: 2.6}, {on: ['wall1', 'slab', 'wall3', 'wall5'], fadeIn: .3})
          blinders(ctx, i ? a : a + 8 * ctx.S.period, b, 2, {on: ['block2'], intensity: .75})
        }
        if (m === 2) {
          hall(ctx, a, b, {speed: 1, warm: 1, anchor2: 'slab', size2: 2.6}, {on: ['wall1', 'slab', 'wall3', 'wall5'], colors: [P.ice, P.blue, P.amber], fadeIn: .3})
          cue('lasers', 'all', a, b, {src: 'hero', params: {beams: 8, speed: 1.3}, colors: [P.ice, P.amber, P.blue], intensity: .8, fadeIn: .3, fadeOut: .2})
          blinders(ctx, i ? a : a + 8 * ctx.S.period, b, 2, {intensity: .9})   // after the drop's slam
        }
      })
    },
    // the singalong: the words big on the wall1 with an amber spark, the blinders glowing warm with the voice, a warm key
    // light sculpting the room, the screen warm and slow
    breakdown(ctx, s) {
      const {cue, P} = ctx
      words(ctx, s.from, s.to, 'big', Math.min(5, s.len * .5))
      blinders(ctx, s.from, s.to, 1, {fadeIn: 1, fadeOut: .5})
      for (const [a, b] of ctx.clear(s.from, s.to)) cue('keylight', ['block3', 'ledge1', 'ledge2', 'seat1', 'seat2', 'wall3', 'block1'], a, b, {params: {relief: 1.2, speed: .6, height: 420}, colors: ['#ffd2a0', '#fff1dc', P.amber], intensity: .6, fadeIn: 1.5})
      screen(ctx, s.from, s.to, 'warm')
    },
  },

  // every drop: a shockwave out of the wall1, the blinders slam and cool (and, with the prism, it shatters into shards)
  hit(ctx, t, d) {
    const {cue, P} = ctx
    cue('shock', 'all', t, t + 2.5, {src: 'wall1', params: {speed: 1.2}, colors: [P.ice, P.blue, P.blue], fadeIn: .02, fadeOut: .4})
    blinders(ctx, t, t + 8 * ctx.S.period, 0)
    if (ctx.wants('prism', 'kit_burst')) cue('kit_burst', 'all', t, Math.min(d.to, t + 16 * ctx.S.period), {params: {seconds: 2.6, size: .72, spin: .5, anchor: 'wall1'}, colors: [P.ice, P.blue, P.amber], fadeIn: .02, fadeOut: 1})
  },
  // the final peak calls back the opening: the laser scan sweeps the room again, at speed, in amber
  callback({cue, P}, a) {
    cue('scan', 'all', a + .05, a + 3.5, {params: {seconds: 1.5, grid: 6}, colors: [P.amber, P.blue, P.deep], intensity: .85, fadeIn: .02, fadeOut: 1})
  },
  // the stop before a drop: the room cuts to black, the hero's ice outline alone, brighter
  stop({cue, P}, a, b) { cue('outline', ['hero'], a, b, {solo: true, params: {width: 2.5, kick: 1}, colors: [P.ice, P.haze, P.ice], intensity: 1.3, fadeIn: .02, fadeOut: .02}) },
  // after the music: the words along the slab wall glow on and go out
  // (unless words are already fading out with the music)
  ending(ctx, a) {
    if (!ctx.B.cues.some(c => (c.fx === 'kit_laser_type' || c.fx === 'look_type') && c.to > a - .5)) words(ctx, a - .5, a + 4, 'band', 2, {fadeOut: 2.5})
  },
  fill: P => ({block1: {fx: 'outline', params: {width: 2.5, kick: 1}, colors: [P.blue, P.ice, P.blue], intensity: .85},
    block2: {fx: 'outline', params: {width: 2.5, kick: 1}, colors: [P.blue, P.ice, P.blue], intensity: .85}}),
}

// ---- the pieces (each a kit with a library fallback) ----
// the words, laser-drawn: 'band' along the wall3 above the slab, 'big' on the wall1 in two lines
function words(ctx, a, b, where, draw, extra = {}) {
  const {cue, P} = ctx
  if (b - a < 2) return
  const band = where === 'band', colors = band ? [P.ice, P.blue, '#ffffff'] : [P.ice, P.blue, P.amber]
  // the type scales with its length: a short title mustn't grow taller than the ledge above the slab
  const n = [...ctx.text].length, lines = !band && n > 10 && ctx.text.includes(' ') ? 2 : 1
  const width = band ? Math.min(.95, Math.max(.3, n * .053)) : Math.min(.8, Math.max(.4, n / lines * .085))
  if (ctx.kit('laser-type', 'kit_laser_type')) cue('kit_laser_type', band ? ['wall3'] : ['wall1'], a, b, {params: band ? {y: .148, width, lines: 1, draw} : {y: .36, width, lines, draw}, colors, fadeIn: .05, fadeOut: .5, ...extra})
  else cue('look_type', band ? ['wall3'] : ['wall1'], a, b, {params: band ? {width: width * .75, y: .09, mode: 3} : {width: Math.min(.9, width + .06), y: .36, mode: 3}, colors, intensity: .85, fadeIn: .3, fadeOut: .5, ...extra})
}
// the hall of arches you fly through (kit), else a triangular tunnel
function hall(ctx, a, b, params, extra = {}) {
  const {cue, P} = ctx
  if (ctx.kit('prism', 'kit_hall')) return cue('kit_hall', ['wall1'], a, b, {params: {size: .7, warm: 0, anchor: 'wall1', ...params}, colors: [P.ice, P.blue, P.amber], fadeIn: .3, fadeOut: .3, ...extra})
  const {anchor2, size2, ...p} = params, {on = ['wall1'], ...rest} = extra
  return cue('tunnel', on.filter(n => n !== 'wall3' && n !== 'wall5'), a, b, {params: {speed: p.speed ?? 1, sides: 3}, colors: [P.blue, P.ice, p.warm ? P.amber : P.blue], ...rest})
}
// tungsten blinders on the towers and the block2: 0 slam, 1 warm glow with the voice, 2 rows chasing up
function blinders(ctx, a, b, mode, {on = TOWERS, ...extra} = {}) {
  const {cue, P} = ctx
  const pieces = ctx.clear(a, b)
  for (const [p, q] of pieces) {
    if (ctx.kit('blinder', 'kit_blinder')) cue('kit_blinder', on, p, q, {params: {cols: 0, rows: 6, size: .8, mode}, colors: ['#fff4e0', P.tungsten, P.ember], fadeIn: .02, fadeOut: mode === 0 ? 1 : .3, ...extra})
    else cue('led', on, p, q, {params: {cell: 46, plasma: mode === 1 ? 1 : 0}, colors: [P.tungsten, '#fff4e0', P.ember], intensity: .8, gate: mode === 1 ? 'vocal' : 'kick', fadeIn: .02, fadeOut: .5, ...extra})
  }
}
// the slab: an LED screen of the band levels (ice, hot, drop: ice with amber, warm: slow amber plasma)
function screen(ctx, a, b, mood) {
  const {cue, P} = ctx
  const c = {ice: [P.deep, P.ice, P.blue], hot: [P.blue, P.ice, P.amber], drop: [P.blue, P.ice, P.amber], warm: [P.ember, P.tungsten, '#fff1dc']}[mood]
  cue('led', ['slab'], a, b, {params: {cell: mood === 'drop' ? 9 : 11, plasma: mood === 'warm' ? 1 : mood === 'ice' ? .6 : .2}, colors: c, intensity: mood === 'drop' ? 1 : .8, fadeIn: .5, fadeOut: .3})
}
// the floating prism (signature kit, --kits prism): returns the cue, or false
function prism(ctx, a, b, params, extra = {}) {
  if (!ctx.wants('prism', 'kit_prism')) return false
  return ctx.cue('kit_prism', 'all', a, b, {params: {size: .72, anchor: 'wall1', ...params}, colors: [ctx.P.ice, ctx.P.blue, ctx.P.haze], fadeIn: 1, fadeOut: .05, ...extra})
}

export default (song, drums, opts) => runLook(song, drums, opts, SPEC)
export {SPEC}
