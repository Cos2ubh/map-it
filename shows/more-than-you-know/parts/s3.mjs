// Section s3 of more-than-you-know: 153.62-244.36 s (build 2, the final drop, the outro and the silent tail).
// See .run/brief_sections.md and merge-parts.mjs.
// Build 2 (24 beats): one idea at a time. Bars 1-3 the hero's laser draws the big prism (faster than build 1);
// bars 4-5 it writes the words along the wall3 while the moving heads wake up; bar 6 everything stutters and
// the heads whip; then the stop (the prism alone) and the dive.
// Final drop (16 bars), two halves: ICE first (the dive, the shock, the blinders slam, both halls, the hero's
// laser fan; moving heads join on bar 5), then on bar 9 a second shockwave turns the halls amber, the blinders
// chase up the towers, the fan widens and warms; the last 4 bars add the kick wireframe and the heads; the last
// 2 bars slam the blinders.
// Outro: the prism returns alone and the words are rewritten under the last vocal. The music stops at ~200.5 and
// the video runs silent to 243.4: one last slow laser scan surveys the room and leaves its wireframe, which
// cools away; the big prism fades, the title is written large and slowly on the wall1 under a sparse sky (an
// end card), and the tiny prism from the hero solo is drawn once more inside the hero: the last light of
// the show, fading out with the video.
export default function part(base, {from, to, song}) {
  const B = i => +song.beats[i].toFixed(3)
  const ICE = ['#eaf6ff', '#5cc8ff', '#bfe6ff'], PEAK = ['#eaf6ff', '#5cc8ff', '#ffb347']
  const LAMP = ['#fff4e0', '#ffab3d', '#ff5a1a'], BEAM = ['#9fdcff', '#eaf6ff', '#5cc8ff']
  const LASER = ['#cfeeff', '#6fd0ff', '#eaf6ff'], LASERW = ['#eaf6ff', '#ffb347', '#6fd0ff']
  const WIRE = ['#3d9dff', '#7fd4ff', '#3d9dff'], RISE = ['#123cff', '#2f86ff', '#2f86ff']   // build 2 stays cold: amber is saved for the drop
  const PRISM = {size: .72, anchor: 'wall1'}, BAND = {y: .148, width: .95, lines: 1}
  // the type's glow is continuous now (finalizer fixed the cell boxes in fx.js), so it gets the real ice glow back
  const TYPE = ['#eaf6ff', '#5cc8ff', '#bfe6ff'], TYPEW = ['#eaf6ff', '#5cc8ff', '#ffb347']
  const WALLS = ['wall3', 'wall4', 'wall2', 'wall5', 'ledge1', 'ledge2', 'block3', 'block2']
  const END = Math.min(to, base.duration ?? 243.36)

  const HEADS = ['wall1', 'wall3', 'wall2', 'wall4', 'wall5', 'ledge1', 'ledge2', 'block3', 'block2', 'top3', 'block1']   // moving heads, as in s1: never the seats (haze on dark fabric reads as a grey wash)
  const cues = []
  const cue = (fx, on, a, b, extra = {}) => cues.push({fx, on, from: a, to: b, fadeIn: .05, fadeOut: .05, ...extra})
  const prism = (a, b, params, extra = {}) => cue('mtyk_prism', 'all', a, b, {colors: ICE, ...extra, params: {...PRISM, ...params}})
  const blinders = (a, b, mode, extra = {}) => cue('mtyk_blinder', ['wall4', 'wall2'], a, b, {colors: LAMP, ...extra, params: {cols: 0, rows: 6, size: .8, mode}})   // one cue, both towers (cols 0 = auto grid)
  const hall = (on, a, b, params, extra) => cue('mtyk_hall', on, a, b, {...extra, params})
  const BOTH = {speed: 1, size: .7, anchor: 'wall1', anchor2: 'slab', size2: 2.6}   // the wall1 hall and the slab-wall hall in one cue

  // ---- BUILD 2 153.62-164.86 ----
  const S1 = from, DRAWN = B(325), WORDS = B(329), STUT = B(333), STOP = B(336), DROP = B(337)
  prism(S1, STOP, {spin: .9, build: +(DRAWN - S1 - .1).toFixed(2)}, {colors: PEAK, fadeIn: .2})
  // the climb stays on the dark towers, as in build 1: a flat blue wall3 buried the words and the laser's path
  cue('riser', ['wall4', 'wall2', 'wall5', 'ledge1', 'ledge2', 'block2'], S1, STOP, {params: {seconds: +(STOP - S1).toFixed(2)}, colors: RISE, intensity: .6, fadeIn: .5})
  cue('mtyk_type', ['wall3'], DRAWN, STOP, {params: {...BAND, draw: +(WORDS - DRAWN).toFixed(2)}, colors: TYPEW, fadeIn: .05})
  cue('beams', HEADS, DRAWN, STUT, {params: {fixtures: 4, speed: 1.3}, colors: BEAM, intensity: .45, fadeIn: 1.2})
  cue('beams', HEADS, STUT, STOP, {params: {fixtures: 6, speed: 3.2}, colors: BEAM, intensity: .7, fadeIn: .05})
  prism(STOP, DROP, {spin: .9}, {solo: true, fadeIn: .02, fadeOut: .02})          // the stop: the prism alone

  // ---- FINAL DROP 165.34-196.56: first half ICE ----
  const HALF = B(369), LAST4 = B(385), LAST2 = B(393), OUT = B(401)
  prism(DROP, +(DROP + 1.6).toFixed(3), {spin: .9, build: -1.6}, {colors: PEAK, fadeOut: .02})   // the dive
  cue('shock', 'all', DROP, +(DROP + 2.5).toFixed(3), {src: 'hero', params: {speed: 1.4}, colors: ['#ffb347', '#eaf6ff', '#eaf6ff'], fadeOut: .4})
  blinders(DROP, B(345), 0)
  hall(['wall1', 'wall3', 'wall5'], +(DROP + .6).toFixed(3), HALF, {...BOTH, warm: 0}, {colors: ICE, fadeIn: .8, fadeOut: .02})   // both halls, one cue
  cue('lasers', 'all', B(341), HALF, {src: 'hero', params: {beams: 6, speed: 1}, colors: LASER, intensity: .8, fadeIn: .5, fadeOut: .02})
  cue('beams', HEADS, B(353), HALF, {params: {fixtures: 4, speed: 1}, colors: BEAM, intensity: .55, fadeIn: 1, fadeOut: .3})
  // ---- second half: amber ----
  cue('shock', 'all', HALF, +(HALF + 2.2).toFixed(3), {src: 'wall1', params: {speed: 1.2}, colors: ['#ffb347', '#ffd2a0', '#ffd2a0'], intensity: .8, fadeOut: .4})
  hall(['wall1', 'wall3', 'wall5'], HALF, OUT, {...BOTH, warm: 1}, {colors: PEAK, fadeIn: .02, fadeOut: 2})
  cue('lasers', 'all', HALF, OUT, {src: 'hero', params: {beams: 8, speed: 1.4}, colors: LASERW, intensity: .85, fadeIn: .02, fadeOut: 1.5})
  blinders(HALF, LAST2, 2, {intensity: .9, fadeIn: .3, fadeOut: .05})              // rows chase up on the half beat
  blinders(LAST2, OUT, 0, {fadeOut: 1.2})                                           // the last two bars: slam on the big kicks
  cue('outline', WALLS, LAST4, OUT, {params: {width: 2, kick: 1.4}, colors: WIRE, intensity: .5, gate: 'kick', fadeOut: 1})
  cue('beams', HEADS, LAST4, OUT, {params: {fixtures: 6, speed: 1.4}, colors: BEAM, intensity: .65, fadeIn: .5, fadeOut: 1.5})

  // ---- OUTRO 196.56: the prism returns alone, the words are rewritten under the last vocal ----
  prism(OUT, 214, {spin: .35}, {fadeIn: 1.5, fadeOut: 6})
  cue('mtyk_type', ['wall3'], OUT, 211, {params: {...BAND, draw: 3}, colors: TYPE, fadeIn: .2, fadeOut: 5})
  // ---- the silent tail (~200.5 to the end of the video): a designed fade ----
  // (no outline/keylight/spotlight here: they pulse on mBeat, and the beat grid keeps ticking through the silence)
  cue('scan', 'all', 202.5, 222, {params: {seconds: 9, grid: 6}, colors: ['#eaf6ff', '#2f86ff', '#2f86ff'], intensity: .55, fadeIn: .5, fadeOut: 4})
  cue('stars', ['wall1'], 210, 238, {params: {cell: 22, density: .5}, colors: ['#eaf6ff', '#5cc8ff', '#5cc8ff'], intensity: .8, fadeIn: 5, fadeOut: 6})
  // the end card: the title written large and slowly on the wall1, under the sky (no beat pulse in the silence)
  cue('mtyk_type', ['wall1'], 214.5, 235, {params: {y: .36, width: .8, lines: 2, draw: 8}, colors: TYPE, intensity: .85, fadeIn: .2, fadeOut: 5})
  // the last light: the tiny prism from the hero solo, drawn once more inside the hero, fading with the video
  prism(224, END, {size: 1.05, spin: .25, build: 6, anchor: -1}, {on: ['hero'], colors: ICE, fadeIn: .3, fadeOut: 7})
  return {cues}
}
