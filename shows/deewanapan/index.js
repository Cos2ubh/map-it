// "Deewanapan" — Susheela Raman, "Ye Meera Divanapan Hai". The madness of love, told by two lovers
// made of light (rose: her, gold: him). They wake in the dark far apart, search the room object by
// object, find each other and circle, hide together in the lamp (the hero: the 20 s hero solo),
// burst out drunk on it while the room sways, orbit the slab like a binary star as the room turns to
// stained glass, and at the end drift together and merge into the lamp, which goes out.
// Silent show: the sound plays from YouTube, kept in sync by tools/ytsync.mjs.
import * as T from 'three'
import {DURATION, ORDER, ID, MAX_ID, DROP, GROOVE, BURST, MERGE, LAST_SILENCE, FADE, BSOLO, layout, song, drums,
  presence, energyAt, vocalAt, bandsAt, beatAt, recentHits} from './score.js'
import * as F from './features.js'
import {makeStage} from '../effects/stage.js'
import stageSong from './song.json'
import stageDrums from './drums.json'

// the shared stage layer: scan-and-identify, 5 s object solos, the door act (effects/stage.js)
const STAGE = makeStage({song: stageSong, drums: stageDrums, F,
  plan: {top4: {style: 'lovers', lightAt: 3}, quiet: [BSOLO, LAST_SILENCE, [22.75, 24.64], [FADE + 2, DURATION + 1]], "colors":["#fb7185","#fbbf24","#7c3aed"],"blocks":[{"at":26.3,"identify":8,"beats":8,"solos":["door","slab","hero","top1","top4","block1","block2"]}],"door":[175,185]}})

export const title = 'Deewanapan'
export const duration = DURATION
export const seed = 1958

const featTex = new T.DataTexture(new Uint8Array(F.width * F.height * 4), F.width, F.height, T.RGBAFormat)
featTex.magFilter = featTex.minFilter = T.NearestFilter
featTex.needsUpdate = true
;(async () => {
  const bin = Uint8Array.from(atob(F.data), c => c.charCodeAt(0))
  const raw = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  featTex.image.data.set(new Uint8Array(raw))
  featTex.needsUpdate = true
})()

// The title, in Devanagari, written stroke by stroke onto the wall1
const titleCanvas = document.createElement('canvas')
titleCanvas.width = 1024; titleCanvas.height = 220
{
  const g = titleCanvas.getContext('2d')
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 220)
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'
  let px = 130
  g.font = `bold ${px}px "Nirmala UI", "Mangal", sans-serif`
  while (g.measureText('ये मेरा दीवानापन है').width > 980 && px > 40) { px -= 4; g.font = `bold ${px}px "Nirmala UI", "Mangal", sans-serif` }
  g.fillText('ये मेरा दीवानापन है', 512, 118)
}
const titleTex = new T.CanvasTexture(titleCanvas)

const NS = Math.max(1, F.wall5)
const arr = (n, v = 0) => ({value: new Array(n).fill(v)})
const vecs = (n, f) => ({value: Array.from({length: n}, f)})
const v4 = () => ({value: new T.Vector4()})
export const uniforms = {
  ...STAGE.uniforms,
  feat: {value: featTex}, titleTex: {value: titleTex},
  sec: arr(ORDER.length), eq: arr(NS + 1),
  beatEnv: {value: 0}, beatFrac: {value: 0}, beatCount: {value: 0}, energy: {value: 0}, low: {value: 0}, vocal: {value: 0},
  kick: {value: 0}, snare: {value: 0}, hat: {value: 0}, heartAge: {value: 9}, heartStr: {value: 0},
  rip: vecs(3, () => new T.Vector4(0, 0, 9, 0)),
  her: vecs(10, () => new T.Vector2()), him: vecs(10, () => new T.Vector2()), loverOn: {value: 0}, loverGlow: {value: 1},
  inkAmt: {value: 0}, inkPal: {value: 0}, kaleido: {value: 0}, hennaP: {value: 0}, hennaGlow: {value: 0},
  jharP: {value: 0}, jharChase: {value: 0}, ffly: {value: 0}, vineP: {value: 0}, sway: {value: 0}, jaliAll: {value: 0},
  petals: {value: 0}, heartAmt: {value: 0}, ripAmt: {value: 0}, titleP: {value: 0}, titleOn: {value: 0}, objAmt: {value: 0},
  darkWash: {value: 0}, inhale: {value: 0}, hush: {value: 0}, dropT: {value: -1}, burstT: {value: -1}, mergeT: {value: -1},
  bsoloT: {value: -1}, bsoloB: {value: 0}, master: {value: 1}, lamp: {value: 0}, hue: {value: 0},
  slabBox: v4(), block1Box: v4(), subBox: v4(), heroBox: v4(), wall4Box: v4(), leftBox: v4(), wall1Box: v4(),
  seatsC: {value: new T.Vector2(1450, 700)},
  slabQ: {value: [0, 1, 2, 3].map(() => new T.Vector2())}, slabPerim: {value: 1},
}

const smooth = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }
const ramp = (t, a, b) => smooth((t - a) / (b - a))
const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
const h1 = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }
const eqBuf = new Float32Array(24)

