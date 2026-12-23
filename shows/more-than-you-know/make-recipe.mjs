// "More Than You Know" (Axwell Λ Ingrosso): stadium architecture of light, compressed into a room.
// Clean white and ice blue, one warm accent (amber) at the peaks. The signature: a floating wireframe Λ prism on
// the wall1. It hovers through the intro and the first drop, is drawn again edge by edge by a laser out of the
// hero in the build, shatters into shards on the second drop and the shards become the laser show, while the
// wall1 turns into a hall of Λ arches you fly through. The hero solo builds a tiny prism inside the hero;
// the last build draws the big one again and on the final drop it flies straight at you and you're inside the hall.
// Timed on the analysis (.run/inbox/3EoSIbu7-nk: 243.4 s video, music to 200.4 s, 122.45 BPM). Cues sit on beat
// indices from song.json (bars start on beats 1, 5, 9...; drops on beats 49, 145, 337).
// Writes shows/more-than-you-know/recipe.json. Run from the repo root: node shows/more-than-you-know/make-recipe.mjs
import {readFileSync, writeFileSync} from 'node:fs'
const song = JSON.parse(readFileSync('shows/more-than-you-know/song.json', 'utf8'))
const B = i => +song.beats[i].toFixed(3)
const D = 243.36

// palette: line colours [core, glow, accent]
const ICE = ['#eaf6ff', '#5cc8ff', '#bfe6ff']           // cold: the accent is ice too
const PEAK = ['#eaf6ff', '#5cc8ff', '#ffb347']          // the peaks: amber accent
const LAMP = ['#fff4e0', '#ffab3d', '#ff5a1a']          // tungsten: white-hot, amber, ember
const BEAM = ['#9fdcff', '#eaf6ff', '#5cc8ff'], LASER = ['#cfeeff', '#6fd0ff', '#eaf6ff']
const WIRE = ['#3d9dff', '#7fd4ff', '#3d9dff'], RISE = ['#2f86ff', '#ffb347', '#ffb347']
const WARMKEY = ['#ffd2a0', '#fff1dc', '#ffb347'], COLDKEY = ['#9fdcff', '#ffffff', '#5cc8ff']

const PRISM = {size: .72, anchor: 'wall1'}            // the wall1 prism (index.js resolves the anchor)
const BAND = {y: .148, width: .95, lines: 1}            // the type along the wall3 above the slab
const BIG = {y: .36, width: .8, lines: 2}               // the type big on the wall1, two lines
const TOWERS = [['wall4', {cols: 1, rows: 6, size: .8}], ['wall2', {cols: 2, rows: 6, size: .8}]]
const WALLS = ['wall3', 'wall4', 'wall2', 'wall5', 'ledge1', 'ledge2', 'block3', 'block2']

const cues = []
const cue = (fx, on, from, to, extra = {}) => cues.push({fx, on, from, to, fadeIn: .05, fadeOut: .05, ...extra})
const prism = (from, to, params, extra = {}) => cue('mtyk_prism', 'all', from, to, {colors: ICE, ...extra, params: {...PRISM, ...params}})
const blinders = (from, to, mode, extra = {}) => TOWERS.forEach(([s, g]) => cue('mtyk_blinder', [s], from, to, {colors: LAMP, ...extra, params: {...g, mode}}))
const gap = (from, to, params) => prism(from, to, params, {solo: true, fadeIn: .02, fadeOut: .02})   // a stop: the prism alone

// ---- INTRO 0-8.24: six points of light in the dark (the prism's corners), then a laser scans the room ----
prism(B(0), B(15), {spin: .35, build: 1e4}, {fadeIn: 2.5, fadeOut: .02})
cue('scan', 'all', B(6), B(15), {params: {seconds: 4.3, grid: 6}, colors: ['#eaf6ff', '#2f86ff', '#2f86ff'], intensity: .8, fadeOut: 1})

// ---- VERSE 1 8.24-24.84: the monolith materialises and hovers, turning a notch on every beat; the words are
// written along the wall3 as the vocal comes in; the architecture glows thin and cold ----
prism(B(15), B(48), {spin: .35}, {fadeIn: 1.4})
cue('mtyk_type', ['wall3'], B(31), B(81), {params: {...BAND, draw: 6}, colors: ['#eaf6ff', '#5cc8ff', '#ffffff'], fadeOut: 1})
cue('outline', WALLS, B(39), B(48), {params: {width: 2, kick: .6}, colors: WIRE, intensity: .45, fadeIn: 2, fadeOut: .02})
gap(B(48), B(49), {spin: .35})                                                  // the stop before the drop

