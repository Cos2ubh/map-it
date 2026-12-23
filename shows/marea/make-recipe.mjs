// "Marea (we've lost dancing)" (Fred again.. & The Blessed Madonna): one dancer of light alone under a sodium
// streetlamp, the words typed on the voice, a tide that rises with each build, the dancers hidden in the hero
// through the second breakdown and then spilling out of it across every wall, until the whole room moves.
// Timed from the analysis (.run/inbox/l4UkYBr1NnA: 285.4 s, 122.5 BPM). Writes the base choreography,
// shows/marea/recipe.base.json; merge-parts.mjs then lays the three section parts (parts/) over it into recipe.json.
// Run from the repo root: node shows/marea/make-recipe.mjs && node shows/marea/merge-parts.mjs
import {readFileSync, writeFileSync} from 'node:fs'
const song = JSON.parse(readFileSync('shows/marea/song.json', 'utf8'))
const D = 285.4

// palette: sodium amber and deep night blue, a touch of rose for the euphoria; no white in anything big
const AMBER = ['#ffa53a', '#ff5a1f', '#ffd9a0']       // dancers: body, halation, rim
const LAMP = ['#ffa947', '#c8243a', '#ffe0b0']        // the streetlamp: amber, the red it strikes up with, its core
const SEA = ['#0a2a7a', '#3d8bff', '#ffbf6e']         // the tide: deep water, caustic light, an amber crest
const DEEP = ['#0b3cb0', '#4f9dff', '#8fd3ff']        // water light on the walls
const INK = ['#ffe6c4', '#ff8a2a', '#fff1d6']         // the typed words: paper, amber glow, the key strike and cursor
const ROSE = ['#ff6f61', '#ffa53a', '#ff3d7f']        // the euphoria
const DUST = ['#ffb347', '#ffd9a0', '#ff7b39']        // dust in the light
const RAIN = ['#5b8cff', '#5b8cff', '#5b8cff']
const WALLS = ['wall2', 'wall4', 'wall3', 'block3', 'wall5', 'ledge1', 'ledge2']

// the song's beat grid and the moments everything hangs on
const B = song.beats, at = i => +B[i].toFixed(2)
const ALONE = at(8), FULL = at(16), STOP1 = at(33), WAKE = at(81), RISE1 = at(89), DROP1 = at(97)
const HOOK = at(228), HOOK2 = at(251), STOP2 = 141.35, BSOLO = at(292), BUILD2 = at(333), RISE2 = 168.5, SPILL = at(352)
const SWELL = 199.85, G2 = at(417), FREEZE = at(444), G3 = at(452), SOLOS = at(480), SOLOS_END = at(507), FINALE = at(508)
const OUTRO = at(545), OUTRO2 = at(557), END = 281.49

const cues = []
const cue = (fx, on, from, to, extra = {}) => cues.push({fx, on, from, to, fadeIn: 1, fadeOut: 1, ...extra})

// ---- the words, typed on the voice ----
const TEXT = "we've lost dancing"
const N = [...TEXT].length
const vocalAt = t => song.vocal[Math.max(0, Math.min(song.vocal.length - 1, Math.round(t * song.rate)))]
// the keys for letters n0..n1-1, struck where the voice is (cumulative voice above its quiet level), spaces right after
function typeOnVoice(t0, t1, n0, n1, {thr = .18, gap = .085} = {}) {
  const dt = 1 / song.rate, w = []
  for (let t = t0; t < t1; t += dt) w.push([t, Math.max(0, vocalAt(t) - thr)])
  const total = w.reduce((s, x) => s + x[1], 0) || 1
  const keys = []
  let cum = 0, n = n0, last = t0 - 1
  for (const [t, v] of w) {
    cum += v
    while (n < n1 && cum >= (n - n0 + .5) / (n1 - n0) * total) {
      const tk = Math.max(t, last + gap)
      keys.push([+tk.toFixed(3), ++n]); last = tk
      if (n < n1 && TEXT[n] === ' ') { keys.push([+(tk + .12).toFixed(3), ++n]); last = tk + .12 }
    }
  }
  while (n < n1) { last += gap; keys.push([+last.toFixed(3), ++n]) }
  return keys
}
const typeFast = (t0, n0, n1, gap = .075) => Array.from({length: n1 - n0}, (_, i) => [+(t0 + i * gap).toFixed(3), n0 + i + 1])
const typing = {keys: [], wash: [], slide: [], cursor: []}
const typeAt = (t0, t1, place, {keys, washAt, washFor = 1.4, cursorTo}) => {
  typing.keys.push([t0 - .01, 0], ...keys)
  typing.wash.push([t0 - .01, t0 - .01, 0, 0])
  if (washAt) typing.wash.push([washAt, washAt + washFor, 0, N + 1])
  typing.cursor.push([t0, cursorTo ?? washAt ?? t1])
  cue('marea_type', ['wall1'], t0, t1, {params: place, colors: INK, fadeIn: .3, fadeOut: .6})
}
const TOP = {width: .78, x: .5, y: .16}
// breakdown 1: hesitant, a word at a time, on the spoken voice
// (the drop blacks the room out 47.36-48.32, parts/s1.mjs: the words come back with the room and wash away in the tide)
typeAt(STOP1 - .3, DROP1 + 1.8, TOP, {keys: typeOnVoice(STOP1, 39.6, 0, N, {thr: .2}), washAt: 48.32, washFor: 1.15})
// the hook: typed fast on the chopped vocal, the words flash with every chop (gate below)
typeAt(HOOK, STOP2 + 1.6, TOP, {keys: typeFast(HOOK + .05, 0, N, .085), washAt: STOP2 + .1, washFor: 1.3})
cues[cues.length - 1].gate = 'vocal'
// build 2: on the voice again, then the spill washes it away as the wave reaches the wall1
typeAt(BUILD2 + .5, SPILL + 3, TOP, {keys: typeOnVoice(BUILD2 + .6, RISE2 + 1.5, 0, N, {thr: .12}), washAt: SPILL + 1.2, washFor: 1.2})
// the outro: typed on the chops; "we've lost " washes away and "dancing" slides to the middle and stays
typeAt(OUTRO + .1, D, TOP, {keys: typeOnVoice(OUTRO + .2, OUTRO2, 0, N, {thr: .25}), cursorTo: D})
typing.wash.push([276.4, 278.4, 0, 11])
typing.slide.push([OUTRO, OUTRO, 0, 0], [278.6, 280.6, 0, 5.5])
cues[cues.length - 1].fadeOut = 2.5