// Object boxes [cx, cy, halfW, halfH] from the scanned layout
const box = {}
for (const s of layout.surfaces) {
  const xs = s.outline.map(p => p[0]), ys = s.outline.map(p => p[1])
  box[s.name] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2,
    (Math.max(...xs) - Math.min(...xs)) / 2, (Math.max(...ys) - Math.min(...ys)) / 2]
}
if (!box.wall1 && box.door) box.wall1 = box.door   // the door stands in for the wall1
const C = n => box[n] ? [box[n][0], box[n][1]] : [960, 540]
const slabOut = layout.surfaces.find(x => x.name === 'slab')?.outline ?? [[190, 126], [768, 126], [768, 502], [190, 502]]
const pickC = f => slabOut.reduce((a, p) => f(p) > f(a) ? p : a)
const SLABQ = [pickC(p => -(p[0] + p[1])), pickC(p => p[0] - p[1]), pickC(p => p[0] + p[1]), pickC(p => p[1] - p[0])]
const SLABPERIM = SLABQ.reduce((sum, p, i) => sum + Math.hypot(SLABQ[(i + 1) % 4][0] - p[0], SLABQ[(i + 1) % 4][1] - p[1]), 0)
const heroTop = () => box.hero ? [box.hero[0], box.hero[1] - box.hero[3] * .7] : [746, 830]
const firstBeat = t0 => song.beats.findIndex(x => x >= t0)
const BAR = 4 * 60 / song.tempo

// ===== The lovers' choreography (deterministic in t, so seeking lands on the same frame) =====
const HER_HOPS = ['wall1', 'ledge1', 'top2', 'seat3', 'top1', 'wall1', 'seat2', 'ledge2', 'wall1']
const HIM_HOPS = ['block2', 'block1', 'slab', 'wall5', 'block3', 'seat1', 'wall4', 'wall3', 'block1']
const PAIR_HOPS = ['slab', 'seat1', 'wall1', 'block1', 'seat2', 'wall3', 'seat3', 'wall1']
function hop(list, t, t0, len, who) {
  const k = Math.max(0, (t - t0) / len), i = Math.floor(k), f = k - i
  const a = C(list[i % list.length]), b = C(list[(i + 1) % list.length])
  const p = lerp(a, b, smooth((f - .55) / .45))
  const w = 26 + 14 * Math.sin(t * .7 + who)
  return [p[0] + Math.cos(t * 1.3 + who * 2) * w, p[1] + Math.sin(t * 1.7 + who) * w * .7]
}
function startPos(who, t) {
  if (who === 0) { const c = C('wall1'); return [c[0] + 220 * Math.sin(t * .21), c[1] - 60 + 130 * Math.sin(t * .33)] }
  const c = box.wall2 ? C('wall2') : [80, 500]; return [c[0] + 30 * Math.sin(t * .27), c[1] + 170 * Math.sin(t * .19)]
}
function orbitSlab(who, t) {
  const tc = box.slab ? C('slab') : [480, 320], rx = (box.slab?.[2] ?? 290) + 80, ry = (box.slab?.[3] ?? 190) + 70
  const u = t - 147.2, a = 1.1 * u + .022 * u * u + who * Math.PI
  const pulse = t > 168.4 ? 1 + .12 * Math.sin(u * 9) : 1
  return [tc[0] + Math.cos(a) * rx * pulse, tc[1] + Math.sin(a) * ry * pulse]
}
function loverPos(who, t) {
  const bt = heroTop()
  if (t < SC.inhale[0]) return startPos(who, t)
  if (t < DROP) return lerp(startPos(who, SC.inhale[0]), bt, smooth((t - SC.inhale[0]) / (DROP - SC.inhale[0] - .2)))
  if (t < GROOVE) return lerp(bt, hop(who ? HIM_HOPS : HER_HOPS, GROOVE, GROOVE, 2 * BAR, who), smooth((t - DROP) / (GROOVE - DROP)))
  if (t < SC.circle[0]) return hop(who ? HIM_HOPS : HER_HOPS, t, GROOVE, 2 * BAR, who)
  if (t < SC.call[0]) {
    const cen = hop(PAIR_HOPS, t, SC.circle[0], 2 * BAR, 3), a = (beatAt(t).index + beatAt(t).frac) * Math.PI / 2 + who * Math.PI
    const r = 120 + 40 * Math.sin(t * .8)
    const p = [cen[0] + Math.cos(a) * r, cen[1] + Math.sin(a) * r * .75]
    return t < SC.circle[0] + 2 ? lerp(hop(who ? HIM_HOPS : HER_HOPS, t, GROOVE, 2 * BAR, who), p, smooth((t - SC.circle[0]) / 2)) : p
  }
  if (t < BURST) {
    const last = loverPos(who, SC.call[0] - .001)
    return lerp(last, bt, smooth((t - SC.call[0]) / (BSOLO[0] - SC.call[0])))
  }
  if (t < SC.junoon[0]) {
    const u = (t - BURST) * 1.5
    const p = who ? [960 + 820 * Math.sin(.41 * u + 2), 470 + 380 * Math.sin(.47 * u + .3)] : [960 + 820 * Math.sin(.37 * u), 470 + 380 * Math.sin(.53 * u + 1)]
    return lerp(bt, p, smooth((t - BURST) / 1.4))
  }
  if (t < SC.sukoon[0]) return t < SC.junoon[0] + 2 ? lerp(loverPos(who, SC.junoon[0] - .001), orbitSlab(who, t), smooth((t - SC.junoon[0]) / 2)) : orbitSlab(who, t)
  return lerp(orbitSlab(who, SC.sukoon[0]), bt, smooth((t - SC.sukoon[0]) / (MERGE - SC.sukoon[0])))
}
import {SCENES as SC} from './score.js'

