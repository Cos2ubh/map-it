// neon-noir: a night city seen through a wet window. Deep black, thin red and cyan light, rain running down the glass,
// slow searchlights through haze, the song's words as a red neon sign behind the rain, a night drive on the slab (thin
// rings of tail-light rushing out of its middle, flaring on the kick). Glitch only as punctuation (a drop's first bar,
// the last beats of a build); lightning on every drop.
// For moody, dark-pop, trap and night-drive songs. Read effects/looks/README.md for the contract.
//   intro      rain fades in on the glass, the red frames buzz on (slab, block1), the sign buzzes on letter by letter, one
//              searchlight drifts; the block2 a thin red level meter
//   verse      the sign through the rain, the night drive on the slab, red neon frames, cyan architecture lines, the
//              wall5 as cyan data lines (strips kit), a searchlight crossing every other phrase
//   build      the rain thickens, the searchlights speed up and turn red, red light rises up the walls and objects,
//              the slab's rings race, the last beats glitch
//   drop       lightning (the room's own image flashes ice-blue, twice), the rain turns red, searchlights through haze,
//              the wall1 changes every 8 bars, 16 in long drops (the sign punching on the kick / red key light on the
//              folds / the sign as hollow cold cyan tubes); glitch only on the drop's first bar and the first
//              drop's phrases
//   breakdown  black space: a cyan key light with a red rim sculpts the wall1 and the seats, the sign small at the
//              top, light rain, slow cold rings on the slab
//   hero       a dim red lamp all night; THE SOLO: rain inside it, its red neon outline buzzes on, it fills with red
//              light, a glitch on the last bar into the peak
//   callback   at the final peak the sign dies and buzzes back on, a red key light sweeps the wall1
import {runLook, phrases, compact, clearSolo} from './common.mjs'   // the shared compact / clearSolo

const RED = ['slab', 'block1', 'wall4', 'ledge1', 'ledge2', 'top2', 'hero']            // thin red neon: the frames
const CYAN = ['wall2', 'wall3', 'block3', 'top1']                           // thin cyan lines: the architecture
const WET = ['wall1', 'wall2', 'wall4']                                       // the glass the rain runs down
const HAZE = ['wall1', 'wall2', 'wall4', 'wall3', 'wall5', 'ledge1', 'ledge2', 'block3', 'seat1', 'seat2', 'seat3', 'top3']
const SEATS = ['seat1', 'seat2', 'seat3']

// the wall1's rotation in a long section: every 16 bars instead of 8
const blocks = (ctx, s) => s.len > 40 ? phrases(ctx.S, s.from, s.to, 16) : s.ph


