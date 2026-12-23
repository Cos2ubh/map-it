// Section s2 of more-than-you-know: 71.68-153.62 s (drop 2 "the shatter", the peak, the stop, the breakdown and the
// hero solo). See .run/brief_sections.md and merge-parts.mjs. Only the show's own effects and its library ones,
// and never more cues of one effect at once than the rest of the show already plays (hall 2, blinder 2, the rest 1),
// so the shader's slot count, and its compile time, stay where they were.
//
// 71.68  THE SHATTER: the prism breaks into eight shards, hot to ice, each dragging a laser that settles into a fan;
//        bar 2 the wall1 opens into the Λ hall (one arch per beat) and the room's edges tick on the kick.
// 87.29  the vocal phrase: the fan hands over to the hero's lasers, the words are drawn along the wall3; at 91.19
//        cold moving heads join; at 99.0 they cut and ice-blue light climbs the dark wood for two bars, stuttering.
// 102.90 THE PEAK: an amber ring out of the slab's vanishing point as the slab wall opens into a second hall, downbeat arches burn
//        amber, the blinders chase up the towers, the block3's edges keep time.
// 118.03 the stop: only the blinders, slamming and cooling. 118.50 the singalong: the words drawn big on a black wall1,
//        a warm key light sculpting the furniture (never the wall1, so the type reads), blinders breathing with the voice.
// 123.93-133.62 the stage solos (wall3, block3; index.js).
// 133.62 THE HERO SOLO (20 s): a laser line scans it and leaves its outline; 135.59 a laser from its own neck draws a
//        tiny Λ prism inside it, which then turns a notch per beat; the light turns cold -> ice with an amber spark
//        (141.93) -> amber (145.84), every change a hard cut on a downbeat, and a riser fills the glass into the build.
export default function part(base, {from, to, song, drums, owned}) {
  const B = i => +song.beats[i].toFixed(3)
  const ICE = ['#eaf6ff', '#5cc8ff', '#bfe6ff'], PEAK = ['#eaf6ff', '#5cc8ff', '#ffb347']
  const LAMP = ['#fff4e0', '#ffab3d', '#ff5a1a'], AMBER = ['#fff1dc', '#ffab3d', '#ff7a2a']
  const BEAM = ['#5cc8ff', '#bfe6ff', '#2f86ff'], LASER = ['#cfeeff', '#6fd0ff', '#eaf6ff']
  const WIRE = ['#3d9dff', '#7fd4ff', '#3d9dff'], RISE = ['#2f86ff', '#ffb347', '#ffb347']
  const WARMKEY = ['#ffd2a0', '#fff1dc', '#ffb347'], COLDKEY = ['#9fdcff', '#ffffff', '#5cc8ff']
  const PRISM = {size: .72, anchor: 'wall1'}
  const BAND = {y: .148, width: .95, lines: 1}, BIG = {y: .36, width: .8, lines: 2}
  const WALLS = ['wall3', 'wall4', 'wall2', 'wall5', 'ledge1', 'ledge2', 'block3', 'block2']
  const DARKWOOD = ['wall4', 'wall2', 'wall5', 'ledge1', 'ledge2', 'block3', 'block2']

  const HEADS = ['wall1', 'wall3', 'wall2', 'wall4', 'wall5', 'ledge1', 'ledge2', 'block3', 'block2', 'top3', 'block1']   // moving heads, as in s1: never the seats (haze on dark fabric reads as a grey wash)
  const cues = []
  const cue = (fx, on, a, b, extra = {}) => cues.push({fx, on, from: a, to: b, fadeIn: .05, fadeOut: .05, ...extra})
  const blinders = (a, b, mode, extra = {}) => cue('mtyk_blinder', ['wall4', 'wall2'], a, b, {colors: LAMP, ...extra, params: {cols: 0, rows: 6, size: .8, mode}})   // one cue, both towers (cols 0 = auto grid)

  // ---- THE SHATTER 71.68-87.29 ----
  cue('mtyk_burst', 'all', B(145), B(177), {params: {seconds: 2.6, size: PRISM.size, spin: .5, anchor: 'wall1'}, colors: PEAK, fadeOut: 1})
  blinders(B(145), B(153), 0)
  cue('mtyk_hall', ['wall1'], B(149), B(209), {params: {speed: 1, size: .7, warm: 0, anchor: 'wall1'}, colors: ICE, fadeIn: 1.5, fadeOut: .05})
  cue('outline', WALLS, B(149), B(177), {params: {width: 2, kick: 1}, colors: WIRE, intensity: .4, gate: 'kick'})

  // ---- the vocal phrase 87.29-102.90: lasers and words, then the heads, then a two-bar climb ----
  cue('lasers', 'all', B(177), B(240), {src: 'hero', params: {beams: 7, speed: 1.1}, colors: LASER, intensity: .85, fadeIn: .5, fadeOut: .02})
  cue('mtyk_type', ['wall3'], B(177), B(209), {params: {...BAND, draw: 2.5}, colors: ['#eaf6ff', '#5cc8ff', '#ffffff'], fadeOut: .5})
  cue('beams', HEADS, B(185), B(201), {params: {fixtures: 6, speed: 1}, colors: BEAM, intensity: .5, fadeIn: 1, fadeOut: .6})
  cue('riser', DARKWOOD, B(201), B(209), {params: {seconds: B(209) - B(201)}, colors: ['#2f86ff', '#7fd4ff', '#7fd4ff'], intensity: .7, fadeIn: .3, fadeOut: .05})

  // ---- THE PEAK 102.90-118.03 ----
  cue('shock', 'all', B(209), B(209) + 2.5, {src: 'slab', params: {speed: 1.1}, colors: ['#ffb347', '#ffb347', '#ffb347'], intensity: .85, fadeOut: .4})
  cue('mtyk_hall', ['wall1', 'wall3', 'wall5'], B(209), B(240), {params: {speed: 1, size: .7, warm: 1, anchor: 'wall1', anchor2: 'slab', size2: 2.6}, colors: PEAK, fadeIn: .3, fadeOut: .02})   // both halls, one cue
  blinders(B(209), B(240), 2, {intensity: .9, fadeOut: .02})
  cue('outline', ['block3', 'ledge1', 'ledge2', 'block2'], B(209), B(240), {params: {width: 2, kick: 1.2}, colors: WIRE, intensity: .5, gate: 'kick', fadeOut: .02})

  // ---- the stop 118.03 and the singalong 118.50-123.93 ----
  blinders(B(240), B(245), 0, {fadeOut: 1})
  cue('mtyk_type', ['wall1'], B(241), B(252), {params: {...BIG, draw: 3.2}, colors: PEAK, fadeOut: .3})
  blinders(B(245), B(252), 1, {fadeIn: 1, fadeOut: .3})
  cue('keylight', ['wall3', 'wall5', 'block3', 'ledge1', 'ledge2', 'block2', 'top3'], B(241), B(252),
    {params: {relief: 1.3, speed: .6, height: 420}, colors: WARMKEY, intensity: .6, fadeIn: 1.5, fadeOut: .3})

  // ---- THE HERO SOLO 133.62-153.62 (keep its timing) ----
  const S0 = B(272), S1 = +(S0 + 20).toFixed(3)
  const solo = (fx, a, b, extra) => cue(fx, ['hero'], a, b, {solo: true, ...extra})
  const tiny = {size: 1.05, spin: .9, anchor: -1}
  solo('scan', S0, S0 + 4.5, {params: {seconds: 2, grid: 5}, colors: ['#ffffff', '#5cc8ff', '#5cc8ff'], fadeOut: 1})
  solo('outline', S0, B(297), {params: {width: 2.5, kick: 1}, colors: ['#eaf6ff', '#9fdcff', '#eaf6ff'], intensity: .8, fadeIn: .8, fadeOut: .02})
  solo('outline', B(297), S1, {params: {width: 2.5, kick: 1.3}, colors: ['#fff1dc', '#ffab3d', '#fff1dc'], intensity: .85, fadeIn: .02, fadeOut: .2})
  solo('mtyk_prism', B(276), B(289), {params: {...tiny, build: 4}, colors: ICE, fadeOut: .02})
  solo('mtyk_prism', B(289), B(297), {params: {...tiny, build: 0}, colors: PEAK, fadeIn: .02, fadeOut: .02})
  solo('mtyk_prism', B(297), S1, {params: {...tiny, build: 0}, colors: AMBER, fadeIn: .02, fadeOut: .2})
  solo('keylight', B(276), B(289), {params: {relief: 1.5, speed: 1.4, height: 300}, colors: COLDKEY, intensity: .6, fadeIn: 2, fadeOut: .4})
  solo('keylight', B(289), B(297), {params: {relief: 1.5, speed: 1.8, height: 300}, colors: WARMKEY, intensity: .5, fadeIn: .4, fadeOut: .8})
  solo('riser', B(297), S1, {params: {seconds: S1 - B(297)}, colors: RISE, intensity: .72, fadeIn: .5, fadeOut: .05})   // .9 blew half the hero out on the last stutter

  return {cues}
}
