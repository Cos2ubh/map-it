// "Taar Bijli" — the owner's third song (Gangs of Wasseypur). Electric + gunfight. The slab frame is the
// star: marquee bulbs chase round its border and neon frames blast outward on the beat. Every gunshot
// in the track leaves a glowing bullet hole on a real object and shakes the room; the hero gets shot
// in the standoff; the machine-gun burst strafes the room. Wasseypur easter eggs (original artwork):
// coal embers, a coal train passing, a rusty WASSEYPUR signboard, and a power cut at the end.
import * as T from 'three'
import {DURATION, ORDER, ID, MAX_ID, GAPS, STANDOFF, HERO_SHOT, MG, SHATTER, TRAINS, POWERCUT, BSOLO, layout,
  SCAN, TRACER, TITLES, LEVITATE, LASERS, MELT, FIREWORKS, drums,
  presence, energyAt, bandsAt, beatAt, recentShots, song} from './score.js'
import * as F from './features.js'
import {makeStage} from '../effects/stage.js'
import stageSong from './song.json'
import stageDrums from './drums.json'

// the shared stage layer: scan-and-identify, 5 s object solos, the door act (effects/stage.js)
const STAGE = makeStage({song: stageSong, drums: stageDrums, F,
  plan: {top4: {style: 'spark', lightAt: 1}, quiet: [BSOLO, STANDOFF, ...GAPS, [POWERCUT + 1.5, DURATION + 1]], "colors":["#60a5fa","#ef4444","#facc15"],"blocks":[{"at":58.4,"identify":8,"beats":8,"solos":["door","slab","block2","block1","wall5"]},{"at":296,"identify":0,"beats":8,"solos":["top4","top1","hero","ledges","wall3"]}],"door":[205,215]}})
export {default as track} from './track.mp3'

export const title = 'Taar Bijli'
export const duration = DURATION
export const seed = 7

const featTex = new T.DataTexture(new Uint8Array(F.width * F.height * 4), F.width, F.height, T.RGBAFormat)
featTex.magFilter = featTex.minFilter = T.NearestFilter
featTex.needsUpdate = true
;(async () => {
  const bin = Uint8Array.from(atob(F.data), c => c.charCodeAt(0))
  const raw = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  featTex.image.data.set(new Uint8Array(raw))
  featTex.needsUpdate = true
})()

// Rusty signboard text, drawn once into a texture
const signCanvas = document.createElement('canvas')
signCanvas.width = 1024; signCanvas.height = 300
{
  const g = signCanvas.getContext('2d')
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 300)
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.font = 'bold 168px Impact, "Arial Black", sans-serif'; g.fillText('WASSEYPUR', 512, 120)
  g.font = 'bold 54px "Arial Black", sans-serif'; g.fillText('— DHANBAD —', 512, 250)
}
const signTex = new T.CanvasTexture(signCanvas)
// v10: the title that slams onto the wall1
const titleCanvas = document.createElement('canvas')
titleCanvas.width = 1024; titleCanvas.height = 256
{
  const g = titleCanvas.getContext('2d')
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 256)
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.font = 'bold 190px Impact, "Arial Black", sans-serif'; g.fillText('TAAR BIJLI', 512, 132)
}
const titleTex = new T.CanvasTexture(titleCanvas)

const NS = Math.max(1, F.wall5)
const arr = (n, v = 0) => ({value: new Array(n).fill(v)})
const vecs = (n, f) => ({value: Array.from({length: n}, f)})
export const uniforms = {
  ...STAGE.uniforms,
  feat: {value: featTex}, sign: {value: signTex}, titleTex: {value: titleTex},
  kick: {value: 0}, snare: {value: 0}, hat: {value: 0}, kickBig: {value: 0}, drumGate: {value: 0},
  scanY: {value: -999}, wire: {value: 0}, tracer: {value: -1}, tracerA: {value: new T.Vector4()},
  titleT: {value: -1}, titleRect: {value: new T.Vector4(1480, 300, 330, 82)}, lev: {value: 0}, liftPx: {value: 0},
  laserOn: {value: 0}, laserMode: {value: 0}, laserO: {value: new T.Vector4()}, melt: {value: 0},
  glitch: {value: 0}, glitchSeed: {value: 0}, fw: vecs(3, () => new T.Vector4(0, 0, 99, 0)),
  sec: arr(12), eq: arr(NS + 1), bounce: arr(3), noteDT: arr(4, -1), noteLane: arr(4),
  holes: vecs(12, () => new T.Vector4(0, 0, 99, 0)),
  arcs: vecs(2, () => new T.Vector4(0, 0, 0, 0)), arcAge: arr(2, 99), arcSeed: arr(2),
  beatEnv: {value: 0}, beatFrac: {value: 0}, beatCount: {value: 0}, beatIdx: {value: 0}, energy: {value: 0},
  low: {value: 0}, gapCut: {value: 0}, warm: {value: 0}, frames: {value: 0}, pulseWave: {value: 0},
  shake: {value: new T.Vector2()}, flash: {value: 0}, flashCol: {value: new T.Vector3(1, 1, 1)},
  standoff: {value: 0}, heroAlive: {value: 1}, shardT: {value: -1}, train: {value: -1}, signOn: {value: 0},
  embers: {value: 0}, danceFloor: {value: 0}, eqBars: {value: 0}, shatterT: {value: -1}, power: {value: 1},
  bulbsAlive: {value: 1}, hitLane: {value: 0}, mode: {value: 0}, strobe: {value: 0}, hue: {value: 0}, mgRed: {value: 0},
  slabQ: {value: [0, 1, 2, 3].map(() => new T.Vector2())}, slabPerim: {value: 1},
  soloOn: arr(MAX_ID), soloActive: {value: 0}, soloPhase: {value: 0}, soloSlab: {value: 0}, soloAll: {value: 0},
  bsoloT: {value: -1}, bsoloB: {value: 0},
  slabBox: {value: new T.Vector4(480, 315, 290, 188)}, block1Box: {value: new T.Vector4(735, 646, 75, 102)},
  subBox: {value: new T.Vector4(74, 708, 73, 102)}, heroBox: {value: new T.Vector4(795, 891, 33, 118)},
}

const smooth = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }
const ramp = (t, a, b) => smooth((t - a) / (b - a))
const h1 = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }
const eqBuf = new Float32Array(24)

// Object centres, and candidate bullet-hole points inside real surfaces (deterministic)
const box = {}
for (const s of layout.surfaces) {
  const xs = s.outline.map(p => p[0]), ys = s.outline.map(p => p[1])
  box[s.name] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2,
    (Math.max(...xs) - Math.min(...xs)) / 2, (Math.max(...ys) - Math.min(...ys)) / 2]
}
if (!box.wall1 && box.door) box.wall1 = box.door   // the door stands in for the wall1
const inside = (p, poly) => {
  let c = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j]
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c
  }
  return c
}
const HOLE_SURF = ['wall3', 'wall1', 'seat2', 'seat3', 'seat1', 'block3', 'wall2', 'wall1', 'wall3', 'wall5']
const holePts = []
for (let k = 0, tries = 0; holePts.length < 96 && tries < 20000; tries++) {
  const s = layout.surfaces.find(x => x.name === HOLE_SURF[holePts.length % HOLE_SURF.length])
  if (!s) { holePts.push([960, 400]); continue }
  const b = box[s.name], p = [b[0] + (h1(tries * 3.1) * 2 - 1) * b[2], b[1] + (h1(tries * 7.7) * 2 - 1) * b[3]]
  if (inside(p, s.outline) && !(s.name === 'wall3' && Math.abs(p[0] - box.slab[0]) < box.slab[2] + 10 && Math.abs(p[1] - box.slab[1]) < box.slab[3] + 10)) holePts.push(p)
}
// The slab's real four corners (it is skewed in projector space; a bounding box sits off the real edge)
const slabOut = layout.surfaces.find(x => x.name === 'slab')?.outline ?? [[190, 126], [768, 126], [768, 502], [190, 502]]
const pick = f => slabOut.reduce((a, p) => f(p) > f(a) ? p : a)
const SLABQ = [pick(p => -(p[0] + p[1])), pick(p => p[0] - p[1]), pick(p => p[0] + p[1]), pick(p => p[1] - p[0])]
const SLABPERIM = SLABQ.reduce((sum, p, i) => sum + Math.hypot(SLABQ[(i + 1) % 4][0] - p[0], SLABQ[(i + 1) % 4][1] - p[1]), 0)
const ARC_NODES = ['slab', 'block1', 'block2', 'hero', 'seat2', 'seat3', 'top1', 'top2', 'ledge1', 'seat1', 'wall1', 'wall2', 'slab2', 'block4']

