// Shared timeline for light and sound ("BREAKOUT", v5). Pure functions of time: seek-safe.
export const BPM = 120
export const BEAT = 60 / BPM          // 0.5 s
export const BAR = 4 * BEAT           // 2 s
export const DURATION = 240           // 120 bars

export const SECTIONS = {
  boot:   [0, 8],      // block1 powers on, symbols, heartbeat, slab ignites
  scan:   [8, 16],     // laser sweeps, wireframe of every object
  portal: [16, 32],    // tunnel into the slab, rib equaliser
  drop1:  [32, 48],    // shockwaves ripple the room, wall5 punch out, cushions bounce
  brk:    [48, 64],    // wall1 burns to a starfield, lava cracks in the wall3
  build:  [64, 72],    // tremble + accelerating strobe, riser
  drop2:  [72, 104],   // shatter + rebuild, strobe cuts, everything
  outro:  [104, 120],  // wireframes fade, portal closes, block1 off
}
export const ORDER = ['boot', 'scan', 'portal', 'drop1', 'brk', 'build', 'drop2', 'outro']

// Surface ids from the measured layout, which build.js injects as __LAYOUT__
/* global __LAYOUT__ */
const layout = __LAYOUT__
export const NAMES = ['wall1', 'door', 'wall3', 'slab', 'wall5', 'ledge1', 'ledge2', 'block3', 'block1', 'seat1', 'seat2', 'seat3', 'hero']
export const ID = Object.fromEntries(NAMES.map(n => [n, layout.surfaces.find(s => s.name === n)?.id ?? 0]))
if (!ID.wall1) ID.wall1 = ID.door   // no wall1 in the room: the door is the big canvas now
if (!ID.seat2) ID.seat2 = ID.seat1   // only the seats arm is in the light now
if (!ID.seat3) ID.seat3 = ID.seat1
export const MAX_ID = Math.max(12, ...layout.surfaces.map(s => s.id)) + 1

export const BLOCK1_SYMBOLS = [2, 3, 4, 5]     // bars: triangle, circle, cross, square
export const SLAB_ON = 7                     // slab bezel ignites
export const IMPACTS = [16, 32, 72, 104]   // big hits (sound + light)
export const SHATTER = [72, 80]            // [break, rebuilt-by] bars — the hero detonates it
export const HERO_BLAST = 72
// The scan locks onto one object at a time (top to bottom)
export const SCAN_ORDER = ['slab', 'wall3', 'ledge1', 'wall1', 'block1', 'wall5', 'ledge2', 'seat2', 'seat3', 'seat1', 'block3', 'hero']
// Strobe cuts in drop2 (80–88): one object per 8th note
export const STROBE_ORDER = ['slab', 'seat2', 'block1', 'wall1', 'wall5', 'seat3', 'ledge1', 'wall3',
  'block3', 'hero', 'seat1', 'ledge2', 'wall1', 'block1', 'slab', 'hero', 'seat3', 'wall5']

const smooth = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }
export function presence(name, bars, fade = .5) {
  const [a, b] = SECTIONS[name]
  return Math.min(smooth((bars - a + fade / 2) / fade), smooth((b - bars + fade / 2) / fade))
}
export const inSec = (name, bars) => bars >= SECTIONS[name][0] && bars < SECTIONS[name][1]
export const kickOn = bars => inSec('portal', bars) || inSec('drop1', bars) || inSec('drop2', bars)