function hitEnv(list, t, k, minS = 0) {
  let best = 0
  for (const [at, s] of recentHits(list, t, 1, 4, minS)) best = Math.max(best, Math.exp(-(t - at) * k) * s)
  return best
}

export function frame({seconds: t, uniforms: u}) {
  STAGE.frame(t, u)
  if (box.slab) u.slabBox.value.set(...box.slab)
  if (box.block1) u.block1Box.value.set(...box.block1)
  if (box.block2) u.subBox.value.set(...box.block2)
  if (box.hero) u.heroBox.value.set(...box.hero)
  if (box.wall4) u.wall4Box.value.set(...box.wall4)
  if (box.wall2) u.leftBox.value.set(...box.wall2)
  if (box.wall1) u.wall1Box.value.set(...box.wall1)
  if (box.seat1) u.seatsC.value.set(box.seat1[0], box.seat1[1] - (box.seat1[3] ?? 0) * .3)
  SLABQ.forEach((p, i) => u.slabQ.value[i].set(p[0], p[1])); u.slabPerim.value = SLABPERIM
  ORDER.forEach((n, i) => { u.sec.value[i] = presence(n, t) })
  const P = n => presence(n, t)
  const e = energyAt(t), b = beatAt(t)
  u.energy.value = e
  u.vocal.value = vocalAt(t)
  u.beatEnv.value = b.index >= 0 ? Math.exp(-b.frac * 4) : 0
  u.beatFrac.value = b.frac
  u.beatCount.value = Math.max(0, b.index + b.frac)
  u.hue.value = t * .01
  bandsAt(t, eqBuf)
  for (let i = 0; i < NS; i++) u.eq.value[i + 1] = eqBuf[Math.min(23, Math.round(i * 23 / Math.max(1, NS - 1)))]
  u.low.value = (eqBuf[0] + eqBuf[1] + eqBuf[2] + eqBuf[3]) / 4
  u.kick.value = hitEnv(drums.kicks, t, 8)
  u.snare.value = hitEnv(drums.snares, t, 9)
  u.hat.value = hitEnv(drums.hats, t, 18)
  const hk = recentHits(drums.kicks, t, 1.6, 1, .45)[0]
  u.heartAge.value = hk ? t - hk[0] : 9; u.heartStr.value = hk ? Math.min(1, hk[1] + .3) : 0
  for (const r of u.rip.value) r.set(0, 0, 9, 0)
  recentHits(drums.snares, t, 1.4, 3, .5).forEach(([at, s, i], k) => {
    const bx = (i % 3 === 0 && box.seat2) ? box.seat2 : (i % 3 === 1 && box.seat1) ? box.seat1 : (box.wall1 ?? [1480, 450, 440, 450])
    u.rip.value[k].set(bx[0] + (h1(i) - .5) * bx[2] * 1.5, bx[1] + (h1(i * 3.7) - .5) * bx[3] * 1.5, t - at, s)
  })

  // section amounts
  const after = ramp(t, DROP, DROP + .25)
  u.objAmt.value = after * (1 - ramp(t, LAST_SILENCE[0] - .3, LAST_SILENCE[0])) + .45 * ramp(t, LAST_SILENCE[1], LAST_SILENCE[1] + .6)
  u.inkAmt.value = after
  u.inkPal.value = t < SC.circle[0] ? 0 : t < SC.circle[0] + 2 ? (t - SC.circle[0]) / 2 : t < BURST ? 1 : t < BURST + 1.5 ? 1 + (t - BURST) / 1.5 : t < SC.junoon[0] ? 2 : t < SC.junoon[0] + 2 ? 2 + (t - SC.junoon[0]) / 2 : t < SC.sukoon[0] ? 3 : 0
  u.kaleido.value = P('suroor') + .6 * P('junoon') + P('pagal')
  u.hennaP.value = ramp(t, 28, 78)
  u.hennaGlow.value = .6 * (P('search') + P('circle')) + P('suroor') + .8 * P('junoon') + .6 * P('pagal')
  u.jharP.value = ramp(t, 3, 20)
  u.jharChase.value = P('suroor') + P('junoon') + P('pagal')
  u.ffly.value = .15 + .5 * ramp(t, 0, 22) * (1 - P('inhale')) * (t < DROP ? 1 : 0) + .25 * P('search') + .35 * P('circle') + .2 * P('suroor') +
    .12 * (P('junoon') + P('pagal')) + .5 * ramp(t, LAST_SILENCE[1], LAST_SILENCE[1] + 1) * (1 - ramp(t, FADE, FADE + 4))
  if (t < DROP && t > SC.inhale[0]) u.ffly.value *= 1 - ramp(t, SC.inhale[0], SC.inhale[0] + 1.2)
  u.vineP.value = ramp(t, SC.circle[0], 88)
  u.sway.value = P('suroor') + .6 * P('pagal')
  u.jaliAll.value = P('pagal')
  u.petals.value = P('junoon') + .7 * P('pagal') + .4 * ramp(t, LAST_SILENCE[1], LAST_SILENCE[1] + 1) * (1 - ramp(t, FADE, FADE + 3))
  u.heartAmt.value = P('search') + P('circle') + 1.2 * P('suroor') + P('junoon') + 1.3 * P('pagal')
  u.ripAmt.value = P('search') + P('circle') + .8 * (P('suroor') + P('junoon') + P('pagal'))
  u.titleP.value = ramp(t, 8, 18) * 1.15
  u.titleOn.value = ramp(t, 7.5, 8.5) * (1 - ramp(t, SC.inhale[0], SC.inhale[0] + 1)) + .5 * ramp(t, MERGE, MERGE + 1.5) * (1 - ramp(t, FADE + 1, FADE + 4))
  u.darkWash.value = (1 - after) * (1 - P('inhale'))
  u.inhale.value = P('inhale')
  u.hush.value = P('hush')
  u.dropT.value = t >= DROP && t < DROP + 2.5 ? t - DROP : -1
  u.burstT.value = t >= BURST && t < BURST + 3 ? t - BURST : -1
  u.mergeT.value = t >= MERGE && t < MERGE + 4 ? t - MERGE : -1
  u.master.value = 1 - ramp(t, FADE, FADE + 5)
  u.lamp.value = ramp(t, .5, 4) * (1 - ramp(t, 212, 214.5))

  // lovers
  for (let k = 0; k < 10; k++) {
    const tk = Math.max(0, t - k * .055)
    u.her.value[k].set(...loverPos(0, tk)); u.him.value[k].set(...loverPos(1, tk))
  }
  u.loverOn.value = ramp(t, 2, 8) * .55 * (t < SC.inhale[0] ? 1 : 0) + (t >= SC.inhale[0] && t < DROP ? .8 : 0) +
    (t >= DROP && t < BSOLO[0] ? 1 : 0) * (1 - ramp(t, BSOLO[0] - .6, BSOLO[0])) + (t >= BURST && t < MERGE ? 1 : 0) * (1 - ramp(t, MERGE - .4, MERGE))
  u.loverGlow.value = 1 + .5 * u.vocal.value + .3 * u.kick.value

  // the 20 s hero solo
  u.bsoloT.value = t >= BSOLO[0] && t < BSOLO[1] ? t - BSOLO[0] : -1
  u.bsoloB.value = Math.max(0, b.index - firstBeat(BSOLO[0]) + b.frac)
}

