// VENDORED from shows/marea/dancers.js by effects/kit/vendor.mjs: don't edit here (the kit's GLSL renames happen in the kit modules).
// "Marea": the dancers of light. A 2D skeleton (front view) posed from a few hand-made key poses per move,
// blended on the song's beat grid, with planted feet (two-bone legs), a dip on every beat, a head nod, a
// breath and a ponytail that trails the head. Everything is a pure function of time, so seeking works.
//
// The CPU poses six people ("tracks") each frame and sends their joints to the shader (fx.js, marea_dancer),
// which draws every dancer on every stage from those six. Stages are rows of dancers standing on a floor
// line somewhere in the room (the wall1 above the top of the seats, the block3, the seats, the hero...), found
// by name in the layout at bundle time, so a rescan moves them with the room.
import * as T from 'three'
import {musicDrivers, smooth} from '../../core.js'

// bone lengths in dancer units (feet on 0, about 1 tall)
const B = {torso: .3, neck: .115, sh: .1, shDrop: .022, upper: .165, fore: .155, hip: .055, thigh: .262, shin: .258, ankle: .018}

// a pose: pelvis sway and drop, torso lean, head tilt and drop, arms (shoulder angle from hanging down, outward;
// elbow bend: + keeps turning outward/up, - folds the forearm across the body), feet x (absolute) and lift
const KEYS = ['bx', 'by', 'lean', 'head', 'hd', 'aL', 'eL', 'aR', 'eR', 'fL', 'fR', 'uL', 'uR']
const BASE = {bx: 0, by: .01, lean: 0, head: 0, hd: 0, aL: .12, eL: -.1, aR: .12, eR: -.1, fL: -.065, fR: .065, uL: 0, uR: 0}
const pose = o => ({...BASE, ...o})
const mirror = p => ({...p, bx: -p.bx, lean: -p.lean, head: -p.head, aL: p.aR, eL: p.eR, aR: p.aL, eR: p.eL, fL: -p.fR, fR: -p.fL, uL: p.uR, uR: p.uL})

// the key poses, drawn by hand
// lost: weight on one hip, head down and to the side, one arm across the body holding the other
const STILL = pose({bx: .024, by: .018, lean: -.04, head: .3, hd: .05, aL: .2, eL: -1.95, aR: .07, eR: -.06, fL: -.045, fR: .062, uL: .008})
const STILL2 = pose({bx: .018, by: .014, lean: -.03, head: .2, hd: .044, aL: .24, eL: -2.05, aR: .09, eR: -.1, fL: -.045, fR: .062, uL: .004})
const SWAY_L = pose({bx: -.032, by: .022, lean: -.075, head: -.16, hd: .012, aL: .32, eL: .55, aR: .22, eR: -.5, fL: -.085, fR: .07})
// the two-step: fists up in front of the chest, one high one low, trading on every step
const STEP_L = pose({bx: -.04, by: .05, lean: -.06, head: .08, hd: .012, aL: .36, eL: -2.95, aR: .5, eR: -1.75, fL: -.155, fR: .03})
const TAP_L = pose({bx: -.055, by: .02, lean: .04, head: -.06, aL: .5, eL: -1.8, aR: .34, eR: -2.9, fL: -.14, fR: -.02, uR: .022})
const PUMP_UP = pose({bx: .025, by: .016, lean: .07, head: .14, aL: .5, eL: -2.05, aR: 2.85, eR: .12, fL: -.088, fR: .088})
const PUMP_DN = pose({bx: .004, by: .055, lean: .02, head: .02, hd: .022, aL: .45, eL: -2.15, aR: 1.55, eR: 1.45, fL: -.088, fR: .088})
const UP_L = pose({bx: -.032, by: .022, lean: -.085, head: -.2, aL: 2.5, eL: .4, aR: 2.75, eR: .16, fL: -.09, fR: .08})
const REACH_L = pose({bx: -.055, by: .045, lean: -.19, head: -.24, aL: 1.72, eL: .14, aR: .72, eR: -1.95, fL: -.17, fR: .05})
const CURL = pose({by: .075, head: .02, hd: .048, aL: .52, eL: -2.6, aR: .52, eR: -2.6, fL: -.07, fR: .07})
const ONE_UP = pose({bx: .025, by: .004, lean: .09, head: .22, aL: .24, eL: .12, aR: 3.02, eR: 0, fL: -.035, fR: .075})
const OPEN = pose({by: .03, lean: 0, head: -.05, aL: 1.95, eL: .5, aR: 1.95, eR: .5, fL: -.1, fR: .1})

