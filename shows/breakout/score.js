// Shared timeline for light and sound ("BREAKOUT", v5). Pure functions of time: seek-safe.
export const BPM = 120
export const BEAT = 60 / BPM          // 0.5 s
export const BAR = 4 * BEAT           // 2 s
export const DURATION = 240           // 120 bars

export const SECTIONS = {
  boot:   [0, 8],      // console powers on, symbols, heartbeat, TV ignites
  scan:   [8, 16],     // laser sweeps, wireframe of every object
  portal: [16, 32],    // tunnel into the TV, slat equaliser
  drop1:  [32, 48],    // shockwaves ripple the room, slats punch out, cushions bounce
  brk:    [48, 64],    // curtain burns to a starfield, lava cracks in the marble
  build:  [64, 72],    // tremble + accelerating strobe, riser
  drop2:  [72, 104],   // shatter + rebuild, strobe cuts, everything
  outro:  [104, 120],  // wireframes fade, portal closes, console off
}
export const ORDER = ['boot', 'scan', 'portal', 'drop1', 'brk', 'build', 'drop2', 'outro']

// Surface ids from the measured layout, which build.js injects as __LAYOUT__
/* global __LAYOUT__ */
const layout = __LAYOUT__
export const NAMES = ['curtain', 'door', 'marble', 'tv', 'slats', 'shelf1', 'shelf2', 'cabinet', 'ps', 'sofaseat', 'sofaback1', 'sofaback2', 'bottle']
export const ID = Object.fromEntries(NAMES.map(n => [n, layout.surfaces.find(s => s.name === n)?.id ?? 0]))
if (!ID.curtain) ID.curtain = ID.door   // no curtain in the room: the door is the big canvas now
if (!ID.sofaback1) ID.sofaback1 = ID.sofaseat   // only the sofa arm is in the light now
if (!ID.sofaback2) ID.sofaback2 = ID.sofaseat
export const MAX_ID = Math.max(12, ...layout.surfaces.map(s => s.id)) + 1

export const PS_SYMBOLS = [2, 3, 4, 5]     // bars: triangle, circle, cross, square
export const TV_ON = 7                     // TV bezel ignites
export const IMPACTS = [16, 32, 72, 104]   // big hits (sound + light)
export const SHATTER = [72, 80]            // [break, rebuilt-by] bars — the bottle detonates it
export const BOTTLE_BLAST = 72
// The scan locks onto one object at a time (top to bottom)
export const SCAN_ORDER = ['tv', 'marble', 'shelf1', 'curtain', 'ps', 'slats', 'shelf2', 'sofaback1', 'sofaback2', 'sofaseat', 'cabinet', 'bottle']
// Strobe cuts in drop2 (80–88): one object per 8th note
export const STROBE_ORDER = ['tv', 'sofaback1', 'ps', 'curtain', 'slats', 'sofaback2', 'shelf1', 'marble',
  'cabinet', 'bottle', 'sofaseat', 'shelf2', 'curtain', 'ps', 'tv', 'bottle', 'sofaback2', 'slats']

const smooth = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }
export function presence(name, bars, fade = .5) {
  const [a, b] = SECTIONS[name]
  return Math.min(smooth((bars - a + fade / 2) / fade), smooth((b - bars + fade / 2) / fade))
}
export const inSec = (name, bars) => bars >= SECTIONS[name][0] && bars < SECTIONS[name][1]
export const kickOn = bars => inSec('portal', bars) || inSec('drop1', bars) || inSec('drop2', bars)
