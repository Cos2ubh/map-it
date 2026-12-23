// "No Broke Boys" (Disco Lines & Tinashe): a black-card chrome club, timed from the analysis
// (.run/inbox/yLNEtcOYtC8: 171.0 s, 130.4 BPM, a beat every .46 s). Writes shows/no-broke-boys/recipe.base.json.
// Run from the repo root: node shows/no-broke-boys/make-recipe.mjs && node shows/no-broke-boys/merge-parts.mjs
// (this writes the frozen draft recipe.base.json; merge-parts.mjs adds the section parts in parts/ and writes recipe.json)
// The song: a vocal groove (3.8-44), a held vocal and a stop (44.2-45.9), drop 1 (45.92-74.6), a breakdown (74.6-82.8),
// verse 2 (82.8-117.3) with a bass build at the end, a stop (117.3-119.2), kicks back (119.2), drop 2 (122.88-147.15),
// a vocal break with a kick roll (147.15-152.18), the last drop (152.18-161.35), the vocal tail and silence (161.35-171).
import {readFileSync, writeFileSync} from 'node:fs'
const song = JSON.parse(readFileSync('shows/no-broke-boys/song.json', 'utf8'))
const D = 170.96
const b = i => +song.beats[i].toFixed(3)                 // the time of beat i
const off = i => (4 - i % 4) % 4                          // nbb_type "beat" param: makes beat i the first word

// black space, one acid accent over chrome
const LIME = '#c6ff00', CHROME = '#c9d2dc', STEEL = '#5b6b7d', GUN = '#2a333e'
const CAT = [LIME, CHROME, LIME], TYPE = [LIME, CHROME, STEEL], CARD = [LIME, CHROME, STEEL]
const WALL = [LIME, LIME, LIME], MARQ = [LIME, CHROME, LIME], METAL = [STEEL, CHROME, GUN], DOTS = [STEEL, LIME, LIME]
const cues = []
const cue = (fx, on, from, to, extra = {}) => cues.push({fx, on, from: +from.toFixed(3), to: +to.toFixed(3), fadeIn: .3, fadeOut: .3, ...extra})
const CATON = ['block3', 'top3']
const cat = (move, from, to, extra = {}) => cue('nbb_cat', CATON, from, to, {params: {move}, colors: CAT, fadeIn: .05, fadeOut: .05, ...extra})
const type = (mode, from, to, params = {}, extra = {}) => cue('nbb_type', ['wall1'], from, to, {params: {mode, y: .5, size: .86, ...params}, colors: TYPE, ...extra})
const card = (mode, from, to, params = {}, extra = {}) => cue('nbb_card', ['wall1'], from, to, {params: {mode, size: .62, y: .42, tilt: .22, ...params}, colors: CARD, ...extra})
const flash = t => cue('pulse', ['wall2', 'wall4', 'wall3', 'wall5', 'ledge1', 'ledge2'], t, t + .5, {params: {amount: 1.4}, colors: [LIME, CHROME, LIME], fadeIn: .01, fadeOut: .35})
const hero = (from, to, extra = {}) => cue('nbb_hero', ['hero'], from, to, {params: {mode: 0}, colors: [LIME, CHROME, CHROME], ...extra})
const FURN = ['block1', 'ledge1', 'ledge2']
// LED strip lines on the dark wood: a meter of lines stacking up the left wall on every kick, dashes up the wall4
const strips = (from, to, extra = {}) => {
  cue('nbb_strips', ['wall2'], from, to, {params: {lines: 18, vertical: 0, mode: 0, width: 1.6}, colors: WALL, ...extra})
  cue('nbb_strips', ['wall4'], from, to, {params: {lines: 3, vertical: 1, mode: 1, width: 1.8}, colors: WALL, ...extra})
}
// the drop's walls: the strips, the room's own image sliced on the snare, an equaliser in the wall5, chrome on the small things
const dropWalls = (from, to, i = 1) => {
  strips(from, to, {intensity: i})
  cue('glitch', ['wall3'], from, to, {params: {amount: .6}, colors: TYPE, intensity: .75 * i, gate: 'snare'})
  cue('eq', ['wall5'], from, to, {colors: [LIME, CHROME, LIME], intensity: .9 * i})
  cue('sheen', FURN, from, to, {params: {tint: 1, scale: 1.2}, colors: METAL, intensity: .4 * i})
}

// ---- the chapters (beat indices from song.beats) ----
const INTRO = [0, b(7)], GROOVE = [b(7), b(39)], SOLOS = [b(39), b(83)], REENTRY = [b(83), b(91)], HOLD = [b(91), 45.92]
const DROP1 = [45.92, b(161)], BREAK = [b(161), b(179)], VERSE2 = [b(179), b(208)], PRESENT = [b(208), 97.27]
const BSOLO = [97.27, 117.27], MOMENT = [117.27, b(266)], DROP2 = [b(266), b(319)], MID = [b(319), b(330)]
const LAST = [b(330), b(350)], END = [b(350), D]