// moves: key poses per `div` beats, plus layers: a dip on the beat, a slow hip sway, a head nod
export const MOVES = {
  lost: {div: 4, keys: [STILL, STILL2], bounce: 0, sway: .003, nod: 0},
  sway: {div: 2, keys: [SWAY_L, mirror(SWAY_L)], bounce: .008, sway: 0, nod: .004},
  step: {div: 1, keys: [STEP_L, TAP_L, mirror(STEP_L), mirror(TAP_L)], bounce: .03, sway: 0, nod: .012},
  groove: {div: 1, keys: [PUMP_UP, PUMP_DN, mirror(PUMP_UP), mirror(PUMP_DN)], bounce: .028, sway: .008, nod: .01},
  hands: {div: 2, keys: [UP_L, mirror(UP_L)], bounce: .022, sway: 0, nod: .006},
  reach: {div: 2, keys: [REACH_L, CURL, mirror(REACH_L), ONE_UP], bounce: .01, sway: 0, nod: 0},
  open: {div: 2, keys: [OPEN, UP_L, OPEN, mirror(UP_L)], bounce: .018, sway: .01, nod: .006},
}

// six people: beat offset (so a crowd isn't in unison), size of their moves, a ponytail, their own taste in moves
const TRACKS = [
  {off: 0, amp: 1, hair: 1, late: 0, alt: {}},
  {off: 2, amp: .88, hair: 0, late: .04, alt: {step: 'groove'}},
  {off: 1, amp: 1.1, hair: 1, late: .02, alt: {groove: 'step', hands: 'open'}},
  {off: 3, amp: .92, hair: 0, late: .05, alt: {step: 'groove', reach: 'sway'}},
  {off: 2, amp: 1.05, hair: 0, late: .01, alt: {hands: 'open'}},
  {off: 1, amp: .95, hair: 1, late: .03, alt: {groove: 'step'}},
]

const lerp = (a, b, f) => a + (b - a) * f
const mix = (A, Bp, f) => { const o = {}; for (const k of KEYS) o[k] = lerp(A[k], Bp[k], f); return o }
const rot = (v, a) => [v[0] * Math.cos(a) + v[1] * Math.sin(a), -v[0] * Math.sin(a) + v[1] * Math.cos(a)]   // turns +y toward +x
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s]

// the pose of one move at beat position b (beats since the song's first beat, fractional)
function movePose(name, b, amp) {
  const m = MOVES[name] ?? MOVES.lost, n = m.keys.length
  const kp = Math.max(0, b) / m.div, i = Math.floor(kp), f = kp - i
  const A = m.keys[i % n], Bp = m.keys[(i + 1) % n]
  const e = smooth(f / .82)                                // land on the beat, hold a moment
  const p = mix(A, Bp, e)
  const lift = Math.sin(Math.PI * Math.min(1, f / .82))    // a foot that changes place leaves the floor
  p.uL += .045 * lift * Math.min(1, Math.abs(Bp.fL - A.fL) / .05)
  p.uR += .045 * lift * Math.min(1, Math.abs(Bp.fR - A.fR) / .05)
  const ph = b - Math.floor(b)
  p.by += m.bounce * amp * (.5 + .5 * Math.cos(2 * Math.PI * (ph - .08)))   // down on the beat
  p.hd += m.nod * amp * (.5 + .5 * Math.cos(2 * Math.PI * (ph - .14)))
  p.bx += m.sway * amp * Math.sin(Math.PI * b)
  p.lean += m.sway * amp * 1.3 * Math.sin(Math.PI * b + .5)
  if (amp !== 1) for (const k of ['aL', 'aR']) p[k] = BASE[k] + (p[k] - BASE[k]) * (.75 + .25 * amp)
  return p
}

