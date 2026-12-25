// sunlit: one day of sunlight through a window in one song (after the design library's "komorebi"). Warm, soft and
// organic, and mostly dark-warm space: a band of sun crosses the room slowly, round sun dapples shimmer on the walls as
// if through moving leaves, dust drifts in the light, the wall1 glows as if the sun stood behind it, and the slab holds
// sunlight rippling on water. The light follows the song through a day: dawn in the intro, daylight in the verses,
// the golden hour in every chorus, sunset and dusk in the late breakdowns, moonlight after the music.
// For slow, romantic and acoustic songs. Read effects/looks/README.md for the contract.
//   intro      first light: the wall1 warms from behind, the first band of sun crosses the room, dapples and dust
//              appear, the water light on the slab catches the dawn, the words appear softly
//   verse      daylight: a band of sun crosses the room every 8 bars, dapples shimmer on the walls, dust in the beams,
//              water light on the slab, sun glints on the block1, the words small and high every other phrase
//   build      the sun breaks through: one long light leak burns across the whole room, a raking light quickens on the
//              wall1's folds and the seats, the water light turns gold
//   drop       the golden hour: amber raking light on every fold, the wall1 backlit gold, petals drifting down the
//              walls, thick dust, golden water light; every 8 bars (16 in long drops) the wall1 changes (the words
//              in gold leaf / petals over the glow / sun dapples on it)
//   breakdown  the time of day: shade early in the song, sunset and dusk late (a low raking light, fireflies)
//   hero       an amber glow all night; THE SOLO: the last sunbeam caught in it, golden light pouring in a notch per
//              beat, sparkles rising, full at the peak
//   callback   at the final peak the sun breaks through once more (a long light leak across the room)
import {runLook, phrases, compact, clearSolo} from './common.mjs'   // the shared compact / clearSolo

const RAKE = ['wall1', 'wall3', 'seat1', 'seat2', 'seat3']           // the textures that catch a raking light
const DAPPLE = ['wall2', 'wall4', 'wall3', 'ledge1', 'ledge2', 'block2', 'wall5']
const DUST = ['wall1', 'wall2', 'wall4', 'top3']
const FALL = ['wall2', 'wall4', 'wall3', 'ledge1', 'ledge2']
const SEATS = ['seat1', 'seat2', 'seat3']
const SWEEP = ['wall1', 'wall2', 'wall4', 'wall3', 'wall5', 'block3', 'ledge1', 'ledge2', 'seat1', 'seat2', 'seat3', 'top2', 'top1', 'block1', 'block2']

// the wall1's rotation in a long section: every 16 bars instead of 8
const blocks = (ctx, s) => s.len > 40 ? phrases(ctx.S, s.from, s.to, 16) : s.ph


