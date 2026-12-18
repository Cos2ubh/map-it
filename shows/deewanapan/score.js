// Timeline for "Deewanapan" — Susheela Raman, "Ye Meera Divanapan Hai" (YouTube, 214.86 s, ~94 BPM).
// The sound comes from YouTube (tools/ytsync.mjs keeps this silent show on the video's clock).
// Beats / drums / vocal curve come from a silent analysis pass (tools/yt.mjs analyze ->
// tools/analyze_features.py): only music features were stored, never the audio.
import song from './song.json'
import drums from './drums.json'
export {song, drums}
export const DURATION = 214.86

export const SCENES = {
  dark:    [0, 22.75],      // a lamp in the hero, fireflies wake, the jharokha draws, the title writes itself
  inhale:  [22.75, 24.64],  // every light is pulled into the hero; blackout
  wake:    [24.64, 26.3],   // the drop hit: shockwave, ink erupts
  search:  [26.3, 60.3],    // the lovers wander object to object, apart; heartbeat, ripples, henna
  circle:  [60.3, 92.35],   // they find each other and circle; vines grow, the block1 jali turns
  call:    [92.35, 113.62], // the voice alone: the lovers dive into the hero (20 s hero solo)
  hush:    [113.62, 114.88],// silence: the hero swells white
  suroor:  [114.88, 147.2], // the hero bursts; intoxication: the room sways, the wall1 turns kaleidoscope
  junoon:  [147.2, 168.4],  // binary-star orbit round the slab, petals rain
  pagal:   [168.4, 196.3],  // the madness: stained glass everywhere, flashing on the snare
  sukoon:  [196.3, 214.86], // peace: silence, the last phrase, the lovers merge into the lamp, it goes out
}
export const ORDER = Object.keys(SCENES)
export const DROP = 24.64, GROOVE = 26.3, BURST = 114.88, MERGE = 202.75, LAST_SILENCE = [198.6, 199.85], FADE = 208.3
export const BSOLO = [93.62, 113.62]

/* global __LAYOUT__ */
const layout = __LAYOUT__
export const NAMES = ['wall1', 'door', 'wall3', 'slab', 'wall5', 'ledge1', 'ledge2', 'block3', 'block1', 'seat1', 'seat2',
  'seat3', 'hero', 'wall2', 'wall4', 'block2', 'top3', 'top1', 'top2', 'slab2', 'block4']
export const ID = Object.fromEntries(NAMES.map(n => [n, layout.surfaces.find(s => s.name === n)?.id ?? 0]))
if (!ID.wall1) ID.wall1 = ID.door   // no wall1 in the room: the door is the big canvas now
if (!ID.seat2) ID.seat2 = ID.seat1   // only the seats arm is in the light now
if (!ID.seat3) ID.seat3 = ID.seat1
export const MAX_ID = Math.max(22, ...layout.surfaces.map(s => s.id)) + 1
export {layout}

const smooth = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }
export function presence(name, t, fade = .6) {
  const [a, b] = SCENES[name]
  return Math.min(smooth((t - a + fade / 2) / fade), smooth((b - t + fade / 2) / fade))
}
const R = song.rate, NF = song.energy.length
function lerpArr(arr, t) {
  const x = Math.min(Math.max(t * R, 0), NF - 1.001), i = Math.floor(x), f = x - i
  return arr[i] + (arr[i + 1] - arr[i]) * f
}
export const energyAt = t => lerpArr(song.energy, t)
export const vocalAt = t => lerpArr(song.vocal, t)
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
  const next = B[lo + 1] ?? B[lo] + .64, period = next - B[lo]
  return {index: lo, frac: Math.min(1, (t - B[lo]) / period), period}
}
// most recent hits at or before t (newest first): [time, strength, index]
export function recentHits(list, t, win, count, minS = 0) {
  let lo = 0, hi = list.length
  while (lo < hi) { const m = (lo + hi) >> 1; if (list[m][0] <= t) lo = m + 1; else hi = m }
  const out = []
  for (let i = lo - 1; i >= 0 && out.length < count && t - list[i][0] < win; i--) if (list[i][1] >= minS) out.push([list[i][0], list[i][1], i])
  return out
}
