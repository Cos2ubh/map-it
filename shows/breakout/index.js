// "BREAKOUT" — four minutes for this room. The room's own scanned appearance is used as
// paint: projected back displaced, the real objects appear to ripple, tremble and crumble.
// Every effect is tied to a measured object (show/features.js, scene/layout.json).
import * as T from 'three'
import {BAR, DURATION, ORDER, ID, MAX_ID, BLOCK1_SYMBOLS, SLAB_ON, IMPACTS, SHATTER, SCAN_ORDER, STROBE_ORDER, HERO_BLAST,
  presence, kickOn, inSec} from './score.js'
import {bandLevels} from './music.js'
import * as F from './features.js'
import {makeStage} from '../effects/stage.js'

// the shared stage layer: scan-and-identify, 5 s object solos, the door act (effects/stage.js)
const STAGE = makeStage({song: null, drums: undefined, F,
  plan: {top4: {style: 'arcade', lightAt: 2}, quiet: [], "colors":["#22d3ee","#a855f7","#f43f5e"],"bpm":120,"duration":240,"blocks":[{"at":210,"identify":0,"beats":40,"solos":["hero"]},{"at":96,"identify":8,"beats":10,"solos":["door","slab","block1","block2","hero"]}],"door":[170,180]}})
export {renderAudio} from './music.js'

export const title = 'Breakout'
export const duration = DURATION
export const seed = 11

const featTex = new T.DataTexture(new Uint8Array(F.width * F.height * 4), F.width, F.height, T.RGBAFormat)
featTex.magFilter = featTex.minFilter = T.NearestFilter
featTex.needsUpdate = true
;(async () => {
  const bin = Uint8Array.from(atob(F.data), c => c.charCodeAt(0))
  const raw = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  featTex.image.data.set(new Uint8Array(raw))
  featTex.needsUpdate = true
})()

const NS = Math.max(1, F.wall5)
const arr = (n, v = 0) => ({value: new Array(n).fill(v)})
export const uniforms = {
  ...STAGE.uniforms,
  feat: {value: featTex},
  sec: arr(8), reveal: arr(MAX_ID), lockFlash: arr(MAX_ID), strobe: arr(MAX_ID), wireO: arr(MAX_ID, 1),
  eq: arr(NS + 1), block1Sym: arr(4), bounce: arr(3), shockR: arr(3), shockA: arr(3),
  kick: {value: 0}, beatPhase: {value: 0}, bars: {value: 0}, block1Power: {value: 0}, heart: {value: 0},
  slabOn: {value: 0}, slabFlash: {value: 0}, scanY: {value: -1}, wire: {value: 0}, tunnel: {value: 0},
  tunnelPhase: {value: 0}, pop: {value: 0}, burn: {value: 0}, lava: {value: 0}, tremble: {value: 0},
  shatterT: {value: -1}, appFill: {value: 0}, flash: {value: 0}, fadeAll: {value: 1}, hue: {value: 0},
  rippleAmt: {value: 0}, colorMix: {value: 0}, heroLevel: {value: 0}, heroFlash: {value: 0}, burstR: {value: -1},
  heroBox: {value: new T.Vector4(795, 892, 34, 118)},
  slabBox: {value: new T.Vector4(480, 320, 290, 180)},
  block1Box: {value: new T.Vector4(725, 680, 70, 70)},
}

