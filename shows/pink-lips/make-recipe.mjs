// "Pink Lips" (Meet Bros Anjjan ft. Khushboo Grewal, Hate Story 2): a glam neon club. Timed from the
// analysis (.run/inbox/3ly6_w9uAkw: 270.1 s, 136.4 BPM). Writes shows/pink-lips/recipe.json.
// Run from the repo root: node shows/pink-lips/make-recipe.mjs
import {writeFileSync} from 'node:fs'
const PINK = ['#ff2d95', '#ff8fc7', '#ffd1e8'], HOT = ['#ff0a78', '#ff5ec4', '#ffffff'], GLAM = ['#ffcf6b', '#ff2d95', '#ffffff']
const VIOLET = ['#f72585', '#b5179e', '#7209b7'], BLUSH = ['#ffd1e8', '#ffffff', '#ff8fc7'], NIGHT = ['#7209b7', '#f72585', '#4cc9f0']
const D = 270.14
const SIGN = {width: .6, y: .36, x: .64}
const WALLS = ['leftwall', 'pillar', 'marble', 'cabinet']
const cues = []
const cue = (fx, on, from, to, extra = {}) => cues.push({fx, on, from, to, fadeIn: 1, fadeOut: 1, ...extra})
const blackout = (a, b) => cue('lamp', ['bottle'], a, b, {colors: PINK, solo: true, fadeIn: .03, fadeOut: .03, intensity: 1.2})

// the bottle is a perfume bottle, glowing pink all night
cue('lamp', ['bottle'], 0, D, {colors: ['#ff2d95', '#ffd1e8', '#ffffff'], intensity: .6, fadeIn: 2, fadeOut: 3})

// OPENING 0-8.15: the PINK LIPS sign buzzes on under sweeping beams
cue('sign', ['curtain'], .3, 9, {params: SIGN, colors: HOT, fadeIn: .05, fadeOut: 1.5})
cue('beams', 'all', .5, 8.15, {params: {fixtures: 4, speed: .8}, colors: VIOLET, intensity: .7, fadeIn: 2})
// INTRO 8.15-23.45: neon and glitter (the object solos play over this, see index.js)
cue('neon', 'all', 8.15, 23.45, {colors: PINK, gate: 'beat', intensity: .7})
cue('glitter', 'all', 8.15, 23.45, {colors: GLAM, intensity: .8})
// PRE 23.45-30.2: silk ribbons, the first lips; two tiny stops blink to the bottle alone
cue('ribbons', 'all', 23.45, 30.2, {colors: VIOLET})
cue('lips', ['curtain'], 23.45, 30.2, {params: {cell: 170, speed: .6}, colors: PINK, intensity: .8})
blackout(26.95, 27.3); blackout(27.9, 28.15)

// VERSE 1 30.2-54.4: holographic chrome, neon, particle streams
cue('sheen', [...WALLS, 'curtain', 'furniture'], 30.2, 54.4, {params: {tint: .95}, colors: PINK})
cue('neon', 'all', 30.2, 54.4, {colors: PINK, gate: 'beat', intensity: .8})
cue('flow', ['curtain', 'leftwall', 'marble'], 36.55, 54.4, {colors: BLUSH, intensity: .8})
cue('glitter', ['furniture'], 30.2, 54.4, {colors: GLAM, intensity: .6})

// a chorus: shockwave (or shatter), the sign relights, then the tunnel, lips, beams, neon on the kick, glitter
const chorus = (t0, t1, pal, {shatter = false, beams = 6} = {}) => {
  if (shatter) cue('shatter', 'all', t0, t0 + 3, {params: {seconds: 2.5}, colors: pal, fadeIn: .02, fadeOut: .3})
  else cue('shock', 'all', t0, t0 + 3, {src: 'bottle', colors: ['#ffffff', pal[0], pal[1]], fadeIn: .02, fadeOut: .5})
  cue('sign', ['curtain'], t0 + .2, t0 + 6, {params: SIGN, colors: HOT, fadeIn: .05, fadeOut: .8})
  cue('tunnel', ['curtain'], t0 + 6, t1, {params: {speed: 1.2, sides: 10}, colors: ['#ff0a78', '#b5179e', '#ff8fc7'], intensity: .85, fadeIn: 1.5})   // no white: it blows out
  cue('lips', WALLS, t0, t1, {params: {cell: 140}, colors: pal, fadeIn: .5})
  cue('beams', 'all', t0, t1, {params: {fixtures: beams}, colors: pal, fadeIn: .3})
  cue('neon', 'all', t0, t1, {colors: HOT, gate: 'kick', fadeIn: .2})
  cue('glitter', 'all', t0, t1, {colors: GLAM, intensity: .7})
}
chorus(54.4, 79.15, HOT)

