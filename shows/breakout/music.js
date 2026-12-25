// Original generated soundtrack for "BREAKOUT" (120 BPM, D minor). Every one-second block is
// synthesised from absolute time, so seeks are exact. Melodic parts duck under the kick.
import {BEAT, BAR, DURATION, SECTIONS, BLOCK1_SYMBOLS, SLAB_ON, IMPACTS, SCAN_ORDER} from './score.js'

const mtof = m => 440 * Math.pow(2, (m - 69) / 12)
const D4 = 62
const CHORDS = [[50, 53, 57], [46, 50, 53], [53, 57, 60], [48, 52, 55]]   // Dm Bb F C
const chordAt = bar => CHORDS[Math.floor(bar / 2) % 4]
const inSec = (name, bar) => bar >= SECTIONS[name][0] && bar < SECTIONS[name][1]
const TAIL = {pad: 1.8, bell: 3.5, pluck: 1, stab: .6, bass: .25, sub: .4, kick: .5, hat: .12, ohat: .35,
  clap: .3, swell: .3, impact: 2.5, drone: 3, heart: .5, blip: .3}
const DRUM = new Set(['kick', 'hat', 'ohat', 'clap', 'impact', 'heart'])

const notes = [], kicks = []
const add = (t, dur, midi, amp, type, pan = 0) => {
  if (t >= DURATION) return
  notes.push({t, dur, f: mtof(midi), amp, type, pan, end: t + dur + TAIL[type]})
  if (type === 'kick' || type === 'impact') kicks.push(t)
}

// ---- Boot: drone, block1 chimes, heartbeat, slab ignition
add(0, 8 * BAR, 38, .14, 'drone')
add(1.5 * BAR, 1, D4 + 12, .1, 'bell')
BLOCK1_SYMBOLS.forEach((bar, i) => add(bar * BAR, 1, D4 + [19, 24, 15, 22][i], .13, 'bell', [-.5, .5, -.2, .2][i]))
for (let b = 5; b < 8; b++) { add(b * BAR, .3, 0, .5, 'heart'); add(b * BAR + BEAT * .6, .3, 0, .35, 'heart') }
add(SLAB_ON * BAR, .5, 0, .55, 'impact')
add(SLAB_ON * BAR, 1, D4 + 26, .1, 'bell', .3)