// ---- the dancers ----
// who is on which stage when (dancers.js): [t, stage, count, seconds to get there]
const crowd = [
  [ALONE - .6, 'wall1', 1, 1.8],
  [55.6, 'wall1', 2, 3], [DROP1 + 15.6, 'wall1', 3, 3], [79.06, 'wall1', 4, 3], [95.16, 'wall1', 5, 3], [HOOK, 'wall1', 6, 2],
  [HOOK2, 'wall2', 1, 2], [HOOK2 + 7.8, 'wall4', 1, 2],
  [STOP2, 'wall1', 0, 1.6], [STOP2 + .4, 'wall2', 0, 1.2], [STOP2 + .4, 'wall4', 0, 1.2],
  [BSOLO - .9, 'hero', 1, 1.5],
  // THE SPILL: everyone, everywhere, as the wave from the hero reaches them (dancers.js gates them on it)
  [SPILL, 'hero', 0, .5],
  ...['wall1', 'wall2', 'wall4', 'block3', 'seats', 'wall5', 'wall3'].map(s => [SPILL, s, 'max', .01]),
  // the outro: the room empties stage by stage, the wall1 pulls back in to the one dancer
  [270.2, 'block3', 0, 2], [271.2, 'seats', 0, 2], [272.2, 'wall5', 0, 2], [273.2, 'wall3', 0, 2], [274.2, 'wall4', 0, 1.6], [275, 'wall2', 0, 1.6],
  [275.6, 'wall1', 1, 4.5],
]
const moves = [
  [0, 'sway'], [FULL, 'step'], [STOP1, 'lost'], [WAKE, 'sway'], [RISE1, 'open'],
  [DROP1, 'step'], [79.06, 'groove'], [95.16, 'step'], [105.88, 'sway'], [108.3, 'open'],
  [HOOK, 'groove'], [HOOK2, 'hands'], [132.8, 'groove'], [STOP2, 'lost'],
  [BSOLO, 'reach'], [157.3, 'sway'], [RISE2, 'open'],
  [SPILL, 'hands'], [188.3, 'step'], [SWELL, 'open'], [G2, 'groove'], [G3, 'step'], [228.32, 'groove'],
  [FINALE, 'hands'], [257.6, 'groove'], [OUTRO, 'step'], [276.4, 'sway'], [END, 'lost'],
]
// how they're drawn: [t, look (0 silhouette of light, 1 line figure), halation]
const looks = [[0, 0, 1], [G2, .85, .8], [G3, 0, 1], [FINALE, 0, 1.3], [OUTRO, .2, 1]]
// the tide (fraction of the room's height from the bottom; 'floor' = the line the wall1's dancers stand on) and
// the water in the hero: [t, level, waves]
const tide = [
  [0, 0, .3], [ALONE, .035, .4], [STOP1, .05, .3], [WAKE, .11, .5], [DROP1 - .3, 'floor', 1], [DROP1 + 1.5, 'floor+.03', 1.4],
  [DROP1 + 4, 'floor', 1.1], [HOOK, 'floor+.015', 1.4], [STOP2, 'floor', 1], [STOP2 + 1.8, 0, .3],
  [BUILD2, 0, .3], [RISE2, 'floor-.12', .9], [SPILL - .2, 'floor', 1.2], [SPILL + 1.5, 'floor+.04', 1.6], [SPILL + 5, 'floor', 1.2],
  [SWELL, 'floor', 1.2], [G2 - .3, 'floor+.07', 1.6], [G2 + 2, 'floor', 1.2], [FREEZE, 'floor', .4], [G3, 'floor', 1.2],
  [FINALE, 'floor+.02', 1.6], [OUTRO, 'floor', 1.2], [275, .06, .5], [D, 0, .2],
]
const vessel = [
  [0, .14, .5], [DROP1, .3, 1], [STOP2, .3, 1], [BSOLO, .05, .6], [BUILD2, .9, 1], [SPILL - .3, 1.02, 1.3], [SPILL + 1, .45, 1],
  [SOLOS, .45, 1], [FINALE, .62, 1.2], [END, .35, .6], [D, .2, .4],
]