function spec(has) {
  const FILM = has.has('kit_leak')
  // the time of day at a point of the song (0..1): raking light, dapples, the wall1's glow, the water light on the slab, the band of sun
  const day = (P, f) => f < .14 ? {key: [P.rose, P.honey, P.rose], dap: [P.rose, P.honey, P.rose], back: [P.rose, P.honey, P.rose], sea: [P.night, P.rose, P.cream], band: [P.honey, P.rose, P.cream]}
    : f < .6 ? {key: [P.honey, P.cream, P.gold], dap: [P.honey, P.gold, P.honey], back: [P.honey, P.gold, P.honey], sea: [P.teal, P.honey, P.cream], band: [P.gold, P.ember, P.cream]}
    : f < .86 ? {key: [P.ember, P.honey, P.rose], dap: [P.rose, P.gold, P.rose], back: [P.ember, P.rose, P.ember], sea: [P.plum, P.amber, P.cream], band: [P.amber, P.plum, P.honey]}
    : {key: [P.moon, P.cream, P.moon], dap: [P.moon, P.dusk, P.moon], back: [P.dusk, P.rose, P.dusk], sea: [P.night, P.moon, P.moon], band: [P.moon, P.dusk, P.cream]}
  const GOLD = P => ({key: [P.amber, P.cream, P.gold], dap: [P.gold, P.amber, P.honey], back: [P.gold, P.rose, P.amber], sea: [P.ember, P.gold, P.cream], band: [P.amber, P.ember, P.cream]})
  const at = (ctx, t) => t / Math.max(1, ctx.S.end)

  // a raking light on the real folds (low, so flat areas stay dark and the texture catches it)
  const rake = ({cue}, D, a, z, x = {}) => cue('keylight', RAKE, a, z, {params: {relief: 1, speed: .2, height: 200}, colors: D.key, intensity: .7, fadeIn: 2, fadeOut: 1, ...x})
  // sun dapples: round spots of light shimmering as if through moving leaves
  const dapples = ({cue}, D, a, z, x = {}) => cue('stars', DAPPLE, a, z, {params: {cell: 110, density: 3.5}, colors: D.dap, intensity: .75, fadeIn: 2, fadeOut: 1, ...x})
  // the wall1 lit from behind: its own folds glowing
  const backlit = ({cue}, D, a, z, x = {}) => cue('relight', ['wall1'], a, z, {params: {amount: .55}, colors: D.back, intensity: .6, fadeIn: 2, fadeOut: 1, ...x})
  // the slab: sunlight on water, a rippling web of light
  const sea = ({cue}, D, a, z, x = {}) => cue('caustics', ['slab'], a, z, {params: {scale: 1.1, speed: .5}, colors: D.sea, intensity: 1.6, fadeIn: 1.5, fadeOut: 1, ...x})
  const glints = ({cue, P}, on, a, z, x = {}) => cue('glitter', on, a, z, {params: {cell: 16, density: 1.2}, colors: [P.cream, P.gold, P.honey], intensity: .9, fadeIn: 1, fadeOut: 1, ...x})
  // the words in gold leaf (look_type chrome: honey above the waist, ember below, a glint gliding across)
  const words = ({cue, P}, a, z, place = {}, x = {}) => cue('look_type', ['wall1'], a, z, {params: {width: .62, y: .3, x: .5, mode: 0, ...place}, colors: [P.gold, P.honey, P.ember], intensity: .85, fadeIn: .1, fadeOut: 1, ...x})
  // dust in the light (film kit), or slow golden motes
  const dust = ({cue, P, kit}, on, a, z, amount = 1, x = {}) => FILM && kit('film', 'kit_leak')
    ? cue('kit_leak', on, a, z, {params: {mode: 2, x: amount, y: 0, size: 26}, colors: [P.honey, P.cream, P.gold], fadeIn: 2, fadeOut: 1, ...x})
    : cue('fireflies', on, a, z, {params: {count: 26, amount: .35 * amount}, colors: [P.honey, P.cream, P.gold], fadeIn: 2, fadeOut: 1, ...x})
  // a band of sun burning slowly across the room, left to right (film kit), or a warm wash rising
  const band = ({cue, kit}, D, a, z, strength = .8, x = {}) => FILM && kit('film', 'kit_leak')
    ? cue('kit_leak', SWEEP, a, z, {params: {mode: 1, x: strength, y: 0, size: Math.max(2, (z - a) * 1.25)}, colors: D.band, fadeIn: .3, fadeOut: .6, ...x})
    : cue('glow', SWEEP, a, z, {params: {speed: .5, react: .4, spread: .2}, colors: D.band, intensity: .35 * strength, fadeIn: Math.max(.3, (z - a) * .6), fadeOut: .5, ...x})

  return {
    name: 'sunlit',
    palette: {gold: '#ffb341', rose: '#ff8f73', honey: '#ffd98a', amber: '#ff9a2e', ember: '#d9561e', cream: '#fff1d8',
      dusk: '#6b5bd6', moon: '#8fb4ff', teal: '#1f6a80', plum: '#5a1e3a', night: '#1a1848', bark: '#3d1c06', tan: '#8a4a12'},
    roles: ['gold', 'rose', 'honey'],
    text: s => s,
    top4: 'glow',
    solos: ['wall1', 'slab', 'wall3', 'block2', 'block1', 'seats', 'top1', 'wall4', 'top2'],
    stageColors: P => [P.gold, P.rose, P.honey],
    names: {intro: 'first light', verse: 'daylight', build: 'the sun breaks through', drop: 'golden hour', peak: 'golden hour', breakdown: 'shade', outro: 'dusk'},

    // the hero all night: an amber glow with the sun in it
    hero({cue, P}, a, z) { cue('lamp', ['hero'], a, z, {params: {amount: .5}, colors: [P.ember, P.gold, P.gold], intensity: .75, fadeIn: 3, fadeOut: .05}) },
    // the dead air before a drop: only the hero, glinting in the dark
    stop({cue, P}, a, z) { cue('glitter', ['hero'], a, z, {solo: true, params: {cell: 9, density: 1.6}, colors: [P.cream, P.gold, P.honey], fadeIn: .03, fadeOut: .03}) },

    // THE HERO SOLO: the last sunbeam caught in the hero; golden light pours in a notch per beat, sparkles rise
    heroSolo({cue, P, S}, a, z) {
      const solo = (fx, from, to, x) => cue(fx, ['hero'], from, to, {solo: true, ...x})
      solo('lamp', a, z, {params: {amount: .9}, colors: [P.ember, P.amber, P.gold], fadeIn: 2.5, fadeOut: .1})
      solo('fill', a + 3, z, {params: {beats: Math.max(8, Math.round((z - a - 4) / S.period))}, colors: [P.amber, P.gold, P.cream], fadeIn: 1, fadeOut: .1})
      solo('glitter', a + 6, z, {params: {cell: 9, density: 1.3}, colors: [P.cream, P.gold, P.honey], intensity: .9, fadeIn: 3, fadeOut: .1})
    },

    scenes: {
      // first light: the wall1 warms from behind, the first band of sun crosses, dapples, dust, dawn on the water light
      intro(ctx, s) {
        const {beat} = ctx, D = day(ctx.P, 0), t8 = Math.min(beat(s.from, 8), s.from + s.len * .35)
        backlit(ctx, D, s.from + .2, s.to, {fadeIn: Math.max(1, s.len * .6)})
        band(ctx, D, s.from + .2, s.to, .55)
        sea(ctx, D, s.from + .3, s.to, {fadeIn: Math.max(1, s.len * .4)})
        glints(ctx, ['block1'], s.from + .3, s.to, {intensity: .6})
        dapples(ctx, D, s.from + .3, s.to, {fadeIn: Math.max(1, s.len * .5), intensity: .6})
        dust(ctx, DUST, s.from + s.len * .2, s.to, .8)
        words(ctx, t8, s.to)
      },
      // daylight: a band of sun crosses the room every 8 bars, dapples, dust, the water light, glints on the block1
      verse(ctx, s) {
        const {P} = ctx, D = day(P, at(ctx, s.from))
        backlit(ctx, D, s.from, s.to)
        dapples(ctx, D, s.from, s.to)
        sea(ctx, D, s.from, s.to)
        glints(ctx, ['block1'], s.from, s.to)
        dust(ctx, DUST, s.from, s.to, .8)
        blocks(ctx, s).forEach(([a, b], i) => {
          band(ctx, D, a, b, .55)
          if (i % 2 === 1) words(ctx, a, b, {width: .46, y: .14}, {intensity: .7, fadeIn: 1})
        })
      },
      // the sun breaks through: a long light leak burns across the room, raking light quickens, the water light turns gold
      build(ctx, s) {
        const {P} = ctx, D = day(P, at(ctx, s.from)), G = GOLD(P), half = s.from + s.len / 2
        band(ctx, G, s.from, s.to, .8, {fadeOut: .2})
        rake(ctx, D, s.from, half, {params: {relief: 1, speed: .6, height: 200}, fadeIn: .5, fadeOut: .05})
        rake(ctx, G, half, s.to, {params: {relief: 1, speed: 1.2, height: 200}, intensity: .9, fadeIn: .05, fadeOut: .05})
        backlit(ctx, G, s.from, s.to, {fadeIn: s.len * .8, fadeOut: .05})
        sea(ctx, G, s.from, s.to, {fadeIn: .5, fadeOut: .05})
        glints(ctx, ['block1'], s.from, s.to, {params: {cell: 14, density: 1.6}, fadeOut: .05})
        dapples(ctx, D, s.from, s.to, {fadeOut: .05})
        words(ctx, s.from, s.to, {}, {fadeOut: .05})
      },
      // the golden hour: amber raking light, the wall1 backlit, petals down the walls, thick dust, golden water light
      drop(ctx, s) {
        const {cue, P} = ctx, G = GOLD(P)
        rake(ctx, G, s.from, s.to, {params: {relief: 1.1, speed: .3, height: 210}, intensity: .9, fadeIn: .1})
        backlit(ctx, G, s.from, s.to, {intensity: .7, fadeIn: .1})
        sea(ctx, G, s.from, s.to, {params: {scale: 1, speed: .8}, intensity: 1.4, fadeIn: .1})
        glints(ctx, ['block1'], s.from, s.to, {params: {cell: 14, density: 1.8}, intensity: 1.1, fadeIn: .1})
        dust(ctx, DUST, s.from, s.to, 1.4, {fadeIn: .3})
        cue('petals', FALL, s.from, s.to, {params: {speed: .35, density: .5}, colors: [P.rose, P.gold, P.amber], intensity: .7, fadeIn: 1})
        dapples(ctx, G, s.from, s.to, {intensity: .6, fadeIn: .3})
        blocks(ctx, s).forEach(([a, b], i) => {
          const m = (i + s.n - 1) % 3
          if (m === 0) words(ctx, a, b, {width: .78, y: .3}, {fadeIn: .1, fadeOut: .4})
          if (m === 1) {
            cue('petals', ['wall1', ...SEATS], a, b, {params: {speed: .45, density: .8}, colors: [P.rose, P.gold, P.rose], intensity: .9, fadeIn: .5, fadeOut: .5})
            words(ctx, a, b, {width: .44, y: .12}, {intensity: .7, fadeIn: .4, fadeOut: .4})
          }
          if (m === 2) cue('stars', ['wall1'], a, b, {params: {cell: 72, density: 8}, colors: [P.gold, P.honey, P.amber], intensity: .9, fadeIn: .6, fadeOut: .6})
        })
      },
      // the time of day: shade early in the song, sunset and dusk late (a low raking light, fireflies)
      breakdown(ctx, s) {
        const {cue, P} = ctx, D = day(P, Math.max(at(ctx, s.from), .62))
        rake(ctx, D, s.from, s.to, {params: {relief: 1.1, speed: .12, height: 170}, intensity: .8})
        backlit(ctx, D, s.from, s.to, {intensity: .5})
        sea(ctx, D, s.from, s.to, {params: {scale: 1.2, speed: .35}, intensity: 1.1})
        glints(ctx, ['block1'], s.from, s.to, {colors: [P.rose, P.honey, P.gold], intensity: .7})
        dapples(ctx, D, s.from, s.to, {intensity: .5})
        cue('fireflies', ['wall1', 'wall2', 'wall4', 'wall3', 'wall5', 'seat1', 'seat2'], s.from + Math.min(2, s.len * .2), s.to,
          {params: {count: 16, amount: .8}, colors: [P.gold, P.honey, P.amber], fadeIn: 3, fadeOut: 1.5})
        words(ctx, s.from + Math.min(3, s.len * .25), s.to, {width: .42, y: .12}, {intensity: .6, fadeIn: 1.5})
      },
    },

    // every chorus: a soft sunburst, a warm bloom on the walls and the objects
    hit({hit, P}, t) {
      hit(t, ['wall1', 'wall2', 'wall4', 'wall3', 'wall5', 'block3', 'ledge1', 'ledge2', 'block1', 'block2', 'slab'], 'glow', {len: 1.4, colors: [P.amber, P.gold, P.rose], params: {speed: 1, react: .6, spread: .3}, intensity: .75, fadeIn: .02, fadeOut: 1.1})
    },
    // the final peak: the sun breaks through once more, a long light leak across the whole room
    callback(ctx, a, z) { band(ctx, GOLD(ctx.P), ctx.bar(a, 2), Math.min(z, ctx.bar(a, 8)), .85) },
    // after the music: moonlight on the room's folds, then dark
    ending(ctx, a, z) {
      clearSolo(ctx.B.cues, ctx.S.solo)
      compact(ctx.B.cues, [c => c.fx === 'petals' && c.on[0] === 'wall1', c => c.fx === 'stars' && c.on.length === 1, c => c.fx === 'look_type' && c.params.width < .5])
      for (const c of ctx.B.cues) if (c.fx === 'keylight' && c.to > a - .5 && c.from < a - 1.5) { c.to = +(a - .5).toFixed(3); c.fadeOut = Math.min(2, c.fadeOut + 1) }
      ctx.cue('keylight', RAKE, a - .5, Math.min(z, a + 6), {params: {relief: 1.5, speed: .1, height: 140}, colors: [ctx.P.moon, ctx.P.cream, ctx.P.moon], intensity: .6, fadeIn: 1.5, fadeOut: 3})
    },
    fill: P => ({block1: {fx: 'glitter', params: {cell: 16, density: 1.2}, colors: [P.cream, P.gold, P.honey], intensity: .8},
      block2: {fx: 'stars', params: {cell: 110, density: 3.5}, colors: [P.honey, P.gold, P.honey], intensity: .75}}),
  }
}

const HINTS = {reveal: 'first light: the water light on the slab and the wall1 are soft, room for the signature to appear', drop: 'the golden hour: give the signature the wall1 or the slab',
  breakdown: 'shade or sunset: a quiet showcase', build: 'the sun breaks through: a light leak crosses the room'}
const hint = what => HINTS[/reveal/.test(what) ? 'reveal' : /drop: /.test(what) ? 'drop' : /build/.test(what) ? 'build' : 'breakdown']
export default function look(song, drums, opts = {}) {
  const r = runLook(song, drums, opts, spec(new Set(opts.kitFx ?? [])))
  r.about = 'sunlit: a day of window light, sun dapples and dust in the beams'
  r.signatureSlots = r.signatureSlots.map(s => [s[0], s[1], `${s[2]} (sunlit: ${hint(s[2])})`])
  return r
}
