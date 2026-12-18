// Timeline for "Taar Bijli" (v8): the owner's third track (show/track.mp3, 412.87 s, ~100 BPM,
// from Gangs of Wasseypur). Beats/energy/bands from tools/analyze.py (song.json); gunshots from
// tools/gunshots.py (shots.json).
import song from './song.json'
import shots from './shots.json'
import drums from './drums.json'          // kick / snare / hi-hat hits from tools/drums.py
export {song, shots, drums}
export const DURATION = 412.87

export const SCENES = {
  intro:     [0, 13.4],       // coal dark, train headlamp, marquee bulbs warm up, WASSEYPUR sign
  electric:  [13.4, 58.4],    // marquee chase, neon frames from the TV, arcs between objects
  build:     [58.4, 88.9],    // strobes join
  rampage:   [88.9, 131.3],   // everything; the coal train thunders past
  standoff:  [131.3, 133.8],  // dark, red marquee; two shots; the bottle gets shot
  groove:    [133.8, 175.9],  // drop: electric storm
  peak:      [175.9, 237.4],  // dance-floor sofa, neon EQ bars on the curtain
  warzone:   [237.4, 268.8],  // tremble, rising embers
  machinegun:[268.8, 275],    // strafing burst
  rampage2:  [275, 331.4],
  finale:    [331.4, 405.5],  // coal-brick shatter + rebuild, flat out
  powercut:  [405.5, 412.87], // "bijli gayi": lights flicker and die
}
export const ORDER = Object.keys(SCENES)
export const GAPS = [[84.0, 85.5], [86.7, 88.3], [170.8, 171.8], [172.7, 173.8], [235.8, 237.4], [268.8, 270.3], [285.6, 286.6]]
export const STANDOFF = [131.3, 133.75]
export const BOTTLE_SHOT = 132.76           // the strongest isolated gunshot
export const MG = [269.9, 274.2]            // machine-gun burst
export const SHATTER = 331.4
export const TRAINS = [[3.5, 12.5], [100.5, 105], [288.7, 293.5], [378, 383]]
export const POWERCUT = 405.5
// v10 set pieces
export const SCAN = [.5, 7.5]              // intro: a laser scan line draws every object in wireframe
export const TRACER = [132.3, 132.76]      // bullet-time: the tracer round flies into the bottle
export const TITLES = [133.8, 175.9]       // TAAR BIJLI slams onto the curtain at the drop and the peak
export const LEVITATE = [[133.8, 150.67], [275, 296]]   // the TV lifts off the wall on every big kick
export const LASERS = [[175.9, 237.4], [345, 400]]      // laser fans from the bottle and the PS5
export const MELT = [237.4, 268.8]         // heat haze: the room wobbles
export const FIREWORKS = [341, 403]
export const BSOLO = [150.67, 170.8]       // 20 s bottle-only solo: the shot bottle comes back to life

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
export function presence(name, t, fade = 1) {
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
  if (t < B[0]) return {index: -1, frac: 0, period: B[1] - B[0], next: B[0]}
  let lo = 0, hi = B.length - 1
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (B[m] <= t) lo = m; else hi = m - 1 }
  const next = B[lo + 1] ?? B[lo] + .6, period = next - B[lo]
  return {index: lo, frac: Math.min(1, (t - B[lo]) / period), period, next}
}
// Shots at or before t within `win` seconds, newest first
export function recentShots(t, win, count) {
  let lo = 0, hi = shots.length
  while (lo < hi) { const m = (lo + hi) >> 1; if (shots[m][0] <= t) lo = m + 1; else hi = m }
  const out = []
  for (let i = lo - 1; i >= 0 && out.length < count && t - shots[i][0] < win; i--) out.push([...shots[i], i])
  return out
}
