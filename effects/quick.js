// A whole show from a song's analysis, out of the effects library: the analysis' sections become
// scenes, each scene gets a set of effects picked for its energy, the biggest lift gets a shockwave,
// the calmest 20 s in the middle becomes a bottle solo, and the bottle is a lamp from start to end.
// The result is a recipe (see compose.js) that can be edited by hand afterwards.
import {musicDrivers} from './core.js'

export const PALETTES = {
  rose: ['#fb7185', '#fbbf24', '#7c3aed'], ember: ['#f97316', '#facc15', '#dc2626'], ocean: ['#38bdf8', '#14b8a6', '#1e40af'],
  jewel: ['#a855f7', '#22d3ee', '#f43f5e'], saffron: ['#fbbf24', '#f97316', '#be123c'], neon: ['#22d3ee', '#a855f7', '#84cc16'],
  aurora: ['#34d399', '#60a5fa', '#c084fc'], dusk: ['#f472b6', '#818cf8', '#fb923c'],
}

// effect sets per energy level; consecutive scenes rotate through them so they don't repeat
const SETS = [
  [ // calm
    [{fx: 'ink', on: ['curtain']}, {fx: 'glow', on: ['furniture'], intensity: .5}, {fx: 'fireflies', on: 'all', intensity: .8}],
    [{fx: 'aurora', on: ['curtain', 'leftwall']}, {fx: 'relight', on: 'all', intensity: .6}, {fx: 'stars', on: ['walls'], intensity: .8}],
    [{fx: 'waves', on: ['curtain']}, {fx: 'ripples', on: ['sofa', 'marble'], intensity: .7}, {fx: 'relight', on: ['furniture'], intensity: .5}],
  ],
  [ // flowing
    [{fx: 'kaleido', on: ['curtain']}, {fx: 'chase', on: 'all', intensity: .8}, {fx: 'jali', on: ['cabinet', 'ps', 'shelf1', 'shelf2']}],
    [{fx: 'plasma', on: ['walls'], intensity: .7}, {fx: 'outline', on: 'all'}, {fx: 'veins', on: ['marble', 'cabinet']}],
    [{fx: 'glass', on: ['leftwall', 'pillar', 'marble', 'furniture'], intensity: .8}, {fx: 'pulse', on: ['sofa', 'screens']},
      {fx: 'petals', on: ['leftwall', 'pillar'], intensity: .8}, {fx: 'panels', on: ['door'], intensity: .9}],
  ],
  [ // peak
    [{fx: 'eq', on: ['curtain']}, {fx: 'outline', on: 'all'}, {fx: 'lasers', on: 'all', src: 'bottle', intensity: .9},
      {fx: 'heartbeat', on: 'all', src: 'sofaseat'}, {fx: 'strobe', on: 'all', intensity: .3}],
    [{fx: 'glass', on: ['leftwall', 'pillar', 'marble', 'furniture']}, {fx: 'chase', on: 'all'}, {fx: 'fireworks', on: 'all'},
      {fx: 'pulse', on: ['sofa', 'furniture']}, {fx: 'panels', on: ['door'], params: {random: 1}}],
    [{fx: 'kaleido', on: ['curtain']}, {fx: 'lasers', on: 'all', src: 'ps', intensity: .9}, {fx: 'glitch', on: ['walls'], intensity: .6},
      {fx: 'pulse', on: 'all', params: {onSnare: 1}, intensity: .6}],
  ],
]
const LEVEL = ['calm', 'flow', 'peak']

export function quickRecipe({song, drums, title, seed = 1, palette}) {
  const music = musicDrivers(song, drums), D = song.duration
  const mean = (a, b) => { let s = 0, n = 0; for (let t = a; t < b; t += .5) { s += music.energyAt(t); n++ } return n ? s / n : 0 }

  // scenes from the analysis' section boundaries, none shorter than 8 s
  const raw = [0, ...music.sections.filter(x => x > 4 && x < D - 4), D].sort((a, b) => a - b)
  const bounds = raw.filter((x, i) => i === 0 || i === raw.length - 1 || x - raw[i - 1] >= 8)
  if (bounds.length > 2 && D - bounds[bounds.length - 2] < 8) bounds.splice(bounds.length - 2, 1)
  const scenes = bounds.slice(0, -1).map((from, i) => ({from, to: bounds[i + 1], energy: mean(from, bounds[i + 1])}))
  const sorted = scenes.map(s => s.energy).sort((a, b) => a - b)
  const lo = sorted[Math.floor(sorted.length / 3)] ?? 0, hi = sorted[Math.floor(sorted.length * 2 / 3)] ?? 1
  scenes.forEach(s => { s.level = s.energy < lo ? 0 : s.energy < hi ? 1 : 2 })

  const bank = Object.values(PALETTES)
  const A = PALETTES[palette] ?? bank[seed % bank.length], B = bank[(seed + 3) % bank.length]
  const cues = []
  cues.push({fx: 'lamp', on: ['bottle'], from: 0, to: D, fadeIn: 3, fadeOut: 4, colors: ['#ff9a3c', A[0], A[1]], intensity: .8})
  cues.push({fx: 'candles', on: ['candles'], from: 0, to: D, fadeIn: 4, fadeOut: 4, colors: ['#ff9a3c', '#ffd27a', '#ffffff'], intensity: .9})
  cues.push({fx: 'scan', on: 'all', from: .3, to: Math.min(14, scenes[0]?.to ?? 14), fadeIn: .2, fadeOut: 2, colors: [A[0], A[1], A[2]]})
  const counts = [0, 0, 0]
  scenes.forEach((s, i) => {
    const sets = SETS[s.level], set = sets[(counts[s.level]++ + seed) % sets.length]
    const last = i === scenes.length - 1
    for (const c of set) cues.push({...c, from: s.from, to: s.to, fadeIn: i === 0 ? 4 : 1.5, fadeOut: last ? 6 : 1.5, colors: i % 2 ? B : A})
  })

  // the biggest lift between scenes: a shockwave from the bottle
  let drop = null, best = .05
  scenes.forEach((s, i) => { if (i && s.energy - scenes[i - 1].energy > best) { best = s.energy - scenes[i - 1].energy; drop = s.from } })
  if (drop !== null) cues.push({fx: 'shock', on: 'all', src: 'bottle', from: drop, to: drop + 3, fadeIn: .05, fadeOut: .6, colors: ['#ffffff', A[0], A[1]]})

  // the bottle solo: the calmest 20 s between 30 % and 75 % of the song
  let solo = null, calm = Infinity
  for (let w = D * .3; w + 20 <= D * .75; w += 1) { const e = mean(w, w + 20); if (e < calm) { calm = e; solo = w } }
  if (solo !== null) {
    solo = Math.round(solo * 10) / 10
    cues.push({fx: 'flame', on: ['bottle'], from: solo, to: solo + 20, fadeIn: 1.5, fadeOut: 1.5, solo: true, colors: ['#ff8a2a', '#ffd27a', '#ffffff']})
    cues.push({fx: 'helix', on: ['bottle'], from: solo + 8, to: solo + 20, fadeIn: 2, fadeOut: 1.5, solo: true, colors: [A[0], A[1], '#ffffff'], intensity: .8})
  }

  const sections = scenes.map((s, i) => ({name: i === 0 ? 'opening' : i === scenes.length - 1 ? 'ending' : LEVEL[s.level], from: s.from, to: s.to}))
  return {title, seed, duration: D, colors: A, sections, solo: solo === null ? null : [solo, solo + 20], cues}
}