// the hero is chrome all night, split around its solo so the effect needs one slot (the cat's solo darkens it)
hero(.4, BSOLO[0], {fadeIn: 2, fadeOut: .05})
hero(BSOLO[1], D - 2.5, {fadeIn: .05, fadeOut: 2.5})

// INTRO 0-3.81: black; the cat switches on from its feet up, the floor line under it; the words surface in chrome
cat(0, .6, GROOVE[0])
type(1, 1.2, GROOVE[0], {y: .48}, {fadeIn: 1.8, fadeOut: .05})

// GROOVE 3.81-18.68: the two-step; the wall1 becomes a wall of type ticking a notch a beat; a marquee round the slab wall
cat(1, ...GROOVE)
type(2, GROOVE[0], GROOVE[1], {y: .5, size: .9}, {fadeIn: .05})
cue('chase', ['wall3'], GROOVE[0], GROOVE[1], {params: {bulbs: 40, speed: .25}, colors: MARQ, intensity: .7, fadeIn: 1})
cue('sheen', FURN, GROOVE[0], GROOVE[1], {params: {tint: 1}, colors: METAL, intensity: .3, fadeIn: 2})
cue('nbb_strips', ['wall4'], GROOVE[0], GROOVE[1], {params: {lines: 3, vertical: 1, mode: 2, width: 1.4}, colors: WALL, intensity: .7, fadeIn: 1})

// OBJECT SOLOS 18.68-39.0 (the stage layer, index.js): block2, wall5, wall4, wall1, 11 beats each (not the ledges:
// stage.js paints the top2 a fixed rose pink)

// RE-ENTRY 39.0-42.72: vogue; NO / BROKE / BOYS stamped one a beat, lime kicks on the walls
cat(3, ...REENTRY)
type(0, REENTRY[0], REENTRY[1], {y: .5, size: .86, beat: off(83)}, {fadeIn: .02})
strips(REENTRY[0], REENTRY[1], {fadeIn: .02})
cue('chase', ['wall3'], REENTRY[0], REENTRY[1], {params: {bulbs: 40, speed: .5}, colors: MARQ, intensity: .7, fadeIn: .02})

// HOLD 42.72-45.92: the vocal hangs, the cat winds up; the words glitch harder, then only the cat and the hero
cat(9, ...HOLD)
type(1, HOLD[0], 44.6, {y: .5, size: .9}, {fadeIn: .02, fadeOut: .25})

// DROP 1 45.92-74.77: a lime hit on the whole room; the cat hops and raises the roof (a spin every 8 beats);
// the wall1 throws one huge word a beat, then the black card flips every bar over the words
flash(DROP1[0])
cat(2, DROP1[0], b(127))
type(3, DROP1[0], b(127), {y: .5, size: .82, beat: off(99)}, {fadeIn: .02})
cat(3, b(127), DROP1[1])
card(1, b(127), DROP1[1], {y: .5}, {fadeIn: .05})
type(1, b(127), DROP1[1], {y: .1, size: .5}, {fadeIn: .05})
dropWalls(DROP1[0], DROP1[1])
cue('strobe', ['wall1'], b(155), DROP1[1], {params: {amount: .8, tint: .55}, colors: [LIME, CHROME, LIME], fadeIn: .05})

// BREAKDOWN 74.77-82.8: black space; the card turns slowly like a product shot, the cat glides in slow motion
cat(5, ...BREAK)
card(0, BREAK[0], BREAK[1], {size: .78, y: .45, tilt: .3}, {fadeIn: 1.2, fadeOut: .4})

// VERSE 2 82.8-96.08: an LED wall of lime dots under the chrome words, the two-step, the marquee back
cat(1, ...VERSE2)
cue('led', ['wall1'], VERSE2[0], VERSE2[1], {params: {cell: 12, plasma: 0}, colors: DOTS, intensity: .4, fadeIn: 1})
type(1, VERSE2[0], VERSE2[1], {y: .2, size: .8}, {fadeIn: .6})
cue('chase', ['wall3'], VERSE2[0], VERSE2[1], {params: {bulbs: 40, speed: .35}, colors: MARQ, intensity: .7, fadeIn: 1})
cue('sheen', FURN, VERSE2[0], VERSE2[1], {params: {tint: 1}, colors: METAL, intensity: .45, fadeIn: 1.5, fadeOut: .8})

// PRESENT 96.08-97.27: the room goes dark, the cat turns to the hero and presents it
cat(4, PRESENT[0], PRESENT[1], {fadeOut: .5})