for (let bar = 0; bar < 120; bar++) {
  const t = bar * BAR, ch = chordAt(bar)
  const drop = inSec('drop1', bar) || inSec('drop2', bar)
  if ((inSec('portal', bar) || inSec('brk', bar) || inSec('build', bar) || drop || inSec('outro', bar)) && bar % 2 === 0) {
    const a = inSec('outro', bar) ? .05 : .055
    ch.forEach((m, i) => add(t, 2 * BAR, m + 12, a, 'pad', (i - 1) * .6))
  }
  if (inSec('scan', bar)) {
    for (let s = 0; s < 16; s++) add(t + s * BAR / 16, .08, ch[s % 3] + 24 + (s % 4 === 3 ? 12 : 0), .035, 'pluck', (s % 2 ? .4 : -.4))
    for (let s = 0; s < 4; s++) add(t + s * BEAT, .05, 0, .05, 'hat', .2)
  }
  if (inSec('portal', bar) || drop) {
    const steps = drop ? 16 : 8, pat = [0, 1, 2, 1, 2, 0, 1, 2]
    for (let s = 0; s < steps; s++) add(t + s * BAR / steps, BAR / steps, ch[pat[s % 8]] + (drop ? 24 : 12) + (s % 8 === 7 ? 12 : 0), drop ? .04 : .05, 'pluck', ((s % 4) - 1.5) * .35)
  }
  for (let b = 0; b < 4; b++) {
    const tb = t + b * BEAT
    if (inSec('portal', bar) || drop) add(tb, .4, 0, drop ? .75 : .6, 'kick')
    if (drop && (b === 1 || b === 3)) add(tb, .2, 0, .32, 'clap', .1)
    if (inSec('portal', bar)) add(tb + BEAT / 2, .05, 0, .06, 'hat', .3)
    if (drop) { add(tb + BEAT / 2, .2, 0, .07, 'ohat', -.2); add(tb + BEAT / 4, .03, 0, .03, 'hat', .4); add(tb + 3 * BEAT / 4, .03, 0, .03, 'hat', .4) }
    if (inSec('portal', bar) || drop) { add(tb + BEAT / 2, BEAT * .4, ch[0] - 12, .16, 'bass'); add(tb, BEAT * .9, ch[0] - 24, .22, 'sub') }
    if (drop && b === 2) add(tb + BEAT / 2, .25, ch[2] + 12, .06, 'stab', .3)
  }
  if (inSec('brk', bar)) {
    if (bar % 2 === 1) [ch[2] + 24, ch[1] + 24, ch[0] + 24].forEach((m, i) => add(t + i * BEAT * 1.5, 1.5, m, .06, 'bell', (i - 1) * .6))
    add(t, .3, 0, .3, 'heart'); add(t + BEAT * .6, .3, 0, .2, 'heart')
  }
  if (inSec('build', bar)) {
    const k = bar - SECTIONS.build[0], div = k < 4 ? 4 : k < 6 ? 8 : 16
    for (let s = 0; s < div; s++) add(t + s * BAR / div, .1, 0, .12 + .03 * k, 'clap', ((s % 2) - .5) * .4)
  }
}
add(SECTIONS.build[0] * BAR, 8 * BAR, 0, .22, 'swell')
SCAN_ORDER.forEach((_, i) => add((8 + i * .7) * BAR, .08, D4 + 36 - (i % 3) * 5, .05, 'blip', ((i % 3) - 1) * .5))
IMPACTS.forEach(bar => add(bar * BAR, 1, 0, .8, 'impact'))
// Burst: a bright chime as the hero detonates, shimmering partials around it
;[0, 7, 12, 19, 24].forEach((iv, i) => add(72 * BAR + i * .03, 1.5, D4 + 31 + iv, .09 - i * .012, 'bell', (i % 2 ? .6 : -.6)))
// Hero charging during the build: rising bright blips
for (let i = 0; i < 32; i++) add((64 + i / 4) * BAR, .05, D4 + 24 + Math.floor(i / 2), .03 + i * .0015, 'blip', (i % 2 ? .3 : -.3))
add(118 * BAR, 3, D4 + 24, .12, 'bell'); add(118 * BAR, 3, D4 + 12, .07, 'bell')
notes.sort((a, b) => a.t - b.t)
kicks.sort((a, b) => a - b)

const TAU = 2 * Math.PI
const TABLE = 4096, SINE = new Float32Array(TABLE + 1)
for (let i = 0; i <= TABLE; i++) SINE[i] = Math.sin(TAU * i / TABLE)
const sin01 = ph => { ph -= Math.floor(ph); const x = ph * TABLE, i = x | 0; return SINE[i] + (SINE[i + 1] - SINE[i]) * (x - i) }
const noise = i => { let n = Math.imul(i ^ 0x5bd1e995, 0x27d4eb2d); n ^= n >>> 15; n = Math.imul(n, 0x85ebca6b); n ^= n >>> 13; return ((n >>> 0) / 4294967296) * 2 - 1 }
const ftanh = s => s * (27 + s * s) / (27 + 9 * s * s)