function spec(has) {
  const STRIPS = has.has('kit_strips')
  // the sign on the wall1: red neon type (look_type, effects/looks/fx.js; mode 1 neon, 2 punch on the kick); it
  // re-buzzes letter by letter whenever a new cue starts
  const sign = ({cue, P}, a, z, place = {}, x = {}) => cue('look_type', ['wall1'], a, z, {params: {width: .74, y: .4, x: .5, mode: 1, ...place}, colors: [P.red, P.blood, P.red], ...x})
  const rain = ({cue, P}, on, a, z, density = 1, speed = 1, x = {}) =>
    cue('rain', on, a, z, {params: {speed, density}, colors: [P.rain, P.rain, P.rain], intensity: .85, fadeIn: 1, fadeOut: .3, ...x})
  const reds = ({cue, P}, a, z, x = {}) => cue('neon', RED, a, z, {params: {radius: 1.2, buzz: 1.2, drift: 0}, colors: [P.red, P.red, P.blood], intensity: .6, ...x})
  // the cyan lines: the wall5 join them unless the strips kit draws them as data lines
  const cyans = ({cue, P}, a, z, x = {}) => cue('outline', STRIPS ? CYAN : [...CYAN, 'wall5'], a, z, {params: {width: 1.3, kick: .3}, colors: [P.cyan, P.steel, P.cyan], intensity: .5, ...x})
  const wall5 = ({cue, P, kit}, a, z, mode = 1, x = {}) => STRIPS && kit('strips', 'kit_strips') && cue('kit_strips', ['wall5'], a, z, {params: {lines: 14, vertical: 1, mode, width: 1}, colors: [P.cyan, P.cyan, P.cyan], intensity: .7, ...x})
  // the block2: a thin red level meter (strips kit) or red equaliser bars
  const meter = ({cue, P, kit}, a, z, mode = 0, x = {}) => kit('strips', 'kit_strips')
    ? cue('kit_strips', ['block2'], a, z, {params: {lines: 11, vertical: 0, mode, width: 1.1}, colors: [P.red, P.red, P.red], intensity: .9, ...x})
    : cue('eq', ['block2'], a, z, {colors: [P.red, P.blood, P.red], intensity: .7, ...x})
  const search = ({cue, P}, a, z, n = 2, speed = .2, x = {}) => cue('beams', HAZE, a, z, {params: {fixtures: n, speed}, colors: [P.cyan, P.steel, P.cyan], intensity: .4, fadeIn: 1.5, fadeOut: 1.5, ...x})
  // the slab: a night drive, thin rings of tail-light rushing out of its middle, flaring on the kick
  const drive = ({cue, P}, a, z, speed, x = {}) => cue('ripples', ['slab'], a, z, {params: {speed, rings: 6}, colors: [P.red, P.blood, P.red], intensity: 1.3, fadeIn: .6, ...x})

  return {
    name: 'neon-noir',
    palette: {red: '#ff1f3d', cyan: '#18d8ff', steel: '#2c4d7c', blood: '#7a0a1e', ice: '#a8ecff', rain: '#4aa6d6', tube: '#7a0a20', wet: '#ff3350', cold: '#0b7896'},
    roles: ['red', 'cyan', 'steel'],
    text: s => s.toUpperCase(),
    top4: 'spark',                                    // electric blue, flickering like a failing bulb
    solos: ['slab', 'wall1', 'block2', 'block1', 'wall4', 'wall5', 'wall3', 'wall2', 'ledges'],
    stageColors: P => [P.red, P.cyan, P.red],
    names: {intro: 'rain', verse: 'night drive', build: 'searchlights', drop: 'red light', peak: 'red light', breakdown: 'after hours', outro: 'last call'},

    // the hero all night: a dim red lamp, like a glow in a bar window
    hero({cue, P}, a, z) { cue('lamp', ['hero'], a, z, {params: {amount: .55}, colors: [P.blood, P.red, P.red], intensity: .75, fadeIn: 2, fadeOut: .05}) },

    // THE HERO SOLO: rain inside it, its red neon outline buzzes on, it fills with red light, a glitch into the peak
    heroSolo({cue, P, beat}, a, z) {
      const solo = (fx, from, to, x) => cue(fx, ['hero'], from, to, {solo: true, ...x})
      solo('rain', a, z, {params: {speed: .7, density: 1.8}, colors: [P.ice, P.ice, P.ice], intensity: 1.2, fadeIn: 1.5, fadeOut: .1})
      solo('neon', a + 2.5, z, {params: {radius: 1.5, buzz: 2.5, drift: 0}, colors: [P.red, P.red, P.blood], fadeIn: .05, fadeOut: .1})
      solo('lamp', a + 7, z, {params: {amount: 1.2}, colors: [P.blood, P.red, P.red], fadeIn: 8, fadeOut: .1})
      solo('glitch', Math.max(a + 10, beat(z, -4)), z, {params: {amount: .7}, colors: [P.red, P.cyan, P.red], fadeIn: .05, fadeOut: .05})
    },

    scenes: {
      // the reveal: rain on the glass, the red frames buzz on, then the sign, then the cyan lines; one searchlight
      intro(ctx, s) {
        const {beat} = ctx, at = n => Math.min(beat(s.from, n), s.from + s.len * n / 24)
        rain(ctx, [...WET, 'slab'], s.from + .2, s.to, .7, .9, {fadeIn: Math.min(4, s.len * .4)})
        reds(ctx, s.from + .3, s.to, {params: {radius: 1.2, buzz: 2.5, drift: 0}, fadeIn: .05})
        meter(ctx, s.from + .3, s.to, 0, {fadeIn: 1.5})
        sign(ctx, at(8), s.to, {}, {fadeIn: .05})
        cyans(ctx, at(12), s.to, {fadeIn: 2})
        wall5(ctx, at(12), s.to, 1, {fadeIn: 2})
        search(ctx, s.from + s.len * .25, s.to, 2, .15, {intensity: .3})
      },
      // the street at night: the sign through the rain, the night drive on the slab, thin red and cyan lines
      verse(ctx, s) {
        rain(ctx, WET, s.from, s.to, Math.min(1.3, .7 + .25 * (s.n - 1)), .9)
        sign(ctx, s.from, s.to)
        drive(ctx, s.from, s.to, .9 + .6 * s.rel)
        reds(ctx, s.from, s.to)
        cyans(ctx, s.from, s.to)
        wall5(ctx, s.from, s.to, 1)
        meter(ctx, s.from, s.to, 0)
        s.ph.forEach(([a, b], i) => { if (i % 2 === 1 || s.n > 1) search(ctx, a, b, 2, .22) })
      },
      // sirens: the rain thickens, the searchlights speed up and turn red, red light climbs, the last beats glitch
      build(ctx, s) {
        const {cue, P, beat} = ctx, half = s.from + s.len / 2, last = Math.max(s.from + s.len * .6, beat(s.to, -3))
        rain(ctx, [...WET, 'slab'], s.from, s.to, 1.5, 1.6, {fadeIn: .3, fadeOut: .05})
        sign(ctx, s.from, s.to, {}, {fadeIn: .2, fadeOut: .05})
        search(ctx, s.from, half, 2, .55, {intensity: .45, fadeIn: .5, fadeOut: .05})
        search(ctx, half, s.to, 3, 1.3, {colors: [P.cyan, P.red, P.cyan], intensity: .6, fadeIn: .05, fadeOut: .05})
        cue('riser', ['wall2', 'wall4', 'block1', 'block2', 'wall5'], s.from, s.to, {params: {seconds: s.len}, colors: [P.blood, P.red, P.red], intensity: .75, fadeOut: .05})
        drive(ctx, s.from, s.to, 2.6, {colors: [P.red, P.blood, P.cyan], intensity: 1.4, fadeIn: .3, fadeOut: .05})
        reds(ctx, s.from, s.to, {intensity: .7, fadeOut: .05})
        cue('glitch', ['wall1', 'slab'], last, s.to, {params: {amount: .6}, colors: [P.red, P.cyan, P.red], fadeIn: .03, fadeOut: .03})
      },
      // red light: searchlights through haze, red rain, the rings at speed, the wall1 changes every 8 (or 16) bars
      drop(ctx, s) {
        const {cue, hit, P, beat, bar} = ctx
        rain(ctx, WET, s.from, s.to, 1.1, 1.2, {colors: [P.wet, P.wet, P.wet], fadeIn: .05})   // the neon turns the rain red
        search(ctx, s.from, s.to, 3, .35 + .1 * (s.n - 1), {colors: s.n % 2 ? [P.cyan, P.ice, P.cyan] : [P.cyan, P.red, P.cyan], intensity: .55, fadeIn: .05})
        drive(ctx, s.from, s.to, 2, {colors: [P.red, P.red, P.cyan], intensity: 1.5, fadeIn: .05})
        reds(ctx, s.from, s.to, {params: {radius: 1.5, buzz: .6, drift: 0}, intensity: .85, gate: 'beat', fadeIn: .05})
        cyans(ctx, s.from, s.to, {params: {width: 1.4, kick: 1}, intensity: .65, fadeIn: .05})
        wall5(ctx, s.from, s.to, 2, {intensity: .9, fadeIn: .05})
        meter(ctx, s.from, s.to, 0, {intensity: 1, fadeIn: .05})
        cue('glitch', ['wall1', 'slab'], s.from, bar(s.from, 1), {params: {amount: .55}, colors: [P.red, P.cyan, P.red], fadeIn: .02, fadeOut: .1})
        blocks(ctx, s).forEach(([a, b], i) => {
          if (i && s.n === 1) {                 // punctuation on the first drop's phrases only
            cue('glitch', ['slab'], a, beat(a, 2), {params: {amount: .9}, colors: [P.red, P.cyan, P.red], fadeIn: .02, fadeOut: .05})
            hit(a, ['block1', 'block2'], 'pulse', {colors: [P.red, P.red, P.red], params: {amount: 1.2}})
          }
          const m = (i + s.n - 1) % 3
          if (m === 0) sign(ctx, a, b, {width: .88, y: .42, mode: 2}, {fadeIn: .02, fadeOut: .05})
          if (m === 1) {
            cue('keylight', ['wall1', ...SEATS], a, b, {params: {relief: 1.5, speed: .8, height: 260}, colors: [P.red, P.ice, P.red], intensity: .85, fadeIn: .1, fadeOut: .1})
            sign(ctx, a, b, {width: .46, y: .12}, {fadeIn: .05, fadeOut: .05})
          }
          if (m === 2) sign(ctx, a, b, {width: .84, y: .42, mode: 3}, {colors: [P.cyan, P.steel, P.cyan], fadeIn: .02, fadeOut: .05})
        })
      },
      // after hours: black space, a cyan key light with a red rim on the wall1's folds, the sign small and high
      breakdown(ctx, s) {
        const {cue, P} = ctx
        cue('keylight', ['wall1', ...SEATS], s.from, s.to, {params: {relief: 1.4, speed: .35, height: 300}, colors: [P.cyan, P.red, P.cyan], intensity: 1.1, fadeIn: 1.5})
        sign(ctx, s.from + Math.min(3, s.len * .25), s.to, {width: .44, y: .12}, {intensity: .7, fadeIn: .05})
        rain(ctx, ['wall2', 'wall4', 'slab'], s.from, s.to, .55, .8, {fadeIn: 2})
        drive(ctx, s.from, s.to, .4, {colors: [P.cyan, P.steel, P.cyan], intensity: 1, fadeIn: 1.5})
        reds(ctx, s.from, s.to, {intensity: .45, fadeIn: 1})
        wall5(ctx, s.from, s.to, 1, {intensity: .45, fadeIn: 1.5})
        meter(ctx, s.from, s.to, 1, {intensity: .7, fadeIn: 1})
        search(ctx, s.from + s.len * .3, s.to, 2, .12, {intensity: .25})
      },
    },

    // lightning on every drop: the room's own image flashes ice-blue, twice; the objects hit red
    hit({hit, P}, t) {
      hit(t, 'all', 'relight', {len: .45, colors: [P.ice, P.cyan, P.ice], params: {amount: 1.1}, fadeOut: .35})
      hit(t + .52, 'all', 'relight', {len: .3, colors: [P.ice, P.cyan, P.ice], params: {amount: .7}, fadeOut: .25})
      hit(t, ['block1', 'block2', 'hero'], 'pulse', {colors: [P.red, P.red, P.red], params: {amount: 1.5}})
    },
    // the final peak: the sign dies and buzzes back on letter by letter (as in the reveal), a red key light sweeps
    callback(ctx, a, z) {
      const {cue, P, bar, beat, B} = ctx, t = beat(a, 2)
      for (const c of [...B.cues]) {
        if (c.fx !== 'look_type' || ![].concat(c.on).includes('wall1') || c.from >= t || c.to <= t + 1) continue
        const rest = {...c, from: +(t + .35).toFixed(3), fadeIn: .05}
        c.to = +t.toFixed(3); c.fadeOut = .08
        B.cues.push(rest)
      }
      cue('keylight', ['wall1', ...SEATS], a, Math.min(z, bar(a, 4)), {params: {relief: 1.6, speed: 1.5, height: 240}, colors: [P.red, P.ice, P.red], intensity: .7, fadeIn: .05, fadeOut: 1.5})
    },
    // after the music: the rain keeps falling on the glass for a few seconds, the slab's red frame fades last
    ending(ctx, a, z) {
      for (const c of ctx.B.cues) {
        if (c.to < a - .05) continue
        if (c.fx === 'rain' && [].concat(c.on).includes('wall1')) { c.to = +Math.min(z, a + 6).toFixed(3); c.fadeOut = 3.5 }
        if (c.fx === 'neon' && [].concat(c.on).includes('slab')) { c.to = +Math.min(z, a + 5).toFixed(3); c.fadeOut = 3 }
      }
      clearSolo(ctx.B.cues, ctx.S.solo)
      compact(ctx.B.cues, [c => c.fx === 'pulse', c => c.fx === 'glitch' && c.on.length === 1, c => c.fx === 'beams' && c.intensity < .45])
    },
    fill: P => ({block1: {fx: 'neon', params: {radius: 1.2, buzz: 1, drift: 0}, colors: [P.red, P.red, P.blood], intensity: .6},
      block2: STRIPS ? {fx: 'kit_strips', params: {lines: 11, vertical: 0, mode: 0, width: 1.1}, colors: [P.red, P.red, P.red], intensity: .9}
        : {fx: 'eq', colors: [P.red, P.blood, P.red], intensity: .7}}),
  }
}

const HINTS = {reveal: 'the slab is the free hero here (the wall1 holds the sign behind rain)', drop: 'lightning opens it; give the signature the wall1 or the slab',
  breakdown: 'black space with a key light: room for a quiet showcase', build: 'the rain thickens and the searchlights race: the slab is free for it'}
const hint = what => HINTS[/reveal/.test(what) ? 'reveal' : /drop: /.test(what) ? 'drop' : /build/.test(what) ? 'build' : 'breakdown']
export default function look(song, drums, opts = {}) {
  const r = runLook(song, drums, opts, spec(new Set(opts.kitFx ?? [])))
  r.about = 'neon noir: rain on the glass, red neon, slow searchlights'
  r.signatureSlots = r.signatureSlots.map((s, i) => [s[0], s[1], `${s[2]} (neon-noir: ${hint(s[2])})`])
  return r
}