// Spotlight solos: one object performs alone for 2 beats, with beats of darkness in between
const SOLO_RUNS = [[58.4, 83.6], [296, 321]]
const SOLO_STEPS = ['hero', 'wall1', null, 'slab', 'seats', null, 'block1', 'block4', null, 'block2', 'slab2', null,
  'top1', 'wall5', null, 'wall3', 'ledges', null, 'hero', 'wall1', 'all']
const SOLO_GROUPS = {seats: ['seat1', 'seat2', 'seat3'], ledges: ['ledge1', 'ledge2'], top1: ['top1', 'top2']}
const firstBeat = t0 => song.beats.findIndex(x => x >= t0)

// v10: latest drum hit envelope (strength-weighted, decays at rate k)
function hitEnv(list, t, k, minS = 0) {
  let lo = 0, hi = list.length
  while (lo < hi) { const m = (lo + hi) >> 1; if (list[m][0] <= t) lo = m + 1; else hi = m }
  let best = 0
  for (let i = lo - 1; i >= 0 && t - list[i][0] < 1; i--) if (list[i][1] >= minS) best = Math.max(best, Math.exp(-(t - list[i][0]) * k) * list[i][1])
  return best
}
const inRuns = (t, runs) => runs.reduce((m, [a, z]) => Math.max(m, Math.min(ramp(t, a - .4, a + .2), 1 - ramp(t, z - .3, z + .2))), 0)
// fireworks: launched on strong kicks in the finale, at least 1.1 s apart
const FW = []
for (const [kt, ks] of drums.kicks) if (kt >= FIREWORKS[0] && kt < FIREWORKS[1] && ks >= .7 && (!FW.length || kt - FW[FW.length - 1] >= 1.1)) FW.push(kt)

export function frame({seconds: t, uniforms: u}) {
  STAGE.frame(t, u)
  if (box.slab) u.slabBox.value.set(...box.slab)
  SLABQ.forEach((p, i) => u.slabQ.value[i].set(p[0], p[1])); u.slabPerim.value = SLABPERIM
  if (box.block1) u.block1Box.value.set(...box.block1)
  if (box.block2) u.subBox.value.set(...box.block2)
  if (box.hero) u.heroBox.value.set(...box.hero)
  ORDER.forEach((n, i) => { u.sec.value[i] = presence(n, t) })
  const e = energyAt(t), b = beatAt(t)
  u.energy.value = e
  u.beatEnv.value = b.index >= 0 ? Math.exp(-b.frac * 5) : 0
  u.beatFrac.value = b.frac
  u.beatCount.value = Math.max(0, b.index + b.frac)
  u.beatIdx.value = b.index
  u.hue.value = t * .03
  bandsAt(t, eqBuf)
  for (let i = 0; i < NS; i++) u.eq.value[i + 1] = eqBuf[Math.min(23, Math.round(i * 23 / Math.max(1, NS - 1)))] * ramp(t, 13, 14)
  u.low.value = (eqBuf[0] + eqBuf[1] + eqBuf[2] + eqBuf[3]) / 4
  const big = 1 - presence('intro', t)
  u.mode.value = Math.floor(b.index / 32) % 4            // marquee colour mode changes every 32 beats

  let cut = 0
  for (const [a, z] of GAPS) cut = Math.max(cut, Math.min(ramp(t, a, a + .15), 1 - ramp(t, z - .1, z + .05)))
  u.gapCut.value = cut
  u.standoff.value = Math.min(ramp(t, STANDOFF[0], STANDOFF[0] + .2), 1 - ramp(t, STANDOFF[1] - .05, STANDOFF[1] + .05))
  u.warm.value = ramp(t, 2, 13)                          // bulbs light one by one in the intro
  u.frames.value = big * (1 - cut) * (.6 + .4 * e) * (1 - u.standoff.value)
  u.strobe.value = (presence('build', t) * .4 + presence('peak', t) * .6 + presence('finale', t)) * (b.index % 2 ? 1 : 0) * (b.frac < .12 ? 1 : 0)

  // block1 rhythm game: the next 4 beats fall down 4 lanes
  for (let k = 0; k < 4; k++) {
    const bt = song.beats[b.index + 1 + k]
    u.noteDT.value[k] = bt !== undefined && t > 13 ? bt - t : -1
    u.noteLane.value[k] = Math.floor(h1(b.index + 1 + k) * 4)
  }
  u.hitLane.value = Math.floor(h1(Math.max(0, b.index)) * 4)

  // Electric arcs between objects on every beat (two at a time)
  for (let k = 0; k < 2; k++) {
    const bi = b.index - k
    const A = box[ARC_NODES[Math.floor(h1(bi * 2.3 + 1) * ARC_NODES.length)]], B = box[ARC_NODES[Math.floor(h1(bi * 5.7 + 2) * ARC_NODES.length)]]
    if (A && B && bi >= 0) { u.arcs.value[k].set(A[0], A[1], B[0], B[1]); u.arcAge.value[k] = k + b.frac; u.arcSeed.value[k] = bi }
    else u.arcAge.value[k] = 99
  }
  const arcGate = (presence('electric', t) + presence('groove', t) + presence('rampage', t) + presence('rampage2', t) + presence('finale', t)) * (1 - cut)
  if (arcGate < .1) u.arcAge.value[0] = u.arcAge.value[1] = 99

  // Gunshots: bullet holes on real objects, shake, muzzle flash
  for (const h of u.holes.value) h.set(0, 0, 99, 0)
  let fl = 0, sx = 0, sy = 0
  recentShots(t, 3, 12).forEach(([at, sc, i], k) => {
    const age = t - at, str = Math.min(1.6, sc / 25)
    let p = holePts[i % holePts.length]
    if (at >= MG[0] && at <= MG[1]) { const q = (at - MG[0]) / (MG[1] - MG[0]); p = [150 + q * 1700, 380 + 180 * Math.sin(q * 9) + (h1(i) - .5) * 120] }
    if (Math.abs(at - HERO_SHOT) < .01 && box.hero) p = [box.hero[0], box.hero[1]]
    u.holes.value[k].set(p[0], p[1], age, str)
    fl = Math.max(fl, Math.exp(-age * 22) * str)
    const amp = 14 * str * Math.exp(-age * 10)
    sx += (h1(i * 9.1 + Math.floor(t * 40)) - .5) * 2 * amp; sy += (h1(i * 3.3 + Math.floor(t * 40)) - .5) * 2 * amp
  })
  u.shake.value.set(sx, sy)
  u.flash.value = Math.min(.55, fl * .6)
  u.mgRed.value = t >= MG[0] && t < MG[1] + .4 ? 1 : 0
  u.heroAlive.value = t < HERO_SHOT ? 1 : ramp(t, BSOLO[1] - .2, BSOLO[1] + 1)   // its solo brings it back
  const blowAt = BSOLO[1] - .45                          // the solo ends by blowing the hero apart again
  u.shardT.value = t >= HERO_SHOT && t < HERO_SHOT + 2 ? t - HERO_SHOT : t >= blowAt && t < blowAt + 2 ? t - blowAt : -1

  // Wasseypur easter eggs
  u.train.value = -1
  for (const [a, z] of TRAINS) if (t >= a && t < z) u.train.value = (t - a) / (z - a)
  u.signOn.value = Math.max(ramp(t, 5, 7) * (1 - ramp(t, 13, 14)), u.train.value >= 0 ? Math.sin(Math.PI * u.train.value) : 0)
  u.embers.value = .3 * presence('intro', t) + presence('warzone', t) + .5 * presence('finale', t) + .4 * presence('standoff', t)

  u.pulseWave.value = (presence('groove', t) + presence('peak', t) + presence('rampage2', t) + presence('finale', t)) * (1 - cut)
  const th = u.beatEnv.value * big * (1 - cut)
  u.bounce.value[0] = b.index % 4 === 2 ? th : 0
  u.bounce.value[1] = b.index % 2 === 0 ? th : 0
  u.bounce.value[2] = b.index % 2 === 1 ? th : 0
  u.danceFloor.value = presence('peak', t) + presence('finale', t)
  u.eqBars.value = presence('peak', t) + presence('rampage2', t) * .6 + presence('finale', t)
  u.shatterT.value = t >= SHATTER && t < SHATTER + 8 ? t - SHATTER : -1

  // ===== v10 =====
  u.kick.value = hitEnv(drums.kicks, t, 9)
  u.snare.value = hitEnv(drums.snares, t, 10)
  u.hat.value = hitEnv(drums.hats, t, 20)
  u.kickBig.value = hitEnv(drums.kicks, t, 6, .65)
  u.drumGate.value = big * (1 - cut) * (1 - u.standoff.value) * (t < POWERCUT ? 1 : 0)
  u.scanY.value = t >= SCAN[0] && t < SCAN[1] + .6 ? -40 + (t - SCAN[0]) / (SCAN[1] - SCAN[0]) * 1160 : -999
  u.wire.value = ramp(t, SCAN[0], SCAN[0] + .3) * (1 - ramp(t, 12.4, 13.6))
  u.tracer.value = t >= TRACER[0] && t < TRACER[1] ? (t - TRACER[0]) / (TRACER[1] - TRACER[0]) : -1
  if (box.hero) u.tracerA.value.set(1890, 360, box.hero[0], box.hero[1] - box.hero[3] * .3)
  u.titleT.value = -1
  for (const a of TITLES) if (t >= a && t < a + 3.2) u.titleT.value = t - a
  if (box.wall1) { const [cx, cy, hw, hh] = box.wall1, w = Math.min(hw * .85, 400); u.titleRect.value.set(cx, cy - hh * .3, w, w / 4) }
  u.lev.value = inRuns(t, LEVITATE)
  u.liftPx.value = 12 + 46 * u.kickBig.value + 8 * u.kick.value
  u.laserOn.value = inRuns(t, LASERS) * (1 - cut)
  u.laserMode.value = drums.snares.filter(x => x[0] <= t && x[1] > .6).length % 5   // formation changes on big snares
  if (box.hero && box.block1) u.laserO.value.set(box.hero[0], box.hero[1] - box.hero[3], box.block1[0], box.block1[1] - box.block1[3])
  u.melt.value = presence('warzone', t) * (1 - cut)
  u.glitch.value = t >= MG[0] && t < MG[1] + .4 ? 1 : 0
  u.glitchSeed.value = Math.floor(t * 15)
  for (const f of u.fw.value) f.set(0, 0, 99, 0)
  let fi = 0
  for (let i = FW.length - 1; i >= 0 && fi < 3; i--) {
    const age = t - FW[i]
    if (age < 0 || age > 2.6) continue
    const [cx, cy, hw, hh] = box.wall1 ?? [1480, 450, 440, 450]
    u.fw.value[fi++].set(cx - hw * .8 + h1(i * 3.1) * hw * 1.6, 110 + h1(i * 7.7) * 300, age, h1(i * 1.3))
  }

  // Spotlight solos
  u.soloOn.value.fill(0); u.soloActive.value = 0; u.soloSlab.value = 0; u.soloAll.value = 0
  for (const [a, z] of SOLO_RUNS) {
    if (t < a || t >= z || b.index < 0) continue
    const k = Math.floor((b.index - firstBeat(a)) / 2), step = SOLO_STEPS[Math.min(k, SOLO_STEPS.length - 1)]
    if (k < 0) continue
    u.soloActive.value = 1
    u.soloPhase.value = ((b.index - firstBeat(a)) % 2 + b.frac) / 2
    if (step === 'all') u.soloAll.value = 1
    else if (step) for (const n of SOLO_GROUPS[step] ?? [step]) { if (ID[n]) u.soloOn.value[ID[n]] = 1; if (n === 'slab') u.soloSlab.value = 1 }
  }
  // The 20 s hero solo: everything else is dark
  u.bsoloT.value = -1
  if (t >= BSOLO[0] && t < BSOLO[1] && ID.hero) {
    const b0 = firstBeat(BSOLO[0])
    u.soloActive.value = 1; u.soloOn.value[ID.hero] = 1
    u.bsoloT.value = t - BSOLO[0]
    u.bsoloB.value = Math.max(0, b.index - b0 + b.frac)
  }

  // Power cut at the end: flicker, then dark; bulbs die one by one
  if (t >= POWERCUT) {
    const k = (t - POWERCUT) / 4
    u.power.value = h1(Math.floor(t * 14)) > k ? (1 - k * .5) : 0
    u.bulbsAlive.value = Math.max(0, 1 - (t - POWERCUT) / 5)
  } else { u.power.value = 1; u.bulbsAlive.value = 1 }
}