function renderNote(n, t0, rate, from, to, L, R, gl, gr, base) {
  const dt = 1 / rate, f = n.f, A = n.amp
  let x = t0 + from * dt - n.t
  switch (n.type) {
    case 'pad': case 'drone': {
      const atk = n.type === 'drone' ? 3 : 1.2, rk = Math.exp(-2.2 * dt)
      let rel = x > n.dur ? Math.exp(-2.2 * (x - n.dur)) : 1, p1 = f * x, p2 = f * 1.006 * x + .3, p3 = f * .994 * x + .6
      for (let j = from; j < to; j++, x += dt) {
        if (x > n.dur) rel *= rk
        const v = (x < atk ? x / atk : 1) * rel * A * (sin01(p1) + .5 * sin01(p2) + .5 * sin01(p3))
        L[j] += v * gl; R[j] += v * gr; p1 += f * dt; p2 += f * 1.006 * dt; p3 += f * .994 * dt
      }
      return
    }
    case 'bell': case 'pluck': case 'stab': case 'blip': {
      const [r2, r3, k1, k2, k3, a2, a3] = {bell: [2.76, 5.4, 1.4, 3, 6, .45, .2], pluck: [2, 3, 6, 9, 14, .4, .2],
        stab: [2, 3, 5, 4, 6, .7, .5], blip: [2, 4, 30, 10, 10, .3, .1]}[n.type]
      let p1 = f * x, p2 = f * r2 * x, p3 = f * r3 * x
      let e1 = Math.exp(-k1 * x), e2 = Math.exp(-(k1 + k2) * x), e3 = Math.exp(-(k1 + k3) * x)
      const m1 = Math.exp(-k1 * dt), m2 = Math.exp(-(k1 + k2) * dt), m3 = Math.exp(-(k1 + k3) * dt)
      for (let j = from; j < to; j++, x += dt) {
        const v = (x < .003 ? x / .003 : 1) * A * (e1 * sin01(p1) + a2 * e2 * sin01(p2) + a3 * e3 * sin01(p3))
        L[j] += v * gl; R[j] += v * gr; p1 += f * dt; p2 += f * r2 * dt; p3 += f * r3 * dt; e1 *= m1; e2 *= m2; e3 *= m3
      }
      return
    }
    case 'bass': case 'sub': {
      const rk = Math.exp(-30 * dt), drive = n.type === 'bass' ? 2.2 : 1
      let rel = x > n.dur ? Math.exp(-30 * (x - n.dur)) : 1, p = f * x
      for (let j = from; j < to; j++, x += dt) {
        if (x > n.dur) rel *= rk
        const v = ftanh(drive * sin01(p)) * (x < .005 ? x / .005 : 1) * rel * A
        L[j] += v * gl; R[j] += v * gr; p += f * dt
      }
      return
    }
    case 'kick': case 'heart': case 'impact': {
      const [f0, sweep, dk, ak] = n.type === 'kick' ? [45, 4, 30, 7] : n.type === 'heart' ? [38, 2, 20, 9] : [34, 6, 12, 1.6]
      let e1 = Math.exp(-dk * x), e2 = Math.exp(-ak * x)
      const m1 = Math.exp(-dk * dt), m2 = Math.exp(-ak * dt)
      for (let j = from; j < to; j++, x += dt) {
        let v = sin01(f0 * x + sweep * (1 - e1)) * e2
        if (n.type === 'impact') v = v * 1.1 + noise(base + j) * Math.exp(-x * 5) * .5
        v *= (x < .002 ? x / .002 : 1) * A
        L[j] += v * gl; R[j] += v * gr; e1 *= m1; e2 *= m2
      }
      return
    }
  }
  for (let j = from; j < to; j++, x += dt) {     // noise voices: hat, ohat, clap, swell
    const i = base + j, w = noise(i) - noise(i - 1)
    let v
    if (n.type === 'hat') v = w * .5 * Math.exp(-x * 45)
    else if (n.type === 'ohat') v = w * .5 * Math.exp(-x * 10)
    else if (n.type === 'clap') { const r = x % .011; v = (noise(i) * .8 + w * .3) * (x < .033 ? Math.exp(-r * 300) : Math.exp(-(x - .033) * 18)) }
    else { const k = Math.min(1, x / n.dur); v = (noise(i) * .5 + w * .5) * k * k * (x < n.dur ? 1 : Math.exp(-(x - n.dur) * 20)) }
    v *= A; L[j] += v * gl; R[j] += v * gr
  }
}