// BREAK 79.15-86.65: pink water light and a slow key light
cue('caustics', 'all', 79.15, 86.65, {colors: VIOLET, intensity: .9, fadeIn: 1.5})
cue('keylight', 'all', 79.15, 86.65, {colors: BLUSH, intensity: .8, fadeIn: 1.5})
// VERSE 2 86.65-107.7: the key light sculpts the room, an LED wall on the curtain
cue('keylight', 'all', 86.65, 107.7, {colors: ['#ff8fc7', '#ffffff', '#ff2d95'], intensity: .9})
cue('led', ['curtain'], 86.65, 107.7, {colors: NIGHT})
cue('neon', 'all', 86.65, 107.7, {colors: VIOLET, gate: 'beat', intensity: .7})
cue('flow', ['leftwall', 'pillar', 'marble'], 94, 107.7, {colors: NIGHT, intensity: .8})
// BUILD 107.7-116.4
cue('riser', 'all', 107.7, 116.4, {params: {seconds: 8.7}, colors: HOT, fadeOut: .1})
cue('beams', 'all', 107.7, 116.4, {params: {fixtures: 6, speed: 2.2}, colors: VIOLET, intensity: .8, fadeOut: .1})
cue('glitter', 'all', 107.7, 116.4, {params: {density: 1.6}, colors: GLAM})
// CHORUS 2 116.4-141.1 opens with the room shattering
chorus(116.4, 141.1, PINK, {shatter: true})
cue('sheen', ['furniture'], 116.4, 141.1, {params: {tint: .95}, colors: PINK, intensity: .7})

// HOOK 141.1-176.6
cue('caustics', [...WALLS, 'curtain'], 141.1, 165.55, {colors: HOT, intensity: .8})
cue('keylight', ['furniture'], 141.1, 165.55, {colors: BLUSH, intensity: .8})
cue('flow', 'all', 141.1, 165.55, {colors: PINK, intensity: .7})
cue('neon', 'all', 141.1, 165.55, {colors: PINK, gate: 'beat', intensity: .8})
cue('lips', ['curtain'], 150, 165.55, {colors: HOT, intensity: .9})
cue('led', ['curtain'], 165.55, 176.6, {colors: HOT})
cue('beams', 'all', 165.55, 176.6, {params: {fixtures: 4}, colors: VIOLET, intensity: .8})
cue('glitter', 'all', 165.55, 176.6, {colors: GLAM, intensity: .8})
cue('neon', 'all', 165.55, 176.6, {colors: HOT, gate: 'kick', intensity: .8})
// BREAKDOWN 176.6-181.2, with a stop
cue('ribbons', 'all', 176.6, 181.2, {colors: BLUSH, intensity: .8})
blackout(179.6, 180.15)

// THE PERFUME BOTTLE SOLO 181.2-201.2: it fills with glittering pink through the build, kisses float up it,
// and the last chorus bursts out of it
cue('fill', ['bottle'], 181.2, 201.2, {params: {beats: 33}, colors: ['#ff2d95', '#ff8fc7', '#ffffff'], solo: true, fadeIn: 1, fadeOut: .2})
cue('glitter', ['bottle'], 181.2, 201.2, {params: {cell: 10, density: 2}, colors: GLAM, solo: true, fadeIn: 2, fadeOut: .2})
cue('lips', ['bottle'], 191.2, 201.2, {params: {cell: 70, speed: .8}, colors: HOT, solo: true, intensity: .9, fadeIn: 1.5, fadeOut: .2})

// CHORUS 3 201.2-225.6, a stop at 223.5
chorus(201.2, 225.6, HOT, {beams: 7})
blackout(223.5, 223.75)
cue('shock', 'all', 223.75, 226, {src: 'bottle', colors: ['#ffffff', '#ff2d95', '#ff8fc7'], fadeIn: .02, fadeOut: .5})
// FINAL 225.6-251
cue('led', ['curtain'], 225.6, 251, {colors: PINK})
cue('beams', 'all', 225.6, 251, {params: {fixtures: 6}, colors: VIOLET})
cue('flow', ['leftwall', 'pillar', 'marble'], 225.6, 251, {colors: HOT, intensity: .8})
cue('lips', WALLS, 225.6, 251, {colors: PINK})
cue('sheen', ['furniture'], 225.6, 251, {params: {tint: .95}, colors: HOT, intensity: .7})
cue('neon', 'all', 225.6, 251, {colors: PINK, gate: 'beat'})
cue('glitter', 'all', 225.6, 251, {colors: GLAM, intensity: .8})
// OUTRO 251-270: the sign glows alone, lips drift away, the bottle is the last light
cue('sign', ['curtain'], 251.6, 268, {params: SIGN, colors: PINK, intensity: .9, fadeIn: .5, fadeOut: 4})
cue('lips', ['curtain'], 251, 268, {params: {speed: .4}, colors: BLUSH, intensity: .6, fadeOut: 4})
cue('keylight', ['furniture'], 251, 262, {colors: BLUSH, intensity: .5, fadeOut: 4})

const sections = [['opening', 0, 8.15], ['intro', 8.15, 23.45], ['pre-chorus', 23.45, 30.2], ['verse', 30.2, 54.4], ['chorus', 54.4, 79.15],
  ['break', 79.15, 86.65], ['verse', 86.65, 107.7], ['build', 107.7, 116.4], ['chorus', 116.4, 141.1], ['hook', 141.1, 176.6],
  ['breakdown', 176.6, 181.2], ['bottle solo', 181.2, 201.2], ['chorus', 201.2, 225.6], ['finale', 225.6, 251], ['outro', 251, D]]
  .map(([name, from, to]) => ({name, from, to}))
writeFileSync('shows/pink-lips/recipe.json', JSON.stringify({title: 'Pink Lips', text: 'PINK LIPS', seed: 136, duration: D, colors: HOT,
  sections, solo: [181.2, 201.2], cues}, null, 1))
console.log(cues.length + ' cues, ' + new Set(cues.map(c => c.fx)).size + ' effects')