// joints from a pose: head, neck, pelvis, shoulders, elbows, hands, hips, knees, feet (dancer units, y up)
function joints(P) {
  const pel = [P.bx, .5 - P.by], up = rot([0, 1], P.lean), right = rot([1, 0], P.lean)
  const neck = add(pel, up, B.torso)
  const head = add(neck, rot([0, 1], P.lean + P.head), B.neck - P.hd)
  const shL = add(add(neck, right, -B.sh), up, -B.shDrop), shR = add(add(neck, right, B.sh), up, -B.shDrop)
  const arm = (sh, a, e, s) => {
    const el = add(sh, rot([s * Math.sin(a), -Math.cos(a)], P.lean), B.upper)
    return [el, add(el, rot([s * Math.sin(a + e), -Math.cos(a + e)], P.lean), B.fore)]
  }
  const [elL, haL] = arm(shL, P.aL, P.eL, -1), [elR, haR] = arm(shR, P.aR, P.eR, 1)
  const hpL = add(pel, right, -B.hip), hpR = add(pel, right, B.hip)
  // two-bone legs: the knee bends forward, which a front view sees as a slight outward kink
  const leg = (hp, fx, lift, s) => {
    let ft = [fx, B.ankle + lift]
    const d = [ft[0] - hp[0], ft[1] - hp[1]], len = Math.hypot(...d), reach = B.thigh + B.shin - 1e-3
    if (len > reach) ft = add(hp, d, reach / len)
    const L = Math.min(len, reach), along = (B.thigh * B.thigh - B.shin * B.shin + L * L) / (2 * L)
    const perp = Math.sqrt(Math.max(0, B.thigh * B.thigh - along * along)), u = [d[0] / len, d[1] / len]
    const n = [-u[1] * s, u[0] * s]                          // the outward side
    return [add(add(hp, u, along), n, perp * .32 * (n[0] * s > 0 ? 1 : -1)), ft]
  }
  const [knL, ftL] = leg(hpL, P.fL, P.uL, -1), [knR, ftR] = leg(hpR, P.fR, P.uR, 1)
  return [head, neck, pel, shL, shR, elL, elR, haL, haR, hpL, hpR, knL, knR, ftL, ftR]
}

// keyframes [t, a, b, ...] eased from one to the next: the value at t
export function keyed(keys) {
  const k = keys.slice().sort((x, y) => x[0] - y[0])
  return t => {
    let i = 0
    while (i + 1 < k.length && k[i + 1][0] <= t) i++
    const A = k[i], B = k[Math.min(i + 1, k.length - 1)]
    const f = B[0] > A[0] ? smooth((t - A[0]) / (B[0] - A[0])) : 0
    return A.slice(1).map((a, j) => a + (B[j + 1] - a) * (t < A[0] ? 0 : f))
  }
}

const boxOf = s => {
  const xs = s.outline.map(p => p[0]), ys = s.outline.map(p => p[1])
  return {x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys)}
}
const overlap = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) / Math.max(1, a.x1 - a.x0)

