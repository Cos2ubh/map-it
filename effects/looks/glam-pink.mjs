// glam-pink: Pink Lips' world. Glossy hot pink, rose and blush on black: the glam girl lives on the slab (slab-girl kit),
// lipstick kisses stamp and rain over the room (kisses kit), the words in pink chrome, holographic gloss on the wood,
// pink moving heads, gold glitter. For glam pop and dance-pop. Read effects/looks/README.md for the contract.
// Kits are used when they exist (opts.kitFx), with library fallbacks: slab-girl -> a pink tunnel on the slab, kisses ->
// floating glossy lips, lipstick -> pink chrome type (the lipstick kit always writes "Pink Lips", so it's only used when
// the show's words are "Pink Lips").
//   intro      the slab switches on like an old set and she poses under a spotlight; the words buzz on in pink chrome
//              (or are written in lipstick); blush neon traces the room; glitter on the block1 and the block2
//   verse      she sways on the slab; kisses stamp on the wall1 on the snare under the words; holographic gloss on the
//              wood; hot neon edges on the beat; gold glitter on the objects
//   build      pink beams speed up, glitter thickens, she blows a kiss and it flies from the slab across the room to land
//              on the wall1 on the drop
//   drop       kisses rain over the whole room, she dances (groove, diva, vogue by phrase), pink beams, hot neon on the
//              kick; the wall1 changes every 8 bars, 16 in long drops (the words punching / a wall of kiss stamps / satin key light)
//   breakdown  her silhouette in a bright spotlight, satin light on the wall1's folds, two slow pink beams
//   hero     a glossy light hero all night; THE SOLO: gloss, glitter rising inside, a pink glow filling it, its
//              hot neon outline on the last bar
//   callback   at the final peak she blows the kiss again and it lands on the wall1
import {runLook, phrases, compact, clearSolo, serial} from './common.mjs'   // the shared compact / clearSolo / serial

const EDGES = ['wall2', 'wall4', 'wall3', 'wall5', 'ledge1', 'ledge2', 'block3', 'block1', 'block2', 'top2', 'top1']
const WOOD = ['block3', 'ledge1', 'ledge2', 'wall5', 'top3']
const SIDE = ['wall2', 'wall4', 'wall3']
const SEATS = ['seat1', 'seat2', 'seat3']
const OBJ = ['block1', 'block2']

// the wall1's rotation in a long section: every 16 bars instead of 8
const blocks = (ctx, s) => s.len > 40 ? phrases(ctx.S, s.from, s.to, 16) : s.ph



