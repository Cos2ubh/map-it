// Timeline for "Sanson Ki Mala" (v6). Times are seconds in the owner's track (show/track.mp3);
// beats, accents, energy and bands come from tools/analyze.py (show/song.json).
import song from './song.json'
export {song}
export const DURATION = 188.15

// Scenes (seconds). Edges taken from the measured loudness curve.
export const SCENES = {
  breath:   [0, 7],        // darkness, the diya lights
  alaap:    [7, 26.5],     // the mala of beads appears and starts counting
  verse:    [26.5, 66.8],  // liquid gold veins, rose petals, saffron equaliser
  chorus:   [66.8, 118.5], // whirling spirals, ripples on drum hits, cushions bounce
  breakdn:  [118.5, 141],  // blackouts on the silences, flames on the curtain
  finale:   [141, 171],    // petal burst + rebuild, mandala portal, full colour
  outro:    [171, 188.15], // mala slows, fade to the diya, diya out
}
export const ORDER = ['breath', 'alaap', 'verse', 'chorus', 'breakdn', 'finale', 'outro']
// Near-silences where the light cuts to the diya alone
export const GAPS = [[120.6, 122.7], [125.9, 127.35], [138.55, 140.3], [172.95, 175.25], [177.15, 179.65], [181.85, 188.15]]
export const BURST = 141.0               // final chorus slams back: petals burst
export const CHORUS_IN = 66.8
export const BSOLO = [121.0, 141.0]     // 20 s bottle-only solo: the diya alone, ending on the burst

/* global __LAYOUT__ */
const layout = __LAYOUT__
export const NAMES = ['curtain', 'door', 'marble', 'tv', 'slats', 'shelf1', 'shelf2', 'cabinet', 'ps', 'sofaseat', 'sofaback1', 'sofaback2', 'bottle', 'mac', 'controller']
export const ID = Object.fromEntries(NAMES.map(n => [n, layout.surfaces.find(s => s.name === n)?.id ?? 0]))
if (!ID.curtain) ID.curtain = ID.door   // no curtain in the room: the door is the big canvas now
if (!ID.sofaback1) ID.sofaback1 = ID.sofaseat   // only the sofa arm is in the light now
if (!ID.sofaback2) ID.sofaback2 = ID.sofaseat
export const MAX_ID = Math.max(12, ...layout.surfaces.map(s => s.id)) + 1

const smooth = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }
export function presence(name, t, fade = 1.2) {
  const [a, b] = SCENES[name]
  return Math.min(smooth((t - a + fade / 2) / fade), smooth((b - t + fade / 2) / fade))
}

// Song curves at time t (20 Hz frames, linear interpolation)
const R = song.rate, NF = song.energy.length
function lerpArr(arr, t) {
  const x = Math.min(Math.max(t * R, 0), NF - 1.001), i = Math.floor(x), f = x - i
  return arr[i] + (arr[i + 1] - arr[i]) * f
}
export const energyAt = t => lerpArr(song.energy, t)
export const fluxAt = t => lerpArr(song.flux, t)
export function bandsAt(t, out) {
  const x = Math.min(Math.max(t * R, 0), NF - 1.001), i = Math.floor(x), f = x - i
  const a = song.bands[i], b = song.bands[i + 1]
  for (let k = 0; k < out.length; k++) out[k] = a[k] + (b[k] - a[k]) * f
}
// Beat position: index + fraction (seek-safe, binary search)
export function beatAt(t) {
  const B = song.beats
  if (t < B[0]) return {index: -1, frac: 0, period: B[1] - B[0]}
  let lo = 0, hi = B.length - 1
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (B[m] <= t) lo = m; else hi = m - 1 }
  const next = B[lo + 1] ?? B[lo] + .627, period = next - B[lo]
  return {index: lo, frac: Math.min(1, (t - B[lo]) / period), period}
}
// Most recent accents (time, strength) at or before t
export function recentAccents(t, minV, count) {
  const A = song.accents, out = []
  let lo = 0, hi = A.length
  while (lo < hi) { const m = (lo + hi) >> 1; if (A[m][0] <= t) lo = m + 1; else hi = m }
  for (let i = lo - 1; i >= 0 && out.length < count && t - A[i][0] < 3; i--) if (A[i][1] >= minV) out.push(A[i])
  return out
}