// the stages, from the scan: [centre x, floor y, reflection depth, max height, width, max dancers, zoom]
// order matters: the shader takes the first stage a pixel falls in, so the hero comes before the block3
export const STAGES = ['hero', 'wall1', 'wall2', 'wall4', 'block3', 'seats', 'wall5', 'wall3']
const SEEDS = [0, 0, 2, 4, 1, 3, 5, 2]          // which person each stage's first dancer is (0 = the lone dancer)
export function findStages(layout) {
  const by = Object.fromEntries(layout.surfaces.map(s => [s.name, boxOf(s)]))
  const out = {}
  const put = (name, b, floor, H, n, extra = {}) => {
    if (!b || H < 30) return
    out[name] = {cx: (b.x0 + b.x1) / 2, floor, reflect: 0, H, width: b.x1 - b.x0, max: n, zoom: 0, ...extra}
  }
  const bo = by.hero
  if (bo) put('hero', bo, bo.y1 - 7, (bo.y1 - bo.y0) * .64, 1)
  const cu = by.wall1 ?? by.door
  if (cu) {
    // the dancers stand on the top line of seat2 / seat3 where it's in front of the wall1: the waterline
    const back = [by.seat2, by.seat3].filter(b => b && overlap(cu, b) > .3).map(b => b.y0)
    const floor = back.length ? Math.min(...back) - 2 : cu.y1 - 12
    const H = Math.min(400, (floor - cu.y0) * .66)
    put('wall1', {x0: cu.x0 + 16, x1: cu.x1 - 16, y0: cu.y0, y1: cu.y1}, floor, H, 6, {reflect: Math.min(170, cu.y1 - floor - 10), zoom: 1})
  }
  const lw = by.wall2
  if (lw) {
    const below = [by.top4, by.block2].filter(b => b && overlap(lw, b) > .3).map(b => b.y0)
    const floor = below.length ? Math.min(...below) - 6 : lw.y1 - 10
    put('wall2', lw, floor, Math.min((floor - lw.y0) * .8, (lw.x1 - lw.x0) * 1.45), 1)
  }
  const pi = by.wall4
  if (pi) put('wall4', pi, pi.y1 - 10, Math.min((pi.y1 - pi.y0) * .5, (pi.x1 - pi.x0) * 3.2), 1)
  const ca = by.block3
  if (ca) { const H = (ca.y1 - ca.y0) * .8; put('block3', {...ca, x0: ca.x0 + 30, x1: ca.x1 - 30}, ca.y1 - 10, H, Math.max(1, Math.min(7, Math.round((ca.x1 - ca.x0 - 60) / (H * .62))))) }
  const so = by.seat1
  if (so) { const H = (so.y1 - so.y0) * .84; put('seats', {...so, x0: so.x0 + 40, x1: so.x1 - 20}, so.y1 - 8, H, Math.max(1, Math.min(6, Math.round((so.x1 - so.x0 - 60) / (H * .62))))) }
  const sl = by.wall5
  if (sl) { const H = (sl.y1 - sl.y0) * .88; put('wall5', sl, sl.y1 - 4, H, Math.max(1, Math.min(5, Math.round((sl.x1 - sl.x0) / (H * .62))))) }
  // a row of small dancers on the ledge of wall3 above the slab, as far right as the ledge stays tall enough
  const ma = by.wall3, slab = by.slab
  if (ma && slab) {
    const m = layout.surfaces.find(s => s.name === 'wall3').outline
    const topAt = x => Math.min(...m.filter(p => Math.abs(p[0] - x) < 20 && p[1] < slab.y0).map(p => p[1]), slab.y0)
    const floor = slab.y0 - 6, x0 = Math.max(ma.x0, slab.x0) + 10
    let x1 = x0
    for (let x = x0; x < Math.min(ma.x1, slab.x1); x += 10) if (floor - topAt(x) > 85) x1 = x
    const H = Math.min(...[x0, x1].map(x => floor - topAt(x))) * .78
    if (x1 - x0 > 120) put('wall3', {x0, x1, y0: ma.y0, y1: floor}, floor, H, Math.max(1, Math.min(6, Math.round((x1 - x0) / (H * .7)))))
  }
  return out
}