// THE HERO SOLO 97.27-117.27: only the hero. It charges with acid lime a notch a beat through verse 2's build,
// full at 115.8, then flashes on every kick of the bass build
cue('nbb_hero', ['hero'], BSOLO[0], BSOLO[1], {params: {mode: 1, seconds: 18.5}, colors: [LIME, CHROME, CHROME], solo: true, fadeIn: .4, fadeOut: .05})

// THE CAT'S MOMENT 117.27-122.88 (the stop, then the kicks come back): alone in the dark on its pool of light, the cat
// lowers its shades and winks on the held vocal; with the kicks it nods, the words stamp in, and it pushes the shades
// back up just before the drop
cat(7, MOMENT[0], MOMENT[1], {solo: true, fadeIn: .02, fadeOut: .02})
type(0, b(258), MOMENT[1], {y: .5, size: .86, beat: off(258)}, {solo: true, fadeIn: .02, fadeOut: .02})
strips(b(258), MOMENT[1], {solo: true, fadeIn: .02, fadeOut: .02})

// DROP 2 122.88-147.15: the cat flexes the black card while it vogues; the big card flips every beat on the wall1
flash(DROP2[0])
cat(6, DROP2[0], b(292))
card(2, DROP2[0], b(292), {y: .5}, {fadeIn: .02})
type(1, DROP2[0], b(292), {y: .1, size: .5}, {fadeIn: .02})
cat(2, b(292), DROP2[1])
type(3, b(292), DROP2[1], {y: .5, size: .82, beat: off(292)}, {fadeIn: .02})
dropWalls(DROP2[0], DROP2[1])
cue('chase', ['wall3'], DROP2[0], DROP2[1], {params: {bulbs: 48, speed: .8}, colors: MARQ, intensity: .6})

// MID BREAK 147.15-152.18: the vocal; the cat vogues, the words glitch; the kick roll strobes the wall1 into the last drop
cat(3, ...MID)
type(1, MID[0], MID[1], {y: .5, size: .86}, {fadeIn: .05, fadeOut: .05})
cue('chase', ['wall3'], MID[0], MID[1], {params: {bulbs: 40, speed: .5}, colors: MARQ, intensity: .5, fadeIn: .05})
cue('strobe', ['wall1', 'wall2', 'wall4'], 149.2, MID[1], {params: {amount: .7, tint: .6}, colors: [LIME, CHROME, LIME], fadeIn: 1.5, fadeOut: .05})

// THE LAST DROP 152.18-161.35: everything; the cat at full tilt, the wall1 a wall of type, strobes on the last bar
flash(LAST[0])
cat(2, ...LAST)
type(2, LAST[0], LAST[1], {y: .5, size: .9}, {fadeIn: .02})
dropWalls(LAST[0], LAST[1])
cue('chase', ['wall3'], LAST[0], LAST[1], {params: {bulbs: 48, speed: .8}, colors: MARQ, intensity: .6})
cue('strobe', 'all', 159.9, LAST[1], {params: {amount: .8, tint: .5}, colors: [LIME, CHROME, LIME], fadeIn: .02, fadeOut: .1})

// END 161.35-171: the vocal tail. The words hold in chrome, the cat waves and switches off from the ears down,
// the hero is the last light
cat(8, END[0], 166.5, {fadeOut: .5})
type(1, END[0], 166, {y: .5, size: .86}, {fadeIn: .05, fadeOut: 1.8})

// the stage layer's object solos and top4 (read by index.js)
const stage = [{at: SOLOS[0], identify: 0, beats: 11, solos: ['block2', 'wall5', 'wall4', 'wall1']}]
const sections = [['intro', ...INTRO], ['groove', ...GROOVE], ['object solos', ...SOLOS], ['no broke boys', ...REENTRY], ['hold', ...HOLD],
  ['drop', ...DROP1], ['breakdown', ...BREAK], ['verse', ...VERSE2], ['the hero', PRESENT[0], BSOLO[1]], ['shades down', ...MOMENT],
  ['drop', ...DROP2], ['break', ...MID], ['last drop', ...LAST], ['outro', END[0], D]].map(([name, from, to]) => ({name, from: +from.toFixed(2), to: +to.toFixed(2)}))
const out = cues.filter(c => c.to > c.from)
writeFileSync('shows/no-broke-boys/recipe.base.json', JSON.stringify({title: 'No Broke Boys', text: 'NO BROKE BOYS', seed: 130, duration: D,
  colors: TYPE, stageColors: [LIME, CHROME, LIME], top4At: GROOVE[0], stage, quiet: [[44.6, 45.92], [MOMENT[0], b(258)], [END[0] + 3, D]],
  sections, solo: BSOLO, cues: out}, null, 1))
console.log(out.length + ' cues, ' + new Set(out.map(c => c.fx)).size + ' effects: ' + [...new Set(out.map(c => c.fx))].join(' '))
