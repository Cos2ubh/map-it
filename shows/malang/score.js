// Timeline for "Malang" (v7), built on the owner's second track (show/track.mp3, 287.39 s, ~78 BPM).
// Beats, accents, energy and bands come from tools/analyze.py (show/song.json).
import song from './song.json'
export {song}
export const DURATION = 287.39

export const SCENES = {
  intro:   [0, 13.2],       // the bottle awakens, light pours out of it onto the curtain
  verse:   [13.2, 72.2],    // moonlit sea, lighthouse sweeps, tide on the sofa
  chorus:  [72.2, 114.2],   // big breaking waves, waves wash the cushions
  calm:    [114.2, 124],    // pauses: blackout, the bottle blinks
  storm:   [124, 163],      // lightning, rain, whirlpool round the TV
  stops:   [163, 172.2],    // stop–start blackouts
  lift:    [172.2, 185.2],  // the sea swells back
  bridge:  [185.2, 209.8],  // underwater: the waterline rises over the whole room
  final:   [209.8, 274.4],  // surface breaks: sunrise, golden sea; peak burst + giant wave
  outro:   [274.4, 287.39], // dusk, lighthouse slows, bottle is the last light
}
export const ORDER = ['intro', 'verse', 'chorus', 'calm', 'storm', 'stops', 'lift', 'bridge', 'final', 'outro']
export const GAPS = [[114.2, 114.8], [118.75, 119.95], [122.25, 123.6], [163.0, 163.55], [163.95, 165.3],
  [169.15, 169.7], [170.75, 171.55]]
export const PEAK = 248.94          // bottle bursts, giant wave crashes (on the beat nearest the energy peak)
export const SURFACE = 209.8        // the underwater bridge breaks the surface
export const CHORUS_IN = 72.2
export const BSOLO = [185.78, 205.78]  // 20 s bottle-only solo in the quiet bridge: a ship in a bottle

/* global __LAYOUT__ */
const layout = __LAYOUT__
export const NAMES = ['curtain', 'door', 'marble', 'tv', 'slats', 'shelf1', 'shelf2', 'cabinet', 'ps', 'sofaseat', 'sofaback1',
  'sofaback2', 'bottle', 'leftwall', 'pillar', 'subwoofer', 'glass', 'flowers', 'vase', 'mac', 'controller']
export const ID = Object.fromEntries(NAMES.map(n => [n, layout.surfaces.find(s => s.name === n)?.id ?? 0]))
if (!ID.curtain) ID.curtain = ID.door   // no curtain in the room: the door is the big canvas now
if (!ID.sofaback1) ID.sofaback1 = ID.sofaseat   // only the sofa arm is in the light now
if (!ID.sofaback2) ID.sofaback2 = ID.sofaseat
export const MAX_ID = Math.max(20, ...layout.surfaces.map(s => s.id)) + 1
export {layout}

const smooth = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }
export function presence(name, t, fade = 1.5) {
  const [a, b] = SCENES[name]
  return Math.min(smooth((t - a + fade / 2) / fade), smooth((b - t + fade / 2) / fade))
}
const R = song.rate, NF = song.energy.length
function lerpArr(arr, t) {
  const x = Math.min(Math.max(t * R, 0), NF - 1.001), i = Math.floor(x), f = x - i
  return arr[i] + (arr[i + 1] - arr[i]) * f
}
export const energyAt = t => lerpArr(song.energy, t)
export function bandsAt(t, out) {
  const x = Math.min(Math.max(t * R, 0), NF - 1.001), i = Math.floor(x), f = x - i
  const a = song.bands[i], b = song.bands[i + 1]
  for (let k = 0; k < out.length; k++) out[k] = a[k] + (b[k] - a[k]) * f
}
export function beatAt(t) {
  const B = song.beats
  if (t < B[0]) return {index: -1, frac: 0, period: B[1] - B[0]}
  let lo = 0, hi = B.length - 1
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (B[m] <= t) lo = m; else hi = m - 1 }
  const next = B[lo + 1] ?? B[lo] + .766, period = next - B[lo]
  return {index: lo, frac: Math.min(1, (t - B[lo]) / period), period}
}
export function recentAccents(t, minV, count) {
  const A = song.accents, out = []
  let lo = 0, hi = A.length
  while (lo < hi) { const m = (lo + hi) >> 1; if (A[m][0] <= t) lo = m + 1; else hi = m }
  for (let i = lo - 1; i >= 0 && out.length < count && t - A[i][0] < 3; i--) if (A[i][1] >= minV) out.push(A[i])
  return out
}
