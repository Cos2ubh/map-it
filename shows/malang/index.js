// "Malang" — the owner's second song. The bottle on the table is the light of the room: light pours
// out of it onto the curtain and becomes the sea; it is the lighthouse that sweeps the room, blinks in
// the silences, pulses like a jellyfish underwater, and bursts at the peak as a giant wave crashes.
// Every mapped object (18) has its own part; details come from the scan (show/features.js).
import * as T from 'three'
import {song, DURATION, ORDER, ID, MAX_ID, GAPS, PEAK, SURFACE, CHORUS_IN, SCENES, BSOLO, layout, presence, energyAt, bandsAt, beatAt,
  recentAccents} from './score.js'
import * as F from './features.js'
import {makeStage} from '../effects/stage.js'
import stageSong from './song.json'

// the shared stage layer: scan-and-identify, 5 s object solos, the door act (effects/stage.js)
const STAGE = makeStage({song: stageSong, drums: undefined, F,
  plan: {"colors":["#38bdf8","#14b8a6","#1e40af"],"blocks":[{"at":13.2,"identify":8,"beats":6,"solos":["door","tv","bottle","subwoofer","candles","flowers","ps","slats","shelves","marble"]}],"door":[140,150]}})
export {default as track} from './track.mp3'

export const title = 'Malang'
export const duration = DURATION
export const seed = 33

const featTex = new T.DataTexture(new Uint8Array(F.width * F.height * 4), F.width, F.height, T.RGBAFormat)
featTex.magFilter = featTex.minFilter = T.NearestFilter
featTex.needsUpdate = true
;(async () => {
  const bin = Uint8Array.from(atob(F.data), c => c.charCodeAt(0))
  const raw = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  featTex.image.data.set(new Uint8Array(raw))
  featTex.needsUpdate = true
})()

const NS = Math.max(1, F.slats)
const arr = (n, v = 0) => ({value: new Array(n).fill(v)})
const v4 = (a, b, c, d) => ({value: new T.Vector4(a, b, c, d)})
export const uniforms = {
  ...STAGE.uniforms,
  feat: {value: featTex},
  sec: arr(10), eq: arr(NS + 1), bounce: arr(3), shockR: arr(3), shockA: arr(3), hit: arr(MAX_ID), tide: arr(3),
  beatEnv: {value: 0}, beatCount: {value: 0}, energy: {value: 0}, low: {value: 0}, gapCut: {value: 0},
  gapBlink: {value: 0}, ribbon: {value: -1}, ribbonFade: {value: 0}, beamAngle: {value: 0}, beamOn: {value: 0},
  waveAmp: {value: 0}, storm: {value: 0}, lightning: {value: 0}, waterY: {value: 2000}, splash: {value: 0},
  sun: {value: 0}, night: {value: 1}, burst: {value: -1}, crashX: {value: -999}, flash: {value: 0},
  fadeAll: {value: 1}, hue: {value: 0}, bottleGlow: {value: 0}, jelly: {value: 0}, seaOn: {value: 0},
  whirl: {value: 0}, caustic: {value: 0}, bsoloT: {value: -1}, bsoloB: {value: 0}, bLight: {value: 0},
  tvQ: {value: [0, 1, 2, 3].map(() => new T.Vector2())},
  tvBox: v4(480, 315, 290, 188), psBox: v4(735, 646, 75, 102), subBox: v4(74, 708, 73, 102),
  bottleBox: v4(795, 891, 33, 118), curtainBox: v4(1410, 401, 508, 400),
}