function spec(has, text) {
  const KISS = has.has('kit_kiss'), GIRL = has.has('kit_slab_girl'), LIP = has.has('kit_lipstick') && /^\s*pink\s*lips\s*$/i.test(text ?? '')
  // the words: pink chrome type (mode 0), punching neon (2), hollow neon (3)
  const words = ({cue, P}, a, z, place = {}, x = {}) => cue('look_type', ['wall1'], a, z, {params: {width: .7, y: .38, x: .5, mode: 0, ...place}, colors: [P.hot, P.blush, P.berry], fadeIn: .05, fadeOut: .4, ...x})
  // the slab: the girl (slab-girl kit), or a pink tunnel
  const slab = ({cue, P, kit}, a, z, girl, tunnel = {}, x = {}) => GIRL && kit('slab-girl', 'kit_slab_girl')
    ? cue('kit_slab_girl', ['slab'], a, z, {params: {mode: 0, move: 0, at: 0, screen: 1, ...girl}, colors: [P.hot, P.berry, P.blush], fadeIn: .3, fadeOut: .3, ...x})
    : cue('tunnel', ['slab'], a, z, {params: {speed: .5, sides: 10, ...tunnel}, colors: [P.hot, P.berry, P.rose], intensity: .75, fadeIn: .5, fadeOut: .3, ...x})
  // kisses: stamped on the beat on a surface (kisses kit), or floating glossy lips
  const stamps = ({cue, P, kit}, on, a, z, k = {}, x = {}) => KISS && kit('kisses', 'kit_kiss')
    ? cue('kit_kiss', on, a, z, {params: {mode: 1, a: .45, b: 100, c: 1, ...k}, colors: [P.hot, P.berry, P.gloss], fadeIn: .2, fadeOut: .6, ...x})
    : cue('lips', on, a, z, {params: {cell: 170, speed: .5}, colors: [P.hot, P.rose, P.gloss], intensity: .8, fadeIn: .5, fadeOut: .6, ...x})
  const rain = ({cue, P, kit}, a, z, x = {}) => KISS && kit('kisses', 'kit_kiss')
    ? cue('kit_kiss', 'all', a, z, {params: {mode: 0, a: .45, b: 70, c: 1}, colors: [P.hot, P.berry, P.gloss], fadeIn: .1, fadeOut: .8, ...x})
    : cue('lips', SIDE, a, z, {params: {cell: 140, speed: 1}, colors: [P.hot, P.rose, P.gloss], intensity: .8, fadeIn: .3, fadeOut: .6, ...x})
  const edges = ({cue, P}, a, z, x = {}) => cue('neon', EDGES, a, z, {params: {radius: 1.6, buzz: .5, drift: 0}, colors: [P.hot, P.rose, P.hot], intensity: .6, gate: 'beat', ...x})
  const gloss = ({cue, P}, on, a, z, x = {}) => cue('sheen', on, a, z, {params: {scale: 1.3, tint: .9, speed: .8}, colors: [P.berry, P.hot, P.plum], intensity: .35, fadeIn: 1, ...x})
  const sparkle = ({cue, P}, on, a, z, x = {}) => cue('glitter', on, a, z, {params: {cell: 20, density: 1.2}, colors: [P.gold, P.blush, P.gold], intensity: .85, fadeIn: .8, ...x})
  const heads = ({cue, P}, a, z, n, speed, x = {}) => cue('beams', [...SIDE, 'wall1', ...WOOD, ...SEATS], a, z, {params: {fixtures: n, speed}, colors: [P.hot, P.plum, P.rose], intensity: .5, fadeIn: .8, fadeOut: .6, ...x})
  // she blows a kiss on the slab and it flies across the room to land on the wall1 at `land`
  const blow = (ctx, land, flight = 1.6) => {
    const {cue, P, kit} = ctx, leave = land - flight
    if (GIRL && kit('slab-girl', 'kit_slab_girl')) cue('kit_slab_girl', ['slab'], leave - 2.4, land + .4, {params: {mode: 1, move: 0, at: 2.4, screen: 1}, colors: [P.hot, P.berry, P.blush], fadeIn: .2, fadeOut: .3})
    if (KISS && kit('kisses', 'kit_kiss')) cue('kit_kiss', 'all', leave, land + 4, {src: 'slab', params: {mode: 2, target: 'wall1', a: 1570, b: 400, c: flight}, colors: [P.hot, P.berry, P.gloss], fadeIn: .05, fadeOut: 1.5})
    return GIRL || KISS
  }

  return {
    name: 'glam-pink',
    palette: {hot: '#ff1f8e', rose: '#ff6fae', blush: '#ffc2dc', berry: '#b0126b', plum: '#5e1470', gold: '#ffcf6b', gloss: '#ffe3ef'},
    roles: ['hot', 'rose', 'blush'],
    text: s => s,
    top4: 'glitter',
    solos: ['slab', 'wall1', 'block1', 'block2', 'wall3', 'seats', 'top1', 'top2', 'wall5'],
    stageColors: P => [P.hot, P.rose, P.blush],
    names: {intro: 'spotlight', verse: 'sway', build: 'blow a kiss', drop: 'kisses', peak: 'kisses', breakdown: 'satin', outro: 'goodnight kiss'},

    // a pink light hero glowing all night
    hero({cue, P}, a, z) { cue('lamp', ['hero'], a, z, {params: {amount: .6}, colors: [P.berry, P.hot, P.rose], intensity: .8, fadeIn: 2, fadeOut: .05}) },

    // THE HERO SOLO: the light hero alone: a pink glow, glitter rising inside, a moving key light glinting on its glass,
    // its hot neon outline on the last bar
    heroSolo({cue, P, beat}, a, z) {
      const solo = (fx, from, to, x) => cue(fx, ['hero'], from, to, {solo: true, ...x})
      solo('lamp', a, z, {params: {amount: 1}, colors: [P.berry, P.hot, P.rose], fadeIn: 1.5, fadeOut: .1})
      solo('glitter', a + 3, z, {params: {cell: 9, density: 1.5}, colors: [P.gold, P.blush, P.gloss], fadeIn: 2, fadeOut: .1})
      solo('keylight', a + 7, z, {params: {relief: .6, speed: 1.6, height: 160}, colors: [P.hot, P.gloss, P.rose], intensity: 1, fadeIn: 6, fadeOut: .1})
      solo('neon', Math.max(a + 12, beat(z, -4)), z, {params: {radius: 1.6, buzz: 1.5, drift: 0}, colors: [P.hot, P.rose, P.hot], fadeIn: .05, fadeOut: .05})
    },

    scenes: {
      // the reveal: the slab switches on, she poses in a spotlight; the words; blush neon traces the room
      intro(ctx, s) {
        const {cue, P, beat, kit} = ctx, t8 = Math.min(beat(s.from, 8), s.from + s.len * .35)
        slab(ctx, s.from + .3, s.to, {mode: 2, move: 0, screen: 2}, {speed: .25}, {fadeIn: .05})
        if (LIP && kit('lipstick', 'kit_lipstick')) cue('kit_lipstick', ['wall1'], t8, s.to, {params: {size: .55, x: .5, y: .42, write: Math.min(6, Math.max(2, (s.to - t8) * .6))}, colors: [P.hot, P.blush, P.plum], fadeIn: .05, fadeOut: .4})
        else words(ctx, t8, s.to)
        edges(ctx, s.from + .3, s.to, {params: {radius: 1.4, buzz: 2, drift: 0}, colors: [P.rose, P.berry, P.rose], intensity: .5, gate: undefined, fadeIn: Math.max(.5, s.len * .3)})
        sparkle(ctx, OBJ, s.from + .3, s.to, {intensity: .7})
        heads(ctx, s.from + s.len * .4, s.to, 3, .3, {intensity: .35})
      },
      // she sways; kisses stamp on the wall1 under the words; gloss on the wood; neon on the beat; glitter
      verse(ctx, s) {
        slab(ctx, s.from, s.to, {mode: 0, move: s.n > 1 ? 1 : 0, screen: 1}, {speed: .45})
        words(ctx, s.from, s.to, {width: .5, y: .14})
        stamps(ctx, ['wall1'], s.from, s.to, {a: .35, b: 90, c: 1})
        gloss(ctx, WOOD, s.from, s.to)
        edges(ctx, s.from, s.to)
        sparkle(ctx, OBJ, s.from, s.to)
        s.ph.forEach(([a, b], i) => { if (i % 2 === 1) heads(ctx, a, b, 3, .35, {intensity: .35}) })
      },
      // pink beams speed up, glitter thickens; she blows a kiss and it lands on the wall1 on the drop
      build(ctx, s) {
        const {cue, P} = ctx, half = s.from + s.len / 2, land = s.to, kissing = s.len >= 5 && (GIRL || KISS)
        heads(ctx, s.from, half, 4, .8, {fadeIn: .3, fadeOut: .05})
        heads(ctx, half, s.to, 5, 1.8, {intensity: .6, fadeIn: .05, fadeOut: .05})
        slab(ctx, s.from, kissing && GIRL ? land - 4 : s.to, {mode: 0, move: 2, screen: 1}, {speed: 1.6}, {fadeOut: kissing ? .2 : .05})
        words(ctx, s.from, s.to, {width: .72, y: .38, mode: 2}, {colors: [P.hot, P.rose, P.hot], fadeOut: .05})
        sparkle(ctx, [...OBJ, ...WOOD], s.from, s.to, {params: {cell: 18, density: 1.8}, fadeOut: .05})
        edges(ctx, s.from, s.to, {intensity: .75, gate: 'kick', fadeOut: .05})
        if (kissing) blow(ctx, land)
      },
      // kisses rain, she dances, pink beams, neon on the kick; the wall1 changes every 8 bars
      drop(ctx, s) {
        const {cue, P} = ctx, MOVES = [1, 2, 3]
        // she dances a new move each section (each 16 bars in a long one)
        ;(s.len > 40 ? blocks(ctx, s) : [[s.from, s.to]]).forEach(([a, b], i) => slab(ctx, a, b, {mode: 0, move: MOVES[(i + s.n + s.i) % 3], screen: 1}, {speed: 1.2 + .2 * (i % 2)}, {fadeIn: .05, fadeOut: .05}))
        rain(ctx, s.from, s.to)
        heads(ctx, s.from, s.to, 4, .6 + .1 * s.n, {intensity: .55, fadeIn: .05})
        edges(ctx, s.from, s.to, {params: {radius: 2, buzz: .4, drift: 0}, intensity: .75, gate: 'kick', fadeIn: .05})
        sparkle(ctx, [...OBJ, ...WOOD], s.from, s.to, {intensity: 1, fadeIn: .05})
        gloss(ctx, ['block2', 'block1'], s.from, s.to, {intensity: .4, fadeIn: .05})
        blocks(ctx, s).forEach(([a, b], i) => {
          const m = i === 0 ? 0 : (i + s.n) % 3
          if (m === 0) words(ctx, a, b, {width: .84, y: .4, mode: 2}, {colors: [P.hot, P.rose, P.hot], fadeIn: .02, fadeOut: .1})
          if (m === 1) {
            stamps(ctx, ['wall1', ...SEATS], a, b, {a: .7, b: 150, c: 0}, {fadeIn: .05})
            words(ctx, a, b, {width: .46, y: .12, mode: 1}, {colors: [P.hot, P.rose, P.hot], fadeIn: .05, fadeOut: .1})
          }
          if (m === 2) {
            cue('keylight', ['wall1', ...SEATS], a, b, {params: {relief: 1.2, speed: .9, height: 260}, colors: [P.hot, P.gloss, P.rose], intensity: .8, fadeIn: .1, fadeOut: .1})
            words(ctx, a, b, {width: .8, y: .4, mode: 3}, {colors: [P.blush, P.hot, P.blush], fadeIn: .05, fadeOut: .1})
          }
        })
      },
      // her silhouette in a spotlight, satin light on the wall1, two slow pink beams
      breakdown(ctx, s) {
        const {cue, P} = ctx
        slab(ctx, s.from, s.to, {mode: 3, move: s.n % 2 ? 3 : 1, screen: 1}, {speed: .2}, {fadeIn: .8})
        cue('keylight', ['wall1', ...SEATS], s.from, s.to, {params: {relief: 1.1, speed: .4, height: 300}, colors: [P.rose, P.gloss, P.hot], intensity: .8, fadeIn: 1.5})
        words(ctx, s.from + Math.min(3, s.len * .25), s.to, {width: .46, y: .12}, {intensity: .85, fadeIn: .05})
        heads(ctx, s.from + Math.min(2, s.len * .2), s.to, 2, .15, {colors: [P.rose, P.plum, P.blush], intensity: .3, fadeIn: 2})
        gloss(ctx, ['block1'], s.from, s.to, {intensity: .3})
        sparkle(ctx, ['block2'], s.from, s.to, {intensity: .7})
        edges(ctx, s.from, s.to, {colors: [P.rose, P.plum, P.rose], intensity: .4, gate: undefined})
      },
    },

    // every drop: a burst of kisses out of the hero (unless a kiss just flew in), the room hit pink
    hit(ctx, t, d) {
      const {cue, hit, P, S, kit} = ctx, prev = S.sections[S.sections.indexOf(d) - 1]
      hit(t, [...EDGES, 'wall1'], 'pulse', {colors: [P.hot, P.rose, P.hot], params: {amount: 1.3}})
      const flew = prev?.kind === 'build' && prev.len >= 5 && (GIRL || KISS)
      if (flew || d === S.lastDrop) return
      if (KISS && kit('kisses', 'kit_kiss')) cue('kit_kiss', 'all', t, t + 6, {src: 'hero', params: {mode: 3, a: 7, b: 100, c: 420}, colors: [P.hot, P.berry, P.gloss], fadeIn: .02, fadeOut: 2})
      else cue('shatter', ['wall1'], t, t + 2.6, {params: {seconds: 2.4, shard: 60}, colors: [P.hot, P.blush, P.hot], fadeIn: .02, fadeOut: .3})
    },
    // the final peak: she blows the kiss again and it lands on the wall1 (or the wall1 shatters into pink shards)
    callback(ctx, a, z) {
      const {cue, P, bar} = ctx, land = Math.min(z - 1, Math.max(bar(a, 4), a + 5.8))
      if (!blow(ctx, land)) cue('shatter', ['wall1'], a, a + 2.6, {params: {seconds: 2.4, shard: 60}, colors: [P.hot, P.blush, P.hot], fadeIn: .02, fadeOut: .3})
    },
    // after the music: the words linger in pink chrome, then fade. (Last step: the kisses play one cue at a time, so the
    // heavy kiss shader compiles once: flights and bursts first, then the stamps, the rain fills around them.)
    ending(ctx, a, z) {
      words(ctx, a - .5, Math.min(z, a + 5), {width: .6, y: .38}, {fadeIn: .5, fadeOut: 3})
      clearSolo(ctx.B.cues, ctx.S.solo)
      compact(ctx.B.cues, [c => c.fx === 'beams' && c.intensity < .4, c => c.fx === 'pulse', c => c.fx === 'keylight' && c.from > ctx.S.D / 2])
      serial(ctx.B.cues, 'kit_kiss', c => [1, 2, 3, 3][c.params?.mode ?? 0] ?? 1)
      serial(ctx.B.cues, 'kit_slab_girl', c => c.params?.mode === 1 ? 2 : 1)   // her kiss before her dance
      serial(ctx.B.cues, 'look_type', c => c.from)          // the later words take over
    },
    fill: P => ({block1: {fx: 'glitter', params: {cell: 20, density: 1.2}, colors: [P.gold, P.blush, P.gold], intensity: .8},
      block2: {fx: 'glitter', params: {cell: 20, density: 1.2}, colors: [P.gold, P.blush, P.gold], intensity: .8}}),
  }
}

const HINTS = {reveal: 'she poses on the slab, the words buzz on: the wall1 is the free canvas', drop: 'kisses rain: give the signature the wall1',
  breakdown: 'her silhouette and satin light: a quiet showcase', build: 'she blows a kiss into the drop: build the signature around it'}
const hint = what => HINTS[/reveal/.test(what) ? 'reveal' : /drop: /.test(what) ? 'drop' : /build/.test(what) ? 'build' : 'breakdown']
export default function look(song, drums, opts = {}) {
  const text = opts.text ?? opts.title
  const r = runLook(song, drums, opts, spec(new Set(opts.kitFx ?? []), text))
  r.about = 'glam pink: the girl on the slab, kisses, pink chrome'
  r.signatureSlots = r.signatureSlots.map(s => [s[0], s[1], `${s[2]} (glam-pink: ${hint(s[2])})`])
  return r
}