// recipe.crowd: [[t, stage, count, seconds to get there]...] ('max' = as many as fit); recipe.moves: [[t, move]...];
// recipe.freeze: [[from, to]...]; recipe.spill: {at, speed}
export function makeDancers({song, drums, recipe, layout}) {
  const drv = musicDrivers(song, drums)
  const stages = findStages(layout)
  const hero = layout.surfaces.find(s => s.name === 'hero')
  const bb = hero ? boxOf(hero) : {x0: 935, x1: 935, y0: 900, y1: 900}
  const origin = [(bb.x0 + bb.x1) / 2, bb.y0 + (bb.y1 - bb.y0) * .25]
  const moves = (recipe.moves ?? [[0, 'lost']]).slice().sort((a, b) => a[0] - b[0])
  const freeze = recipe.freeze ?? []
  const spill = recipe.spill ?? {at: 1e9, speed: 700}
  const look = keyed(recipe.looks ?? [[0, 0, 1]])
  // per stage: count keyframes (piecewise linear)
  const crowd = {}
  for (const [t, name, n, sec = 2] of recipe.crowd ?? []) {
    const st = stages[name]
    if (!st) continue
    ;(crowd[name] ??= [[0, 0]]).push([t, n === 'max' ? st.max : Math.min(n, st.max), sec])
  }
  const countAt = (name, t) => {
    const k = crowd[name]
    if (!k) return 0
    let c = 0
    for (let i = 1; i < k.length; i++) {
      const [t1, n1, sec] = k[i]
      if (t < t1) break
      const prev = c
      c = prev + (n1 - prev) * Math.min(1, (t - t1) / Math.max(sec, .01))
    }
    return c
  }
  const uniforms = {
    mdJ: {value: Array.from({length: 48}, () => new T.Vector4())},
    mdA: {value: Array.from({length: 8}, () => new T.Vector4(0, 0, 0, 0))},
    mdB: {value: Array.from({length: 8}, () => new T.Vector4(1, 1, 0, 0))},
    mdG: {value: new T.Vector4(1e5, origin[0], origin[1], .12)},
    mdL: {value: new T.Vector4(0, 1, 2, 0)},
  }
  // the beat position the dancers move to (held still while a freeze lasts)
  const clock = t => {
    for (const [a, b] of freeze) if (t >= a && t < b) return a
    return t
  }
  const beatAt = t => drv.at(t).beatN
  function trackPose(tr, t) {
    const P = TRACKS[tr], tt = clock(t)
    const b = beatAt(tt) + P.off - P.late
    let i = 0
    while (i + 1 < moves.length && moves[i + 1][0] <= tt) i++
    const name = n => P.alt[n] ?? n
    const amp = P.amp * (.7 + .45 * drv.at(tt).energy)
    let p = movePose(name(moves[i][1]), b, amp)
    const since = tt - moves[i][0]
    if (i > 0 && since < 1.2) p = mix(movePose(name(moves[i - 1][1]), b, amp), p, smooth(since / 1.2))
    p.by += .004 * Math.sin(tt * 1.4 + tr)                    // breathing
    return p
  }
  function frame(t, u) {
    const J = u.mdJ.value
    for (let tr = 0; tr < 6; tr++) {
      const j = joints(trackPose(tr, t))
      // the ponytail hangs behind the head and trails its motion
      const h0 = joints(trackPose(tr, t - .11))[0], v = [j[0][0] - h0[0], j[0][1] - h0[1]]
      let tip = add(j[0], [-.085 - v[0] * 3, -.12 - v[1] * 1.6])
      const dl = Math.hypot(tip[0] - j[0][0], tip[1] - j[0][1]), lim = .19
      if (dl > lim) tip = add(j[0], [(tip[0] - j[0][0]) * lim / dl, (tip[1] - j[0][1]) * lim / dl])
      j.push(TRACKS[tr].hair ? tip : j[0])
      for (let q = 0; q < 8; q++) J[tr * 8 + q].set(j[2 * q][0], j[2 * q][1], j[2 * q + 1][0], j[2 * q + 1][1])
    }
    STAGES.forEach((name, s) => {
      const st = stages[name]
      if (!st) { u.mdB.value[s].set(1, 1, 0, 0); return }
      const c = countAt(name, t)
      // the wall1 pulls back as more people join: narrower spacing, smaller dancers
      const n = st.zoom ? Math.max(1, c) : st.max
      const spacing = st.width / (n + (st.zoom ? .35 : 0))
      const H = st.zoom ? Math.min(st.H, spacing * 1.9) : st.max === 1 ? st.H : Math.min(st.H, spacing * 1.7)
      const shift = st.zoom ? .25 * (1 - Math.cos(Math.PI * Math.max(0, c - 1))) : (st.max % 2 ? 0 : .5)
      u.mdA.value[s].set(st.cx, st.floor, shift, st.reflect)
      u.mdB.value[s].set(spacing, H, c, SEEDS[s] + s * .11)
    })
    // the spill: dancers away from the hero wait for the wave from it to reach them
    u.mdG.value.x = t < spill.at - 25 ? 1e5 : t < spill.at ? 0 : (t - spill.at) * spill.speed
    let grain = .12
    for (const [a, b] of freeze) if (t >= a && t < b) grain = .35
    u.mdG.value.w = grain
    const [lk, glow] = look(t)
    u.mdL.value.set(lk, glow, 2, 0)          // z: the dancer loop bound (a uniform, so the shader compiler keeps a loop)
  }
  return {uniforms, frame, stages}
}