const ALL = 255, HERO = 1, WALL1 = 2
// (one dancer cue at a time, so the shader holds the dancers once; the crowd timeline decides who is visible)
cue('marea_dancer', ['wall1', 'wall2', 'wall4'], ALONE - 1, BSOLO, {params: {stages: WALL1 + 4 + 8}, colors: AMBER, fadeIn: .5, fadeOut: .3})
// THE HERO SOLO: she's alone in the hero as the tide fills it; everything else is black
cue('marea_dancer', ['hero'], BSOLO, BUILD2, {params: {stages: HERO}, colors: AMBER, solo: true, fadeIn: .8, fadeOut: .05})
cue('marea_tide', ['hero'], BSOLO, BUILD2, {params: {depth: -1}, colors: SEA, solo: true, fadeIn: .8, fadeOut: .05})
// from the overflow on, every stage: before the spill only the hero has anyone in it
cue('marea_dancer', 'all', BUILD2, SOLOS, {params: {stages: ALL}, colors: AMBER, fadeIn: .05, fadeOut: .2})
cue('marea_dancer', 'all', SOLOS_END + .3, D, {params: {stages: ALL}, colors: AMBER, fadeIn: .3, fadeOut: 2.5})

// the tide across the room, and in the hero its own water all night (the tide in a hero); one cue at a time
cue('marea_tide', 'all', 0, BSOLO, {params: {depth: 1}, colors: SEA, fadeIn: 3, fadeOut: .05})
cue('marea_tide', 'all', BUILD2, SOLOS_END, {params: {depth: 1}, colors: SEA, fadeIn: .05, fadeOut: .05})
cue('marea_tide', 'all', FINALE, D, {params: {depth: 1}, colors: SEA, fadeIn: .05, fadeOut: 3})

// OPENING 0-4.4: a sodium streetlamp strikes up red and warms to amber over the wall1; she steps into its light
cue('marea_leak', ['wall1'], .2, DROP1, {params: {mode: 0, x: .5, y: .06, size: .5}, colors: LAMP, gate: 'energy', fadeIn: .05, fadeOut: 1.2})

// BREAKDOWN 1 16.6-47.8 "we've lost dancing": she stops; rain on the window wall; water light low in the room
cue('rain', ['wall2', 'wall4'], STOP1 + 1, DROP1, {params: {speed: .55, density: .55}, colors: RAIN, intensity: .8, fadeIn: 4, fadeOut: .4})
cue('caustics', ['wall3', 'block3', 'wall5', 'ledge1', 'ledge2', 'seat1'], STOP1 + 2, DROP1, {params: {scale: 1.2, speed: .45}, colors: DEEP, intensity: .75, fadeIn: 5, fadeOut: .3})

// DROP 1 47.8: a warm light leak burns across the room; the dancers on the water; dust in the light; rings on the seats
cue('marea_leak', 'all', DROP1 - .2, DROP1 + 5, {params: {mode: 1, x: 0.54, size: 5}, colors: LAMP, fadeIn: .2, fadeOut: 1})
// (dust ends at the pre-hook dip, where s1's streetlamp strikes up: one film-light cue at a time keeps the shader small)
cue('marea_leak', ['wall2', 'wall4', 'wall3'], DROP1, 104.4, {params: {mode: 2, x: .75, size: 39}, colors: DUST, fadeIn: 2, fadeOut: .4})
// THE HOOK 111.7-141.4: the words come back on the chopped vocal; rose aurora round the slab; she gets company on the walls
cue('aurora', ['wall1'], HOOK, STOP2, {params: {speed: 1.1}, colors: ROSE, intensity: .7, fadeIn: 4, fadeOut: .8})
cue('marea_leak', ['ledge1', 'ledge2', 'block3'], HOOK2, STOP2, {params: {mode: 2, x: .7, size: 36}, colors: DUST, fadeIn: 2, fadeOut: .8})

