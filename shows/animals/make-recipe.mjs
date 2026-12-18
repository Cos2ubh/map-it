// The choreography for "Animals" (Martin Garrix, Original Mix, 304.9 s, 127.7 BPM), timed from the
// analysis plot. Writes shows/animals/recipe.json (run from the repo root: node shows/animals/make-recipe.mjs).
import {writeFileSync} from 'node:fs'
const NEON = ['#22d3ee', '#a855f7', '#84cc16'], HOT = ['#f43f5e', '#22d3ee', '#a855f7'], ICE = ['#e0f2fe', '#38bdf8', '#ffffff']
const GOLD = ['#fbbf24', '#f97316', '#ffffff'], DEEP = ['#6366f1', '#22d3ee', '#a855f7']
const D = 304.9
const cues = []
const cue = (fx, on, from, to, extra = {}) => cues.push({fx, on, from, to, fadeIn: 1, fadeOut: 1, ...extra})

// all song: the bottle is the lamp at the heart of the room
cue('lamp', ['bottle'], 0, D, {fadeIn: 3, fadeOut: 3, colors: ICE, intensity: .7})

// INTRO 0-30: the laser scan draws the room, outlines tick with the kick
cue('scan', 'all', .3, 10, {fadeIn: .2, fadeOut: 2, colors: ICE})
cue('stars', ['walls'], 2, 30, {colors: ICE, intensity: .6, fadeIn: 3})
cue('outline', 'all', 8, 30.1, {colors: NEON, intensity: .5, gate: 'beat', fadeIn: 3, fadeOut: .2})

// GROOVE 30-63: the riff kicks in
cue('shock', 'all', 30.1, 33, {src: 'bottle', colors: ['#ffffff', ...NEON.slice(0, 2)], fadeIn: .05, fadeOut: .5})
cue('chase', 'all', 30.1, 62.9, {colors: NEON, fadeIn: .2})
cue('plasma', ['curtain'], 30.1, 62.9, {colors: DEEP, intensity: .6, fadeIn: .2})
cue('jali', ['cabinet', 'ps', 'shelf1', 'shelf2'], 30.1, 62.9, {colors: NEON, fadeIn: .2})
cue('pulse', ['sofa', 'subwoofer'], 30.1, 62.9, {colors: NEON, fadeIn: .2})

// BREAKDOWN 63-83: melodic, floating
cue('ink', ['curtain'], 62.9, 83, {colors: DEEP, fadeIn: 2})
cue('fireflies', 'all', 63, 83, {colors: NEON, intensity: .8, fadeIn: 2})
cue('veins', ['marble'], 63, 83, {colors: ['#22d3ee', '#a855f7', '#0ea5e9'], fadeIn: 2})
cue('relight', ['furniture'], 63, 83, {colors: DEEP, intensity: .45, fadeIn: 2})

// BUILD 1 83-110.6: light climbs every surface, faster and faster
cue('riser', 'all', 83, 110.6, {params: {seconds: 27.6}, colors: ICE, fadeIn: 1.5, fadeOut: .1})
cue('outline', 'all', 83, 110.6, {colors: NEON, intensity: .6, gate: 'beat', fadeOut: .1})
cue('kaleido', ['curtain'], 96, 110.6, {colors: DEEP, intensity: .6, fadeIn: 3, fadeOut: .1})
// the breath before the drop: everything black but the bottle
cue('lamp', ['bottle'], 110.6, 112.6, {colors: ICE, solo: true, fadeIn: .05, fadeOut: .05, intensity: 1.2})

// DROP 1 112.6-140.6
const drop = (t0, t1, pal, opts = {}) => {
  cue('shock', 'all', t0, t0 + 3, {src: 'bottle', colors: ['#ffffff', pal[0], pal[1]], fadeIn: .02, fadeOut: .6})
  cue('strobe', 'all', t0, t0 + (opts.strobe ?? 7.5), {colors: pal, intensity: .55, fadeIn: .02, fadeOut: .5})
  cue('lasers', 'all', t0, t1, {src: 'bottle', colors: pal, intensity: .9, fadeIn: .05})
  cue('lasers', 'all', t0 + 3.75, t1, {src: 'ps', colors: [pal[1], pal[2], pal[0]], intensity: .7, params: {beams: 4, speed: 1.6}, fadeIn: .3})
  cue('eq', ['curtain'], t0, t1, {colors: pal, fadeIn: .05})
  cue('chase', 'all', t0, t1, {colors: pal, fadeIn: .05})
  cue('heartbeat', 'all', t0, t1, {src: 'sofaseat', colors: pal, fadeIn: .05})
  cue('pulse', ['sofa', 'furniture', 'screens'], t0, t1, {colors: pal, fadeIn: .05})
}
// a stop inside a drop: the bottle carries it, then a shock brings the room back
const stop = (t0, t1, pal) => {
  cue('helix', ['bottle'], t0, t1, {colors: [pal[0], pal[1], '#ffffff'], solo: true, fadeIn: .05, fadeOut: .08})
  cue('shock', 'all', t1, t1 + 2.5, {src: 'bottle', colors: ['#ffffff', pal[0], pal[1]], fadeIn: .02, fadeOut: .5})
}
drop(112.6, 140.6, HOT)
stop(124.8, 129.05, HOT)
cue('fireworks', 'all', 129.05, 140.6, {colors: HOT, fadeIn: .1})

