// Turn a recipe (recipe.json) into a map-it show module: {title, duration, seed, uniforms, frame, shader}.
// A recipe is a list of cues; each cue plays one effect from catalog.js on some surfaces for a while:
//   {"fx": "ink", "on": ["curtain"], "from": 12, "to": 40, "fadeIn": 2, "fadeOut": 2,
//    "colors": ["#f43f5e", "#fbbf24", "#7c3aed"], "params": {"scale": 3}, "intensity": 1,
//    "src": "bottle", "solo": false, "gate": "energy"}
// "on" takes surface names or groups (all, walls, furniture, screens, small, sofa); unknown names are
// skipped, so a recipe works in any room. "solo" dims every other cue while it plays (bottle solos).
// "gate" multiplies the cue by a music driver (energy, low, mid, high, beat, kick, snare, hat, vocal).
// Only the effects a recipe uses go into the shader.
import * as T from 'three'
import {catalog} from './catalog.js'
import {modern} from './modern.js'
const FX = {...catalog, ...modern}   // classic + modern effects
import {musicDrivers, roomTexture, boxes, prelude, smooth} from './core.js'

export const GROUPS = {
  walls: ['curtain', 'door', 'leftwall', 'pillar', 'marble', 'slats'],
  furniture: ['cabinet', 'shelf1', 'shelf2', 'sofaseat', 'sofaback1', 'sofaback2', 'subwoofer'],
  sofa: ['sofaseat', 'sofaback1', 'sofaback2'],
  screens: ['tv', 'mac'],
  small: ['bottle', 'ps', 'controller', 'vase', 'flowers', 'glass', 'candles'],
}

// When a room lacks a surface, another plays its part: with the curtain gone, the door is the big canvas.
export const STAND_IN = {curtain: 'door'}

// The words drawn white on black (red channel) plus a blurred copy (green) for the neon glow. Needs a
// browser (the bench, previews); elsewhere it's a blank texture.
function textTexture(text) {
  if (typeof document === 'undefined' || !text) return {tex: new T.DataTexture(new Uint8Array(4), 1, 1, T.RGBAFormat), aspect: 4, letters: 1}
  const W = 1024, H = 256, canvas = document.createElement('canvas')
  canvas.width = W; canvas.height = H
  const g = canvas.getContext('2d'), font = px => `800 ${px}px "Segoe UI", "Nirmala UI", Arial, sans-serif`
  g.font = font(160)
  const px = Math.min(190, 160 * W * .9 / Math.max(1, g.measureText(text).width))
  g.font = font(px); g.textAlign = 'center'; g.textBaseline = 'middle'
  g.filter = 'blur(14px)'; g.fillStyle = '#00ff00'; g.fillText(text, W / 2, H / 2)
  g.filter = 'none'; g.globalCompositeOperation = 'lighter'; g.fillStyle = '#ff0000'; g.fillText(text, W / 2, H / 2)
  return {tex: new T.CanvasTexture(canvas), aspect: W / H, letters: [...text].length}
}