const mel = [new Float32Array(48000), new Float32Array(48000)], drm = [new Float32Array(48000), new Float32Array(48000)]
export function renderAudio({second, rate, left, right}) {
  const t0 = second, t1 = second + 1, N = left.length
  if (mel[0].length !== N) for (const a of [mel, drm]) { a[0] = new Float32Array(N); a[1] = new Float32Array(N) }
  for (const a of [mel[0], mel[1], drm[0], drm[1]]) a.fill(0)
  for (const n of notes) {
    if (n.t >= t1) break
    if (n.end <= t0) continue
    const gl = Math.cos((n.pan + 1) * Math.PI / 4), gr = Math.sin((n.pan + 1) * Math.PI / 4)
    const from = Math.max(0, Math.ceil((n.t - t0) * rate)), to = Math.min(N, Math.ceil((n.end - t0) * rate))
    const [L, R] = DRUM.has(n.type) ? drm : mel
    if (to > from) renderNote(n, t0, rate, from, to, L, R, gl, gr, second * rate)
  }
  // Sidechain: melodic parts duck under each kick
  let lo = 0, hi = kicks.length
  while (lo < hi) { const m = (lo + hi) >> 1; if (kicks[m] < t0 - 1) lo = m + 1; else hi = m }
  let k = lo
  for (let j = 0; j < N; j++) {
    const t = t0 + j / rate
    while (k + 1 < kicks.length && kicks[k + 1] <= t) k++
    const since = k < kicks.length && kicks[k] <= t ? t - kicks[k] : 9
    const duck = 1 - .6 * Math.exp(-since * 9)
    const fade = Math.min(1, Math.max(0, (DURATION - t) / 3))
    left[j] = ftanh((mel[0][j] * duck + drm[0][j]) * 1.2) * .8 * fade
    right[j] = ftanh((mel[1][j] * duck + drm[1][j]) * 1.2) * .8 * fade
  }
}

// Per-band energy of what's sounding at time t (drives the rib equaliser)
const LO = Math.log2(45), HI = Math.log2(1700)
export function bandLevels(t, out) {
  out.fill(0)
  const n = out.length
  let lo = 0, hi = notes.length
  while (lo < hi) { const mid = (lo + hi) >> 1; if (notes[mid].t < t - 4) lo = mid + 1; else hi = mid }
  for (let i = lo; i < notes.length && notes[i].t <= t; i++) {
    const v = notes[i], x = t - v.t
    if (x > v.dur + TAIL[v.type]) continue
    let e
    switch (v.type) {
      case 'kick': case 'impact': case 'heart': e = Math.exp(-x * 7) * 1.6; for (let b = 0; b < 5; b++) out[b] += e * v.amp * (1 - b * .15); continue
      case 'hat': case 'ohat': case 'clap': e = Math.exp(-x * 20); for (let b = n - 7; b < n; b++) out[b] += e * v.amp * 8; continue
      case 'swell': e = Math.min(1, x / v.dur) ** 2; for (let b = 0; b < n; b++) out[b] += e * v.amp * 2; continue
      case 'pad': case 'drone': e = Math.min(1, x / 1.2) * (x > v.dur ? Math.exp(-(x - v.dur) * 2.2) : 1) * .6; break
      case 'bell': e = Math.exp(-x * 1.4); break
      case 'pluck': case 'stab': case 'blip': e = Math.exp(-x * 6); break
      default: e = x < v.dur ? 1 : Math.exp(-(x - v.dur) * 30)
    }
    const b = Math.min(n - 1, Math.max(0, Math.round((Math.log2(v.f) - LO) / (HI - LO) * (n - 1))))
    for (let k = -2; k <= 2; k++) { const j = b + k; if (j >= 0 && j < n) out[j] += e * v.amp * [.3, .65, 1, .65, .3][k + 2] * 6 }
  }
  for (let i = 0; i < n; i++) out[i] = 1 - Math.exp(-out[i] * 3.5)
}
