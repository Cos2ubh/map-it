// Section s2 of no-broke-boys: 45.92-117.27 s (drop 1, the breakdown, verse 2, the hero). See .run/brief_sections.md.
// The music (song.json / drums.json): drop 1 lands on beat 98 (45.92) and runs in 16-beat phrases (98, 114, 130, 146);
// each phrase's 16th beat is a push hit (52.79, 60.12, 67.45); beats 127-128 (59.21-60.12) are a vocal break inside the
// drop; the drop cuts at 74.33-74.77. Breakdown 74.77-82.8 with a held vocal, then a snare roll 81.43-82.57 into verse 2.
// Verse 2 (82.8-96.08): a snare figure 88.07-89.44, the bass builds from 90. The hero solo stays 97.27-117.27.
// Slots: every effect keeps the slot count it has in the draft (same-effect cues never overlap; strips <= 2 at once).
import {fx as S2} from './s2-fx.js'
export default function part(base, {from, to, song, drums, owned}) {
  const b = i => +song.beats[i].toFixed(3)
  const off = i => (4 - i % 4) % 4                     // nbb_type "beat": makes beat i the first word (NO)
  const LIME = '#c6ff00', CHROME = '#c9d2dc', STEEL = '#5b6b7d', GUN = '#2a333e'
  const CAT = [LIME, CHROME, LIME], TYPE = [LIME, CHROME, STEEL], CARD = [LIME, CHROME, STEEL]
  const WALL = [LIME, LIME, LIME], MARQ = [LIME, CHROME, LIME], METAL = [STEEL, CHROME, GUN], DOTS = [STEEL, LIME, LIME]
  const cues = []
  const cue = (fx, on, a, z, extra = {}) => cues.push({fx, on, from: +a.toFixed(3), to: +z.toFixed(3), fadeIn: .3, fadeOut: .3, ...extra})
  const CATON = ['block3', 'top3']
  const cat = (move, a, z, extra = {}) => cue('nbb_cat', CATON, a, z, {params: {move}, colors: CAT, fadeIn: .05, fadeOut: .05, ...extra})
  const type = (mode, a, z, params = {}, extra = {}) => cue('nbb_type', ['wall1'], a, z, {params: {mode, y: .5, size: .86, ...params}, colors: TYPE, ...extra})
  const card = (mode, a, z, params = {}, extra = {}) => cue('nbb_card', ['wall1'], a, z, {params: {mode, size: .62, y: .42, tilt: .22, ...params}, colors: CARD, ...extra})
  // (finalizer: the flashes skip the wall1, so the word or the card lands on black)
  const flash = (t, on = ['wall2', 'wall4', 'wall3', 'wall5', 'ledge1', 'ledge2'], amount = 1.4) => cue('pulse', on, t, t + .5, {params: {amount}, colors: [LIME, LIME, LIME], fadeIn: .01, fadeOut: .35})
  const strip = (on, a, z, params, extra = {}) => cue('nbb_strips', [on], a, z, {params, colors: WALL, fadeIn: .02, fadeOut: .05, ...extra})
  const FURN = ['block1', 'ledge1', 'ledge2']

  const D1 = b(98), P2 = b(114), BRK = b(127), HIT = b(129), P4 = b(145), CUT = b(160), BD = b(161)
  const V2 = b(179), V2B = b(195), PRES = b(208), SOLO = 97.27, END = 117.27

  // ---- DROP 1, phrase A+B 45.92-59.21: lime hit on the room; the cat hops arms-up (a spin every 8 beats); one huge
  // word a beat, NO landing on the drop. The walls change look on each 16-beat phrase so it never reads as a loop.
  flash(D1)
  cat(2, D1, BRK)
  type(3, D1, BRK, {y: .5, size: .84, beat: off(98)}, {fadeIn: .02, fadeOut: .05})
  // phrase A: the left wall is a kick meter, the wall4 runs dashes, the wall5 an equaliser, the slab frame glitches on snares
  strip('wall2', D1, b(113), {lines: 18, vertical: 0, mode: 0, width: 1.6})
  strip('wall4', D1, b(113), {lines: 3, vertical: 1, mode: 1, width: 1.8})
  cue('eq', ['wall5'], D1, BRK, {colors: [LIME, CHROME, LIME], intensity: .9, fadeIn: .02, fadeOut: .05})
  cue('glitch', ['wall3'], D1, BRK, {params: {amount: .6}, colors: TYPE, intensity: .75, gate: 'snare', fadeIn: .02, fadeOut: .05})
  // phrase B (from the push hit at 52.79): the left wall turns into upright lines, one scanning across per half beat;
  // the wall4 becomes a kick meter; a lime pulse on the push
  flash(b(113), ['wall2', 'wall4', 'wall5'], 1.2)
  strip('wall2', b(113), BRK, {lines: 14, vertical: 1, mode: 2, width: 2.2})
  strip('wall4', b(113), BRK, {lines: 6, vertical: 0, mode: 0, width: 1.8})

  // ---- THE BREAK 59.21-60.12: the drop holds its breath for two beats. The room drops out; the black card swings in
  // edge-on on the wall1 while the cat sinks low, tail up; the push hit at 60.12 slams everything back.
  cat(9, BRK, HIT)
  card(1, BRK, CUT, {y: .5, size: .62, tilt: .26}, {fadeIn: .4, fadeOut: .05})

  // ---- phrase C 60.12-67.45: lime hit; the cat vogues (a new pose each beat); the card flips every bar under a chrome
  // strip of the words; the left wall runs dashes, the wall4 scans, the wall3 is a fast marquee
  flash(HIT)
  cat(3, HIT, P4)
  type(1, HIT, CUT, {y: .09, size: .5}, {fadeIn: .02, fadeOut: .05})
  strip('wall2', HIT, P4, {lines: 18, vertical: 0, mode: 1, width: 1.6})
  strip('wall4', HIT, P4, {lines: 3, vertical: 1, mode: 2, width: 1.8})
  cue('chase', ['wall3'], HIT, P4, {params: {bulbs: 48, speed: .8}, colors: MARQ, intensity: .65, fadeIn: .02, fadeOut: .05})
  cue('eq', ['wall5'], HIT, CUT, {colors: [LIME, CHROME, LIME], intensity: .9, fadeIn: .02, fadeOut: .05})

  // ---- phrase D 67.45-74.33: the last phrase at full tilt. The cat hops again, the walls stack on the kick, the slab frame
  // glitches on the snare run; the last two bars the wall1 behind the card flashes a dim acid lime on each snare,
  // so the black card stands out as a silhouette; a hard cut at 74.33 into the breakdown
  flash(P4)
  cat(2, P4, CUT)
  strip('wall2', P4, CUT, {lines: 18, vertical: 0, mode: 0, width: 1.6})
  strip('wall4', P4, CUT, {lines: 3, vertical: 1, mode: 1, width: 1.8})
  cue('glitch', ['wall3'], P4, CUT, {params: {amount: .7}, colors: TYPE, intensity: .8, gate: 'snare', fadeIn: .02, fadeOut: .05})
  // (finalizer: the dim lime snare wash behind the card read as an olive fill, additive light can't make a silhouette: dropped)

  // ---- BREAKDOWN 74.33-82.8: black space. The card turns slowly like a product shot, big; the cat glides in slow
  // motion. On the held vocal nothing else; when the beat creeps back (78.68) one wall4 line scans; on the snare roll
  // (81.43) the left wall's upright lines scan twice a beat, the wall4 runs dashes and the slab frame glitches on each snare.
  cat(5, CUT, V2, {fadeIn: .3})
  card(0, CUT, V2, {size: .8, y: .45, tilt: .3}, {fadeIn: 1.6, fadeOut: .25})
  strip('wall4', 78.68, 81.43, {lines: 3, vertical: 1, mode: 2, width: 1.4}, {intensity: .45, fadeIn: 1.5})
  strip('wall4', 81.43, V2, {lines: 3, vertical: 1, mode: 1, width: 1.8}, {intensity: 1})
  strip('wall2', 81.43, V2, {lines: 14, vertical: 1, mode: 2, width: 2.2}, {intensity: 1, fadeIn: .3})
  cue('glitch', ['wall3'], 81.43, V2, {params: {amount: .8}, colors: TYPE, intensity: .85, gate: 'snare', fadeIn: .05, fadeOut: .05})

  // ---- VERSE 2 82.8-96.08: an LED wall of dots under the chrome words; the two-step; the marquee back.
  // First half: fine dots, the phrase sliced on the snares. Second half (90.13, the bass starts building): bigger dots,
  // brighter, the words stamped one a beat, a kick meter rising on the left wall.
  cat(1, V2, PRES)
  cue('led', ['wall1'], V2, V2B, {params: {cell: 11, plasma: 0}, colors: DOTS, intensity: .38, fadeIn: .8, fadeOut: .05})
  cue('led', ['wall1'], V2B, PRES, {params: {cell: 16, plasma: .25}, colors: DOTS, intensity: .5, fadeIn: .05, fadeOut: .3})
  type(1, V2, V2B, {y: .2, size: .8}, {fadeIn: .6, fadeOut: .05})
  type(0, V2B, PRES, {y: .2, size: .8, beat: off(195)}, {fadeIn: .05, fadeOut: .2})
  cue('chase', ['wall3'], V2, V2B, {params: {bulbs: 40, speed: .35}, colors: MARQ, intensity: .7, fadeIn: 1, fadeOut: .05})
  cue('chase', ['wall3'], V2B, PRES, {params: {bulbs: 56, speed: .6}, colors: MARQ, intensity: .8, fadeIn: .05, fadeOut: .3})
  cue('glitch', ['wall3'], 87.9, 89.6, {params: {amount: .5}, colors: TYPE, intensity: .6, gate: 'snare', fadeIn: .05, fadeOut: .2})
  strip('wall2', V2B, PRES, {lines: 18, vertical: 0, mode: 0, width: 1.6}, {intensity: .55, fadeIn: 1, fadeOut: .3})

  // ---- PRESENT 96.08-97.27: the room goes dark, the cat turns to the hero and points at it; a lime line runs up the
  // hero's rim to cue the solo
  cat(4, PRES, SOLO, {fadeOut: .5})

  // ---- THE HERO SOLO 97.27-117.27 (timing kept): only the hero. It charges with acid lime a notch a beat through the
  // build, full at 115.8, then flashes on every kick. A second layer (nbb_s2_gauge) draws a chrome level gauge
  // on the glass: tick marks a beat, a scanning read-out line, and the last 1.5 s a hot lime core.
  cue('nbb_hero', ['hero'], SOLO, END, {params: {mode: 1, seconds: 18.5}, colors: [LIME, CHROME, CHROME], solo: true, fadeIn: .4, fadeOut: .05})
  if (S2.nbb_s2_gauge) cue('nbb_s2_gauge', ['hero'], SOLO, END, {params: {seconds: 18.5}, colors: [LIME, CHROME, CHROME], solo: true, fadeIn: .4, fadeOut: .05})

  return {cues}
}