const SHOW_SHADER = /* glsl */`
uniform sampler2D feat, sign, titleTex;
uniform float kick, snare, hat, kickBig, drumGate, scanY, wire, tracer, titleT, lev, liftPx, laserOn, laserMode, melt, glitch, glitchSeed;
uniform vec4 tracerA, titleRect, laserO, fw[3];
uniform float sec[12], eq[${NS + 1}], bounce[3], noteDT[4], noteLane[4], arcAge[2], arcSeed[2];
uniform vec4 holes[12], arcs[2];
uniform float beatEnv, beatFrac, beatCount, beatIdx, energy, low, gapCut, warm, frames, pulseWave, flash, standoff,
  heroAlive, shardT, train, signOn, embers, danceFloor, eqBars, shatterT, power, bulbsAlive, hitLane, mode, strobe, hue, mgRed;
uniform vec2 shake;
uniform vec3 flashCol;
uniform vec4 slabBox, block1Box, subBox, heroBox;
uniform vec2 slabQ[4];
uniform float slabPerim, soloOn[${MAX_ID}], soloActive, soloPhase, soloSlab, soloAll, bsoloT, bsoloB;

const int WALL1 = ${ID.wall1}, WALL3 = ${ID.wall3}, SLAB = ${ID.slab}, WALL5 = ${ID.wall5},
  LEDGE1 = ${ID.ledge1}, LEDGE2 = ${ID.ledge2}, BLOCK3 = ${ID.block3}, BLOCK1 = ${ID.block1},
  SEAT = ${ID.seat1}, BACK1 = ${ID.seat2}, BACK2 = ${ID.seat3}, HERO = ${ID.hero},
  WALL2 = ${ID.wall2}, WALL4 = ${ID.wall4}, SUB = ${ID.block2}, TOP3 = ${ID.top3},
  TOP1 = ${ID.top1}, TOP2 = ${ID.top2}, SLAB2 = ${ID.slab2}, CTL = ${ID.block4};
const float NSL = ${NS}.;
const float TAU = 6.2831853;
const vec3 ELEC = vec3(.45, .75, 1.), WHITE = vec3(1.), MAG = vec3(1., .15, .8), RUST = vec3(1., .4, .08),
  RED = vec3(1., .05, .05), EMBER = vec3(1., .35, .05), YEL = vec3(1., .85, .2), CYAN = vec3(.1, 1., 1.), GREEN = vec3(.2, 1., .3);

float big() { return 1. - sec[0]; }                    // 0 during the intro, 1 after
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float h1(float x) { return fract(sin(x * 91.17) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
vec3 hsv(float h, float s, float v) { vec3 k = clamp(abs(fract(h + vec3(0., 2., 1.) / 3.) * 6. - 3.) - 1., 0., 1.); return v * mix(vec3(1.), k, s); }
float sdBox(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
vec4 F(vec2 P) { return texture(feat, clamp(P, vec2(0.), vec2(1919., 1079.)) / vec2(1920., 1080.)); }
int surfAt(vec2 P) { ivec2 s = textureSize(surfaceMap, 0); return int(texelFetch(surfaceMap, clamp(ivec2(P), ivec2(0), s - 1), 0).r); }
float boundary(int id, float edge, vec2 P) {
  if (edge > 24.) return 0.;
  float n = 0.;
  for (int i = 0; i < 8; i++) { float a = float(i) * .7853982; if (surfAt(P + round(vec2(cos(a), sin(a)) * 14.)) != id) n += 1.; }
  return step(.5, n);
}
float segment(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)); }
// Signed distance to the slab's real quadrilateral (negative inside) and position along its perimeter
float sdSlab(vec2 p) {
  float d = 1e9, sgn = 1.;
  bool inside = true;
  for (int i = 0; i < 4; i++) {
    vec2 a = slabQ[i], b = slabQ[(i + 1) % 4];
    d = min(d, segment(p, a, b));
    if ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) < 0.) inside = false;
  }
  return inside ? -d : d;
}
float perimSlab(vec2 p) {
  float best = 1e9, u = 0., cum = 0.;
  for (int i = 0; i < 4; i++) {
    vec2 a = slabQ[i], b = slabQ[(i + 1) % 4], ab = b - a;
    float L = length(ab), t = clamp(dot(p - a, ab) / (L * L), 0., 1.);
    float d = length(p - a - ab * t);
    if (d < best) { best = d; u = cum + t * L; }
    cum += L;
  }
  return u / slabPerim;
}
// position along the slab frame's perimeter, 0..1 clockwise from top-left
float perimU(vec2 q, vec2 h) {
  float tot = 4. * (h.x + h.y), s;
  vec2 n = q / h;
  if (abs(n.y) >= abs(n.x)) s = n.y < 0. ? q.x + h.x : 2. * h.x + 2. * h.y + (h.x - q.x);
  else s = n.x > 0. ? 2. * h.x + (q.y + h.y) : 4. * h.x + 2. * h.y + (h.y - q.y);
  return s / tot;
}
vec3 marqueeColor(float i) {
  if (mode < .5) return mix(YEL, WHITE, .3);
  if (mode < 1.5) return hsv(i / 64. + hue, 1., 1.);
  if (mode < 2.5) return mod(i, 2.) < 1. ? MAG : CYAN;
  return mod(i, 3.) < 1. ? RUST : (mod(i, 3.) < 2. ? WHITE : RED);
}
float symbolSD(float lane, vec2 p) {
  if (lane < .5) { vec2 A = vec2(0, -.5), B = vec2(.45, .3), C = vec2(-.45, .3); return min(segment(p, A, B), min(segment(p, B, C), segment(p, C, A))); }
  if (lane < 1.5) return abs(length(p) - .42);
  if (lane < 2.5) return min(segment(p, vec2(-.4), vec2(.4)), segment(p, vec2(.4, -.4), vec2(-.4, .4)));
  vec2 q = abs(p) - vec2(.38); return abs(max(q.x, q.y));
}
vec3 laneColor(float lane) { return lane < .5 ? GREEN : lane < 1.5 ? RED : lane < 2.5 ? vec3(.3, .5, 1.) : vec3(1., .4, .85); }

vec4 coalBrick(vec2 P, float tau) {
  const vec2 S = vec2(70., 42.);
  int row0 = int(floor(P.y / S.y));
  for (int dj = 0; dj < 24; dj++) {                 // bricks can be ~20 rows below where they started
    int j = row0 - dj;
    float off = mod(float(j), 2.) * S.x * .5;
    for (int di = -1; di <= 1; di++) {
      float fi = floor((P.x - off) / S.x) + float(di);
      vec2 cell = vec2(fi, float(j));
      float tt = max(tau - hash(cell) * .5, 0.);
      vec2 o = vec2((hash(cell + 7.) - .5) * 110. * tt, 60. * tt * tt + 40. * tt);   // slow enough to watch them fall
      vec2 local = (P - o) - vec2(fi * S.x + off, float(j) * S.y);
      if (all(greaterThan(local, vec2(2.))) && all(lessThan(local, S - 2.))) {
        float edgeD = min(min(local.x, S.x - local.x), min(local.y, S.y - local.y));
        return vec4(P - o, edgeD, hash(cell + 3.));
      }
    }
  }
  return vec4(0., 0., -1., 0.);
}

float win(float T, float a, float b) { return smoothstep(a - .2, a + .2, T) * (1. - smoothstep(b - .2, b + .2, T)); }
// The 20 s hero solo, alone in a dark room: ignition, a fuse spiralling up, molten fill one notch per
// beat, lightning inside, a spinning candy helix, strobe, overload (then the hero blows apart again).
vec3 heroShow(vec2 P, vec2 uv, float edge, float rim, float T, float B, float s) {
  float y = 1. - uv.y;                                     // 0 at the base, 1 at the top
  float dx = P.x - heroBox.x, hw = abs(dx) + edge + 1.;  // local half width at this height
  float xr = clamp(dx / hw, -1., 1.);
  float th = asin(xr);                                     // angle round the hero (front half)
  float sh = sqrt(max(0., 1. - xr * xr));                  // cylinder shading
  float cap = smoothstep(.17, .1, uv.y);
  vec3 c = vec3(0.);
  // ignition: a spark at the top breathes in the dark
  c += WHITE * cap * smoothstep(0., 1., T) * win(T, 0., 1.6) * (1.2 + 2.5 * beatEnv);
  // fuse: a burning spark spirals up from the base, leaving embers
  float hy = clamp((T - 1.3) / 3.4, 0., 1.);
  float a = abs(mod(th - y * TAU * 3. + 3.1416, TAU) - 3.1416);
  float trail = exp(-a * a * 10.) * step(y, hy) * exp(-(hy - y) * 2.5);
  float head = exp(-a * a * 10.) * exp(-pow((y - hy) * 35., 2.));
  c += (mix(EMBER, YEL, trail) * trail * 2.4 + WHITE * head * 5. + EMBER * step(.965, hash(floor(P / 3.) + floor(s * 18.))) * step(y, hy) * 1.6) * win(T, 1.3, 5.);
  // molten fill: up one notch per beat, coal orange turning electric blue
  float lvl = clamp(floor(B - 8.) / 7., 0., 1.) * .88 + .07 + beatEnv * .05;
  float liq = step(y, lvl) * win(T, 4.9, 9.4);
  vec3 lc = mix(EMBER, ELEC, smoothstep(.0, 1., y / max(lvl, .05)) * smoothstep(5.5, 9., T));
  float bub = step(.84, hash(floor(vec2(uv.x * 5., (y - s * 1.6) * 26.))));
  c += (lc * (.5 + .9 * sh) * (1.3 + 1.4 * beatEnv) + WHITE * bub * 1.4) * liq * 1.4
     + WHITE * exp(-pow((y - lvl) * 45., 2.)) * 2.6 * win(T, 4.9, 9.4);
  // lightning: two bolts crackle top to bottom on every beat
  float wb = win(T, 9.2, 13.2);
  if (wb > 0.) {
    vec3 L = vec3(.04, .1, .35) * sh * (1. + beatEnv);
    for (int k = 0; k < 2; k++) {
      float sd = floor(B) * 2. + float(k);
      float xb = (noise(vec2(y * 7., sd * 3.1)) - .5) * 1.4 + (noise(vec2(y * 29., sd + 5.)) - .5) * .4;
      float d = abs(dx - xb * hw);
      float flick = step(.2, hash(vec2(sd, floor(s * 30.))));
      L += (WHITE * exp(-d * d / 3.) * 3.2 + ELEC * exp(-d / 6.) * 1.3) * (1. - fract(B)) * flick;
    }
    c += (L + ELEC * rim * (.5 + 1.5 * beatEnv)) * wb;
  }
  // candy helix: three-colour stripes spinning faster and faster, a scan bar rising on each beat
  float rot = s * (1.5 + max(0., T - 13.) * 1.4);
  float st = fract(th / 3.1416 * 1.5 + y * 5. - rot);
  vec3 hc = hsv(floor(st * 3.) / 3. + hue + floor(B) * .07, 1., 1.) * smoothstep(.0, .06, fract(st * 3.)) * smoothstep(1., .94, fract(st * 3.));
  c += (hc * (.35 + .95 * sh) * (1.2 + 1.3 * beatEnv) + WHITE * exp(-pow((y - fract(B)) * 22., 2.)) * 2.2) * win(T, 13., 17.2);
  // strobe: white / red, doubling speed for the last second
  float rate = T < 18.3 ? 2. : 4.;
  float k = floor(B * rate);
  c += (mod(k, 2.) < 1. ? WHITE : RED) * step(fract(B * rate), .5) * (.7 + .5 * sh) * 2.3 * win(T, 17., 19.25);
  // overload: white-hot, then out
  c += mix(YEL, WHITE, smoothstep(19.1, 19.5, T)) * smoothstep(19., 19.45, T) * (1. - smoothstep(19.6, 19.9, T)) * 4.;
  c += WHITE * rim * .6 * win(T, 1.3, 19.3);
  return c;
}

vec3 shade(int id, vec2 uv, float edge, float s) {
  vec2 P = vec2(gl_FragCoord.x, 1080. - gl_FragCoord.y);
  vec4 f = F(P);
  float detail = f.r, relief = f.g - .5, app = f.a;
  float isEdge = boundary(id, edge, P);
  float rim = smoothstep(5., 1.5, edge) * isEdge;
  vec2 slabC = slabBox.xy, rel = (P - slabC) / slabBox.zw;
  float dSlab = sdSlab(P);
  bool seats = id == SEAT || id == BACK1 || id == BACK2;
  float on = 1. - gapCut;                       // most effects drop out in the gaps
  vec3 c = vec3(0.);
  vec3 bulbC = vec3(0.);

  // ===== SLAB frame: marquee bulbs + rim =====
  if (id == WALL3 || id == SLAB) {
    float u = perimSlab(P);
    float tot = slabPerim;
    float N = 64.;
    float i = floor(u * N);
    float along = (fract(u * N) - .5) * tot / N;
    float across = id == SLAB ? edge - 6. : dSlab - 13.;
    float bulb = smoothstep(9., 4.5, length(vec2(along, across)));
    float halo = exp(-length(vec2(along, across)) / 14.) * .35;
    float chase = step(mod(i + floor(beatCount * 2.), 3.), .5);
    float lit = mix(1., chase, step(13.4, s));
    lit = max(lit, beatEnv * step(13.4, s) * .6);
    lit *= step(i / N, warm) * step(h1(i + 3.), bulbsAlive);
    vec3 bc = marqueeColor(i);
    bc = mix(bc, RED, max(standoff, mgRed * step(.5, fract(s * 8.))));
    float sOn = max(on, .55);
    bulbC = bc * (bulb * 1.6 + halo) * lit * (dSlab < 30. || id == SLAB ? 1. : 0.);
    c += bulbC * sOn;
    if (id == SLAB) c += bc * rim * (.6 + 1.4 * beatEnv) * step(13.4, s) * on;
  }
  // ===== Neon frames blasting outward from the slab on every beat (sweep the whole room) =====
  if (frames > 0. && id != SLAB && id != HERO) {
    float R = 26. + pow(beatFrac, .7) * 1600.;
    float dd = max(dSlab, 0.);
    float fr = exp(-pow((dd - R) / (5. + R * .012), 2.)) * (1. - beatFrac);
    float fr2 = exp(-pow((dd - R * .7) / (4. + R * .008), 2.)) * (1. - beatFrac) * .5;
    c += hsv(beatIdx * .13 + hue, .9, 1.) * (fr + fr2) * frames * 1.4;
  }

  // ===== Electric arcs between objects =====
  for (int k = 0; k < 2; k++) {
    if (arcAge[k] > 1.6) continue;
    vec2 A = arcs[k].xy, B = arcs[k].zw, dir = B - A, nrm = normalize(vec2(-dir.y, dir.x));
    float d = 1e5;
    vec2 prev = A;
    float sd = arcSeed[k] * 13.1 + floor(s * 24.);
    for (int i = 1; i <= 10; i++) {
      float q = float(i) / 10.;
      vec2 pt = mix(A, B, q) + nrm * (h1(sd + float(i)) - .5) * 120. * sin(3.1416 * q);
      d = min(d, segment(P, prev, pt)); prev = pt;
    }
    float fade = 1. - smoothstep(.2, 1.6, arcAge[k]);
    c += (WHITE * exp(-d * d / 6.) * 2.5 + ELEC * exp(-d / 16.) * .7) * fade * on;
  }

  // ===== block1: rhythm game — notes fall down 4 lanes and hit on the beat =====
  if (id == BLOCK1) {
    float lane = floor(uv.x * 4.);
    float lx = (fract(uv.x * 4.) - .5);
    float hitY = .84;
    c += vec3(.4) * smoothstep(.012, 0., abs(uv.y - hitY)) * step(13., s);
    c += laneColor(lane) * smoothstep(.49, .45, abs(lx)) * .08 * step(13., s);
    for (int k = 0; k < 4; k++) {
      if (noteDT[k] < 0. || noteDT[k] > 1.3) continue;
      if (abs(noteLane[k] - lane) > .5) continue;
      float y = hitY - noteDT[k] / 1.3 * hitY;
      vec2 q = vec2(lx * (block1Box.z / block1Box.w) * 4., (uv.y - y) * 9.);
      c += laneColor(lane) * smoothstep(.12, .02, symbolSD(lane, q)) * 1.6;
    }
    if (abs(hitLane - lane) < .5) c += laneColor(lane) * beatEnv * smoothstep(.12, 0., abs(uv.y - hitY)) * 2.5;
    c += WHITE * rim * beatEnv * .8;
    c *= on;
  }

  // ===== Block2: a pulse thumps, bass shockwaves across the room =====
  if (id == SUB) {
    float r = length((P - subBox.xy) / subBox.z);
    float cone = smoothstep(.45 + .35 * beatEnv, .15, r);
    float rings = smoothstep(.1, 0., abs(fract(r * 2.4 - s * 2.5) - .5) - .38) * smoothstep(1.4, .2, r);
    c += mix(MAG, CYAN, low) * (cone * (.6 + 1.6 * beatEnv) + rings * (.4 + 1.2 * low)) + WHITE * rim * beatEnv;
    c *= on;
  }
  // ===== slab2: an oscilloscope trace of the track =====
  if (id == SLAB2) {
    float wy = .5 + sin(uv.x * TAU * 2. + s * 7.) * (.12 + .3 * low) + sin(uv.x * TAU * 5. - s * 11.) * .1 * energy;
    float tr = exp(-pow((uv.y - wy) * 14., 2.));
    c += (CYAN * tr * 2. + ELEC * .12 + WHITE * rim * beatEnv * 1.2) * (.6 + .8 * beatEnv) * on;
  }
  // ===== block4: lights up in the colour of the note the game just hit =====
  if (id == CTL) {
    c += (laneColor(hitLane) * (.3 + 2. * beatEnv) * (.6 + detail) + hsv(uv.x + s * .5, 1., 1.) * .25 + WHITE * rim * beatEnv) * step(13., s) * on;
  }
  if (pulseWave > 0. && id != SUB && id != HERO) {
    float r = length(P - subBox.xy);
    float R = beatFrac * 1900.;
    c += mix(MAG, ELEC, beatFrac) * exp(-pow((r - R) / 26., 2.)) * (1. - beatFrac) * pulseWave * (.6 + low);
  }

  // ===== Wall3: electrified veins =====
  if (id == WALL3) {
    float vd = detail + .7 * (F(P + vec2(4, 0)).r + F(P - vec2(4, 0)).r) * .5;
    float zap = .3 + .7 * step(.6, noise(vec2(dSlab * .02 - s * 6., beatCount)));
    c += ELEC * vd * zap * (.6 + 1.2 * beatEnv) * big() ;
  }

  // ===== Wall5: electric equaliser =====
  if (id == WALL5) {
    float idx = floor(f.b * 255. + .5);
    if (idx >= 1.) {
      float lv = eq[int(idx)], y = 1. - uv.y;
      vec3 g = mode > 1.5 ? hsv(idx / NSL + hue, 1., 1.) : mix(ELEC, WHITE, y);
      c += g * step(y, lv) * (.6 + .8 * y) * on + WHITE * exp(-pow((y - lv) * 30., 2.)) * 1.6 * on;
    }
  }

  // ===== Ledges: edges flash in a chase =====
  if (id == LEDGE1 || id == LEDGE2) {
    float alt = mod(beatIdx + (id == LEDGE1 ? 0. : 1.), 2.);
    c += mix(YEL, WHITE, .4) * (.12 + detail * 1.2) * beatEnv * alt * on * big();
  }

  // ===== Block3: coal with glowing embers that flare on the bass =====
  if (id == BLOCK3 || id == WALL2 && embers > 0.) {
    float cracks = smoothstep(.55, .62, noise(P * .02 + vec2(0., s * .2)));
    c += EMBER * (detail * .8 + cracks * .6) * (low * 1.2 + embers * .6) * max(on, .3);
  }

  // ===== Wall2: a giant VU meter =====
  if (id == WALL2) {
    float y = 1. - uv.y, lv = energy * 1.05;
    float seg = step(.25, fract(y * 18.));
    vec3 vc = y < .55 ? GREEN : (y < .8 ? YEL : RED);
    c += vc * step(y, lv) * seg * on * big();
  }

  // ===== Wall4: current running up and down =====
  if (id == WALL4) {
    float x0 = 855. + (h1(floor(s * 20.) + floor(P.y / 40.)) - .5) * 16.;
    c += (WHITE * exp(-pow((P.x - x0) / 2.5, 2.)) * 2. + ELEC * exp(-abs(P.x - x0) / 14.) * .6) * beatEnv * on * big();
  }

  // ===== Top1 & top2: pop on the beat =====
  if (id == TOP1) c += hsv(beatIdx * .27, 1., 1.) * (.3 + detail) * (.4 + 1.6 * beatEnv) * on * big();
  if (id == TOP2) c += WHITE * (.2 + 1.5 * beatEnv * mod(beatIdx, 2.)) * on * big();
  if (id == TOP3) c += mix(MAG, CYAN, mod(beatIdx, 2.)) * strobe * 2. + EMBER * embers * .3;

  // ===== Seats: neon seams, bounce, dance floor =====
  if (seats) {
    int k = id == SEAT ? 0 : (id == BACK1 ? 1 : 2);
    c += hsv(hue + float(k) * .3, .8, 1.) * (detail * .7 + rim) * (.4 + .8 * beatEnv) * on * big();
    float b = bounce[k];
    if (b > 0.) {
      vec2 d = (uv - .5) * 2.;
      vec3 nn = normalize(vec3(d * (.6 + b * 1.4), 1.));
      float sh = max(dot(nn, normalize(vec3(-.4, -.8, .6))), 0.);
      c += hsv(hue + float(k) * .33, 1., 1.) * (sh * sh * 1.4 * b + rim * 2. * b);
    }
    if (danceFloor > 0.) {
      vec2 tile = floor(P / 64.);
      float lit = step(.5, h1(tile.x * 7. + tile.y * 13. + beatIdx));
      float gap = step(.08, fract(P.x / 64.)) * step(.08, fract(P.y / 64.));
      c += hsv(h1(tile.x + tile.y * 3. + beatIdx * .7), 1., 1.) * lit * gap * danceFloor * (.5 + .7 * beatEnv) * on;
    }
  }

  // ===== Wall1: electric folds, giant neon EQ bars, signboard, train windows =====
  if (id == WALL1) {
    float zap = step(.55, noise(vec2(P.x * .01, s * 5.)));
    c += ELEC * detail * (.25 + zap * .8) * (.5 + beatEnv) * on * big();
    if (eqBars > 0.) {
      float col = floor(uv.x * 16.);
      float lv = eq[int(clamp(col / 15. * (NSL - 1.) + 1., 1., NSL))];
      float y = 1. - uv.y;
      float bar = step(.12, fract(uv.x * 16.)) * step(y, lv);
      c += hsv(col / 16. + hue, 1., 1.) * bar * (.5 + .6 * y) * eqBars * on + WHITE * step(.12, fract(uv.x * 16.)) * exp(-pow((y - lv) * 40., 2.)) * eqBars * on;
    }
    if (signOn > 0.) {
      vec2 su = (uv - vec2(.33, .06)) / vec2(.54, .19);
      if (all(greaterThan(su, vec2(0.))) && all(lessThan(su, vec2(1.)))) {
        float txt = texture(sign, vec2(su.x, 1. - su.y)).r;
        float flick = step(.15, h1(floor(s * 9.))) * (.75 + .25 * noise(vec2(s * 20., 1.)));
        c += mix(RUST, vec3(1., .7, .3), txt * .5) * txt * signOn * flick * 1.6;
      }
    }
  }

  // ===== Hero: neon tube; shot in the standoff =====
  if (id == HERO) {
    float y = 1. - uv.y;
    float lvl = clamp(.15 + low * .8 + beatEnv * .15, 0., 1.) * heroAlive * big();
    float liq = step(y, lvl);
    vec3 lc = hsv(y * .6 + hue, .95, 1.);
    float bub = step(.86, hash(floor(vec2(uv.x * 4., (y - s * 1.2) * 22.)))) * liq;
    c += (lc * liq * 1.6 + WHITE * bub * 1.5 + WHITE * exp(-pow((y - lvl) * 30., 2.)) * 2.) * max(on, .35) * 1.4;
    float flick = step(.12, h1(floor(s * 18.)));
    c += mix(MAG, CYAN, mod(beatIdx, 2.)) * (.6 + 1.4 * beatEnv) * flick * heroAlive * 2.2 * max(on, .4);
    c += WHITE * max(0., 1. - shardT * 3.) * step(0., shardT) * 4.;                    // the shot: hero blows white
    c += WHITE * smoothstep(.17, .1, uv.y) * heroAlive * beatEnv * 2.;
  }
  vec3 shardC = vec3(0.);
  if (shardT >= 0.) {                                   // shards of light spraying from the hero
    for (int k = 0; k < 28; k++) {
      float a = -3.1416 * (.1 + .8 * h1(float(k) * 3.7)) + (h1(float(k)) - .5) * .6;
      float v = 500. + 900. * h1(float(k) * 1.9);
      vec2 p = heroBox.xy + vec2(cos(a), sin(a)) * v * shardT + vec2(0., 900. * shardT * shardT);
      float d = length(P - p);
      shardC += mix(CYAN, WHITE, .6) * (exp(-d * d / 140.) * 3. + exp(-d / 40.) * .4) * (1. - shardT / 2.);
    }
    c += shardC;
  }

  // ===== Coal train passing (Wasseypur): headlamp + lit windows streaming past =====
  if (train >= 0.) {
    float x = mix(2300., -500., train);
    float lamp = exp(-pow((P.x - x) / 90., 2.)) * exp(-pow((P.y - 700.) / 160., 2.)) * 2.5;
    float wx = P.x - x - 160.;
    float win = step(0., wx) * step(wx, 1400.) * step(.25, fract(wx / 95.)) * step(abs(P.y - 712.), 22.);
    c += vec3(1., .9, .6) * lamp + YEL * win * (.8 + .2 * h1(floor(wx / 95.) + floor(s * 6.)));
  }

  // ===== Embers rising (coal) =====
  if (embers > 0. && id != SLAB) {
    vec2 g = vec2(P.x / 12., (P.y + s * 70.) / 12.);
    float sp = step(.988, hash(floor(g))) * smoothstep(.5, .1, length(fract(g) - .5));
    c += EMBER * sp * embers * 1.6;
  }

  // ===== Room shake on gunshots (project the room displaced over itself) =====
  if (length(shake) > .5 && id != SLAB) c += vec3(1., .95, .9) * clamp(1.4 * (F(P - shake).a - app), 0., .8);

  // ===== Bullet holes =====
  float holeMask = 1.;
  for (int k = 0; k < 12; k++) {
    vec4 h = holes[k];
    if (h.z > 3.) continue;
    vec2 d = P - h.xy;
    float r = length(d), a = atan(d.y, d.x);
    float r0 = 8. + 6. * h.w, age = h.z;
    float burst = pow(abs(cos(a * 4. + h.x)), 18.) * exp(-r / 90.) * max(0., 1. - age / .14) * 3.;
    vec3 hot = mix(WHITE, mix(RUST, RED, smoothstep(.4, 2.5, age)), smoothstep(0., .5, age));
    float ring = exp(-pow((r - r0) / 3., 2.)) * (1. - age / 3.);
    float crack = pow(abs(sin(a * 5. + h.y)), 50.) * smoothstep(r0 + 75. * h.w, r0, r) * step(r0, r) * (1. - age / 3.);
    c += WHITE * burst + hot * ring * 2. + mix(WHITE, RUST, age / 3.) * crack * 1.4;
    holeMask *= mix(1., smoothstep(r0 - 2., r0, r), 1. - age / 3.);
  }

  // ===== Coal-brick shatter in the finale =====
  if (shatterT >= 0. && (id == WALL3 || id == WALL1 || seats || id == BLOCK3 || id == WALL2 || id == WALL4)) {
    float tau = shatterT < 3.5 ? shatterT : shatterT < 4.5 ? 3.5 : max(0., (8. - shatterT) / 3.5 * 2.2);
    vec4 br = coalBrick(P, tau);
    if (br.z >= 0.) c = vec3(.22, .14, .1) + app * .55 + mix(EMBER, YEL, .3) * smoothstep(8., 0., br.z) * 2.4 + EMBER * noise(P * .05) * .5 + hsv(br.w + hue, 1., 1.) * beatEnv * .6;
    else c = EMBER * step(.985, hash(floor(P / 6.) + floor(s * 4.))) * 2.;
  }

  // ===================== v10 =====================
  // ----- Intro: a laser scan line sweeps down the room and leaves every object drawn in wireframe -----
  if (wire > 0. && id != SLAB) {
    float dy = P.y - scanY;
    c += mix(CYAN, WHITE, .5) * exp(-dy * dy / 20.) * 3. * step(-500., scanY);
    float age = max(0., -dy) / 165.;                         // seconds since the line passed this pixel
    float passed = max(step(0., -dy) * step(-500., scanY), step(scanY, -900.));
    float wf = smoothstep(9., 2., edge) * isEdge;
    vec2 g = abs(fract(uv * vec2(9., 7.)) - .5);
    float mesh = smoothstep(.47, .5, max(g.x, g.y));
    c += CYAN * (wf * 1.8 + mesh * .45) * passed * max(exp(-age * .35), .35) * wire;
  }
  // ----- Drum layer: kick, snare and hi-hat each hit their own objects -----
  if (drumGate > 0.) {
    if (seats) c += hsv(hue + .55 + float(id) * .07, .9, 1.) * (.35 + relief * 1.5) * kick * 1.3 * drumGate;
    if (id == SUB) c += mix(MAG, WHITE, kick) * kick * 1.6 * drumGate;
    if (id == WALL4 || id == WALL2) c += ELEC * kick * .55 * drumGate;
    if (id == WALL3) c += WHITE * detail * snare * 2.6 * drumGate;            // veins crack white on the snare
    if (id == SLAB) c += WHITE * rim * snare * 2.2 * drumGate;
    if (id == CTL || id == SLAB2) c += WHITE * snare * .9 * drumGate;
    if (id == LEDGE1 || id == LEDGE2 || id == WALL1 || id == TOP1)
      c += WHITE * step(.982, hash(floor(P / 5.) + floor(s * 30.))) * hat * 3.2 * drumGate;   // hi-hat glitter
  }
  // ----- The slab levitates: a drop shadow on the wall3 jumps out on every big kick -----
  if (lev > 0. && (id == WALL3 || id == WALL5)) {
    vec2 o = vec2(.45, .9) * liftPx;
    float shd = smoothstep(liftPx * .35, -liftPx * .35, sdSlab(P - o)) * step(0., dSlab);
    c = c * (1. - lev * .5) + vec3(.55, .6, .7) * .55 * lev * (1. - shd);    // lit wall
    c *= 1. - shd * .95 * lev;                                                  // the shadow
    c += ELEC * exp(-max(dSlab, 0.) / 6.) * (.6 + 1.5 * kickBig) * lev;           // glow under the slab
  }
  // ----- Heat haze in the war zone: the room's own outlines wobble and drip -----
  if (melt > 0. && id != SLAB) {
    vec2 dsp = vec2(sin(P.y * .045 + s * 4.) * 7., (noise(vec2(P.x * .012, s * .8)) - .3) * 22.) * (.5 + kick);
    c += mix(EMBER, YEL, .3) * clamp((F(P + dsp).a - app) * 2.4, 0., 1.) * melt * 1.4;
  }
  // ----- Lasers: two fans, from the hero's top and the block1; formations change on big snares -----
  if (laserOn > 0.) {
    vec3 lc = vec3(0.);
    for (int o = 0; o < 2; o++) {
      vec2 O = o == 0 ? laserO.xy : laserO.zw;
      for (int k = 0; k < 6; k++) {
        float fk = float(k) - 2.5, m = laserMode;
        float spread = m < 1. ? .5 : m < 2. ? .9 : m < 3. ? .25 : m < 4. ? 1.2 : .7;
        float a = -1.5708 + fk * spread * .35 + sin(s * (1.1 + .3 * float(o)) + m * 1.7 + float(o) * 2.) * (m > 2.5 ? .9 : .45);
        if (m > 3.5) a += sin(s * 6. + fk) * .25;                                 // scissor mode
        vec2 dir = vec2(cos(a), sin(a)), d = P - O;
        float along = dot(d, dir), dist = abs(d.x * dir.y - d.y * dir.x);
        if (along < 0.) continue;
        float ci = mod(float(k) + float(o) + floor(m), 3.);
        vec3 bc = ci < 1. ? GREEN : ci < 2. ? RED : CYAN;
        float smoke = .55 + .45 * noise(vec2(along * .012 - s * 2.5, float(k * 7 + o)));
        lc += bc * (exp(-dist * dist / 3.) * 2.4 + exp(-dist / 12.) * .25) * smoke / (1. + along * .0007);
      }
    }
    c += lc * laserOn * (.65 + 1.1 * hat + .5 * kick);
  }
  // ----- Fireworks over the finale, launched on the strongest kicks -----
  for (int k = 0; k < 3; k++) {
    vec4 w = fw[k];
    if (w.z > 3.) continue;
    float age = w.z;
    if (age < .55) {                                                           // the rocket rising
      vec2 rp = vec2(w.x + sin(age * 20.) * 3., mix(980., w.y, age / .55));
      float dd = length(P - rp), tr = step(rp.y, P.y) * exp(-abs(P.x - rp.x) / 2.5) * exp(-(P.y - rp.y) / 90.);
      c += WHITE * exp(-dd * dd / 20.) * 3. + EMBER * tr * 1.4;
    } else {
      float ba = age - .55;
      vec2 cen = w.xy;
      if (length(P - cen) > 420. + 80. * ba) continue;
      vec3 fc = hsv(w.w, .85, 1.), fc2 = hsv(w.w + .5, .7, 1.);
      for (int j = 0; j < 36; j++) {
        float fj = float(j), an = fj / 36. * TAU + w.w * 9.;
        float sp = 220. + 90. * h1(fj + w.w * 50.);
        vec2 pp = cen + vec2(cos(an), sin(an)) * sp * (1. - exp(-ba * 2.4)) / 1.2 + vec2(0., 70. * ba * ba);
        float dd = length(P - pp);
        float tw = step(.25, h1(fj * 3.3 + floor(s * 18.)));               // crackle as it dies
        c += mix(fc, fc2, step(18., fj)) * (exp(-dd * dd / 14.) * 3. + exp(-dd / 16.) * .25) * max(0., 1. - ba / 2.05) * (ba > 1.1 ? tw : 1.);
      }
      c += WHITE * exp(-length(P - cen) / 60.) * max(0., 1. - ba * 5.) * 2.;  // the bang
    }
  }
  // ----- TAAR BIJLI slams onto the wall1 at the drop and at the peak -----
  if (titleT >= 0. && (id == WALL1 || id == LEDGE1 || id == LEDGE2)) {
    float sc = mix(2.6, 1., smoothstep(0., .16, titleT)) * (1. + .04 * kick);
    vec2 jit = vec2(h1(floor(s * 30.)) - .5, h1(floor(s * 30.) + 3.) - .5) * 14. * max(0., 1. - titleT * 2.);
    vec2 q = (P - titleRect.xy - jit) / (titleRect.zw * 2. * sc) + .5;
    if (all(greaterThan(q, vec2(0.))) && all(lessThan(q, vec2(1.)))) {
      float tx = texture(titleTex, vec2(q.x, 1. - q.y)).r;
      float gl = (texture(titleTex, vec2(q.x + .006, 1. - q.y)).r + texture(titleTex, vec2(q.x - .006, 1. - q.y)).r +
                  texture(titleTex, vec2(q.x, 1. - q.y + .02)).r + texture(titleTex, vec2(q.x, 1. - q.y - .02)).r) * .25;
      float life = smoothstep(0., .08, titleT) * (1. - smoothstep(2.6, 3.2, titleT));
      float fl = step(.15, h1(floor(s * 22.)));
      c = mix(c, vec3(0.), tx * life * .7);
      c += (WHITE * tx * 2.2 + ELEC * max(gl - tx * .8, 0.) * 2.5 * fl + mix(CYAN, MAG, q.x) * tx * snare) * life;
    }
  }
  // ----- Machine-gun glitch: the room's own image torn into RGB-split slices -----
  if (glitch > 0. && id != SLAB) {
    float band = floor(P.y / (18. + 40. * h1(glitchSeed)));
    float on2 = step(.45, h1(band * 1.7 + glitchSeed));
    float gx = (h1(band + glitchSeed * 3.1) - .5) * 120.;
    vec3 gc = vec3(F(P + vec2(gx + 8., 0.)).a, F(P + vec2(gx, 0.)).a, F(P + vec2(gx - 8., 0.)).a);
    c = mix(c, gc * 1.7 * vec3(1., .6, .9), on2);
    c += hsv(h1(band), 1., 1.) * step(.93, h1(band * 5.3 + glitchSeed)) * .8;
  }

  // ===== Global: strobes, muzzle flash, standoff dark, power =====
  c += WHITE * strobe * .5 * on;
  if (standoff > 0. && id != SLAB && id != WALL3) c *= 1. - standoff * .85;
  // ----- Bullet-time: the tracer round flies across the dark room into the hero -----
  if (tracer >= 0.) {
    vec2 A = tracerA.xy, Bp = tracerA.zw;
    float e = tracer * tracer * (3. - 2. * tracer);
    vec2 head = mix(A, Bp, e);
    vec2 ab = head - A;
    float tt = clamp(dot(P - A, ab) / max(dot(ab, ab), 1.), 0., 1.);
    float dd = length(P - A - ab * tt);
    float hd = length(P - head);
    float ripple = .5 + .5 * sin(tt * 70. - s * 40.);
    c += YEL * exp(-dd * dd / 6.) * pow(tt, 3.) * 2.2 + mix(WHITE, YEL, .3) * exp(-hd * hd / 40.) * 5.
       + ELEC * exp(-dd / 25.) * ripple * pow(tt, 2.) * .7;
  }
  c *= holeMask;
  c += mix(vec3(1., .95, .8), RED, mgRed * .5) * flash * (id == SLAB ? .3 : 1.);

  // ===== Spotlight solos: one object alone, everything else dark =====
  if (soloActive > .5) {
    float ph = soloPhase;
    if (soloAll > .5) {
      c = c * 1.3 + hsv(hue + float(id) * .09, 1., 1.) * (.5 + .8 * beatEnv) + WHITE * max(0., 1. - ph * 4.) * 1.2;
    } else if (soloOn[id] > .5) {
      vec3 sc = vec3(0.);
      if (id == HERO && bsoloT >= 0.) {
        sc = heroShow(P, uv, edge, rim, bsoloT, bsoloB, s) + shardC;
      } else if (id == HERO) {
        float y = 1. - uv.y, lv = smoothstep(0., .8, ph);
        sc = hsv(y * 1.4 - s * 1.5, 1., 1.) * step(y, lv) * 2.6 + WHITE * smoothstep(.17, .1, uv.y) * (1. + 2. * beatEnv) * 2. + WHITE * rim * 2.;
      } else if (id == WALL1) {
        float w = ph * 1.3 - .15;
        sc = hsv(uv.x * .8 + s * .2, 1., 1.) * step(uv.x, w) * (.35 + detail * 1.6) * 1.6 + WHITE * exp(-pow((uv.x - w) * 30., 2.)) * 2.;
      } else if (id == SLAB) {
        sc = WHITE * rim * 2.5;
      } else if (id == SEAT || id == BACK1 || id == BACK2) {
        float k = id == SEAT ? 0. : (id == BACK1 ? 1. : 2.);
        float onK = step(k / 3., ph);
        sc = hsv(k * .3 + hue, 1., 1.) * onK * (.7 + relief * 2.) * 1.3 + WHITE * (detail + rim) * onK * 1.2;
      } else if (id == BLOCK1) {
        vec2 q = (uv - .5) * vec2(block1Box.z / block1Box.w, 1.) * 2.;
        for (int k2 = 0; k2 < 4; k2++) {
          float ln = float(k2);
          vec2 at = vec2(k2 == 1 ? .5 : (k2 == 3 ? -.5 : 0.), k2 == 0 ? -.5 : (k2 == 2 ? .5 : 0.));
          sc += laneColor(ln) * smoothstep(.12, .03, symbolSD(ln, (q - at) / (.45 + .35 * beatEnv))) * 2.;
        }
        sc += WHITE * rim * 1.5;
      } else if (id == SUB) {
        float r = length((P - subBox.xy) / subBox.z);
        sc = mix(MAG, CYAN, ph) * (smoothstep(.12, 0., abs(fract(r * 3. - s * 5.) - .5) - .36) * 1.8 + smoothstep(.6, .1, r) * beatEnv * 2.) + WHITE * rim * 1.5;
      } else if (id == TOP1 || id == TOP2) {
        sc = hsv(.92 + ph * .2, .9, 1.) * (.6 + detail * 1.5) * (1.2 + beatEnv) * 1.4;
      } else if (id == WALL5) {
        float idx = floor(f.b * 255. + .5);
        sc = hsv(idx / NSL + hue, 1., 1.) * exp(-pow((idx / NSL - ph * 1.2 + .1) * 6., 2.)) * 2.5 * step(1., idx);
      } else if (id == WALL3) {
        float vd = detail + .6 * (F(P + vec2(4, 0)).r + F(P - vec2(4, 0)).r) * .5;
        float wave = exp(-pow((max(dSlab, 0.) - ph * 900.) / 60., 2.));
        sc = WHITE * vd * 2.2 + ELEC * vd * 1.2 + hsv(hue, .8, 1.) * wave * 1.2;
      } else if (id == SLAB2) {
        float x = ph * 1.3 - .15;
        sc = WHITE * exp(-pow((uv.x - x) * 18., 2.)) * 2.5 + CYAN * step(uv.x, x) * (.25 + .5 * beatEnv) + WHITE * rim * 1.2;
      } else if (id == CTL) {
        sc = laneColor(floor(ph * 4.)) * (1. + 1.6 * beatEnv) * (.6 + detail) + WHITE * rim * 1.5;
      } else if (id == LEDGE1 || id == LEDGE2) {
        float k = id == LEDGE1 ? 0. : 1.;
        sc = mix(YEL, WHITE, .3) * (.25 + detail * 2.) * step(k * .5, ph) * 1.5;
      }
      c = sc;
    } else if (soloSlab > .5 && id == WALL3 && dSlab < 32.) {
      c = bulbC * 1.8 * (.6 + .8 * beatEnv);           // the slab solo: only the marquee bulbs
    } else {
      c = shardC;                                       // only flying shards cross the dark
    }
  }
  c *= power;
  return c;
}`

export const shader = STAGE.wrap(SHOW_SHADER)