// ---- DROP 1 24.84-53.63: a shockwave out of the prism, blinders slam and cool, moving heads sweep the room;
// the prism turns faster; from 40.46 the hero fires a laser fan and the slab wall opens into a hall ----
cue('shock', 'all', B(49), B(49) + 2.5, {src: 'wall1', params: {speed: 1.2}, colors: ['#eaf6ff', '#5cc8ff', '#5cc8ff'], fadeOut: .4})
blinders(B(49), B(57), 0)
prism(B(49), B(108), {spin: .9}, {fadeOut: .5})
cue('beams', 'all', B(49), B(81), {params: {fixtures: 4, speed: .8}, colors: BEAM, intensity: .75, fadeIn: .3})
cue('outline', WALLS, B(49), B(81), {params: {width: 2, kick: 1}, colors: WIRE, intensity: .5, gate: 'beat'})
cue('lasers', 'all', B(81), B(107), {src: 'hero', params: {beams: 6, speed: .8}, colors: LASER, intensity: .85, fadeIn: .3, fadeOut: .5})
cue('mtyk_hall', ['wall3', 'wall5'], B(81), B(107), {params: {speed: .5, size: 2.6, warm: 0, anchor: 'slab'}, colors: ICE, fadeIn: 1, fadeOut: .5})

// ---- VERSE 2 53.63-63.88: the stage solos (wall5, wall4; index.js) ----

// ---- BUILD 1 63.88-71.68: the hero's laser draws the prism edge by edge; light climbs the walls ----
prism(B(129), B(144), {spin: .5, build: B(144) - B(129) - .2}, {fadeIn: .3})
cue('riser', WALLS, B(129), B(144), {params: {seconds: B(144) - B(129)}, colors: RISE, intensity: .65, fadeOut: .05})
gap(B(144), B(145), {spin: .5})

// ---- DROP 2 71.68-118.03: THE SHATTER. The prism breaks into eight shards (some fly at you), hot then cooling
// to ice, each trailing a laser; the beams settle into a fan across the room, scissoring on the beat. The wall1
// becomes a hall of Λ arches you fly through, one arch per beat. Then moving heads and the hero's fan; at the
// peak the slab wall opens too, the downbeat arches burn amber and the blinders chase up the towers ----
cue('mtyk_burst', 'all', B(145), B(177), {params: {seconds: 2.6, size: PRISM.size, spin: .5, anchor: 'wall1'}, colors: PEAK, fadeOut: 1})
blinders(B(145), B(153), 0)
cue('mtyk_hall', ['wall1'], B(149), B(209), {params: {speed: 1, size: .7, warm: 0, anchor: 'wall1'}, colors: ICE, fadeIn: 1.5, fadeOut: .05})
cue('outline', WALLS, B(149), B(177), {params: {width: 2, kick: 1}, colors: WIRE, intensity: .4, gate: 'kick'})
cue('beams', 'all', B(177), B(209), {params: {fixtures: 6, speed: 1}, colors: BEAM, intensity: .75, fadeIn: .5})
cue('lasers', 'all', B(177), B(240), {src: 'hero', params: {beams: 7, speed: 1.1}, colors: LASER, intensity: .85, fadeIn: .5, fadeOut: .02})
cue('mtyk_type', ['wall3'], B(177), B(209), {params: {...BAND, draw: 2.5}, colors: ['#eaf6ff', '#5cc8ff', '#ffffff'], fadeOut: .5})
cue('mtyk_hall', ['wall3', 'wall5'], B(209), B(240), {params: {speed: 1, size: 2.6, warm: 1, anchor: 'slab'}, colors: PEAK, fadeIn: .3, fadeOut: .02})
cue('mtyk_hall', ['wall1'], B(209), B(240), {params: {speed: 1, size: .7, warm: 1, anchor: 'wall1'}, colors: PEAK, fadeIn: .3, fadeOut: .02})
blinders(B(209), B(240), 2, {intensity: .9, fadeOut: .02})

// ---- the stop 118.03: everything cuts but the blinders, which slam and cool into the breakdown ----
blinders(B(240), B(245), 0, {fadeOut: 1})

// ---- BREAKDOWN 118.50-133.63: the singalong. The words are drawn big on the wall1 with an amber spark,
// the blinders glow warm with the vocal, a warm key light sculpts the room; then the stage solos (wall3,
// block3; index.js) ----
cue('mtyk_type', ['wall1'], B(241), B(252), {params: {...BIG, draw: 4}, colors: PEAK, fadeOut: .3})
blinders(B(245), B(252), 1, {fadeIn: 1, fadeOut: .3})
cue('keylight', ['furniture', 'walls', 'seats'], B(241), B(252), {params: {relief: 1.2, speed: .6, height: 420}, colors: WARMKEY, intensity: .7, fadeIn: 1.5, fadeOut: .3})

