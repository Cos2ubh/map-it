// Section s3 of marea: 199.85-285.4 s. See .run/brief_sections.md and merge-parts.mjs.
// swell -> line figures in water light -> THE FREEZE (the film sticks in the gate, melts and burns through) ->
// the room (ripples on the seats) -> the object solos (stage layer) -> the hero fills with light -> EVERYONE: the
// hero overflows again and a sun comes up over the tide behind the crowd -> it sets, the room empties on the
// voice, the streetlamp strikes up again over the one dancer left, "dancing" stays.
import {readFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

// the wall1's horizon = the line its dancers stand on (the top of the seats), read from the scan like dancers.js does
function horizon() {
  try {
    const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
    const L = JSON.parse(readFileSync(path.join(root, 'scene', 'layout.json'), 'utf8'))
    const box = n => {
      const s = L.surfaces.find(s => s.name === n)
      if (!s) return null
      const xs = s.outline.map(p => p[0]), ys = s.outline.map(p => p[1])
      return {x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys)}
    }
    const cu = box('wall1')
    const ov = b => Math.max(0, Math.min(cu.x1, b.x1) - Math.max(cu.x0, b.x0)) / Math.max(1, cu.x1 - cu.x0)
    const back = [box('seat2'), box('seat3')].filter(b => b && ov(b) > .3).map(b => b.y0)
    const floor = back.length ? Math.min(...back) - 2 : cu.y1 - 12
    return +((floor - cu.y0) / (cu.y1 - cu.y0)).toFixed(3)
  } catch { return .76 }
}