// BUILD 2 163.2-172.6: the hero overflows; water light climbs the walls; the words are typed once more
cue('caustics', WALLS.concat(['wall1', 'seat1']), BUILD2 + .2, SPILL + .3, {params: {scale: 1.1, speed: .6}, colors: DEEP, intensity: .7, fadeIn: 4, fadeOut: .3})
// THE SPILL 172.6: one wave of water light rushes out of the hero and every wall fills with dancers
cue('marea_surge', 'all', SPILL, SPILL + 4.5, {src: 'hero', params: {speed: 700, width: 24, fade: 2.2}, colors: ['#3d8bff', '#7fdcff', '#ffbf6e'], fadeIn: .02, fadeOut: .8})
// SWELL 199.9: arms open, another light leak
cue('marea_leak', 'all', SWELL - .3, G2 + 2, {params: {mode: 1, x: 0.48, size: 6}, colors: ROSE, fadeIn: .5, fadeOut: 1.2})
// G2 204.4: line figures, dust in the light
cue('marea_leak', ['ledge1', 'ledge2', 'block2'], G2, FREEZE, {params: {mode: 2, x: .7, size: 33}, colors: DUST})
// THE FREEZE 217.6-221.5: everyone stops mid-move; the film sticks in the gate and melts; grain thickens (dancers.js)
cue('melt', ['wall3', 'wall2', 'wall4', 'ledge1', 'ledge2', 'wall1'], FREEZE, G3, {params: {amount: .3}, colors: ['#ff8a2a', '#c8243a', '#ffa947'], fadeIn: .15, fadeOut: .3})
cue('marea_leak', 'all', FREEZE, G3 + .5, {params: {mode: 1, x: 0.60, size: 4.5}, colors: LAMP, fadeIn: .2, fadeOut: .6})
// G3 221.5: silhouettes again, ripples on the seats
// OBJECT SOLOS 235.2-248.3 (stage layer, index.js), then one beat of the hero alone, full of light
cue('marea_tide', ['hero'], SOLOS_END, FINALE, {params: {depth: -1}, colors: ['#ffa53a', '#ffd9a0', '#ffe3b3'], solo: true, fadeIn: .05, fadeOut: .05, intensity: 2.2})
// FINALE 248.8-266.9: the whole room moves: rose aurora, dust, a last light leak
cue('marea_leak', 'all', FINALE - .2, FINALE + 6, {params: {mode: 1, x: 0.60, size: 6}, colors: ROSE, fadeIn: .2, fadeOut: 1})
cue('aurora', ['wall1', 'wall2'], FINALE, OUTRO2, {params: {speed: 1.3}, colors: ROSE, intensity: .75, fadeIn: 1.5, fadeOut: 2})
cue('marea_leak', ['block2', 'top3'], FINALE, OUTRO2, {params: {mode: 2, x: .7, size: 36}, colors: DUST, fadeOut: 2})
// OUTRO 266.9: the room empties, the streetlamp comes back over the one dancer left; "dancing" stays
cue('marea_leak', ['wall1'], 275.5, D, {params: {mode: 0, x: .5, y: .06, size: .5}, colors: LAMP, intensity: .75, fadeIn: 2, fadeOut: 3})

const sections = [['streetlamp', 0, ALONE], ['alone', ALONE, STOP1], ["we've lost dancing", STOP1, WAKE], ['the tide rises', WAKE, DROP1],
  ['the tide comes in', DROP1, HOOK], ['the hook', HOOK, STOP2], ['the hero', STOP2, BUILD2], ['overflow', BUILD2, SPILL],
  ['the spill', SPILL, SWELL], ['swell', SWELL, G2], ['line figures', G2, FREEZE], ['freeze', FREEZE, G3], ['the room', G3, SOLOS],
  ['solos', SOLOS, FINALE], ['everyone', FINALE, OUTRO], ['alone again', OUTRO, D]].map(([name, from, to]) => ({name, from, to}))
writeFileSync('shows/marea/recipe.base.json', JSON.stringify({title: 'Marea', text: TEXT, seed: 122, duration: D, colors: AMBER,
  sections, solo: [BSOLO, BUILD2], crowd, moves, looks, tide, vessel, spill: {at: SPILL, speed: 700}, freeze: [[FREEZE, G3]], typing, cues}, null, 1))
console.log(cues.length + ' cues, ' + new Set(cues.map(c => c.fx)).size + ' effects; typed keys: ' + typing.keys.length)
