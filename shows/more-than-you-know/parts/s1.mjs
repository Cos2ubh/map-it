// Section s1 of more-than-you-know: 0-71.68 s. See .run/brief_sections.md and merge-parts.mjs.
// Intro scan -> verse 1 (the prism hovers, the words are drawn on the wall3, the room's outline wakes up) ->
// drop 1 in four 4-bar phrases (blinders + moving heads, heads re-hit and widen, a one-bar acceleration, then the
// hero fires: shockwave, laser fan, the Λ hall on the wall3, the fan opens wider for the last phrase) ->
// verse 2 = the stage solos -> build 1 (the hero's laser draws the prism, cold light climbing the towers).
// No new effects and no extra overlapping slots of the heavy ones (prism, hall, blinder: same counts as the draft).
export default function part(base, {from, to, song, drums, owned}) {
  const B = i => +song.beats[i].toFixed(3)
  const ICE = ['#eaf6ff', '#5cc8ff', '#bfe6ff'], LAMP = ['#fff4e0', '#ffab3d', '#ff5a1a']
  const BEAM = ['#5cc8ff', '#2f86ff', '#9fdcff'], LASER = ['#cfeeff', '#6fd0ff', '#eaf6ff']
  const WIRE = ['#3d9dff', '#7fd4ff', '#3d9dff'], COLD_RISE = ['#1f5fff', '#5cc8ff', '#5cc8ff']
  const PRISM = {size: .72, anchor: 'wall1'}, BAND = {y: .148, width: .95, lines: 1}
  const WALLS = ['wall3', 'wall4', 'wall2', 'wall5', 'ledge1', 'ledge2', 'block3', 'block2']
  const DARK = ['wall4', 'wall2', 'ledge1', 'ledge2', 'block3', 'block2']
  const HEADS = ['wall1', 'wall3', 'wall2', 'wall4', 'wall5', 'ledge1', 'ledge2', 'block3', 'block2', 'top3', 'block1']   // the moving heads: not the seats (white haze on fabric blows out)
  const TOWERS = ['wall4', 'wall2', 'wall5', 'ledge1', 'ledge2', 'block2']

  // The prism's yaw is .6 + spin * X(t, beat) with X = .2 t + .16 beats (fx.js mtykPose), so any spin change
  // jumps the angle. The spins below are picked so every hand-off is seamless (the prism is the same under a
  // half turn): SLOW puts it at a 3/4 view (~25 deg) for the stop before drop 1; FAST = SLOW + one full turn's
  // worth at the drop beat; BUILD turns it slowly back from ~60 to 22 deg while the laser draws it (rails and back
  // edges read clearly), landing exactly on the pose the stop and s2's burst (spin .5) have at 71.19.
  const X = i => .2 * song.beats[i] + .16 * i
  const SLOW = +((.5 - .6 + 2 * Math.PI) / X(49)).toFixed(5)                      // ~0.4827
  const FAST = +(SLOW + 2 * Math.PI / X(49)).toFixed(5)                           // ~0.9733
  const BUILD = +(.5 - 8 * Math.PI / X(144)).toFixed(5)                           // ~-0.1742

  const cues = []
  const cue = (fx, on, a, b, extra = {}) => cues.push({fx, on, from: a, to: b, fadeIn: .05, fadeOut: .05, ...extra})
  const prism = (a, b, params, extra = {}) => cue('mtyk_prism', 'all', a, b, {colors: ICE, ...extra, params: {...PRISM, ...params}})
  const blinders = (a, b, mode, extra = {}) => cue('mtyk_blinder', ['wall4', 'wall2'], a, b, {colors: LAMP, ...extra, params: {cols: 0, rows: 6, size: .8, mode}})   // one cue, both towers (cols 0 = auto grid)

  // ---- INTRO 0-8.24: the prism's six corners in the dark, a thin laser out of the hero finds its apex; on the
  // section change (4.0) a laser line scans the room and leaves its wireframe, landing as the verse starts ----
  prism(B(0), B(15), {spin: SLOW, build: 1e4}, {fadeIn: 2.5, fadeOut: .02, intensity: 1.8})
  // the scan's wireframe outlives the intro and dies away through the first vocal phrase (its own decay + a long fade)
  cue('scan', 'all', B(6), B(23), {params: {seconds: 4.3, grid: 6}, colors: ['#eaf6ff', '#2f86ff', '#2f86ff'], intensity: .8, fadeOut: 2.5})

  // ---- VERSE 1 8.24-24.84: the monolith materialises and hovers, ratcheting a notch per beat; the words are
  // drawn along the wall3 with the second vocal phrase; the room's outline wakes for the run-up ----
  prism(B(15), B(48), {spin: SLOW}, {fadeIn: 1.4})
  cue('mtyk_type', ['wall3'], B(31), B(81), {params: {...BAND, draw: 6}, colors: ['#eaf6ff', '#5cc8ff', '#ffffff'], fadeOut: .4})
  cue('outline', WALLS, B(39), B(48), {params: {width: 2, kick: .6}, colors: WIRE, intensity: .45, fadeIn: 2, fadeOut: .02})
  prism(B(48), B(49), {spin: SLOW}, {solo: true, fadeIn: .02, fadeOut: .02})          // the stop before the drop

  // ---- DROP 1 24.84-53.63 ----
  // the prism turns faster from the drop on (same pose at 24.84, see FAST), fades as the drop ends
  prism(B(49), B(108), {spin: FAST}, {fadeOut: .5})
  // phrase 1 (b49-64): shockwave out of the prism, the blinders slam and cool, four moving heads sweep the haze
  cue('shock', 'all', B(49), B(49) + 2.5, {src: 'wall1', params: {speed: 1.5}, colors: ['#5cc8ff', '#5cc8ff', '#5cc8ff'], intensity: .8, fadeOut: .4})
  blinders(B(49), B(57), 0)
  cue('beams', HEADS, B(49), B(65), {params: {fixtures: 4, speed: .8}, colors: BEAM, intensity: .7, fadeIn: .3})
  cue('outline', WALLS, B(49), B(81), {params: {width: 2, kick: 1}, colors: WIRE, intensity: .5, gate: 'beat'})
  // phrase 2 (b65-76): the blinders hit again on the phrase, six heads, a touch faster
  blinders(B(65), B(70), 0, {fadeOut: .3})
  cue('beams', HEADS, B(65), B(77), {params: {fixtures: 6, speed: 1.1}, colors: BEAM, intensity: .6})
  // the last bar before the fan (b77-80): the heads whip as the energy climbs
  cue('beams', HEADS, B(77), B(81), {params: {fixtures: 6, speed: 2.6}, colors: BEAM, intensity: .8, fadeOut: .02})
  // phrases 3-4 (b81-107): the hero fires: a shockwave out of it, the laser fan, the wall3 opens into the hall
  cue('shock', 'all', B(81), B(81) + 2.5, {src: 'hero', params: {speed: 1.6}, colors: ['#2f86ff', '#5cc8ff', '#5cc8ff'], intensity: .5, fadeOut: .4})
  cue('lasers', 'all', B(81), B(97), {src: 'hero', params: {beams: 6, speed: .8}, colors: LASER, intensity: .85, fadeIn: .05, fadeOut: .02})
  cue('mtyk_hall', ['wall3', 'wall5'], B(81), B(107), {params: {speed: .5, size: 2.6, warm: 0, anchor: 'slab'}, colors: ICE, fadeIn: .6, fadeOut: .5})
  // phrase 4: the fan opens to eight beams, faster, and the dark walls flash their outline on the kick
  cue('lasers', 'all', B(97), B(107), {src: 'hero', params: {beams: 8, speed: 1.25}, colors: LASER, intensity: .9, fadeIn: .02, fadeOut: .5})
  cue('outline', DARK, B(97), B(107), {params: {width: 2, kick: 1.4}, colors: WIRE, intensity: .45, gate: 'kick', fadeOut: .5})

  // ---- VERSE 2 53.63-63.88: the stage solos (wall5, wall4; index.js) ----

  // ---- BUILD 1 63.88-71.68: the hero's laser draws the prism edge by edge; cold light climbs the towers (not
  // the wall3 or the block3, so the laser's path from the hero stays clean) and stutters into the drop ----
  prism(B(129), B(144), {spin: BUILD, build: B(144) - B(129) - .2}, {fadeIn: .3})
  cue('riser', TOWERS, B(129), B(144), {params: {seconds: B(144) - B(129)}, colors: COLD_RISE, intensity: .7, fadeOut: .05})
  prism(B(144), B(145), {spin: .5}, {solo: true, fadeIn: .02, fadeOut: .02})          // the stop; s2's burst uses spin .5

  return {cues}
}