const smooth = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }
const ramp = (t, a, b) => smooth((t - a) / (b - a))
const eqBuf = new Float32Array(NS)
let boxesSet = false
function bbox(s) {
  const xs = s.outline.map(p => p[0]), ys = s.outline.map(p => p[1])
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  return [(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2]
}
// Shockwave start times (bars) and strengths
const WAVES = []
for (let b = 32; b < 48; b++) WAVES.push([b, b % 4 === 0 ? 1 : .6])
WAVES.push([72, 1.4])
for (let b = 88; b < 104; b++) WAVES.push([b, b % 2 === 0 ? 1 : .7])
for (let b = 96; b < 104; b++) WAVES.push([b + .5, .5])
WAVES.push([103, 1.6])
WAVES.sort((a, b) => a[0] - b[0])
// Tunnel speed (phase per bar), integrated piecewise so seeking lands on the same phase
const TSPEED = [[16, .5], [32, .8], [48, .15], [64, .6], [72, .8], [88, 1.6], [96, 2.2], [104, -.6], [120, 0]]
function tunnelPhase(bars) {
  let ph = 0
  for (let i = 0; i < TSPEED.length - 1; i++) {
    const [a, v] = TSPEED[i], b = TSPEED[i + 1][0]
    if (bars <= a) break
    ph += (Math.min(bars, b) - a) * v
  }
  return ph
}

export function frame({seconds, uniforms: u, surfaces}) {
  STAGE.frame(seconds, u)
  if (!boxesSet && surfaces?.length) {
    const by = Object.fromEntries(surfaces.map(s => [s.id, bbox(s)]))
    if (by[ID.slab]) u.slabBox.value.set(...by[ID.slab])
    if (by[ID.block1]) u.block1Box.value.set(...by[ID.block1])
    if (by[ID.hero]) u.heroBox.value.set(...by[ID.hero])
    boxesSet = true
  }
  const bars = seconds / BAR, beats = bars * 4, bp = beats - Math.floor(beats)
  u.bars.value = bars
  u.beatPhase.value = bp
  u.kick.value = kickOn(bars) ? Math.exp(-bp * 6) : 0
  u.hue.value = Math.floor(bars) * .13
  ORDER.forEach((n, i) => { u.sec.value[i] = presence(n, bars) })

  // ---- Boot
  const off = bars >= 119 ? Math.max(0, 1 - (bars - 119) * 5) : 1
  u.block1Power.value = ramp(bars, 1.5, 1.8) * off
  BLOCK1_SYMBOLS.forEach((b, i) => {
    const erase = 112 + (3 - i) * 1.5
    u.block1Sym.value[i] = ramp(bars, b, b + .35) * (1 - ramp(bars, erase, erase + .4))
  })
  let hb = 0
  if (bars >= 5 && bars < 8) { const x = (bars % 1) * 4; hb = Math.exp(-x * 6) + .7 * Math.exp(-Math.abs(x - .6) * 8) * (x > .6 ? 1 : 0) }
  if (inSec('brk', bars)) { const x = (bars % 1) * 4; hb = .5 * (Math.exp(-x * 6) + .7 * (x > .6 ? Math.exp(-(x - .6) * 8) : 0)) }
  u.heart.value = hb
  u.slabOn.value = ramp(bars, SLAB_ON, SLAB_ON + .05) * off * (1 - .8 * ramp(bars, 116, 119))
  u.slabFlash.value = bars >= SLAB_ON ? Math.exp(-(bars - SLAB_ON) * 3) : 0

  // ---- Scan: four sweeps top→bottom; objects lock on in order and their wireframe stays
  const sc = bars - 8
  u.scanY.value = sc >= 0 && sc < 8 ? ((sc % 2) / 2) * 1250 - 80 : -1
  u.reveal.value.fill(0); u.lockFlash.value.fill(0)
  SCAN_ORDER.forEach((n, i) => {
    const at = 8 + i * .7, id = ID[n]
    u.reveal.value[id] = ramp(bars, at, at + .3)
    u.lockFlash.value[id] = bars >= at ? Math.exp(-(bars - at) * 8) : 0
  })
  // room "materialises" with its own appearance at the end of the scan, then cut to black
  u.appFill.value = (bars >= 14 && bars < 16 ? ramp(bars, 14, 15.8) : 0) + (bars >= 69 && bars < 72 ? ramp(bars, 69, 71.9) : 0)
  u.wire.value = presence('scan', bars) * .9 + presence('portal', bars) * .45 + presence('drop1', bars) * .3 +
    presence('brk', bars) * .2 + presence('build', bars) * .35 + presence('drop2', bars) * .3 + presence('outro', bars) * .8

  // ---- Outro: wireframes leave one by one (reverse scan order)
  u.wireO.value.fill(1)
  SCAN_ORDER.slice().reverse().forEach((n, i) => { u.wireO.value[ID[n]] = 1 - ramp(bars, 106 + i, 107 + i) })
  u.wireO.value[ID.slab] = 1

  // ---- Tunnel
  u.tunnel.value = presence('portal', bars) + presence('drop1', bars) * .5 + presence('build', bars) * .6 +
    (bars >= 88 && bars < 104 ? 1 : 0) + presence('outro', bars) * (1 - ramp(bars, 104, 114))
  u.tunnelPhase.value = tunnelPhase(bars)

  // ---- Wall5
  bandLevels(seconds, eqBuf)
  const eqOn = ramp(bars, 16, 16.2) * (1 - ramp(bars, 104, 108))
  for (let i = 0; i < NS; i++) u.eq.value[i + 1] = eqBuf[i] * eqOn
  u.pop.value = presence('drop1', bars) + presence('drop2', bars)

  // ---- Shockwaves from the slab
  u.shockR.value.fill(0); u.shockA.value.fill(0)
  let k = 0
  for (let i = WAVES.length - 1; i >= 0 && k < 3; i--) {
    const age = (bars - WAVES[i][0]) * BAR
    if (age < 0) continue
    if (age > 1.8) break
    u.shockR.value[k] = age * 950
    u.shockA.value[k] = WAVES[i][1] * (1 - age / 1.8)
    k++
  }
  u.rippleAmt.value = presence('drop1', bars) + presence('drop2', bars) + presence('build', bars)

  // ---- Seats bounce (alternating cushions on the beat)
  const kb = Math.floor(beats), th = Math.exp(-bp * 5) * (presence('drop1', bars) + presence('drop2', bars))
  u.bounce.value[0] = kb % 4 === 2 ? th : 0
  u.bounce.value[1] = kb % 2 === 0 ? th : 0
  u.bounce.value[2] = kb % 2 === 1 ? th : 0

  // ---- Break: wall1 burns, wall3 cracks glow
  u.burn.value = ramp(bars, 49, 58) * (1 - ramp(bars, 63.5, 64))
  u.lava.value = ramp(bars, 52, 62) * (1 - ramp(bars, 70, 72))

  // ---- Build: tremble + strobe
  u.tremble.value = ramp(bars, 64, 72) * (bars < 72 ? 1 : 0) * 14

  // ---- Drop 2: shatter at 72, rebuilt by 80; strobe cuts 80–88
  u.shatterT.value = bars >= SHATTER[0] && bars < SHATTER[1] ? (bars - SHATTER[0]) * BAR : -1
  u.strobe.value.fill(0)
  if (bars >= 80 && bars < 88) {
    const e = Math.floor(beats * 2), ph = beats * 2 - e
    const id = ID[STROBE_ORDER[e % STROBE_ORDER.length]]
    u.strobe.value[id] = ph < .55 ? 1 : 0
  }
  u.colorMix.value = ramp(bars, 96, 97)

  let fl = 0
  for (const b of IMPACTS) { const d = (bars - b) * 4; if (d >= 0 && d < 3) fl = Math.max(fl, Math.exp(-d * 2.2)) }
  u.flash.value = fl * (bars < 100 ? .55 : 1)
  u.fadeAll.value = 1 - ramp(bars, 114, 118)

  // ---- Hero: charges with the block1, meters the bass, top4 in the break, fuse in the build,
  // detonates the shatter at bar 72, drains in the outro
  const low = (u.eq.value[1] + u.eq.value[2] + u.eq.value[3] + u.eq.value[4]) / 4
  let lvl = ramp(bars, 2, 7) * .55
  if (bars >= 8) lvl = .3
  if (bars >= 16) lvl = .2 + .75 * low
  if (inSec('brk', bars)) lvl = .35 + .05 * Math.sin(seconds * 9)
  if (inSec('build', bars)) lvl = .35 + .65 * ramp(bars, 64, 71.9)
  if (bars >= 72 && bars < 74) lvl = 0
  if (bars >= 74 && bars < 104) lvl = .2 + .75 * low
  if (bars >= 104) lvl = .5 * (1 - ramp(bars, 104, 117))
  u.heroLevel.value = lvl
  u.heroFlash.value = bars >= HERO_BLAST ? Math.exp(-(bars - HERO_BLAST) * 4) : 0
  const ba = (bars - HERO_BLAST) * BAR
  u.burstR.value = ba >= 0 && ba < 2.5 ? ba * 1100 : -1
}

const SHOW_SHADER = /* glsl */`
uniform sampler2D feat;
uniform float sec[8];
uniform float reveal[${MAX_ID}], lockFlash[${MAX_ID}], strobe[${MAX_ID}], wireO[${MAX_ID}];
uniform float eq[${NS + 1}];
uniform float block1Sym[4], bounce[3], shockR[3], shockA[3];
uniform float kick, beatPhase, bars, block1Power, heart, slabOn, slabFlash, scanY, wire, tunnel, tunnelPhase, pop,
  burn, lava, tremble, shatterT, appFill, flash, fadeAll, hue, rippleAmt, colorMix, heroLevel, heroFlash, burstR;
uniform vec4 slabBox, block1Box, heroBox;

const int WALL1 = ${ID.wall1}, WALL3 = ${ID.wall3}, SLAB = ${ID.slab}, WALL5 = ${ID.wall5},
  LEDGE1 = ${ID.ledge1}, LEDGE2 = ${ID.ledge2}, BLOCK3 = ${ID.block3}, BLOCK1 = ${ID.block1},
  SEAT = ${ID.seat1}, BACK1 = ${ID.seat2}, BACK2 = ${ID.seat3}, HERO = ${ID.hero};
const float NSL = ${NS}.;
const float TAU = 6.2831853;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float h1(float x) { return fract(sin(x * 91.17) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
vec3 pal(float t) { return .5 + .5 * cos(TAU * (vec3(.0, .33, .67) + t)); }
float sdBox(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
vec4 F(vec2 P) { return texture(feat, clamp(P, vec2(0.), vec2(1919., 1079.)) / vec2(1920., 1080.)); }
int surfAt(vec2 P) {
  ivec2 size = textureSize(surfaceMap, 0);
  ivec2 q = clamp(ivec2(P.x, P.y), ivec2(0), size - 1);
  return int(texelFetch(surfaceMap, q, 0).r);
}
float boundary(int id, float edge, vec2 P) {
  if (edge > 24.) return 0.;
  float n = 0.;
  for (int i = 0; i < 8; i++) {
    float a = float(i) * .7853982;
    if (surfAt(P + round(vec2(cos(a), sin(a)) * 14.)) != id) n += 1.;
  }
  return step(.5, n);
}
float segment(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)); }
float symbol(int k, vec2 p, float r) {
  float d;
  if (k == 0) { vec2 A = vec2(0, -r), B = vec2(r * .87, r * .5), C = vec2(-r * .87, r * .5);
    d = min(segment(p, A, B), min(segment(p, B, C), segment(p, C, A))); }
  else if (k == 1) d = abs(length(p) - r * .8);
  else if (k == 2) d = min(segment(p, vec2(-r, -r) * .7, vec2(r, r) * .7), segment(p, vec2(r, -r) * .7, vec2(-r, r) * .7));
  else { vec2 q = abs(p) - vec2(r * .68); d = abs(max(q.x, q.y)); }
  return smoothstep(.06, .02, d);
}
float stars(vec2 P, float s) {
  vec2 g = floor(P / 6.);
  float h = hash(g);
  return step(.992, h) * (.5 + .5 * sin(s * (2. + h * 6.) + h * 40.));
}

// Brick shatter: tiles fall with gravity; returns source position of the tile covering P (w = 0 if none)
vec3 shatter(vec2 P, float tau, out float tilt) {
  const vec2 S = vec2(72., 44.);
  tilt = 0.;
  int row0 = int(floor(P.y / S.y));
  for (int dj = 0; dj < 10; dj++) {
    int j = row0 - dj;
    float off = mod(float(j), 2.) * S.x * .5;
    for (int di = -1; di <= 1; di++) {
      float fi = floor((P.x - off) / S.x) + float(di);
      vec2 cell = vec2(fi, float(j));
      float delay = hash(cell) * .5 + (1. - float(j) * S.y / 1080.) * .25;
      float tt = max(tau - delay, 0.);
      vec2 o = vec2((hash(cell + 7.) - .5) * 90. * tt, 900. * tt * tt);
      vec2 Q = P - o;
      vec2 lo = vec2(fi * S.x + off, float(j) * S.y);
      vec2 local = Q - lo;
      if (all(greaterThan(local, vec2(2.))) && all(lessThan(local, S - 2.))) {
        tilt = (hash(cell + 3.) - .5) * min(tt * 3., 1.);
        return vec3(Q, 1.);
      }
    }
  }
  return vec3(0.);
}

vec3 shade(int id, vec2 uv, float edge, float s) {
  vec2 P = vec2(gl_FragCoord.x, 1080. - gl_FragCoord.y);
  vec4 f = F(P);
  float detail = f.r, relief = f.g - .5, app = f.a;
  float isEdge = boundary(id, edge, P);
  float rim = smoothstep(6., 1.5, edge) * isEdge;
  vec2 slabC = slabBox.xy;
  vec2 rel = (P - slabC) / slabBox.zw;
  float dSlab = sdBox(P - slabC, slabBox.zw);
  bool seats = id == SEAT || id == BACK1 || id == BACK2;
  vec3 c = vec3(0.);
  vec3 tint = mix(vec3(.75, .95, 1.), pal(hue + float(id) * .21), colorMix);

  // ---------- Wireframe: contours + each object's own detail lines ----------
  float dw = id == WALL3 ? 1. : id == WALL1 ? .55 : seats ? .9 : (id == LEDGE1 || id == LEDGE2) ? .8 : id == BLOCK3 ? .5 : .3;
  float lineArt = max(rim, detail * dw);
  float scanGate = scanY >= 0. ? step(P.y, scanY) : 1.;
  float wv = wire * max(reveal[id], step(16., bars)) * wireO[id];
  c += tint * lineArt * wv * mix(1., scanGate, sec[1]) * 1.7;
  if (scanY >= 0.) {
    float laser = exp(-pow((P.y - scanY) / 3.5, 2.)) * 2.5 + exp(-abs(P.y - scanY) / 45.) * .25;
    c += vec3(.4, 1., .9) * laser;
  }
  c += vec3(.8, 1., 1.) * lockFlash[id] * (.5 + lineArt);

  // ---------- Room's own appearance (materialise) ----------
  c += vec3(1., .97, .92) * app * appFill * 1.2;

  // ---------- Ripple / tremble: project the room displaced over itself ----------
  vec2 disp = vec2(0.);
  float ringLight = 0.;
  vec2 dir = normalize(P - slabC + .001);
  for (int i = 0; i < 3; i++) {
    if (shockA[i] <= 0.) continue;
    float r = exp(-pow((max(dSlab, 0.) - shockR[i]) / 70., 2.));
    disp += dir * r * shockA[i] * 45.;
    ringLight += exp(-pow((max(dSlab, 0.) - shockR[i]) / 26., 2.)) * shockA[i] * 1.8;
  }
  disp += (vec2(hash(vec2(floor(s * 24.), 1.)), hash(vec2(floor(s * 24.), 2.))) - .5) * 2. * tremble;
  float dmag = length(disp);
  if (dmag > .5 && id != SLAB) {
    float a1 = F(P - disp).a;
    c += vec3(1.) * clamp(.25 * dmag / 30. + 1.6 * (a1 - app), 0., 1.5) * rippleAmt;
  }
  c += tint * ringLight * (.8 + detail) * (id == SLAB ? .3 : 1.);

  // ---------- block1 ----------
  if (id == BLOCK1) {
    c += vec3(.25, .45, 1.) * block1Power * .25 + vec3(.6, .8, 1.) * block1Power * rim * (1. + 2. * heart);
    vec2 q = (uv - .5) * vec2(block1Box.z / block1Box.w, 1.) * 2.;
    vec2 at[4] = vec2[4](vec2(0, -.5), vec2(.5, 0), vec2(0, .5), vec2(-.5, 0));
    vec3 col[4] = vec3[4](vec3(.2, 1., .55), vec3(1., .25, .3), vec3(.35, .55, 1.), vec3(1., .45, .85));
    int bi = int(floor(bars * 4.));
    for (int k = 0; k < 4; k++) {
      float popk = 1. + .45 * kick * float((bi + k) % 4 == 0);
      c += col[k] * symbol(k, (q - at[k]) / popk, .26) * block1Sym[k] * 1.6;
    }
  }

  // ---------- slab ----------
  if (id == SLAB) c += vec3(.5, .9, 1.) * rim * (slabOn * (1. + 2.5 * heart) + 3. * slabFlash);
  if (id == WALL3) {
    c += vec3(.6, .9, 1.) * exp(-max(dSlab, 0.) / 30.) * (slabOn * .35 + 2.5 * slabFlash);
    // tunnel into the slab: rings in the slab's own shape, perspective-spaced, rushing inward
    if (tunnel > 0.) {
      float m = max(abs(rel.x), abs(rel.y));
      float u = log(max(m, 1.));
      float fr = fract(u * 4.5 + tunnelPhase);
      float ring = smoothstep(.16, 0., min(fr, 1. - fr)) * (1. - smoothstep(0., 1.2, u) * .4);
      float spoke = smoothstep(.03, 0., abs(abs(rel.x) - abs(rel.y)) / m) + smoothstep(.015, 0., min(abs(rel.x), abs(rel.y)) / m) * .6;
      vec3 tc = mix(vec3(.4, .9, 1.), pal(hue + u * .4), .35 + .65 * colorMix);
      c += tc * (ring * 1.6 + spoke * .8) * tunnel * (1. + 1.5 * kick);
    }
    // lava cracks: the real veins plus cracks spreading from the slab corners
    if (lava > 0.) {
      vec2 g = P * .012; vec2 gi = floor(g), gf = fract(g); float d1 = 9., d2 = 9.;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 o = vec2(x, y), pt = o + vec2(hash(gi + o), hash(gi + o + 9.)) - gf; float d = dot(pt, pt);
        if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
      }
      float crack = max(smoothstep(.06, 0., sqrt(d2) - sqrt(d1)), detail);
      float reach = smoothstep(lava * 900., lava * 900. - 150., max(dSlab, 0.));
      float glow = .6 + .4 * sin(s * 3. + P.x * .01);
      c += vec3(1., .3, .05) * crack * reach * glow * 1.6 + vec3(1., .5, .1) * crack * reach * heart;
    }
  }

  // ---------- Wall5: equaliser + 3D pop-out ----------
  if (id == WALL5) {
    float idx = floor(f.b * 255. + .5);
    if (idx >= 1.) {
      float lv = eq[int(idx)], y = 1. - uv.y;
      float lit = step(y, lv), cap = exp(-pow((y - lv) * 30., 2.));
      vec3 g = mix(vec3(1., .4, .1), vec3(1., 1., .85), y);
      if (colorMix > 0.) g = mix(g, pal(hue + idx / NSL), colorMix);
      c += g * (lit * (.55 + .7 * y) + cap * 1.8) * step(16., bars) * (1. - step(104., bars) * smoothstep(104., 108., bars));
      // pop: a wave runs across the wall5 on every kick; each rib gets a lit side face + shadow
      float ph = beatPhase - idx / NSL * .45;
      float pp = ph > 0. ? exp(-ph * 7.) : 0.;
      pp *= pop;
      float xin = fract(P.x / 20.);   // position inside the rib (~20 px pitch)
      c += vec3(1., .95, .8) * pp * (smoothstep(.3, 0., xin) * 1.6 + .35);
    }
  }

  // ---------- Ledges: books glint, flash on the beat ----------
  if (id == LEDGE1 || id == LEDGE2) {
    float alt = float((int(floor(bars * 4.)) + (id == LEDGE1 ? 0 : 1)) % 2);
    c += vec3(1., .85, .6) * (detail * 1.3 + .15) * kick * alt * (sec[3] + sec[6]);
  }

  // ---------- Block3: grain glows on the bass ----------
  if (id == BLOCK3) c += vec3(1., .4, .1) * (detail * 1.4 + .15) * (eq[1] * .7 + eq[2] * .3) * (sec[2] + sec[3] + sec[6]);

  // ---------- Seats: cushions bulge and bounce (fake 3D shading + appearance lift) ----------
  if (seats) {
    int k = id == SEAT ? 0 : (id == BACK1 ? 1 : 2);
    float b = bounce[k];
    if (b > 0.) {
      vec2 d = (uv - .5) * 2.;
      vec3 n = normalize(vec3(d * (.6 + b * 1.4), 1.));
      float sh = max(dot(n, normalize(vec3(-.4, -.8, .6))), 0.);
      float lift = F(P + vec2(0., 26. * b)).a;          // appearance shifted: cushion seems to jump
      c += vec3(1., .55, .85) * (sh * sh * 1.3 * b + rim * 2. * b) + vec3(1.) * max(lift - app, 0.) * 2. * b;
    }
  }

  // ---------- Wall1: burns away to a starfield ----------
  if (id == WALL1 && burn > 0.) {
    float front = 1080. - burn * 1250. + (noise(vec2(P.x * .012, s * .6)) - .5) * 140. + (noise(vec2(P.x * .05, s * 2.)) - .5) * 30.;
    float dd = P.y - front;
    float fire = exp(-abs(dd) / 16.) * (.8 + .4 * noise(vec2(P.x * .08, s * 9.)));
    vec3 fc = mix(vec3(1., .25, .02), vec3(1., .85, .4), exp(-abs(dd) / 6.));
    if (dd > 0.) {           // burned: void with stars and rising embers
      c = c * .1 + vec3(.8, .85, 1.) * stars(P, s) * 1.4;
      vec2 eg = floor(vec2(P.x / 14., (P.y + s * 90.) / 14.));
      c += vec3(1., .45, .1) * step(.985, hash(eg)) * exp(-dd / 300.);
    } else {
      c += vec3(.55, .6, 1.) * detail * .5 * exp(dd / 400.);   // moonlit folds above the fire
    }
    c += fc * fire * 1.8;
  }

  // ---------- Shatter: wall3, wall1, seats and block3 crumble into falling bricks ----------
  if (shatterT >= 0. && (id == WALL3 || id == WALL1 || seats || id == BLOCK3 || id == LEDGE1 || id == LEDGE2)) {
    float tau = shatterT < 6. ? shatterT : shatterT < 10. ? 6. : max(0., (15.6 - shatterT) / 5.6 * 1.25);
    float tilt;
    vec3 sr = shatter(P, tau, tilt);
    if (sr.z > 0.) {
      float a = F(sr.xy).a;
      c = vec3(1., .96, .9) * (a * 1.3 + .08) * (.75 + tilt) + vec3(1.) * step(tau, .01) * 0.;
    } else {
      c = vec3(.85, .9, 1.) * stars(P, s) * 1.3;
    }
  }

  // ---------- Hero (clear glass: light makes the liquid and glass glow) ----------
  if (id == HERO) {
    float y = 1. - uv.y;                                   // 0 at the base
    float surf = heroLevel + .025 * sin(s * 7. + uv.x * 9.) * step(.01, heroLevel);
    float liquid = step(y, surf) * step(.005, heroLevel);
    vec3 lc = mix(vec3(.15, .55, 1.), pal(hue + y * .6), .4 + .6 * colorMix);
    if (sec[4] > .5) lc = vec3(1., .45, .1);              // top4 in the break
    if (sec[5] > .5) lc = mix(vec3(.3, .8, 1.), vec3(1.), y);
    float bub = step(.9, hash(floor(vec2(uv.x * 5., (y - s * .9) * 34.)))) * liquid;
    lc = mix(lc, vec3(1.), .45);
    c += lc * liquid * (1.2 + 1.2 * kick) + vec3(1.) * bub * 2.5 + vec3(.9, 1., 1.) * exp(-pow((y - surf) * 40., 2.)) * 3. * liquid;
    float cap = smoothstep(.17, .1, uv.y);                                                  // the white cap: a tiny screen
    c += mix(vec3(.85, .95, 1.), pal(hue + s * .1), .7) * cap * (block1Power * 1.2 + kick * 2.5 + lockFlash[id] * 3.);
    c += pal(y * 1.3 + s * .6) * lockFlash[id] * 2.5;                                      // prism when scanned
    if (sec[4] > 0.) c += vec3(1., .5, .12) * sec[4] * (.6 + .5 * noise(vec2(s * 7., y * 4.))) * smoothstep(.85, 0., y);
    if (sec[5] > 0.) c += vec3(1., .9, .6) * step(.97, hash(vec2(floor(s * 30.), floor(y * 20.)))) * sec[5] * 2.;  // fuse sparks
    c += vec3(1.) * heroFlash * 3.;
    c *= 2.4;
  }
  // blast ring from the hero across the room as it detonates
  if (burstR > 0.) {
    float db = length(P - heroBox.xy);
    c += vec3(1., .95, .85) * exp(-pow((db - burstR) / 34., 2.)) * (1. - burstR / 2750.) * 2.5;
  }

  // ---------- Strobe cuts ----------
  if (bars >= 80. && bars < 88.) c = c * .15 + vec3(1.) * strobe[id] * (.9 + .3 * app);

  c += vec3(1.) * flash * (id == SLAB ? .2 : 1.);
  c *= (id == BLOCK1 || id == SLAB) ? 1. : fadeAll;
  return c;
}`

export const shader = STAGE.wrap(SHOW_SHADER)