// BREAK 140.6-165.2: calm after the storm, then the 20 s bottle solo
cue('aurora', ['curtain', 'leftwall'], 140.8, 165.2, {colors: DEEP, fadeIn: 2})
cue('relight', 'all', 140.8, 145.5, {colors: DEEP, intensity: .4, fadeIn: 1.5})
cue('fill', ['bottle'], 145.2, 165.2, {params: {beats: 33}, colors: ['#0ea5e9', '#a855f7', '#ffffff'], solo: true, fadeIn: 1.5, fadeOut: .5})
cue('helix', ['bottle'], 155.2, 165.2, {colors: ['#22d3ee', '#f43f5e', '#ffffff'], solo: true, intensity: .8, fadeIn: 2, fadeOut: .5})

// BUILD 2 165.2-193
cue('riser', 'all', 165.2, 193, {params: {seconds: 27.8}, colors: ['#f0abfc', '#22d3ee', '#ffffff'], fadeIn: 1.5, fadeOut: .1})
cue('glass', ['walls', 'furniture'], 176, 193, {colors: NEON, intensity: .45, fadeIn: 3, fadeOut: .1})
cue('outline', 'all', 165.2, 193, {colors: HOT, intensity: .6, gate: 'beat', fadeOut: .1})
cue('lamp', ['bottle'], 193, 195.1, {colors: ICE, solo: true, fadeIn: .05, fadeOut: .05, intensity: 1.2})

// DROP 2 195.1-257, with four stops
drop(195.1, 257, NEON, {strobe: 8})
stop(207.1, 211.65, NEON)
stop(222.65, 226.65, NEON)
stop(241.55, 243, NEON)
stop(253, 257, HOT)
cue('fireworks', 'all', 211.65, 257, {colors: NEON, fadeIn: .2})
cue('glitch', ['walls'], 226.65, 241.55, {intensity: .5, colors: NEON, fadeIn: .1})

// FINAL 257-283.5: everything at once
cue('kaleido', ['curtain'], 257, 283.5, {colors: HOT, fadeIn: .05})
cue('lasers', 'all', 257, 283.5, {src: 'bottle', colors: HOT, fadeIn: .05})
cue('lasers', 'all', 257, 283.5, {src: 'ps', colors: NEON, intensity: .8, params: {beams: 4, speed: 1.6}, fadeIn: .05})
cue('fireworks', 'all', 257, 283.5, {colors: HOT, fadeIn: .05})
cue('glass', ['furniture'], 257, 283.5, {colors: HOT, intensity: .6, fadeIn: .05})
cue('chase', 'all', 257, 283.5, {colors: HOT, fadeIn: .05})
cue('strobe', 'all', 257, 262, {colors: HOT, intensity: .5, fadeIn: .02, fadeOut: .5})

// OUTRO 283.5-305: the room cools down to the bottle
cue('ink', ['curtain'], 283.5, D, {colors: DEEP, intensity: .5, fadeIn: 1.5, fadeOut: 4})
cue('stars', ['walls'], 283.5, D, {colors: ICE, intensity: .6, fadeIn: 2, fadeOut: 4})
cue('outline', 'all', 283.5, 298, {colors: NEON, intensity: .35, gate: 'beat', fadeIn: 1, fadeOut: 4})

const sections = [['intro', 0, 30.1], ['groove', 30.1, 62.9], ['breakdown', 62.9, 83], ['build', 83, 112.6], ['drop', 112.6, 140.6],
  ['break', 140.6, 165.2], ['build', 165.2, 195.1], ['drop', 195.1, 257], ['finale', 257, 283.5], ['outro', 283.5, D]]
  .map(([name, from, to]) => ({name, from, to}))
writeFileSync('shows/animals/recipe.json', JSON.stringify({title: 'Animals', seed: 128, duration: D, colors: NEON, sections, solo: [145.2, 165.2], cues}, null, 1))
console.log(cues.length + ' cues, ' + new Set(cues.map(c => c.fx)).size + ' effects')