// ---- THE HERO SOLO 133.63-153.64 (20 s, everything else black): a laser line scans the hero and leaves its
// outline, a tiny Λ prism is drawn inside it by a laser out of its own neck and turns with the beat, a cold key
// light circles the glass, and the hero fills with light, cold to amber, stuttering into the build ----
const S0 = B(272), S1 = +(S0 + 20).toFixed(3)
const solo = (fx, from, to, extra) => cue(fx, ['hero'], from, to, {solo: true, ...extra})
solo('scan', S0, S0 + 4, {params: {seconds: 2.5, grid: 5}, colors: ['#ffffff', '#5cc8ff', '#5cc8ff'], fadeOut: 1})
solo('outline', S0 + .5, S1, {params: {width: 2.5, kick: 1}, colors: ['#eaf6ff', '#9fdcff', '#eaf6ff'], intensity: .8, fadeIn: 1.5, fadeOut: .2})
solo('mtyk_prism', B(276), S1, {params: {size: 1.05, spin: .9, build: 4, anchor: -1}, colors: ICE, fadeOut: .2})
solo('keylight', B(276), B(301), {params: {relief: 1.5, speed: 1.4, height: 300}, colors: COLDKEY, intensity: .9, fadeIn: 2, fadeOut: 1})
solo('riser', B(297), S1, {params: {seconds: S1 - B(297)}, colors: RISE, intensity: .9, fadeIn: .5, fadeOut: .05})

// ---- BUILD 2 153.64-165.34: the hero's laser draws the big prism again, faster; the words are rewritten along
// the wall3, the light climbs, the moving heads speed up ----
prism(S1, B(336), {spin: .9, build: B(335) - S1}, {colors: PEAK, fadeIn: .2})
cue('riser', WALLS, S1, B(336), {params: {seconds: B(336) - S1}, colors: RISE, intensity: .65, fadeIn: .5})
cue('mtyk_type', ['wall3'], S1, B(336), {params: {...BAND, draw: 7}, colors: PEAK, fadeIn: .2, fadeOut: .05})
cue('beams', 'all', B(321), B(336), {params: {fixtures: 4, speed: 2.2}, colors: BEAM, intensity: .6, fadeIn: 2, fadeOut: .05})
gap(B(336), B(337), {spin: .9})

// ---- FINAL DROP 165.34-196.56: THE DIVE. The prism flies straight at you and you pass through its Λ into the
// hall; a shockwave out of the hero, blinders slam; then both halls fly, the hero's laser fan and the moving
// heads; the last 16 bars burn amber with the blinders chasing up the towers ----
prism(B(337), B(337) + 1.6, {spin: .9, build: -1.6}, {colors: PEAK, fadeOut: .02})
cue('shock', 'all', B(337), B(337) + 2.5, {src: 'hero', params: {speed: 1.4}, colors: ['#ffb347', '#eaf6ff', '#eaf6ff'], fadeOut: .4})
blinders(B(337), B(345), 0)
cue('mtyk_hall', ['wall1'], B(337) + .6, B(401), {params: {speed: 1, size: .7, warm: 1, anchor: 'wall1'}, colors: PEAK, fadeIn: .8, fadeOut: 2})
cue('mtyk_hall', ['wall3', 'wall5'], B(341), B(401), {params: {speed: 1, size: 2.6, warm: 1, anchor: 'slab'}, colors: PEAK, fadeIn: 1, fadeOut: 2})
cue('lasers', 'all', B(341), B(401), {src: 'hero', params: {beams: 8, speed: 1.2}, colors: LASER, intensity: .85, fadeIn: .5, fadeOut: 1.5})
cue('beams', 'all', B(345), B(401), {params: {fixtures: 6, speed: 1.2}, colors: BEAM, intensity: .7, fadeIn: 1, fadeOut: 1.5})
blinders(B(369), B(401), 2, {intensity: .9, fadeIn: .3, fadeOut: 1})
cue('outline', WALLS, B(385), B(401), {params: {width: 2, kick: 1.4}, colors: WIRE, intensity: .5, gate: 'kick', fadeOut: 1})

// ---- OUTRO 196.56-203.5: the monolith comes back alone, turning slowly; the words glow along the wall3, then
// it all goes out as the last note dies ----
prism(B(401), 202.2, {spin: .35}, {fadeIn: 1.5, fadeOut: 2})
cue('mtyk_type', ['wall3'], B(401), 203.6, {params: {...BAND, draw: 3}, colors: ['#eaf6ff', '#5cc8ff', '#ffffff'], fadeIn: .2, fadeOut: 2.5})

const sections = [['intro', 0, B(15)], ['verse', B(15), B(49)], ['drop', B(49), B(108)], ['verse', B(108), B(129)], ['build', B(129), B(145)],
  ['the shatter', B(145), B(240)], ['breakdown', B(240), S0], ['hero solo', S0, S1], ['build', S1, B(337)], ['final drop', B(337), B(401)],
  ['outro', B(401), D]].map(([name, from, to]) => ({name, from, to}))
writeFileSync('shows/more-than-you-know/recipe.json', JSON.stringify({title: 'More Than You Know', text: 'MORE THAN YOU KNOW', seed: 122,
  duration: D, colors: PEAK, sections, solo: [S0, S1], cues}, null, 1))
const fx = [...new Set(cues.map(c => c.fx))]
console.log(cues.length + ' cues, ' + fx.length + ' effects: ' + fx.join(' ') + ' | hero solo ' + S0 + '-' + S1)