const smooth = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }
const ramp = (t, a, b) => smooth((t - a) / (b - a))
const eqBuf = new Float32Array(24)
let boxesSet = false
function bbox(s) {
  const xs = s.outline.map(p => p[0]), ys = s.outline.map(p => p[1])
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  return [(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2]
}
const HIT_ORDER = ['flowers', 'sofaback1', 'shelf1', 'ps', 'sofaback2', 'subwoofer', 'vase', 'slats', 'shelf2',
  'sofaseat', 'marble', 'pillar', 'bottle', 'cabinet', 'mac', 'controller']
// The TV's real 4 corners (it is skewed in projector space; its bounding box sat 25-57 px off the bezel)
const tvOut = layout.surfaces.find(x => x.name === 'tv')?.outline ?? [[190, 126], [768, 126], [768, 502], [190, 502]]
const pickC = f => tvOut.reduce((a, p) => f(p) > f(a) ? p : a)
const TVQ = [pickC(p => -(p[0] + p[1])), pickC(p => p[0] - p[1]), pickC(p => p[0] + p[1]), pickC(p => p[1] - p[0])]
const firstBeat = t0 => song.beats.findIndex(x => x >= t0)
// Lighthouse rotation speed (rad/s) per scene, integrated so seeking lands on the same angle
const BEAM_SPEED = [[13.2, .55], [72.2, 1.1], [114.2, 0], [124, 1.4], [163, 0], [172.2, 1.1], [185.2, .25],
  [209.8, .8], [274.4, .35], [287.39, 0]]
function beamAngle(t) {
  let a = -1.2
  for (let i = 0; i < BEAM_SPEED.length - 1; i++) {
    const [s0, v] = BEAM_SPEED[i], s1 = BEAM_SPEED[i + 1][0]
    if (t <= s0) break
    a += (Math.min(t, s1) - s0) * v
  }
  return a
}

export function frame({seconds: t, uniforms: u, surfaces}) {
  STAGE.frame(t, u)
  if (!boxesSet && surfaces?.length) {
    const by = Object.fromEntries(surfaces.map(s => [s.name, bbox(s)]))
    if (!by.curtain && by.door) by.curtain = by.door   // the door stands in for the curtain
    if (by.tv) u.tvBox.value.set(...by.tv)
    if (by.ps) u.psBox.value.set(...by.ps)
    if (by.subwoofer) u.subBox.value.set(...by.subwoofer)
    if (by.bottle) u.bottleBox.value.set(...by.bottle)
    if (by.curtain) u.curtainBox.value.set(...by.curtain)
    boxesSet = true
  }
  TVQ.forEach((p, i) => u.tvQ.value[i].set(p[0], p[1]))
  ORDER.forEach((n, i) => { u.sec.value[i] = presence(n, t) })
  const e = energyAt(t), b = beatAt(t)
  u.energy.value = e
  u.beatEnv.value = b.index >= 0 ? Math.exp(-b.frac * 4) : 0
  u.beatCount.value = Math.max(0, b.index + b.frac)
  u.hue.value = t * .01
  bandsAt(t, eqBuf)
  for (let i = 0; i < NS; i++) u.eq.value[i + 1] = eqBuf[Math.min(23, Math.round(i * 23 / Math.max(1, NS - 1)))] * ramp(t, 13, 15)
  u.low.value = (eqBuf[0] + eqBuf[1] + eqBuf[2] + eqBuf[3]) / 4

  // Silences: dark room, the bottle blinks on the beat like a lighthouse signal
  let cut = 0
  for (const [a, z] of GAPS) cut = Math.max(cut, Math.min(ramp(t, a, a + .2), 1 - ramp(t, z - .1, z + .05)))
  u.gapCut.value = cut
  u.gapBlink.value = cut * (b.frac < .35 ? 1 : 0)

  // Intro: the ribbon of light pours out of the bottle and becomes the sea
  u.ribbon.value = t >= 3 && t < 14.5 ? Math.min(1, (t - 3) / 9.5) : -1
  u.ribbonFade.value = 1 - ramp(t, 13, 14.5)
  u.bottleGlow.value = ramp(t, .5, 3) * (1 - ramp(t, 284, 287))
  u.seaOn.value = ramp(t, 11.5, 14) * (1 - ramp(t, 186, 192)) + ramp(t, SURFACE, SURFACE + .6) * (1 - ramp(t, 285, 287.3))

  // Lighthouse beam
  u.beamAngle.value = beamAngle(t)
  u.beamOn.value = ramp(t, 13.2, 16) * (1 - .7 * presence('bridge', t)) * (1 - cut) * (1 - ramp(t, 283, 286))

  // Sea state
  u.waveAmp.value = .35 + .65 * presence('chorus', t) + .9 * presence('storm', t) + .6 * presence('lift', t) +
    .5 * presence('final', t) + .3 * e
  u.storm.value = presence('storm', t) + .5 * presence('stops', t)
  let lt = 0
  if (u.storm.value > .2) for (const [at, v] of recentAccents(t, .9, 2)) { const d = t - at; lt = Math.max(lt, Math.exp(-d * 7) * (.6 + .4 * Math.sin(d * 70))) }
  u.lightning.value = lt * u.storm.value
  u.whirl.value = presence('storm', t) * .9 + presence('lift', t) * .5
  u.caustic.value = presence('verse', t) * .6 + presence('chorus', t) * .5 + presence('final', t) * .4

  // Bridge: waterline rises over the whole room; breaks the surface at SURFACE with a splash
  const [b0] = SCENES.bridge
  // (the bottle's solo fills the start of the bridge; when it overflows, the sea floods the room in 3 s)
  u.waterY.value = t < b0 ? 2000 : t < SURFACE ? 1100 - 1160 * ramp(t, BSOLO[1], BSOLO[1] + 3.2) : 2000
  u.splash.value = t >= SURFACE ? Math.exp(-(t - SURFACE) * 2.5) : 0
  u.jelly.value = presence('bridge', t)
  u.sun.value = ramp(t, SURFACE, 240) * (1 - .6 * ramp(t, 274.4, 287))
  u.night.value = 1 - presence('final', t, 2) * .95

  // Sofa tide (per cushion), cushions bounce in the big sections
  const big = presence('chorus', t) + presence('final', t) + .6 * presence('lift', t)
  const swell = .5 + .5 * Math.sin(t * .9)
  u.tide.value[0] = (.18 + .1 * swell) * presence('verse', t) + (.35 + .35 * u.beatEnv.value) * presence('chorus', t) + .5 * presence('lift', t)
  u.tide.value[1] = (.3 + .4 * swell) * presence('chorus', t) + .3 * presence('lift', t)
  u.tide.value[2] = (.3 + .4 * (1 - swell)) * presence('chorus', t) + .3 * presence('lift', t)
  const th = u.beatEnv.value * big * (1 - cut)
  u.bounce.value[0] = b.index % 4 === 2 ? th : 0
  u.bounce.value[1] = b.index % 2 === 0 ? th : 0
  u.bounce.value[2] = b.index % 2 === 1 ? th : 0

  // Drum hits: ripples from the TV, a flash on the next object
  u.shockR.value.fill(0); u.shockA.value.fill(0); u.hit.value.fill(0)
  recentAccents(t, .85, 3).forEach(([at, v], k) => {
    const age = t - at
    if (age < 1.6) { u.shockR.value[k] = age * 850; u.shockA.value[k] = Math.min(1.2, v) * (1 - age / 1.6) * Math.max(big, .3) * (1 - cut) }
    const id = ID[HIT_ORDER[Math.round(at * 10) % HIT_ORDER.length]]
    u.hit.value[id] = Math.max(u.hit.value[id], Math.exp(-age * 5) * Math.min(1, v) * (1 - cut))
  })

  // Peak: the bottle bursts, a giant wave crashes right → left across the room
  u.burst.value = t >= PEAK && t < PEAK + 4 ? t - PEAK : -1
  u.crashX.value = t >= PEAK && t < PEAK + 3 ? 2000 - (t - PEAK) * 1000 : -999
  let fl = t >= PEAK ? Math.exp(-(t - PEAK) * 3) : 0
  fl = Math.max(fl, t >= CHORUS_IN ? Math.exp(-(t - CHORUS_IN) * 3) * .5 : 0, u.splash.value * .8)
  u.flash.value = fl
  u.fadeAll.value = 1 - ramp(t, 280, 286)

  // The 20 s bottle solo: a ship in a bottle, alone in the dark room
  u.bsoloT.value = -1; u.bLight.value = 0
  if (t >= BSOLO[0] && t < BSOLO[1] && ID.bottle) {
    u.bsoloT.value = t - BSOLO[0]
    u.bsoloB.value = Math.max(0, b.index - firstBeat(BSOLO[0]) + b.frac)
    for (const [at, v] of recentAccents(t, .5, 2)) u.bLight.value = Math.max(u.bLight.value, Math.exp(-(t - at) * 6) * Math.min(1.2, v))
  }
}

const SHOW_SHADER = /* glsl */`
uniform sampler2D feat;
uniform float sec[10], eq[${NS + 1}], bounce[3], shockR[3], shockA[3], hit[${MAX_ID}], tide[3];
uniform float beatEnv, beatCount, energy, low, gapCut, gapBlink, ribbon, ribbonFade, beamAngle, beamOn, waveAmp,
  storm, lightning, waterY, splash, sun, night, burst, crashX, flash, fadeAll, hue, bottleGlow, jelly, seaOn, whirl, caustic,
  bsoloT, bsoloB, bLight;
uniform vec2 tvQ[4];
uniform vec4 tvBox, psBox, subBox, bottleBox, curtainBox;

const int CURTAIN = ${ID.curtain}, MARBLE = ${ID.marble}, TV = ${ID.tv}, SLATS = ${ID.slats},
  SHELF1 = ${ID.shelf1}, SHELF2 = ${ID.shelf2}, CABINET = ${ID.cabinet}, PS = ${ID.ps},
  SEAT = ${ID.sofaseat}, BACK1 = ${ID.sofaback1}, BACK2 = ${ID.sofaback2}, BOTTLE = ${ID.bottle},
  LEFTWALL = ${ID.leftwall}, PILLAR = ${ID.pillar}, SUB = ${ID.subwoofer}, GLASS = ${ID.glass},
  FLOWERS = ${ID.flowers}, VASE = ${ID.vase}, MAC = ${ID.mac}, CTL = ${ID.controller};
const float NSL = ${NS}.;
const float TAU = 6.2831853;
const vec3 DEEP = vec3(.01, .07, .28), SEA = vec3(.0, .35, .65), TEAL = vec3(.0, .75, .8), FOAM = vec3(.85, .95, 1.),
  MOON = vec3(.7, .82, 1.), SUNC = vec3(1., .6, .15), CORAL = vec3(1., .35, .3), BIO = vec3(.1, 1., .85),
  STORMC = vec3(.35, .22, .75), GOLD = vec3(1., .75, .25), PINK = vec3(1., .3, .6);

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return .5 * noise(p) + .25 * noise(p * 2.03) + .125 * noise(p * 4.01) + .0625 * noise(p * 8.1); }
float sdBox(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
vec4 F(vec2 P) { return texture(feat, clamp(P, vec2(0.), vec2(1919., 1079.)) / vec2(1920., 1080.)); }
int surfAt(vec2 P) { ivec2 s = textureSize(surfaceMap, 0); return int(texelFetch(surfaceMap, clamp(ivec2(P), ivec2(0), s - 1), 0).r); }
float boundary(int id, float edge, vec2 P) {
  if (edge > 24.) return 0.;
  float n = 0.;
  for (int i = 0; i < 8; i++) { float a = float(i) * .7853982; if (surfAt(P + round(vec2(cos(a), sin(a)) * 14.)) != id) n += 1.; }
  return step(.5, n);
}
// water caustics: bright wobbly network
float causticAt(vec2 P, float s) {
  vec2 q = P * .012;
  float c = 0.;
  for (int i = 0; i < 2; i++) {
    float fi = float(i);
    float n = noise(q * (1. + fi * .7) + vec2(s * (.25 + fi * .1), -s * (.18 - fi * .05)) + fi * 7.);
    c += pow(1. - abs(n * 2. - 1.), 7.);
  }
  return c * .6;
}
// Sea surface height in perspective (X across, Y depth)
float seaH(vec2 q, float s, float amp) {
  float h = .5 * sin(q.x * 1.3 + q.y * 2.1 - s * 1.1) + .35 * sin(q.x * -2.3 + q.y * 3.7 - s * 1.7)
          + .2 * sin(q.x * 4.1 + q.y * 5.3 - s * 2.6) + .12 * sin(q.x * 7.7 - q.y * 9.1 - s * 3.3);
  return h * amp;
}

vec3 ocean(vec2 uv, vec2 P, float s, float fold) {
  float hz = .32;                                         // horizon in the curtain's own frame
  vec3 col;
  // ---- sky
  if (uv.y < hz) {
    float k = uv.y / hz;
    vec3 nightSky = mix(vec3(.0, .02, .1), vec3(.02, .08, .25), k);
    vec3 dawn = mix(vec3(.25, .3, .75), mix(PINK, SUNC, k), k);
    vec3 stormSky = mix(vec3(.05, .03, .12), STORMC * .4, k);
    col = mix(nightSky, dawn, 1. - night);
    col = mix(col, stormSky, storm);
    float st = step(.995, hash(floor(P / 4.))) * (.5 + .5 * sin(s * 3. + hash(floor(P / 4.)) * 30.)) * night * (1. - storm);
    col += vec3(st);
    vec2 mp = vec2(.78, .13);                              // moon
    float md = length((uv - mp) * vec2(1.6, 1.));
    col += MOON * (smoothstep(.055, .045, md) * 1.2 + exp(-md * 9.) * .35) * night * (1. - storm * .8);
    vec2 sp = vec2(.42, hz + .05 - sun * .25);             // sun rising from the horizon
    float sd = length((uv - sp) * vec2(1.6, 1.));
    col += mix(SUNC, vec3(1., .95, .7), .5) * (smoothstep(.075, .065, sd) * 1.5 + exp(-sd * 6.) * .6) * (1. - night) * step(uv.y, hz);
    col += vec3(.9, .9, 1.) * lightning * (1.2 + fold);
  } else {
    // ---- sea, in perspective
    float z = (uv.y - hz) / (1. - hz);
    float Y = 1. / (z + .06);
    vec2 q = vec2((uv.x - .5) * Y * 2.2, Y);
    float amp = .5 + waveAmp;
    float h = seaH(q, s, amp);
    float hx = seaH(q + vec2(.05, 0.), s, amp) - h, hy = seaH(q + vec2(0., .05), s, amp) - h;
    vec3 n = normalize(vec3(-hx * 6., 1., -hy * 6.));
    float fres = pow(1. - max(n.y, 0.), 3.);
    vec3 deep = mix(DEEP, vec3(.08, .03, .15), storm);
    deep = mix(deep, vec3(.28, .2, .35), 1. - night);
    col = mix(deep, mix(mix(SEA, TEAL, .4), mix(SUNC, PINK, .3), 1. - night), fres + .2 + .15 * h);
    // light path on the water (moon at night, sun at dawn)
    float lx = mix(.78, .42, 1. - night);
    float path = exp(-pow((uv.x - lx) * (3. + z * 6.), 2.)) * pow(max(n.x * .5 + n.z * .5 + .6, 0.), 6.);
    col += mix(MOON, vec3(1., .75, .3), 1. - night) * path * (1.5 - storm + (1. - night)) * (.7 + .5 * z);
    // foam on the crests; rolling breakers in the big sections
    float crest = smoothstep(.55 * amp, .85 * amp, h) * (.3 + z);
    float br = fract(z * 3. - s * .22 * (1. + waveAmp * .6));
    float breaker = smoothstep(.06, 0., abs(br - .85) - .02 * noise(vec2(uv.x * 30., s))) * smoothstep(.2, 1., waveAmp) * (.4 + z);
    col += FOAM * (crest * .9 + breaker * 1.3) * (.8 + .4 * noise(vec2(uv.x * 60., uv.y * 40. - s * 2.)));
    col += vec3(.9, .9, 1.) * lightning * .7;
    col *= .75 + .5 * smoothstep(0., .5, fold) * .5 + .25;     // the real folds of the fabric
  }
  // rain in the storm
  float colm = floor(P.x / 9.);
  col += vec3(.6, .7, 1.) * pow(fract(-P.y * .0014 + s * (.9 + hash(vec2(colm))) + hash(vec2(colm, 3.)) * 9.), 26.) * step(hash(vec2(colm, 7.)), .4) * storm * .8;
  return col;
}

float segment(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)); }
// Signed distance to the TV's real quadrilateral (negative inside)
float sdTV(vec2 p) {
  float d = 1e9;
  bool inside = true;
  for (int i = 0; i < 4; i++) {
    vec2 a = tvQ[i], b = tvQ[(i + 1) % 4];
    d = min(d, segment(p, a, b));
    if ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) < 0.) inside = false;
  }
  return inside ? -d : d;
}
float inTri(vec2 p, vec2 a, vec2 b, vec2 c) {
  float d1 = (p.x - b.x) * (a.y - b.y) - (a.x - b.x) * (p.y - b.y);
  float d2 = (p.x - c.x) * (b.y - c.y) - (b.x - c.x) * (p.y - c.y);
  float d3 = (p.x - a.x) * (c.y - a.y) - (c.x - a.x) * (p.y - a.y);
  return (d1 < 0. || d2 < 0. || d3 < 0.) && (d1 > 0. || d2 > 0. || d3 > 0.) ? 0. : 1.;
}
float win(float T, float a, float b) { return smoothstep(a - .3, a + .3, T) * (1. - smoothstep(b - .3, b + .3, T)); }
// The 20 s bottle solo: a ship in a bottle, the whole show in miniature. Stars come out, the moon rises
// over a little sea, a sailboat crosses it, a storm tosses it (lightning on the drum accents), then the
// sea surges up and overflows the bottle, and floods the room.
vec3 shipBottle(vec2 P, vec2 uv, float edge, float rim, float T, float B, float s) {
  float y = 1. - uv.y;                                         // 0 at the base, 1 at the cap
  float bw = bottleBox.w, cx = bottleBox.x;
  float dx = P.x - cx, hw = abs(dx) + edge + 1.;
  float xr = clamp(dx / hw, -1., 1.), sh = sqrt(max(0., 1. - xr * xr));
  float cap = smoothstep(.17, .1, uv.y);
  float stormK = win(T, 14.3, 18.6);
  float surge = smoothstep(18.2, 19.8, T);
  // water surface (in bottle-height units): rises, sloshes on the beat in the storm, surges to the top
  float tilt = stormK * .13 * sin(B * 3.1416) + .015 * sin(s * 1.1);
  float lvl = mix(.04, .4, smoothstep(2.2, 6., T)) + surge * .7;
  float surf = lvl + tilt * (dx / 30.) + (.012 + .03 * stormK) * sin(dx * .25 + s * (2. + 3. * stormK));
  vec3 c = vec3(0.);
  // sky: night, or storm
  vec3 sky = mix(vec3(.0, .02, .12), vec3(.03, .1, .32), y) * (.5 + .5 * sh);
  sky = mix(sky, mix(vec3(.04, .02, .1), STORMC * .5, y), stormK);
  float stars = step(.982, hash(floor(P / 3.))) * (.5 + .5 * sin(s * 4. + hash(floor(P / 3.)) * 40.)) * smoothstep(0., 2.2, T) * (1. - stormK);
  sky += vec3(stars) * 1.4;
  // the moon rises behind the ship
  vec2 mp = vec2(cx + 13., bottleBox.y + bw - mix(.42, .63, smoothstep(2., 7., T)) * 2. * bw);
  float md = length(P - mp);
  sky += MOON * (smoothstep(9., 7.5, md) * 1.6 + exp(-md / 14.) * .5) * smoothstep(1.8, 3.5, T) * (1. - stormK * .85);
  // the sea inside
  float wet = step(y, surf);
  vec3 sea = mix(DEEP, mix(SEA, TEAL, .4), smoothstep(0., .4, y)) * (.45 + .8 * sh);
  sea += FOAM * causticAt(P * 3., s) * .35 * (1. - stormK * .5);
  sea += MOON * exp(-pow((P.x - mp.x) / 5., 2.)) * step(.5, noise(vec2(P.y * .4, s * 2.))) * .8 * (1. - stormK);  // moon path
  sea = mix(sea, mix(vec3(.05, .25, .45), FOAM * .7, .3), stormK * .5);
  c = mix(sky, sea, wet);
  c += FOAM * exp(-pow((y - surf) * 70., 2.)) * (1.3 + 1.5 * stormK);                        // foam line
  // the sailboat riding the surface, tossed in the storm
  float sx = cx + mix(-20., 20., smoothstep(6.5, 13.5, T)) + stormK * sin(s * 2.7) * 7.;
  float sdx = sx - cx;
  float sSurf = lvl + tilt * (sdx / 30.) + (.012 + .03 * stormK) * sin(sdx * .25 + s * (2. + 3. * stormK));
  vec2 base = vec2(sx, bottleBox.y + bw - sSurf * 2. * bw);
  float ang = -tilt * 2.2 + stormK * .3 * sin(s * 3.3);
  vec2 q = P - base; q = vec2(cos(ang) * q.x - sin(ang) * q.y, sin(ang) * q.x + cos(ang) * q.y);
  q /= 1.35;                                                    // a third bigger than first drawn
  float boatOn = win(T, 5.8, 18.6);
  float hull = step(-1., q.y) * step(q.y, 5.) * step(abs(q.x), 13. - q.y * 1.1);
  float mast = step(abs(q.x), 1.) * step(-24., q.y) * step(q.y, 0.);
  float sail = max(inTri(q, vec2(1.5, -23.), vec2(1.5, -3.), vec2(13., -4.)), inTri(q, vec2(-1.5, -19.), vec2(-1.5, -3.), vec2(-10., -4.)));
  float lamp = exp(-dot(q - vec2(-10., -2.), q - vec2(-10., -2.)) / 4.);
  c = mix(c, vec3(.55, .28, .1) * (1. + beatEnv), hull * boatOn);
  c = mix(c, mix(MOON, FOAM, .5) * 1.5, sail * boatOn);
  c += vec3(.4, .3, .2) * mast * boatOn + GOLD * lamp * boatOn * 2.;
  // storm: rain and lightning on the drum accents
  c += vec3(.6, .7, 1.) * pow(fract((P.x * .5 + P.y) * .09 + s * 7.), 18.) * stormK * (1. - wet) * .9;
  c += vec3(.85, .9, 1.) * (bLight + stormK * step(.86, hash(vec2(floor(s * 12.), 3.))) * .4) * stormK * 2.5;
  // the surge overflows the bottle: bright sea all the way up, foam at the cap
  c += mix(TEAL, FOAM, smoothstep(.6, 1., y)) * surge * (1.2 + 1.2 * beatEnv) * (.6 + .6 * sh);
  // the cap is the lighthouse lamp; a faint moonlit outline holds the shape
  c += FOAM * cap * (.4 + .6 * (.5 + .5 * sin(s * 2.6))) * smoothstep(.5, 2., T) * (1. + beatEnv);
  c += MOON * rim * .5 * smoothstep(1., 3., T);
  return c * smoothstep(0., .6, T) * 1.3;
}

vec3 shade(int id, vec2 uv, float edge, float s) {
  vec2 P = vec2(gl_FragCoord.x, 1080. - gl_FragCoord.y);
  vec4 f = F(P);
  float detail = f.r, relief = f.g - .5, app = f.a;
  float isEdge = boundary(id, edge, P);
  float rim = smoothstep(5., 1.5, edge) * isEdge;
  vec2 tvC = tvBox.xy;
  float dTv = sdTV(P), rTv = length(P - tvC), aTv = atan(P.y - tvC.y, P.x - tvC.x);
  vec2 bTop = vec2(bottleBox.x, bottleBox.y - bottleBox.w);          // the bottle's neck
  bool sofa = id == SEAT || id == BACK1 || id == BACK2;
  vec3 c = vec3(0.);

  // ===== Curtain: the sea =====
  if (id == CURTAIN) c += ocean(uv, P, s, detail) * seaOn * 1.15;

  // ===== Water reflections shimmering on the walls near the sea =====
  if (caustic > 0. && (id == MARBLE || id == LEFTWALL || id == PILLAR || id == SHELF1 || id == SHELF2 || id == CABINET || id == VASE)) {
    vec3 cc = mix(vec3(.3, .75, 1.), SUNC, 1. - night);
    c += cc * causticAt(P, s) * caustic * .45;
  }

  // ===== Marble: bioluminescent veins from the TV; whirlpool in the storm =====
  if (id == MARBLE) {
    float vd = detail + .7 * (F(P + vec2(4, 0)).r + F(P - vec2(4, 0)).r + F(P + vec2(0, 4)).r + F(P - vec2(0, 4)).r) * .25;
    float flow = .45 + .55 * sin(max(dTv, 0.) * .03 - s * 2.2);
    vec3 vc = mix(BIO, GOLD, 1. - night);
    c += vc * vd * flow * (sec[1] + sec[2] + sec[4] + sec[6] + sec[8]) * (.8 + energy) * 1.3;
    if (whirl > 0.) {
      float arms = smoothstep(.5, 1., sin(aTv * 4. + log(rTv + 1.) * 9. - s * 3.5));
      c += mix(TEAL, STORMC, .5 + .5 * sin(aTv + s)) * arms * whirl * (.5 + .9 * energy) * smoothstep(0., 40., dTv);
    }
  }

  // ===== TV: bezel; a riveted porthole underwater =====
  if (id == TV) {
    c += mix(TEAL, GOLD, 1. - night) * rim * (.35 + .9 * beatEnv * (sec[2] + sec[8]) + 2. * hit[id]);
    float rivet = step(.8, fract(atan(P.y - tvC.y, P.x - tvC.x) / TAU * 32.));
    c += vec3(.6, .9, 1.) * rim * rivet * jelly * 2.;
  }

  // ===== PlayStation: a turning ship's wheel =====
  if (id == PS) {
    vec2 q = (uv - .5) * vec2(psBox.z / psBox.w, 1.) * 2.;
    float a = atan(q.y, q.x) + beatCount * .26, r = length(q);
    float spokes = smoothstep(.09, .03, abs(sin(a * 4.)) * r) * step(r, .9);
    float rings = smoothstep(.05, 0., abs(r - .62)) + smoothstep(.04, 0., abs(r - .78)) + smoothstep(.16, .1, r);
    float handles = smoothstep(.09, .05, length(vec2(mod(a + .3927, .7854) - .3927, (r - .88) * 1.6) * vec2(r, 1.)));
    c += mix(GOLD, MOON, night * .4) * (spokes + rings + handles) * (.55 + .7 * beatEnv) * smoothstep(13., 15., s);
  }

  // ===== Slats: sea-spray equaliser =====
  if (id == SLATS) {
    float idx = floor(f.b * 255. + .5);
    if (idx >= 1.) {
      float lv = eq[int(idx)], y = 1. - uv.y;
      float lit = step(y, lv), cap = exp(-pow((y - lv) * 28., 2.));
      vec3 g = mix(mix(SEA, TEAL, y), mix(SUNC, GOLD, y), 1. - night);
      c += g * lit * (.6 + .7 * y) + FOAM * cap * 1.8;
    }
  }

  // ===== Subwoofer: its cone pumps rings with the bass =====
  if (id == SUB) {
    float r = length((P - subBox.xy) / vec2(subBox.z, subBox.z));
    float rings = smoothstep(.12, 0., abs(fract(r * 2.2 - s * 1.6) - .5) - .38) * smoothstep(1.4, .2, r);
    float cone = smoothstep(.55 + .25 * low, .2, r);
    c += mix(TEAL, SUNC, 1. - night) * (rings * (.4 + 1.4 * low) + cone * low * .9) + FOAM * rim * low;
  }

  // ===== Tulips: bloom on the accents; sea anemones underwater =====
  if (id == FLOWERS) {
    float glow = .25 + .75 * hit[id] + .4 * beatEnv * (sec[2] + sec[8]);
    vec3 fc = mix(CORAL, PINK, .5 + .5 * sin(s * .7));
    c += fc * glow * (.5 + detail) + BIO * jelly * (.4 + .4 * sin(s * 3. + P.y * .05));
  }

  // ===== Vase on the shelf: a little moon / sun =====
  if (id == VASE) c += mix(MOON, SUNC, 1. - night) * (.35 + .4 * energy + hit[id]) * (1. - storm * .5);

  // ===== Pillar: a column of rising bubbles =====
  if (id == PILLAR) {
    vec2 g = vec2(P.x / 16., (P.y + s * 120.) / 16.);
    float bub = step(.965, hash(floor(g))) * smoothstep(.5, .2, length(fract(g) - .5));
    c += mix(TEAL, FOAM, .5) * bub * (sec[1] + sec[2] + sec[7] * 2.) * .9;
  }

  // ===== Bookshelf: books catch the moonlight =====
  if (id == SHELF1 || id == SHELF2) c += mix(MOON, SUNC, 1. - night) * (.12 + detail * .7) * (.5 + .5 * energy) * seaOn + GOLD * (.3 + detail) * hit[id] * 1.5;

  // ===== Cabinet wood + glass front (an aquarium) =====
  if (id == CABINET) c += mix(TEAL, SUNC, 1. - night) * (detail * 1.1 + .1) * (low * 1.1 + hit[id]);
  if (id == GLASS) c += mix(TEAL, SUNC, 1. - night) * (.25 + causticAt(P, s) * .8) * (.4 + .6 * energy) * seaOn;

  // ===== Left wood panel: kelp swaying underwater, reflections otherwise =====
  if (id == LEFTWALL) {
    float kelp = smoothstep(.12, 0., abs(fract((P.x + sin(P.y * .015 + s * 1.3) * 18.) / 30.) - .5) - .3);
    c += vec3(.1, .6, .3) * kelp * jelly * 1.2;
  }

  // ===== Sofa: the beach — tide, waves over the cushions, bounce; dunes at sunrise =====
  if (sofa) {
    int k = id == SEAT ? 0 : (id == BACK1 ? 1 : 2);
    float y = 1. - uv.y;
    float lvl = tide[k] + .025 * sin(uv.x * 16. + s * 2. + float(k)) + .015 * sin(uv.x * 41. - s * 3.2);
    float wet = smoothstep(lvl + .01, lvl, y);
    float foamL = exp(-pow((y - lvl) * 70., 2.)) * step(.01, tide[k]);
    c += (mix(SEA, TEAL, .5) * .55 + vec3(.5, .9, 1.) * causticAt(P, s) * .8) * wet + FOAM * foamL * 1.6;
    c += MOON * (detail * .5 + rim * .6) * night * seaOn * .6;
    // sunrise dunes: warm light raking across sand ripples
    float dunes = .5 + .5 * sin((uv.x * 1.3 + uv.y * .6) * 60. + relief * 8.);
    c += mix(SUNC, GOLD, dunes) * (.12 + .22 * dunes) * (1. - night) * (1. - wet) * (1. - uv.y * .5);
    float b = bounce[k];
    if (b > 0.) {
      vec2 d = (uv - .5) * 2.;
      vec3 nn = normalize(vec3(d * (.6 + b * 1.4), 1.));
      float sh = max(dot(nn, normalize(vec3(-.4, -.8, .6))), 0.);
      float lift = F(P + vec2(0., 24. * b)).a;
      c += mix(TEAL, SUNC, 1. - night) * (sh * sh * 1.4 * b + rim * 1.8 * b) + vec3(1.) * max(lift - app, 0.) * 1.8 * b;
    }
    c += mix(TEAL, GOLD, 1. - night) * hit[id] * (.6 + detail);
  }

  // ===== The bottle: the light of the room =====
  if (id == BOTTLE) {
    float y = 1. - uv.y;
    float pulse = .7 + .3 * sin(s * 2.);
    vec3 bc = mix(mix(TEAL, MOON, .4), SUNC, 1. - night);
    c += bc * bottleGlow * (.7 + .8 * beatEnv) * pulse * 1.5;
    c += FOAM * smoothstep(.17, .1, uv.y) * bottleGlow * (1. + 2. * beatEnv);           // the cap: lamp of the lighthouse
    c += PINK * jelly * (.5 + .5 * sin(s * 4.)) * smoothstep(.0, .6, y) * 2.;              // jellyfish underwater
    c += vec3(1.) * gapBlink * 3.;
    c *= 2.;
  }

  // ===== Mac (closed lid): moonlit ripples; gold at sunrise =====
  if (id == MAC) {
    float rip = .5 + .5 * sin(uv.x * 40. + sin(uv.y * 9. + s) * 3. - s * 2.5);
    c += mix(mix(SEA, MOON, .35), GOLD, 1. - night) * (.25 + .9 * pow(rip, 6.)) * (.6 + .6 * beatEnv + hit[id]) + FOAM * rim * beatEnv * .8;
  }
  // ===== PS5 controller: a boat's navigation lights (port red, starboard green) =====
  if (id == CTL) {
    vec3 nav = uv.x < .5 ? vec3(1., .1, .1) : vec3(.1, 1., .3);
    c += nav * (.35 + 1.6 * beatEnv + hit[id]) * (.6 + detail) + FOAM * rim * beatEnv;
  }

  // ===== Light pours out of the bottle (intro): a ribbon to the curtain =====
  if (ribbon >= 0.) {
    // An arch from the bottle's neck up and over onto the curtain, from the scanned outlines (on the
    // s08 scan this is the original hand-placed curve: (730,560), (1010,260), (1420,430)).
    vec2 p0 = bTop, p3 = curtainBox.xy + curtainBox.zw * vec2(.019, .073);
    vec2 dv = p3 - p0;
    float dl = length(dv);
    vec2 p1 = p0 + vec2(-.0237 * dv.x, -.312 * dl), p2 = p0 + .3917 * dv + vec2(0., -.514 * dl);
    float g = 0.;
    for (int i = 0; i < 28; i++) {
      float u = float(i) / 27. * ribbon;
      float iu = 1. - u;
      vec2 pt = iu * iu * iu * p0 + 3. * iu * iu * u * p1 + 3. * iu * u * u * p2 + u * u * u * p3;
      pt += vec2(sin(u * 18. + s * 3.), cos(u * 15. + s * 2.)) * 12.;
      float d = length(P - pt);
      g += exp(-d * d / (2. * 16. * 16.)) * (.4 + .6 * u / max(ribbon, .01));
    }
    vec2 head = vec2(0.);
    c += mix(TEAL, FOAM, .4) * min(g, 2.5) * ribbonFade * 2.;
  }

  // ===== Lighthouse beam from the bottle's neck =====
  if (beamOn > 0. && id != BOTTLE) {
    vec2 d = P - bTop;
    float a = atan(d.y, d.x);
    float da = abs(mod(a - beamAngle + 3.14159, TAU) - 3.14159);
    float db = abs(mod(a - beamAngle, TAU) - 3.14159);                  // the second, opposite beam
    float beam = exp(-pow(da / .07, 2.)) + .6 * exp(-pow(db / .07, 2.)) + .25 * exp(-pow(da / .22, 2.));
    float fall = 1. / (1. + length(d) / 700.);
    c += mix(vec3(1., .95, .8), SUNC, 1. - night) * beam * fall * beamOn * (1.2 + detail * .6);
  }

  // ===== Underwater: the waterline rises over the whole room =====
  if (waterY < 1999.) {
    float wl = waterY + 14. * sin(P.x * .012 + s * 2.) + 8. * sin(P.x * .031 - s * 3.);
    if (P.y > wl) {
      vec3 uw = mix(DEEP, SEA, .35) * .55 + vec3(.4, .85, 1.) * causticAt(P, s) * .9;
      vec2 g = vec2(P.x / 14., (P.y + s * 90.) / 14.);
      uw += FOAM * step(.985, hash(floor(g))) * smoothstep(.5, .2, length(fract(g) - .5));
      c = c * .35 + uw;
    }
    c += FOAM * exp(-pow((P.y - wl) / 5., 2.)) * 1.5;
  }

  // ===== Drum-hit ripples from the TV =====
  vec2 disp = vec2(0.);
  float ringL = 0.;
  vec2 dir = normalize(P - tvC + .001);
  for (int i = 0; i < 3; i++) {
    if (shockA[i] <= 0.) continue;
    float r = exp(-pow((max(dTv, 0.) - shockR[i]) / 70., 2.));
    disp += dir * r * shockA[i] * 34.;
    ringL += exp(-pow((max(dTv, 0.) - shockR[i]) / 22., 2.)) * shockA[i];
  }
  if (length(disp) > .5 && id != TV && id != BOTTLE && id != CURTAIN) c += vec3(.8, .95, 1.) * clamp(1.5 * (F(P - disp).a - app) + .12 * length(disp) / 30., 0., 1.3);
  c += mix(TEAL, SUNC, 1. - night) * ringL * (.8 + detail);

  // ===== Peak: the bottle bursts; a giant wave crashes across the room =====
  if (burst >= 0.) {
    vec2 d = P - bottleBox.xy;
    float a = atan(d.y, d.x), r = length(d);
    float rays = pow(.5 + .5 * cos(a * 26. + burst * 2.), 18.) * exp(-burst * .9) * (1. / (1. + r / 900.));
    float ring = exp(-pow((r - burst * 1300.) / 40., 2.)) * exp(-burst * .7);
    c += mix(vec3(1.), SUNC, .4) * (rays * 2.2 + ring * 2.5);
  }
  if (crashX > -998.) {
    float front = crashX + (noise(vec2(P.y * .02, s * 3.)) - .5) * 120. + sin(P.y * .01) * 40.;
    float band = exp(-pow((P.x - front) / 45., 2.));
    float behind = smoothstep(front, front + 300., P.x) * exp(-(P.x - front) / 700.);
    c += FOAM * band * 2.5 + mix(SEA, TEAL, .5) * behind * (.6 + causticAt(P, s));
  }

  // ===== Silences, flashes, fade =====
  if (id != BOTTLE) c *= 1. - gapCut;
  c += vec3(1., .95, .85) * flash * (id == TV ? .2 : .9);
  c *= id == BOTTLE ? 1. : fadeAll;

  // ===== The bottle's 20 s solo: everything else goes dark =====
  if (bsoloT >= 0.) {
    float k = smoothstep(0., .8, bsoloT) * (1. - smoothstep(19.4, 20., bsoloT));
    c = id == BOTTLE ? shipBottle(P, uv, edge, rim, bsoloT, bsoloB, s) / 1.2 : c * (1. - k);
  }
  return c * 1.2;
}`

export const shader = STAGE.wrap(SHOW_SHADER)
