// Section s1 of marea: 0-111.73 s. See .run/brief_sections.md and merge-parts.mjs.
// streetlamp 0 / alone 4.4 / "we've lost dancing" 16.6 / the tide rises 40.0 / THE DROP 47.83 / the tide comes in, in
// 16-beat phrases (63.45 a third dancer, 79.06 and 95.16 hits after the drum fills) / the pre-hook dip 104.4-111.7.
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import path from 'node:path'

// where the drop falls: the streetlamp's head over the wall1 and the wall1 dancers' floor (the top of the seats), from
// the scan, the same rule dancers.js uses (re-run merge-parts after a rescan)
function spots() {
  try {
    const L = JSON.parse(readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../../../scene/layout.json'), 'utf8'))
    const box = n => { const s = L.surfaces.find(x => x.name === n); if (!s) return null
      const xs = s.outline.map(q => q[0]), ys = s.outline.map(q => q[1]); return {x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys)} }
    const cu = box('wall1'), over = b => b && Math.max(0, Math.min(cu.x1, b.x1) - Math.max(cu.x0, b.x0)) / (cu.x1 - cu.x0) > .3
    const backs = ['seat2', 'seat3'].map(box).filter(over).map(b => b.y0)
    return {x: Math.round((cu.x0 + cu.x1) / 2), y: Math.round(backs.length ? Math.min(...backs) - 2 : cu.y1 - 12), top: Math.round(cu.y0 + .06 * (cu.y1 - cu.y0))}
  } catch { return {x: 1572, y: 669, top: 119} }
}

export default function part(base, {from, to, song, drums, owned}) {
  const S = spots()
  const LAMP = ['#ffa947', '#c8243a', '#ffe0b0']
  const DEEP = ['#0b3cb0', '#4f9dff', '#8fd3ff']
  const POOL = ['#123fae', '#3d8bff', '#ffb35a']           // water rings: deep blue into an amber glint
  const WARM = ['#7a2a06', '#ff8a2a', '#ffcf8a']           // the water warmed by the streetlamp
  const DROPC = ['#ffa53a', '#3d8bff', '#ffe3b8']         // the drop: amber waterline, blue outer ring, warm core
  const keep = owned.filter(c => !(c.fx === 'marea_leak' && c.params?.mode === 1))   // the broad drop leak goes
  for (const c of keep) {
    if (c.fx === 'marea_leak' && c.params?.mode === 0) { c.to = 47.4; c.fadeOut = .12 }   // the lamp goes out on the last build kick
    if (c.fx === 'rain') { c.to = 47.4; c.fadeOut = .1 }
    // the breakdown's water light stays low in the room (under the tide's rise), and the wall3 is kept dark for later
    if (c.fx === 'caustics') { c.on = ['block3', 'top3', 'wall5', 'seat1']; c.to = 40.02; c.fadeOut = .05 }
  }
  const cue = (fx, on, a, b, extra = {}) => ({fx, on, from: a, to: b, fadeIn: 1, fadeOut: 1, ...extra})
  const cues = [
    ...keep,
    // THE TIDE RISES (40.02, the beat comes back): the water light climbs onto the wall3 and the ledges and pumps on the beat
    cue('caustics', ['wall3', 'ledge1', 'ledge2', 'block3', 'top3', 'wall5', 'seat1'], 40.02, 47.4, {params: {scale: 1.2, speed: .6}, colors: DEEP, gate: 'beat', intensity: 1, fadeIn: .05, fadeOut: .1}),
    // THE DROP: the room goes black on the last build kick (47.35), a drop of light falls from the streetlamp,
    // and on the drop (47.83) its ripple and a hairline waterline snap across the dark room; the room blooms back on beat 2
    cue('marea_s1_drop', 'all', 47.36, 48.32, {params: {x: S.x, y: S.y, lead: .47, top: S.top}, colors: DROPC, solo: true, fadeIn: .04, fadeOut: .36}),
    // the tide comes in: rings on the water under the seats, struck by the drum
    // 55.64 (8 bars in, a second dancer): pool light thrown up on the wall3 and the ledges, pumping on the beat
    cue('caustics', ['wall3', 'ledge1', 'ledge2'], 55.64, 79.06, {params: {scale: 1.3, speed: .55}, colors: DEEP, gate: 'beat', intensity: 1.25, fadeIn: 2.5, fadeOut: .05}),
    // 63.45 (the hats come back, a third dancer): a soft ring from her feet; a ring every 32 beats after each fill from here
    cue('marea_s1_drop', 'all', 63.45, 65.8, {params: {x: S.x, y: S.y, lead: 0, top: S.top}, colors: DROPC, intensity: .6, fadeIn: .02, fadeOut: .8}),
    // phrase 3 (79.06, after the drum fill): a ring from her feet, and the water light jumps to every wall
    cue('marea_s1_drop', 'all', 79.06, 81.4, {params: {x: S.x, y: S.y, lead: 0, top: S.top}, colors: DROPC, intensity: .75, fadeIn: .02, fadeOut: .8}),
    cue('caustics', ['wall3', 'ledge1', 'ledge2', 'wall2', 'wall4', 'wall5'], 79.06, 95.16, {params: {scale: 1.1, speed: .7}, colors: DEEP, gate: 'beat', intensity: 1.3, fadeIn: .05, fadeOut: .05}),
    // phrase 5 (95.16, a fifth dancer, after the second fill): another ring, and the water turns warm, the sodium
    // light sinking into it (it leads into the hook's rose)
    cue('marea_s1_drop', 'all', 95.16, 97.5, {params: {x: S.x, y: S.y, lead: 0, top: S.top}, colors: DROPC, intensity: .85, fadeIn: .02, fadeOut: .8}),
    cue('caustics', ['wall3', 'ledge1', 'ledge2', 'wall2', 'wall4', 'wall5'], 95.16, 104.4, {params: {scale: 1.1, speed: .8}, colors: WARM, gate: 'beat', intensity: 1, fadeIn: .05, fadeOut: 2}),
    // the pre-hook dip (104.4): the walls go dark, the music thins, and the streetlamp strikes up over them again
    cue('marea_leak', ['wall1'], 104.4, 112.2, {params: {mode: 0, x: .5, y: .06, size: .5}, colors: LAMP, gate: 'energy', intensity: .85, fadeIn: .05, fadeOut: .6}),
  ]
  // the tide: up to her feet for the drop, a splash after it, a swell on each hit, then it draws back in the
  // pre-hook dip and rises into the hook (s2 takes it from 111.73)
  const tide = [
    [0, 0, .3], [4.42, .035, .4], [16.63, .05, .3], [40.02, .11, .5], [47.53, 'floor', 1], [49.33, 'floor+.03', 1.4], [51.83, 'floor', 1.1],
    [78.9, 'floor', 1.1], [79.9, 'floor+.025', 1.5], [82.2, 'floor', 1.1],
    [95.0, 'floor', 1.1], [96.0, 'floor+.03', 1.6], [98.6, 'floor', 1.2],
    [104.4, 'floor', 1.1], [106.37, 'floor-.035', .6], [110.28, 'floor-.01', 1.2],
  ]
  return {cues, keys: {tide}}
}