const hex = c => { const n = parseInt(String(c).replace('#', ''), 16); return new T.Vector3((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255) }

export function compose({recipe, song, drums, features, layout}) {
  const room = boxes(layout)
  const ids = Object.fromEntries(Object.entries(room).map(([n, r]) => [n, r.id]))
  const NB = Math.max(1, ...layout.surfaces.map(s => s.id)) + 1
  const [W, H] = layout.projector ?? [1920, 1080]
  const music = musicDrivers(song, drums)
  const duration = recipe.duration ?? song.duration

  const resolve = on => {
    const list = [].concat(on ?? 'all')
    if (list.includes('all')) return 'all'
    return [...new Set(list.flatMap(n => GROUPS[n] ?? [n]).map(n => n in ids ? n : STAND_IN[n] ?? n))].filter(n => n in ids).map(n => ids[n])
  }
  const cues = (recipe.cues ?? []).filter(c => FX[c.fx]).map(c => {
    const fx = FX[c.fx], on = resolve(c.on ?? fx.suits)
    const srcName = c.src ?? fx.source, sb = room[srcName]?.box
    const src = !sb ? [W / 2, H / 2] : srcName === 'bottle' ? [sb[0], sb[1] - sb[3]] : [sb[0], sb[1]]   // the bottle's neck
    const defaults = Object.values(fx.params), keys = Object.keys(fx.params)
    const params = keys.map((key, i) => c.params?.[key] ?? (Array.isArray(c.params) ? c.params[i] : undefined) ?? defaults[i])
    const colors = (c.colors ?? recipe.colors ?? ['#7dd3fc', '#a78bfa', '#f472b6']).slice(0, 3)
    while (colors.length < 3) colors.push(colors[colors.length - 1])
    return {...c, on, src, params, colors, from: c.from ?? 0, to: c.to ?? duration, fadeIn: c.fadeIn ?? 1.5, fadeOut: c.fadeOut ?? 1.5, intensity: c.intensity ?? 1}
  }).filter(c => c.on === 'all' || c.on.length)
  const NC = Math.max(1, cues.length)
  const text = textTexture(recipe.text ?? recipe.title ?? '')
  const panelQuads = (layout.surfaces.find(s => Array.isArray(s.panels) && s.panels.length)?.panels ?? []).slice(0, 6).map(q => q.slice(0, 4))

  const uniforms = {
    feat: {value: roomTexture(features)},
    boxes: {value: Array.from({length: NB}, (_, id) => { const r = Object.values(room).find(x => x.id === id); return new T.Vector4(...(r?.box ?? [0, 0, 1, 1])) })},
    cA: {value: Array.from({length: NC}, () => new T.Vector4())},
    cp: {value: Array.from({length: NC}, (_, k) => new T.Vector4(...(cues[k]?.params ?? [0, 0, 0, 0]).concat([0, 0, 0, 0]).slice(0, 4)))},
    cc: {value: Array.from({length: NC * 3}, (_, i) => cues[Math.floor(i / 3)] ? hex(cues[Math.floor(i / 3)].colors[i % 3]) : new T.Vector3())},
    fw: {value: Array.from({length: 4}, () => new T.Vector4(0, 0, 99, 0))},
    mBands: {value: new Array(12).fill(0)},
    // door panels from the scan (the first surface with a "panels" list), up to 6 quads
    pq: {value: Array.from({length: 24}, (_, i) => new T.Vector2(...(panelQuads[Math.floor(i / 4)]?.[i % 4] ?? [0, 0])))},
    pn: {value: panelQuads.length},
    // the show's words for the neon sign: r = letters, g = their glow
    textTex: {value: text.tex}, textInfo: {value: new T.Vector2(text.aspect, text.letters)},
  }
  for (const m of ['mEnergy', 'mFlux', 'mLow', 'mMid', 'mHigh', 'mBeat', 'mPhase', 'mBeatN', 'mKick', 'mSnare', 'mHat', 'mBig', 'mKickAge', 'mKickS', 'mVocal'])
    uniforms[m] = {value: 0}

  // the shader: prelude, the effects in use, and one line per cue
  const used = [...new Set(cues.map(c => c.fx))]
  const mask = on => on === 'all' ? 'true' : on.map(id => `id == ${id}`).join(' || ')
  const shader = prelude({NC, NB, W, H}) + used.map(n => FX[n].glsl).join('\n') + `
vec3 shade(int id, vec2 uv, float edge, float seconds) {
  Px p = pxAt(id, uv, edge, seconds);
  vec3 c = vec3(0.);
${cues.map((c, k) => `  if (cA[${k}].x > .002 && (${mask(c.on)})) c += cA[${k}].x * fx_${c.fx}(p, ${k});`).join('\n')}
  return c / (1. + .12 * max(c.r, max(c.g, c.b)));   // soft knee so stacked cues don't clip flat
}`

  // fireworks: shells launched on strong kicks inside any fireworks cue
  const fwCues = cues.filter(c => c.fx === 'fireworks')
  const launches = music.kicks.filter(([t, s]) => s >= .65 && fwCues.some(c => t >= c.from && t < c.to))
    .filter((x, i, a) => i === 0 || x[0] - a[i - 1][0] > .5)
  const rnd = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }
  const gates = m => ({energy: m.energy, low: m.low, mid: m.mid, high: m.high, beat: m.beat, kick: m.kick, snare: m.snare, hat: m.hat, vocal: m.vocal})

  function frame({seconds: t, uniforms: u}) {
    const m = music.at(t)
    u.mEnergy.value = m.energy; u.mFlux.value = m.flux; u.mLow.value = m.low; u.mMid.value = m.mid; u.mHigh.value = m.high
    u.mBeat.value = m.beat; u.mPhase.value = m.phase; u.mBeatN.value = m.beatN; u.mKick.value = m.kick; u.mSnare.value = m.snare
    u.mHat.value = m.hat; u.mBig.value = m.big; u.mKickAge.value = m.kickAge; u.mKickS.value = m.kickS; u.mVocal.value = m.vocal
    for (let i = 0; i < 12; i++) u.mBands.value[i] = m.bands.length ? (m.bands[i * 2] + (m.bands[i * 2 + 1] ?? m.bands[i * 2])) / 2 : 0
    const env = c => Math.min(smooth((t - c.from) / Math.max(.01, c.fadeIn)), smooth((c.to - t) / Math.max(.01, c.fadeOut)))
    const solo = Math.max(0, ...cues.filter(c => c.solo).map(env))
    const g = gates(m)
    cues.forEach((c, k) => {
      let w = env(c) * c.intensity
      if (c.gate && g[c.gate] !== undefined) w *= .25 + .75 * g[c.gate]
      if (!c.solo) w *= 1 - solo
      u.cA.value[k].set(w, t - c.from, c.src[0], c.src[1])
    })
    // up to 4 shells: the latest launches at or before t
    let n = 0
    for (let i = launches.length - 1; i >= 0 && n < 4; i--) {
      const age = t - launches[i][0] - .6                 // .6 s rising, then the burst
      if (age < -.6) continue
      if (age > 3) break
      u.fw.value[n++].set(200 + rnd(i) * (W - 400), 120 + rnd(i + 50) * H * .4, age, rnd(i + 99))
    }
    for (; n < 4; n++) u.fw.value[n].set(0, 0, 99, 0)
  }
  return {title: recipe.title ?? 'Untitled', duration, seed: recipe.seed ?? 1, uniforms, frame, shader}
}
