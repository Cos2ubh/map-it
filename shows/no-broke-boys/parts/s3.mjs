// Section s3 of no-broke-boys: 117.27-170.96 s (the cat's moment, drop 2, the vocal break, the last drop, the end).
// See .run/brief_sections.md and merge-parts.mjs. Only the show's own effects plus chase/eq/pulse/strobe (no new effects);
// every effect keeps one slot (cues of the same effect never overlap), so the compile doesn't grow.
//   117.27 the stop: the cat alone in the dark lowers its shades, winks on the held vocal
//   119.21 kicks back: NO / BROKE / BOYS stamp in a beat at a time, the left wall's lines climb in with the kick roll,
//          the cat nods, then pushes its shades back up (122.3) just before the drop
//   122.88 DROP 2, the card: the cat flashes a black card in its paw, the big card flips every beat on the wall1,
//          a kick meter on the left wall, dashes up the wall4, the equaliser in the wall5, a marquee round the slab wall
//   132.42 the two-beat breath (the bass drops out): only the cat flexing its card and the hero
//   133.40 the slam back: the cat hops and raises the roof, one huge word a beat; the walls turn (upright lines)
//   147.15 the vocal break: black space, the phrase in chrome, the cat vogues; 149.24 the kick roll: the cat winds up,
//          the left wall's meter fades in on the roll, the hero charges with lime in six beats, the words glitch harder
//          on the snare roll (no wall1 strobe: a flat flicker read cheap)
//   152.18 THE LAST DROP: the ticker wall of type, everything on, the full hero flashing on every kick
//   159.51 the last bar: NO / BROKE / BOYS stamped one a beat, the walls strobe on the snare roll
//   161.35 the end: the words hold in chrome, the cat waves and switches off from the ears down while the emptied hero
//          refills a notch a beat: the light passes to the hero, the last light (fades out by 170.6)
export default function part(base, {from, to, song}) {
  const b = i => +song.beats[i].toFixed(3)
  const off = i => (4 - i % 4) % 4                       // nbb_type "beat": makes beat i the first word
  const LIME = '#c6ff00', CHROME = '#c9d2dc', STEEL = '#5b6b7d', GUN = '#2a333e'
  const CAT = [LIME, CHROME, LIME], TYPE = [LIME, CHROME, STEEL], CARD = [LIME, CHROME, STEEL]
  const WALL = [LIME, LIME, LIME], MARQ = [LIME, CHROME, LIME], METAL = [STEEL, CHROME, GUN]
  const FURN = ['block1', 'ledge1', 'ledge2'], CATON = ['block3', 'top3']
  const cues = []
  const r = x => +x.toFixed(3)
  const cue = (fx, on, a, z, extra = {}) => cues.push({fx, on, from: r(a), to: r(z), fadeIn: .3, fadeOut: .3, ...extra})
  const cat = (move, a, z, extra = {}) => cue('nbb_cat', CATON, a, z, {params: {move}, colors: CAT, fadeIn: .05, fadeOut: .05, ...extra})
  const type = (mode, a, z, params = {}, extra = {}) => cue('nbb_type', ['wall1'], a, z, {params: {mode, y: .5, size: .86, ...params}, colors: TYPE, ...extra})
  const flash = (t, amount = 1.4) => cue('pulse', ['wall2', 'wall4', 'wall3', 'wall5', 'ledge1', 'ledge2'], t, t + .5, {params: {amount}, colors: [LIME, LIME, LIME], fadeIn: .01, fadeOut: .35})   // lime only: a silver flash read as a grey room light
  const strip = (on, a, z, params, extra = {}) => cue('nbb_strips', [on], a, z, {params: {width: 1.6, ...params}, colors: WALL, ...extra})
  // the drop's walls: kick meter on the left wall, dashes up the wall4, the equaliser in the wall5, a marquee (+ chrome trim
  // optional; off: the sheen read as grey slabs on the ledges, black reads cleaner)
  const walls = (a, z, {left = {lines: 18, vertical: 0, mode: 0}, wall4 = {lines: 3, vertical: 1, mode: 1, width: 1.8}, chase = .8, chrome = 0, fi = .02, fo = .1} = {}) => {
    strip('wall2', a, z, left, {fadeIn: fi, fadeOut: fo})
    strip('wall4', a, z, wall4, {fadeIn: fi, fadeOut: fo})
    cue('eq', ['wall5'], a, z, {colors: [LIME, CHROME, LIME], intensity: .85, fadeIn: fi, fadeOut: fo})
    cue('chase', ['wall3'], a, z, {params: {bulbs: 48, speed: chase}, colors: MARQ, intensity: .6, fadeIn: fi, fadeOut: fo})
    if (chrome) cue('sheen', FURN, a, z, {params: {tint: 1, scale: 1.2}, colors: METAL, intensity: chrome, fadeIn: fi, fadeOut: fo})
  }

  const MOMENT = 117.27, KICKS = b(258), DROP = b(266), BREATH = 132.42, SLAM = b(289), MID = b(319), ROLL = 149.24
  const LAST = b(330), STAMP = b(346), END = b(350)

  // the hero: chrome; from the kick roll it charges with lime (six beats) and stays full through the last drop, flashing on
  // every kick; when the music cuts (161.35) it empties, then refills a notch a beat while the cat switches off from the ears
  // down (the light passes from the cat to the hero) and glows on alone as the last light (back-to-back cues: one slot)
  cue('nbb_hero', ['hero'], MOMENT, ROLL, {params: {mode: 0}, colors: [LIME, CHROME, CHROME], fadeIn: .05, fadeOut: .05})
  cue('nbb_hero', ['hero'], ROLL, END, {params: {mode: 1, seconds: LAST - ROLL - .1}, colors: [LIME, CHROME, CHROME], intensity: .85, fadeIn: .05, fadeOut: .02})
  cue('nbb_hero', ['hero'], END, 170.6, {params: {mode: 1, seconds: 4.4}, colors: [LIME, CHROME, CHROME], intensity: .85, fadeIn: .02, fadeOut: 4})

  // THE CAT'S MOMENT 117.27-122.88: alone in the dark; shades down and a wink on the held vocal, nods on the kicks,
  // shades back up before the drop. The words stamp in with the kicks, the left wall's lines climb in over the roll.
  cat(7, MOMENT, DROP, {solo: true, fadeIn: .02, fadeOut: .02})
  type(0, KICKS, DROP, {beat: off(258)}, {solo: true, fadeIn: .02, fadeOut: .02})
  strip('wall2', KICKS, DROP, {lines: 18, vertical: 0, mode: 0}, {solo: true, fadeIn: 3.4, fadeOut: .02})

  // DROP 2, THE CARD 122.88-132.42: the cat flashes the black card, the big card flips every beat, a small caption above
  flash(DROP)
  cat(6, DROP, SLAM, {on: [...CATON, 'hero']})          // on the hero too, so the card isn't clipped where it crosses it
  cue('nbb_card', ['wall1'], DROP, BREATH, {params: {mode: 2, size: .62, y: .5, tilt: .22}, colors: CARD, fadeIn: .02, fadeOut: .08})
  type(1, DROP, BREATH, {y: .1, size: .5}, {fadeIn: .02, fadeOut: .08})
  walls(DROP, BREATH)
  // 132.42-133.40 the breath: everything else drops out with the bass; then the slam
  flash(SLAM, 1.3)
  // THE WORDS 133.40-147.15: hops, raise the roof, a spin every 8 beats; one huge word a beat (the bar's 4th beat flashes all)
  cat(2, SLAM, MID)
  type(3, SLAM, MID, {y: .5, size: .82, beat: off(290)}, {fadeIn: .02, fadeOut: .1})
  walls(SLAM, MID, {left: {lines: 14, vertical: 1, mode: 0}, wall4: {lines: 9, vertical: 0, mode: 0, width: 1.6}, chase: 1.1})

  // THE VOCAL BREAK 147.15-152.18: black space, the phrase in chrome; the cat vogues, then winds up on the kick roll
  cat(3, MID, ROLL)
  cat(9, ROLL, LAST)
  type(1, MID, LAST, {y: .5, size: .86}, {fadeIn: .05, fadeOut: .05})
  cue('chase', ['wall3'], MID, LAST, {params: {bulbs: 40, speed: .35}, colors: MARQ, intensity: .35, fadeIn: .3, fadeOut: .05})
  strip('wall2', ROLL, LAST, {lines: 18, vertical: 0, mode: 0}, {fadeIn: 2.6, fadeOut: .02})

  // THE LAST DROP 152.18-161.35: the ticker wall, every wall on, the hero full and flashing; the last bar spells it out
  flash(LAST, 1.2)
  cat(2, LAST, END)
  type(2, LAST, STAMP, {y: .5, size: .9}, {fadeIn: .02, fadeOut: .02})
  type(0, STAMP, END, {y: .5, size: .86, beat: off(346)}, {fadeIn: .02, fadeOut: .02})
  walls(LAST, END, {fo: .05})
  cue('pulse', ['wall2', 'wall4', 'wall5'], STAMP, END, {params: {amount: .9, onSnare: 1}, colors: [LIME, LIME, LIME], fadeIn: .02, fadeOut: .05})   // (finalizer: pulse on the snare, was strobe)

  // THE END 161.35-: the words hold in chrome, the cat waves and switches off from the ears down, the hero glows on alone
  cat(8, END, 166.3, {fadeOut: .5})
  type(1, END, 166.2, {y: .5, size: .86}, {fadeIn: .02, fadeOut: 1.6})
  return {cues}
}