export default function part(base, {from, to, song, drums, owned}) {
  const B = song.beats, at = i => +B[i].toFixed(2)
  const SWELL = 199.85, G2 = at(417), FREEZE = at(444), G3 = at(452), ROOM2 = at(465), SOLOS = at(480)
  const FINALE = at(508), F2 = at(524), F3 = at(536), OUTRO = at(545), EMPTY = at(557), LAMP = at(560)
  const ALONE = at(564), CUT = 281.35, D = base.duration
  const DEEP = ['#0b3cb0', '#4f9dff', '#8fd3ff'], AMBER = ['#ffa53a', '#ff5a1f', '#ffd9a0']
  const DUST = ['#ffb347', '#ffd9a0', '#ff7b39'], ROSE = ['#ff6f61', '#ffa53a', '#ff3d7f']
  const LAMPC = ['#ffa947', '#c8243a', '#ffe0b0'], GOLD = ['#ff5a1f', '#ffa53a', '#ffd9a0']
  const WALLS = ['wall2', 'wall4', 'wall3', 'wall5', 'ledge1', 'ledge2']
  const keep = (fx, t) => owned.filter(c => c.fx === fx && Math.abs(c.from - t) < .3)
  const cues = []
  const cue = (fx, on, a, b, extra = {}) => cues.push({fx, on, from: +a.toFixed(2), to: +b.toFixed(2), fadeIn: 1, fadeOut: 1, ...extra})

  // keep: the dancers and the tide from the finale on, the hero full of light after the solos, dust on the ledges
  // the last shot: she stops on the cut and the lamp dims with her, so the typed word and its cursor are the last light
  cues.push(...keep('marea_dancer', 248.62).map(c => ({...c, to: 284, fadeOut: 2.4})), ...keep('marea_tide', 248.81), ...keep('marea_tide', 248.32), ...keep('marea_leak', 204.42))

  // SWELL -> LINE FIGURES: arms open on the vocal; water light breathes up the walls as they turn into drawn lines
  cue('caustics', WALLS.concat(['wall1']), SWELL + .6, FREEZE, {params: {scale: 1.3, speed: .55}, colors: DEEP, intensity: .5, fadeIn: 3.5, fadeOut: .15})

  // THE FREEZE: everyone stops mid-move, grain thickens (dancers.js); the frame sticks in the gate, melts and burns
  cue('marea_s3_burn', 'all', FREEZE, G3, {src: 'wall1', params: {seconds: G3 - FREEZE, reach: 1000, image: .2}, colors: ['#8a1a14', '#ff8a2a', '#ffe9c8'], fadeIn: .08, fadeOut: .04})

  // THE ROOM: water light low in the room (the finaliser dropped the relight flash and the seats rings to keep the
  // compile small)
  cue('caustics', ['wall3', 'block3', 'wall5', 'ledge1', 'ledge2'], G3, SOLOS, {params: {scale: 1.1, speed: .7}, colors: DEEP, intensity: .55, fadeIn: .25, fadeOut: .4})
  cue('marea_leak', ['wall2', 'wall4'], ROOM2, SOLOS, {params: {mode: 2, x: .6, size: 30}, colors: DUST, fadeIn: 1.5, fadeOut: .4})

  // one beat of the hero alone after the solos: the vessel lights up full before everyone comes back
  cue('marea_s2_glass', ['hero'], at(507), FINALE, {params: {amount: 2}, colors: ['#ffd9a0', '#ffa53a', '#fff1d6'], solo: true, fadeIn: .05, fadeOut: .05})

  // EVERYONE 248.8: the hero overflows again, a rose wave runs out of it, the sun rises behind the crowd
  cue('marea_surge', 'all', FINALE, FINALE + 4.5, {src: 'hero', params: {speed: 900, width: 30, fade: 2.2}, colors: ['#ff6f61', '#ffa53a', '#ffd9a0'], fadeIn: .02, fadeOut: .8})
  cue('marea_s3_sun', ['wall1'], FINALE, EMPTY + .6, {params: {y: horizon(), rise: F2 - FINALE, size: .24, w: OUTRO - FINALE}, colors: ['#ff3d5f', '#ff8a3d', '#ffd9a0'], fadeIn: .6, fadeOut: .6})
  cue('caustics', WALLS.concat(['block3']), FINALE, EMPTY + 1.5, {params: {scale: 1.2, speed: .8}, colors: GOLD, intensity: .55, fadeIn: 1.2, fadeOut: 2.5})
  cue('marea_leak', ['block2', 'top3'], FINALE, EMPTY, {params: {mode: 2, x: .7, size: 36}, colors: DUST, fadeOut: 2})
  // the second wave: the peak of the finale, everyone's hands up again
  cue('marea_surge', 'all', F3, F3 + 4, {src: 'hero', params: {speed: 1100, width: 20, fade: 1.6}, colors: ['#ff6f61', '#ffa53a', '#ffb070'], intensity: .8, fadeIn: .02, fadeOut: .8})

  // ALONE AGAIN: the sun sets, the room empties on the voice, the streetlamp strikes up again over her
  cues.push(...keep('marea_type', 266.96).map(c => ({...c, fadeOut: .9})))
  cue('marea_leak', ['wall1'], LAMP, 284, {params: {mode: 0, x: .5, y: .06, size: .5}, colors: LAMPC, intensity: .8, fadeIn: .05, fadeOut: 2.4})

  const keys = {
    moves: [[SWELL, 'open'], [G2, 'groove'], [G3, 'step'], [228.32, 'groove'], [FINALE, 'hands'], [F2, 'groove'],
      [F3, 'hands'], [OUTRO, 'step'], [ALONE, 'sway'], [CUT, 'lost']],
    looks: [[G2, .85, .8], [G3, 0, 1], [FINALE, 0, 1.4], [OUTRO, .1, 1.1], [CUT, .25, 1]],
    tide: [[SWELL, 'floor', 1.2], [G2 - .3, 'floor+.07', 1.6], [G2 + 2, 'floor', 1.2], [FREEZE, 'floor', .4], [G3, 'floor', 1.2],
      [227.9, 'floor', 1.2], [228.6, 'floor+.045', 1.7], [231, 'floor', 1.2], [FINALE, 'floor+.03', 1.8], [F2, 'floor+.015', 1.5], [F3, 'floor+.035', 1.9], [OUTRO, 'floor', 1.2], [ALONE, .07, .6], [CUT, .04, .35], [D, 0, .2]],
    // the room empties stage by stage on the vocal, one beat apart; the wall1 pulls back in to her alone
    crowd: [['block3', 557], ['seats', 558], ['wall5', 559], ['wall3', 560], ['wall4', 561], ['wall2', 562]].map(([s, i]) => [at(i), s, 0, 1.1])
      .concat([[EMPTY + .5, 'wall1', 1, ALONE - EMPTY]]),
  }
  return {cues, keys}
}