const SHOW_SHADER = /* glsl */`
uniform sampler2D feat, titleTex;
uniform float sec[${ORDER.length}], eq[${NS + 1}];
uniform float beatEnv, beatFrac, beatCount, energy, low, vocal, kick, snare, hat, heartAge, heartStr,
  loverOn, loverGlow, inkAmt, inkPal, kaleido, hennaP, hennaGlow, jharP, jharChase, ffly, vineP, sway, jaliAll, petals,
  heartAmt, ripAmt, titleP, titleOn, objAmt, darkWash, inhale, hush, dropT, burstT, mergeT, bsoloT, bsoloB, master, lamp, hue, slabPerim;
uniform vec4 rip[3], slabBox, block1Box, subBox, heroBox, wall4Box, leftBox, wall1Box;
uniform vec2 her[10], him[10], slabQ[4], seatsC;

const int WALL1 = ${ID.wall1}, WALL3 = ${ID.wall3}, SLAB = ${ID.slab}, WALL5 = ${ID.wall5},
  LEDGE1 = ${ID.ledge1}, LEDGE2 = ${ID.ledge2}, BLOCK3 = ${ID.block3}, BLOCK1 = ${ID.block1},
  SEAT = ${ID.seat1}, BACK1 = ${ID.seat2}, BACK2 = ${ID.seat3}, HERO = ${ID.hero},
  WALL2 = ${ID.wall2}, WALL4 = ${ID.wall4}, SUB = ${ID.block2}, TOP3F = ${ID.top3},
  TOP1 = ${ID.top1}, TOP2 = ${ID.top2}, SLAB2 = ${ID.slab2}, CTL = ${ID.block4};
const float NSL = ${NS}.;
const float TAU = 6.2831853;
const vec3 WHITE = vec3(1.), ROSE = vec3(1., .22, .55), GOLDC = vec3(1., .7, .18), SAFF = vec3(1., .5, .08),
  CRIM = vec3(.95, .03, .15), TURQ = vec3(.05, .9, .85), MAG = vec3(.95, .1, .8), INDIGO = vec3(.18, .08, .6),
  MOON = vec3(.7, .8, 1.), LEAF = vec3(.15, .85, .35);

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float h1(float x) { return fract(sin(x * 91.17) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return .5 * noise(p) + .25 * noise(p * 2.03) + .125 * noise(p * 4.01) + .0625 * noise(p * 8.1); }
vec3 hsv(float h, float s, float v) { vec3 k = clamp(abs(fract(h + vec3(0., 2., 1.) / 3.) * 6. - 3.) - 1., 0., 1.); return v * mix(vec3(1.), k, s); }
vec4 F(vec2 P) { return texture(feat, clamp(P, vec2(0.), vec2(1919., 1079.)) / vec2(1920., 1080.)); }
int surfAt(vec2 P) { ivec2 s = textureSize(surfaceMap, 0); return int(texelFetch(surfaceMap, clamp(ivec2(P), ivec2(0), s - 1), 0).r); }
float boundary(int id, float edge, vec2 P) {
  if (edge > 24.) return 0.;
  float n = 0.;
  for (int i = 0; i < 8; i++) { float a = float(i) * .7853982; if (surfAt(P + round(vec2(cos(a), sin(a)) * 14.)) != id) n += 1.; }
  return step(.5, n);
}
float segment(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0., 1.)); }
float sdSlab(vec2 p) {
  float d = 1e9; bool inside = true;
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

// ---------- ink in silk (the wall1) ----------
vec3 pal(float v, float k) {
  if (k < .5) return mix(mix(vec3(.03, .01, .14), INDIGO, smoothstep(.15, .5, v)), ROSE, smoothstep(.55, .95, v));
  if (k < 1.5) return mix(mix(vec3(.2, .01, .03), CRIM, smoothstep(.15, .5, v)), SAFF, smoothstep(.55, .95, v));
  if (k < 2.5) return mix(mix(vec3(.0, .05, .14), MAG, smoothstep(.15, .55, v)), TURQ, smoothstep(.55, .95, v));
  return hsv(v * .9 + hue * 4., .9, .25 + v);
}
vec3 ink(vec2 P, float s) {
  vec2 p = P * .0021;
  if (kaleido > .01) {
    vec2 d = P - wall1Box.xy; float r = length(d), a = atan(d.y, d.x) + s * .05;
    float seg = TAU / 8.; a = mod(a, seg); a = min(a, seg - a);
    p = mix(p, vec2(cos(a), sin(a)) * r * .0021 + vec2(0., s * .03), min(kaleido, 1.));
  }
  vec2 q = vec2(fbm(p + vec2(0., s * .06)), fbm(p + vec2(5.2, 1.3) - s * .05));
  vec2 r2 = vec2(fbm(p + 3.5 * q + vec2(1.7, 9.2) + s * .09), fbm(p + 3.5 * q + vec2(8.3, 2.8) - s * .07));
  float v = clamp(fbm(p + 3.5 * r2) * 1.5 - .15, 0., 1.);
  float k0 = floor(inkPal);
  return mix(pal(v, k0), pal(v, k0 + 1.), fract(inkPal)) * (.45 + 1.1 * length(q));
}
// ---------- henna (mehndi) motifs that draw themselves ----------
float henna(vec2 P, float cell, float prog) {
  vec2 g = P / cell; g.x += step(1., mod(floor(g.y), 2.)) * .5;
  vec2 id = floor(g), f = fract(g) - .5;
  float h = hash(id);
  float r = length(f) * 2., a = atan(f.y, f.x);
  float np = 6. + floor(h * 3.) * 2.;
  float ln = smoothstep(.05, .0, abs(r - (.55 + .22 * cos(a * np))));
  ln = max(ln, smoothstep(.035, .0, abs(r - .26)));
  ln = max(ln, step(.45, h) * smoothstep(.07, .02, length(vec2(r - .86, (fract(a / TAU * np * 2.) - .5) * .55))));
  ln = max(ln, smoothstep(.09, .03, r));
  float order = fract(a / TAU + .5) * .5 + r * .35 + h * .9;
  return ln * smoothstep(order - .04, order, prog * 1.85);
}
// ---------- fireflies ----------
float fireflies(vec2 P, float s, float dens) {
  vec2 g = P / 48., id = floor(g);
  float h = hash(id);
  if (h > dens) return 0.;
  vec2 o = vec2(.5) + .22 * vec2(sin(s * (.4 + h) + h * 30.), cos(s * (.35 + h * .6) + h * 17.));
  float d = length(fract(g) - o) * 48.;
  float blink = pow(.5 + .5 * sin(s * (1.3 + 2. * h) + h * 50.), 5.);
  return exp(-d * d / 5.) * blink * 2.2 + exp(-d / 8.) * blink * .3;
}
// ---------- rose petals falling ----------
float petal(vec2 P, float s) {
  vec2 g = vec2(P.x / 72., (P.y - s * 55.) / 72.), id = floor(g);
  float h = hash(id);
  if (h > .33) return 0.;
  vec2 f = fract(g) - .5 - vec2(sin(s * 1.3 + h * 20.) * .18, 0.);
  float a = s * (1. + h * 2.) + h * 10.;
  f = mat2(cos(a), -sin(a), sin(a), cos(a)) * f;
  return smoothstep(1., .65, length(f * vec2(4.5, 8.)));
}
// ---------- vine growing up a surface ----------
vec3 vine(vec2 P, vec4 bx, float prog, float s, float sd) {
  float y01 = (P.y - (bx.y - bx.w)) / max(2. * bx.w, 1.);
  float grown = smoothstep(1. - prog - .01, 1. - prog + .01, y01);
  float amp = max(bx.z * .4, 10.);
  float xv = bx.x + sin(y01 * 13. + sd + s * .3) * amp;
  float stem = smoothstep(3.5, 1., abs(P.x - xv)) * grown;
  float k = floor(y01 * 16.), ly = (k + .5) / 16.;
  float side = mod(k, 2.) < 1. ? 1. : -1.;
  vec2 lc = vec2(bx.x + sin(ly * 13. + sd + s * .3) * amp + side * 13., bx.y - bx.w + ly * 2. * bx.w);
  float lg = step(1. - prog, ly);
  float leaf = smoothstep(1., .55, length((P - lc) / vec2(13., 6.))) * lg;
  float bloom = step(.55, hash(vec2(k, sd))) * smoothstep(1., .4, length(P - lc) / (4. + 6. * smoothstep(.7, 1., prog))) * lg;
  return LEAF * (stem * 1.4 + leaf * .9) + mix(ROSE, WHITE, .2) * bloom * 2.;
}

// ---------- the 20 s hero solo: the lovers inside the lamp ----------
vec3 heroLove(vec2 P, vec2 uv, float edge, float rim, float T, float s) {
  float y = 1. - uv.y;
  float dx = P.x - heroBox.x, hw = abs(dx) + edge + 1.;
  float xr = clamp(dx / hw, -1., 1.), th = asin(xr), sh = sqrt(max(0., 1. - xr * xr));
  float cap = smoothstep(.17, .1, uv.y);
  vec3 c = vec3(0.);
  float spin = s * (1.3 + T * .14);
  float reach = smoothstep(0., 4., T);                         // they come in at the cap and spiral down
  float cross = 0.;
  for (int w = 0; w < 2; w++) {
    vec3 col = w == 0 ? ROSE : GOLDC;
    float ph = th - y * TAU * 2.4 - spin + float(w) * 3.1416;
    float a = abs(mod(ph + 3.1416, TAU) - 3.1416);
    float strand = exp(-a * a * 8.) * smoothstep(1. - reach * 1.05 - .03, 1. - reach * 1.05, y);
    c += col * strand * (1.3 + 1.4 * vocal) * (.45 + .75 * sh);
    cross += strand;
  }
  c += WHITE * smoothstep(1.2, 1.8, cross) * 2.5;                 // sparks where they touch
  float pool = smoothstep(4., 16., T) * (.55 + .45 * vocal) * .9;
  c += mix(ROSE, GOLDC, clamp(y / max(pool, .05), 0., 1.)) * step(y, pool) * (.3 + .6 * sh);
  c += mix(ROSE, WHITE, .35) * smoothstep(14.5, 18.5, T) * (.5 + 1.4 * kick) * (.45 + .6 * sh);
  c += vec3(1., .85, .6) * cap * (.7 + vocal);
  c += mix(ROSE, GOLDC, .5) * rim * .6;
  c *= .3 + 1.2 * smoothstep(.04, .3, energy);                     // the lamp flickers on every stop in the music
  return c * 1.25;
}

vec3 shade(int id, vec2 uv, float edge, float s) {
  vec2 P = vec2(gl_FragCoord.x, 1080. - gl_FragCoord.y);
  vec4 f = F(P);
  float detail = f.r, relief = f.g - .5, app = f.a;
  float isEdge = boundary(id, edge, P);
  float rim = smoothstep(5., 1.5, edge) * isEdge;
  float dSlab = sdSlab(P);
  bool seats = id == SEAT || id == BACK1 || id == BACK2;
  vec3 c = vec3(0.);
  float A = objAmt;

  // ===== Act I: the dark — a lamp, fireflies, a breathing indigo wash with the bass swells =====
  if (darkWash > 0. && id != SLAB) c += vec3(.03, .015, .12) * (.4 + 1.6 * low) * darkWash * (.5 + detail);

  // ===== Wall1: ink in silk, real folds shading it =====
  if (id == WALL1 && inkAmt > 0.) c += ink(P, s) * inkAmt * (.55 + detail * 1.1 + relief * .8) * (.8 + .4 * energy);

  // ===== Wall3: henna + gold veins on the snare =====
  if (id == WALL3) {
    c += mix(SAFF, GOLDC, .5) * henna(P, 108., hennaP) * hennaGlow * (.7 + .8 * kick) * A;
    float vd = detail + .6 * (F(P + vec2(4, 0)).r + F(P - vec2(4, 0)).r) * .5;
    c += GOLDC * vd * (.15 + 1.6 * snare) * A;
  }
  // ===== Jharokha: the slab framed like a carved window; draws itself in the dark, chases later =====
  if ((id == WALL3 || id == WALL5) && dSlab > 0. && dSlab < 120.) {
    float u = perimSlab(P);
    float vis = smoothstep(u - .01, u, jharP);
    float l = smoothstep(2.2, .6, abs(dSlab - 12.)) + smoothstep(1.8, .4, abs(dSlab - 24.)) * .7;
    float along = (fract(u * 96.) - .5) * slabPerim / 96.;
    float bead = smoothstep(4.2, 2., length(vec2(along, dSlab - 37.)));
    vec2 tm = (slabQ[0] + slabQ[1]) * .5; float w = length(slabQ[1] - slabQ[0]) * .5;
    float arch = smoothstep(.025, .0, abs(length((P - tm) / vec2(w * .6, w * .28)) - 1.)) * step(P.y, tm.y - 3.) * smoothstep(.85, 1., jharP);
    float chase = .55 + .45 * sin(u * TAU * 6. - beatCount * 1.5) * jharChase;
    c += mix(GOLDC, vec3(1., .9, .7), .3) * (l * vis + bead * vis * (.5 + 1.2 * beatEnv * A) + arch * 1.2) * chase * (1.1 - inhale);
  }
  // ===== SLAB: a gold rim that chases the lovers when they orbit =====
  if (id == SLAB) c += mix(GOLDC, ROSE, .5 + .5 * sin(perimSlab(P) * TAU * 3. - s * 4.)) * rim * (.4 + 1.6 * jharChase * beatEnv) * A;

  // ===== block1: a turning jali, the star breathing with the heartbeat =====
  if (id == BLOCK1) {
    vec2 q = (P - block1Box.xy) / block1Box.w; float r = length(q), a = atan(q.y, q.x);
    float st = .5 + .12 * cos((a + s * .35) * 8.) * (1. + .5 * kick);
    float l = smoothstep(.04, .0, abs(r - st)) + smoothstep(.03, .0, abs(r - .28)) + smoothstep(.04, 0., abs(r - .82)) * .6;
    float spokes = smoothstep(.06, .0, abs(fract((a - s * .2) / TAU * 16.) - .5) * r * 2.) * step(.28, r) * step(r, .82) * .5;
    c += mix(GOLDC, ROSE, .5 + .5 * sin(s + r * 4.)) * (l + spokes) * (.6 + 1.2 * beatEnv) * A + GOLDC * rim * .5 * A;
  }
  // ===== Block2: a beating heart =====
  if (id == SUB) {
    float r = length((P - subBox.xy) / subBox.z);
    c += CRIM * (smoothstep(.5 + .35 * kick, .1, r) * (.4 + 2. * kick) + rim * .6) * A;
  }
  // ===== Wall5: sitar strings, each one vibrating with its band =====
  if (id == WALL5) {
    float idx = floor(f.b * 255. + .5);
    float e2 = eq[int(clamp(idx, 1., NSL))];
    float wave = .5 + .5 * sin(P.y * .06 - s * 9. + idx * 1.7);
    c += mix(GOLDC, ROSE, idx / NSL) * (.12 + e2 * 1.6 * wave) * step(1., idx) * (.6 + detail) * A;
  }
  // ===== Ledges: warm light on the books =====
  if (id == LEDGE1 || id == LEDGE2) {
    float fl = .75 + .25 * noise(vec2(s * 6., float(id)));
    c += SAFF * (.18 + detail * .9) * fl * (.5 + .5 * vocal) * A;
  }
  // ===== Block3 wood: henna too; glass front: a jar of fireflies =====
  if (id == BLOCK3) c += mix(SAFF, GOLDC, .4) * henna(P, 90., hennaP) * hennaGlow * .7 * A + SAFF * detail * .15 * A;
  if (id == TOP3F) c += vec3(.75, 1., .3) * fireflies(P * 1.6, s * 1.4, .7) * (.5 + A);
  // ===== Wall4 + left wall: vines climbing and blooming =====
  if (id == WALL4) c += vine(P, wall4Box, vineP, s, 1.3) * A + GOLDC * detail * .1 * A;
  if (id == WALL2) c += vine(P, leftBox, vineP, s, 4.1) * A + vine(P + vec2(38., 0.), leftBox, vineP * .85, s, 7.7) * .8 * A;
  // ===== Top1 + top2: they glow with her voice =====
  if (id == TOP1 || id == TOP2) c += mix(ROSE, GOLDC, id == TOP2 ? .7 : .2) * (.25 + detail) * (.4 + 1.4 * vocal) * A;
  // ===== slab2: a love letter writing itself =====
  if (id == SLAB2) {
    float k = floor(uv.y * 4.), ly = (k + .5) / 4.;
    float wy = ly + sin(uv.x * 70. + k * 3.) * .06 + (noise(vec2(uv.x * 30., k)) - .5) * .08;
    float ln = smoothstep(.07, .0, abs(uv.y - wy));
    float wr = fract(s * .11 + k * .27);
    c += (mix(SAFF, ROSE, k / 3.) * step(uv.x, wr) * (.6 + vocal) + WHITE * exp(-pow((uv.x - wr) * 40., 2.)) * 1.6) * ln * A;
  }
  // ===== Block4: heartbeat lights =====
  if (id == CTL) c += CRIM * (.25 + 2. * kick) * (.6 + detail) * A + ROSE * rim * kick * A;
  // ===== Seats: the lovers' seat — warm rose, henna, heartbeat =====
  if (seats) {
    c += mix(ROSE, SAFF, .3) * (.12 + relief * .8 + detail * .3) * (.4 + .8 * kick) * A;
    c += mix(GOLDC, ROSE, .5) * henna(P, 130., hennaP) * hennaGlow * .8 * A;
  }
  // ===== The hero: the lamp =====
  if (id == HERO) {
    float y = 1. - uv.y;
    float dx = P.x - heroBox.x, hw = abs(dx) + edge + 1.;
    float sh = sqrt(max(0., 1. - pow(clamp(dx / hw, -1., 1.), 2.)));
    float fl = .75 + .25 * noise(vec2(s * 7., 2.)) + .08 * sin(s * 23.);
    float cap = smoothstep(.17, .1, uv.y);
    c += (vec3(1., .75, .4) * cap * 2. + SAFF * smoothstep(.95, .3, y) * .6) * fl * lamp;                       // the flame
    c += mix(SAFF, ROSE, y) * (.3 + 1.2 * vocal + .8 * kick) * (.4 + .7 * sh) * A;
    c += WHITE * (inhale * 1.5 + hush * smoothstep(0., 1., hush) * 3.) * (.5 + .6 * sh);                       // breathes everything in
  }

  // ===== Room layers =====
  if (ffly > 0. && id != SLAB) c += vec3(.85, 1., .35) * fireflies(P, s, ffly) * (.7 + .8 * hat);
  if (petals > 0. && (id == WALL1 || seats || id == WALL3 || id == BLOCK3)) c += mix(ROSE, CRIM, hash(floor(P / 72.))) * petal(P, s) * petals * 1.6;
  if (ripAmt > 0. && (id == WALL1 || seats)) for (int k = 0; k < 3; k++) {
    vec4 r = rip[k]; if (r.z > 1.4) continue;
    float d = length(P - r.xy), R = r.z * 320.;
    c += mix(TURQ, WHITE, .4) * (exp(-pow((d - R) / 5., 2.)) + .5 * exp(-pow((d - R * .7) / 4., 2.))) * (1. - r.z / 1.4) * r.w * ripAmt * 1.4;
  }
  if (heartAmt > 0. && heartAge < 1.6 && id != SLAB) {
    float d = length(P - seatsC), R1 = heartAge * 1050., R2 = (heartAge - .19) * 1050.;
    float fade = 1. - heartAge / 1.6;
    c += CRIM * (exp(-pow((d - R1) / 34., 2.)) + step(.19, heartAge) * .7 * exp(-pow((d - R2) / 24., 2.))) * fade * heartStr * heartAmt * .9;
  }
  if (sway > 0. && id != SLAB) {
    vec2 rc = slabBox.xy, d = P - rc;
    float ang = sin(s * .9) * .02 * sway + sin(s * 2.3) * .006 * sway;
    vec2 dsp = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * d - d + vec2(0., sin(s * 1.1) * 6. * sway);
    c += mix(MAG, TURQ, .5 + .5 * sin(s * .7)) * clamp((F(P + dsp).a - app) * 2.3, 0., 1.) * sway * 1.5;
  }
  if (jaliAll > 0. && id != SLAB) {
    vec2 g = P / 64., gid = floor(g), fg = fract(g) - .5;
    float star = min(max(abs(fg.x), abs(fg.y)), (abs(fg.x) + abs(fg.y)) * .7071);
    float lat = smoothstep(.05, .0, abs(star - .33));
    vec3 jc = hsv(hash(gid) + floor(beatCount / 2.) * .13, .9, 1.);
    c = c * (1. - .4 * jaliAll) + (jc * (.18 + 1.4 * snare * step(.6, hash(gid + floor(beatCount)))) * step(star, .33) + vec3(1., .85, .5) * lat * 1.3) * jaliAll * (.6 + detail);
  }
  // ===== The title writes itself on the wall1 =====
  if (titleOn > 0. && (id == WALL1 || id == LEDGE1 || id == LEDGE2)) {
    vec2 hs = vec2(min(wall1Box.z * .85, 400.), 0.); hs.y = hs.x * 220. / 1024.;
    vec2 q = (P - wall1Box.xy + vec2(0., wall1Box.w * .35)) / (hs * 2.) + .5;
    if (all(greaterThan(q, vec2(0.))) && all(lessThan(q, vec2(1.)))) {
      float tx = texture(titleTex, vec2(q.x, 1. - q.y)).r;
      float shown = smoothstep(q.x - .02, q.x, titleP);
      float nib = exp(-pow((q.x - titleP) * 60., 2.)) * step(titleP, 1.02);
      c += (mix(GOLDC, vec3(1., .95, .8), .4) * tx * shown * 1.8 + WHITE * tx * nib * 3.) * titleOn;
    }
  }
  // ===== The lovers =====
  if (loverOn > 0.) {
    vec3 lc = vec3(0.);
    for (int w = 0; w < 2; w++) {
      vec3 col = w == 0 ? ROSE : GOLDC;
      vec2 h0 = w == 0 ? her[0] : him[0];
      float d = length(P - h0);
      lc += mix(col, WHITE, .45) * exp(-d * d / 60.) * 3.2 + col * exp(-d / 34.) * .9 + col * exp(-d / 170.) * (.12 + detail * .6);
      for (int k = 0; k < 9; k++) {
        vec2 a = w == 0 ? her[k] : him[k], b = w == 0 ? her[k + 1] : him[k + 1];
        float dd = segment(P, a, b), wd = 5.5 - float(k) * .5;
        lc += col * exp(-dd * dd / (wd * wd)) * (1. - float(k) / 9.) * 1.4;
      }
    }
    c += lc * loverOn * loverGlow;
  }
  // ===== Moments: the drop, the burst out of the lamp, the merge =====
  if (dropT >= 0.) {
    float d = length(P - heroBox.xy), R = dropT * 1300.;
    c += mix(GOLDC, WHITE, .5) * exp(-pow((d - R) / 40., 2.)) * (1. - dropT / 2.5) * 2.5 + WHITE * max(0., 1. - dropT * 5.) * .9;
  }
  if (burstT >= 0.) {
    float d = length(P - heroBox.xy), R = burstT * 1500.;
    vec3 bc = mix(ROSE, GOLDC, .5 + .5 * sin(atan(P.y - heroBox.y, P.x - heroBox.x) * 6.));
    c += bc * exp(-pow((d - R) / 55., 2.)) * (1. - burstT / 3.) * 3. + WHITE * max(0., 1. - burstT * 4.) * 1.2;
  }
  if (mergeT >= 0.) {
    float d = length(P - heroBox.xy);
    c += mix(ROSE, GOLDC, .5) * exp(-d / (60. + mergeT * 260.)) * (1. - mergeT / 4.) * 2.2 + WHITE * exp(-d / 40.) * max(0., 1. - mergeT * 2.) * 2.;
  }
  // ===== The inhale before the drop, the hush before the burst =====
  if (id != HERO) c *= (1. - inhale * .97) * (1. - hush * .97);

  // ===== The 20 s hero solo: the lovers inside the lamp, everything else dark =====
  if (bsoloT >= 0.) {
    float k = smoothstep(0., .7, bsoloT) * (1. - smoothstep(19.6, 20., bsoloT));
    c = id == HERO ? heroLove(P, uv, edge, rim, bsoloT, s) : c * (1. - k) + vec3(.85, 1., .35) * fireflies(P, s, .12) * k * .5;
  }
  c *= id == HERO ? max(master, lamp) : master;
  return c;
}`

export const shader = STAGE.wrap(SHOW_SHADER)
