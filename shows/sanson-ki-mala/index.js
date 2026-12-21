// "Sanson Ki Mala" — a rosary of breaths. Built on the owner's track (show/track.mp3) and its
// analysis (show/song.json). A mala of glowing beads counts the beat along every object's outline;
// the hero is a diya; wall3 veins run with liquid gold; petals fall down the wall1; dervish
// spirals whirl out of the slab; at the final chorus the room turns to a jali lattice and bursts.
import * as T from 'three'
import {song, DURATION, ORDER, ID, MAX_ID, GAPS, BURST, CHORUS_IN, BSOLO, presence, energyAt, fluxAt, bandsAt, beatAt,
  recentAccents} from './score.js'
import * as F from './features.js'
import {makeStage} from '../effects/stage.js'
import stageSong from './song.json'

// the shared stage layer: scan-and-identify, 5 s object solos, the door act (effects/stage.js)
const STAGE = makeStage({song: stageSong, drums: undefined, F,
  plan: {top4: {style: 'diya', lightAt: 2}, quiet: [BSOLO, ...GAPS], "colors":["#fbbf24","#f97316","#be123c"],"blocks":[{"at":7,"identify":8,"beats":8,"solos":["door","hero","top4","slab","top1","block1","block2","wall5","ledges"]}],"door":[95,105]}})
export {default as track} from './track.mp3'

export const title = 'Sanson Ki Mala'
export const duration = DURATION
export const seed = 108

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
  sec: arr(7), eq: arr(NS + 1), bounce: arr(3), shockR: arr(3), shockA: arr(3), hit: arr(MAX_ID),
  beatEnv: {value: 0}, beatCount: {value: 0}, energy: {value: 0}, gapCut: {value: 0}, gapFlash: {value: 0},
  mala: {value: 0}, veinReach: {value: 0}, petals: {value: 0}, fire: {value: 0}, whirl: {value: 0},
  mandala: {value: 0}, shatterT: {value: -1}, diya: {value: 0}, flash: {value: 0}, fadeAll: {value: 1},
  hue: {value: 0}, low: {value: 0}, bsoloT: {value: -1}, bsoloB: {value: 0},
  slabBox: {value: new T.Vector4(480, 320, 290, 180)},
  block1Box: {value: new T.Vector4(725, 680, 70, 70)},
  heroBox: {value: new T.Vector4(795, 892, 34, 118)},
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
// Accent hits cycle through the objects
const HIT_ORDER = ['slab', 'seat2', 'ledge1', 'block1', 'seat3', 'block3', 'wall1', 'wall5', 'ledge2', 'seat1', 'wall3', 'hero', 'slab2', 'block4']
const firstBeat = t0 => song.beats.findIndex(x => x >= t0)

export function frame({seconds: t, uniforms: u, surfaces}) {
  STAGE.frame(t, u)
  if (!boxesSet && surfaces?.length) {
    const by = Object.fromEntries(surfaces.map(s => [s.id, bbox(s)]))
    if (by[ID.slab]) u.slabBox.value.set(...by[ID.slab])
    if (by[ID.block1]) u.block1Box.value.set(...by[ID.block1])
    if (by[ID.hero]) u.heroBox.value.set(...by[ID.hero])
    boxesSet = true
  }
  ORDER.forEach((n, i) => { u.sec.value[i] = presence(n, t) })
  const e = energyAt(t), b = beatAt(t)
  u.energy.value = e
  u.beatEnv.value = b.index >= 0 ? Math.exp(-b.frac * 4.5) : 0
  u.beatCount.value = Math.max(0, b.index + smooth(Math.min(1, b.frac * 2.2)))   // beads step on each beat
  u.hue.value = t * .012

  // Equaliser from the song itself
  bandsAt(t, eqBuf)
  for (let i = 0; i < NS; i++) u.eq.value[i + 1] = eqBuf[Math.min(23, Math.round(i * 23 / Math.max(1, NS - 1)))] * ramp(t, 26, 28)
  u.low.value = (eqBuf[0] + eqBuf[1] + eqBuf[2] + eqBuf[3]) / 4

  // Silences: everything but the diya goes dark; flood back when the song returns
  let cut = 0, gf = 0
  for (const [a, z] of GAPS) {
    cut = Math.max(cut, Math.min(ramp(t, a, a + .25), 1 - ramp(t, z - .1, z + .05)))
    if (t >= z && t - z < 1.2 && z < 182) gf = Math.max(gf, Math.exp(-(t - z) * 4))
  }
  u.gapCut.value = cut
  u.gapFlash.value = gf

  // Scene amounts
  u.mala.value = ramp(t, 7, 9) * (1 - .45 * presence('chorus', t) - .35 * presence('finale', t)) * (1 - ramp(t, 184, 187))
  u.veinReach.value = 1500 * ramp(t, 26.5, 50) * (1 - ramp(t, 176, 184))
  u.petals.value = presence('verse', t) + .5 * presence('chorus', t) + presence('finale', t) * .8 + .5 * presence('outro', t)
  u.fire.value = presence('breakdn', t) * (1 - cut)
  u.whirl.value = presence('chorus', t) + .6 * presence('finale', t)
  u.mandala.value = presence('finale', t) + .4 * presence('chorus', t)
  u.diya.value = ramp(t, 1, 4) * (1 - ramp(t, 186.6, 187.4))
  u.shatterT.value = t >= BURST && t < BURST + 9 ? t - BURST : -1

  // Cushions bounce on the beat in the big sections
  const big = presence('chorus', t) + presence('finale', t)
  const th = u.beatEnv.value * big * (1 - cut)
  u.bounce.value[0] = b.index % 4 === 2 ? th : 0
  u.bounce.value[1] = b.index % 2 === 0 ? th : 0
  u.bounce.value[2] = b.index % 2 === 1 ? th : 0

  // Strong drum hits: ripples from the slab + a flash on the next object in turn
  u.shockR.value.fill(0); u.shockA.value.fill(0); u.hit.value.fill(0)
  const acc = recentAccents(t, .8, 3)
  acc.forEach(([at, v], k) => {
    const age = t - at
    if (age < 1.6) { u.shockR.value[k] = age * 900; u.shockA.value[k] = Math.min(1.3, v) * (1 - age / 1.6) * Math.max(big, .35) }
    const id = ID[HIT_ORDER[Math.round(at * 10) % HIT_ORDER.length]]
    u.hit.value[id] = Math.max(u.hit.value[id], Math.exp(-age * 5) * Math.min(1, v))
  })

  let fl = t >= BURST ? Math.exp(-(t - BURST) * 3) : 0
  fl = Math.max(fl, t >= CHORUS_IN ? Math.exp(-(t - CHORUS_IN) * 3) * .7 : 0)
  u.flash.value = fl
  u.fadeAll.value = 1 - ramp(t, 181, 186)

  // The 20 s hero solo: the diya alone in the dark
  u.bsoloT.value = -1
  if (t >= BSOLO[0] && t < BSOLO[1] && ID.hero) {
    u.bsoloT.value = t - BSOLO[0]
    u.bsoloB.value = Math.max(0, b.index - firstBeat(BSOLO[0]) + b.frac)
  }
}

// The big canvas: the door when the room has one (the owner wants the waves and fire on it), else the wall1
/* global __LAYOUT__ */
const CANVAS_BOX = (() => {
  const s = __LAYOUT__.surfaces.find(x => x.id === (ID.door || ID.wall1))
  if (!s) return [1410, 401, 508, 400]
  const xs = s.outline.map(p => p[0]), ys = s.outline.map(p => p[1])
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2, (Math.max(...xs) - Math.min(...xs)) / 2, (Math.max(...ys) - Math.min(...ys)) / 2]
})()

const SHOW_SHADER = /* glsl */`
uniform sampler2D feat;
uniform float sec[7], eq[${NS + 1}], bounce[3], shockR[3], shockA[3], hit[${MAX_ID}];
uniform float beatEnv, beatCount, energy, gapCut, gapFlash, mala, veinReach, petals, fire, whirl, mandala,
  shatterT, diya, flash, fadeAll, hue, low, bsoloT, bsoloB;
uniform vec4 slabBox, block1Box, heroBox;

const vec4 CANVAS = vec4(${CANVAS_BOX.map(v => v.toFixed(1)).join(', ')});   // centre, half size
const int WALL1 = ${ID.door || ID.wall1}, WALL3 = ${ID.wall3}, SLAB = ${ID.slab}, WALL5 = ${ID.wall5},
  LEDGE1 = ${ID.ledge1}, LEDGE2 = ${ID.ledge2}, BLOCK3 = ${ID.block3}, BLOCK1 = ${ID.block1},
  SEAT = ${ID.seat1}, BACK1 = ${ID.seat2}, BACK2 = ${ID.seat3}, HERO = ${ID.hero},
  SLAB2 = ${ID.slab2}, CTL = ${ID.block4};
const float NSL = ${NS}.;
const float TAU = 6.2831853;
const vec3 GOLD = vec3(1., .72, .18), SAFFRON = vec3(1., .45, .05), RUBY = vec3(1., .06, .22),
  ROSE = vec3(1., .25, .55), EMERALD = vec3(.05, 1., .45), SAPPHIRE = vec3(.15, .35, 1.), TURQ = vec3(.05, .9, .85);

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return .5 * noise(p) + .25 * noise(p * 2.03) + .125 * noise(p * 4.01) + .0625 * noise(p * 8.1); }
vec3 jewel(float t) {              // ruby → gold → emerald → turquoise → sapphire → rose → ruby
  t = fract(t) * 6.;
  vec3 c0 = RUBY, c1 = GOLD;
  if (t < 1.) { c0 = RUBY; c1 = GOLD; }
  else if (t < 2.) { c0 = GOLD; c1 = EMERALD; }
  else if (t < 3.) { c0 = EMERALD; c1 = TURQ; }
  else if (t < 4.) { c0 = TURQ; c1 = SAPPHIRE; }
  else if (t < 5.) { c0 = SAPPHIRE; c1 = ROSE; }
  else { c0 = ROSE; c1 = RUBY; }
  return mix(c0, c1, smoothstep(0., 1., fract(t)));
}
float sdBox(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
vec4 F(vec2 P) { return texture(feat, clamp(P, vec2(0.), vec2(1919., 1079.)) / vec2(1920., 1080.)); }
int surfAt(vec2 P) {
  ivec2 size = textureSize(surfaceMap, 0);
  return int(texelFetch(surfaceMap, clamp(ivec2(P), ivec2(0), size - 1), 0).r);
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
// Jali lattice that crumbles into falling petals
vec4 shatter(vec2 P, float tau) {
  const vec2 S = vec2(64., 64.);
  int row0 = int(floor(P.y / S.y));
  for (int dj = 0; dj < 10; dj++) {
    int j = row0 - dj;
    float off = mod(float(j), 2.) * S.x * .5;
    for (int di = -1; di <= 1; di++) {
      float fi = floor((P.x - off) / S.x) + float(di);
      vec2 cell = vec2(fi, float(j));
      float delay = hash(cell) * .6 + (1. - float(j) * S.y / 1080.) * .3;
      float tt = max(tau - delay, 0.);
      vec2 o = vec2(sin(tt * 2.2 + hash(cell) * 6.) * 70. * tt, 160. * tt * tt + 60. * tt);   // petals drift and tumble
      vec2 local = (P - o) - vec2(fi * S.x + off, float(j) * S.y);
      vec2 q = local / S - .5;
      float ang = tt * (hash(cell + 5.) - .5) * 6.;
      q = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * q;
      float d = abs(q.x) + abs(q.y);                  // diamond: jali cell / petal
      if (d < .47) return vec4(P - o, d, hash(cell + 2.));
    }
  }
  return vec4(0., 0., 9., 0.);
}

float win(float T, float a, float b) { return smoothstep(a - .3, a + .3, T) * (1. - smoothstep(b - .3, b + .3, T)); }
// The 20 s hero solo: the diya alone. A flame catches in the silence; gold light breathes inside;
// a mala of pearls winds round it, one bead per beat; a dervish swirl spins it; it becomes a jewelled
// jali lantern; in the last silence only the flame holds, then it flares into the final chorus.
// In the song's silences everything but the flame dims.
vec3 diyaShow(vec2 P, vec2 uv, float edge, float rim, float T, float B, float s) {
  float y = 1. - uv.y;
  float dx = P.x - heroBox.x, hw = abs(dx) + edge + 1.;
  float xr = clamp(dx / hw, -1., 1.), th = asin(xr), sh = sqrt(max(0., 1. - xr * xr));
  float cap = smoothstep(.17, .1, uv.y);
  float quiet = 1. - .85 * gapCut;
  float flick = .75 + .25 * noise(vec2(s * 8., 1.)) + .1 * sin(s * 23.);
  vec3 c = vec3(0.);
  // the flame at the cap, all through, flaring at the end
  float flare = smoothstep(19.2, 19.9, T);
  c += mix(SAFFRON, vec3(1., .92, .6), .5) * cap * flick * smoothstep(0., 1.2, T) * (1.4 + 1.2 * beatEnv * quiet + 2. * flare);
  c += SAFFRON * exp(-pow((y - .86) * 9., 2.)) * flick * .5 * smoothstep(0., 1.5, T);              // glow under the wick
  // breath: gold light rises and falls inside, two slow breaths
  float br = .5 - .5 * cos((T - 1.7) / 3.2 * TAU);
  float lvl = br * .75;
  c += mix(SAFFRON, GOLD, y) * step(y, lvl) * (.5 + .7 * sh) * 1.5 * win(T, 1.7, 5.) * quiet
     + vec3(1., .85, .5) * exp(-pow((y - lvl) * 40., 2.)) * 1.5 * win(T, 1.7, 5.) * quiet;
  // embers drifting up in the silence
  c += SAFFRON * step(.975, hash(floor(vec2(P.x / 3., (P.y + s * 40.) / 3.)))) * 1.4 * win(T, 4.8, 6.5);
  // the mala: pearls on a gold thread wind round the hero, one more bead lights per beat
  float wm = win(T, 6.3, 11.2);
  if (wm > 0.) {
    float a = mod(th - y * TAU * 4. + 3.1416, TAU) - 3.1416;          // helix phase
    float thread = exp(-a * a * 30.) * .5;
    float pos = (y * 4. + th / TAU) * 9.;                                // bead index along the helix
    float bead = exp(-(a * a * 18. + pow((fract(pos) - .5) * 3., 2.) * 2.));
    float lit = step(floor(pos), floor(B - 9.) * 4. + 3.);               // beads light in fours per beat, bottom up
    vec3 pearl = mix(vec3(1., .95, .85), jewel(floor(pos) * .13), .35);
    c += (GOLD * thread + pearl * bead * lit * (1.6 + 1.4 * beatEnv)) * wm * quiet;
  }
  // dervish: a rose / saffron skirt spinning round, faster and faster
  float wd = win(T, 11., 15.);
  if (wd > 0.) {
    float spin = s * (2. + (T - 11.) * 1.6);
    float st = fract(th / 3.1416 * 2. + y * 2.5 * (1. - y) - spin);
    vec3 sc = mix(ROSE, SAFFRON, smoothstep(.3, .7, st)) * smoothstep(.0, .1, st) * smoothstep(1., .85, st);
    c += sc * (.4 + .9 * sh) * (1.3 + 1.2 * beatEnv) * wd * quiet;
  }
  // jali lantern: a lattice of eight-point stars glowing in jewel colours, changing per beat
  float wj = win(T, 15., 17.6);
  if (wj > 0.) {
    vec2 g = vec2(th * 2.5, y * 9.);
    vec2 fg = fract(g) - .5;
    float star = min(max(abs(fg.x), abs(fg.y)), (abs(fg.x) + abs(fg.y)) * .7071);
    float lat = smoothstep(.06, .0, abs(star - .32));
    c += jewel(floor(B) * .17 + floor(g.x) * .11 + floor(g.y) * .07) * (lat * 2. + .25) * (.6 + .6 * sh) * (1.2 + beatEnv) * wj * quiet;
  }
  // the flare: the whole diya floods white-gold into the final chorus
  c += mix(GOLD, vec3(1.), y) * flare * 3. * (.6 + .5 * sh);
  c += GOLD * rim * .5 * smoothstep(1., 2.5, T);
  return c;
}

vec3 shade(int id, vec2 uv, float edge, float s) {
  vec2 P = vec2(gl_FragCoord.x, 1080. - gl_FragCoord.y);
  vec4 f = F(P);
  float detail = f.r, relief = f.g - .5, app = f.a;
  float isEdge = boundary(id, edge, P);
  float rim = smoothstep(5., 1.5, edge) * isEdge;
  vec2 slabC = slabBox.xy, rel = (P - slabC) / slabBox.zw;
  float dSlab = sdBox(P - slabC, slabBox.zw), rSlab = length(P - slabC), aSlab = atan(P.y - slabC.y, P.x - slabC.x);
  bool seats = id == SEAT || id == BACK1 || id == BACK2;
  vec3 c = vec3(0.);

  // ---------- The mala: golden beads counting the beat along every outline ----------
  if (mala > 0. && id != WALL5 && id != HERO) {
    float th = atan(uv.y - .5, uv.x - .5) / TAU + .5;
    float N = id == WALL1 || id == WALL3 ? 40. : seats ? 22. : 14.;
    float pos = fract(th * N - beatCount);
    float bead = exp(-pow((pos - .5) * 3.2, 2.)) * smoothstep(12., 3., edge) * isEdge;
    float thread = rim * .25;
    float lead = exp(-pow((fract(th - beatCount / N) - .5) * N * .9, 2.)) * smoothstep(12., 3., edge) * isEdge;  // the bead being counted
    c += GOLD * (bead * (1.1 + .9 * beatEnv) + thread) * mala + vec3(1., .95, .8) * lead * beatEnv * 2. * mala;
  }

  // ---------- Wall3: liquid gold through the real veins; spirals; mandala portal ----------
  if (id == WALL3) {
    float reach = smoothstep(veinReach, veinReach - 250., max(dSlab, 0.));
    float vd = detail + .7 * (F(P + vec2(4, 0)).r + F(P - vec2(4, 0)).r + F(P + vec2(0, 4)).r + F(P - vec2(0, 4)).r) * .25;
    float flow = .45 + .55 * sin(max(dSlab, 0.) * .035 - beatCount * 3.1416);
    c += mix(GOLD, SAFFRON, .3) * vd * reach * flow * (1.2 + energy) * 1.4;
    c += GOLD * exp(-max(dSlab, 0.) / 40.) * .35 * reach;
    if (whirl > 0.) {
      float arms = smoothstep(.55, 1., sin(aSlab * 6. + log(rSlab + 1.) * 7. - s * 2.4));
      c += jewel(aSlab / TAU + s * .05 + rSlab * .0006) * arms * whirl * (.55 + .8 * energy);
    }
    if (mandala > 0.) {
      float m = max(abs(rel.x), abs(rel.y)), u = log(max(m, 1.));
      float rings = smoothstep(.14, 0., abs(fract(u * 4. - s * .35) - .5) - .36);
      float lobes = smoothstep(.75, 1., cos(aSlab * 12. + s * .6) * .5 + .5 + .25 * sin(u * 20. - s * 2.));
      c += jewel(u * .7 + s * .04) * (rings * .9 + lobes * .8) * mandala * (.6 + .9 * beatEnv) * smoothstep(0., .05, u);
    }
  }

  // ---------- slab bezel: a ring of light, flashes on the beat ----------
  if (id == SLAB) c += mix(GOLD, jewel(s * .05), whirl * .7) * rim * (diya * .4 + .6 * beatEnv * (sec[2] + sec[3] + sec[5]) + 2. * hit[id]);

  // ---------- Wall1: rose petals falling down the folds; flames in the breakdown ----------
  if (id == WALL1) {
    if (petals > 0.) {
      vec2 q = P + vec2(sin(s * .6 + P.y * .004) * 40., -s * 70.);
      vec2 cell = floor(q / 52.), lp = fract(q / 52.) - .5;
      float h = hash(cell);
      if (h < .42) {
        lp += (vec2(hash(cell + 1.), hash(cell + 2.)) - .5) * .4;
        float ang = h * 40. + s * (hash(cell + 3.) - .5) * 3.;
        lp = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * lp;
        float petal = smoothstep(1., .75, length(lp * vec2(3.6, 6.2)));
        vec3 pc = mix(RUBY, ROSE, hash(cell + 4.));
        if (whirl > .5) pc = jewel(hash(cell + 4.) + s * .03);
        c += pc * petal * petals * (1.1 + detail * .8);
      }
    }
    float fold = detail;
    c += mix(SAPPHIRE, ROSE, .3) * fold * .2 * (sec[2] + sec[3]);
    if (fire > 0.) {
      float up = (CANVAS.y + CANVAS.w * 1.6975 - P.y) / (1.75 * CANVAS.w);   // = yesterday's (1080 - P.y)/700 on the s08 wall1; scales to a door
      float n = fbm(vec2(P.x * .008, P.y * .006 + s * 1.6)) + .35 * fold;
      float fl = smoothstep(0., .5, n * 1.5 - up * (1.1 - .6 * energy));
      vec3 fc = mix(RUBY, mix(SAFFRON, vec3(1., .9, .4), fl), fl);
      c += fc * fl * fire * 1.6;
    }
    c += jewel(s * .05) * hit[id] * (.4 + fold);
  }

  // ---------- Wall5: the song's own spectrum, gold → ruby ----------
  if (id == WALL5) {
    float idx = floor(f.b * 255. + .5);
    if (idx >= 1.) {
      float lv = eq[int(idx)], y = 1. - uv.y;
      float lit = step(y, lv), cap = exp(-pow((y - lv) * 28., 2.));
      vec3 g = mix(SAFFRON, GOLD, y);
      g = mix(g, jewel(idx / NSL + s * .05), whirl * .8);
      c += g * (lit * (.7 + .7 * y) + cap * 1.8);
    }
  }

  // ---------- Ledges: warm light, books catch the drum hits ----------
  if (id == LEDGE1 || id == LEDGE2) {
    float flick = .65 + .35 * noise(vec2(s * 5., float(id) * 7.));
    c += SAFFRON * (.18 + detail * .8) * flick * (sec[1] + sec[2] + sec[4] + sec[6]) * .8;
    c += mix(GOLD, jewel(s * .05), whirl) * (.3 + detail) * (hit[id] * 1.6 + beatEnv * .25 * whirl);
  }

  // ---------- Block3: warm grain glows with the bass ----------
  if (id == BLOCK3) c += mix(SAFFRON, RUBY, .3) * (detail * 1.3 + .12) * (low * 1.2 + hit[id]) * (1. - sec[0]);

  // ---------- block1: a slowly turning mandala on its face ----------
  if (id == BLOCK1) {
    vec2 q = (uv - .5) * vec2(block1Box.z / block1Box.w, 1.) * 2.;
    float a = atan(q.y, q.x) + s * .4, r = length(q);
    float petalsM = smoothstep(.15, 0., abs(r - (.45 + .18 * cos(a * 8.)))) + smoothstep(.06, 0., abs(r - .82)) + smoothstep(.12, 0., r);
    c += mix(GOLD, jewel(s * .05 + r), .5) * petalsM * (.6 + .8 * beatEnv) * (1. - sec[0]) + GOLD * rim * .5 * diya;
  }

  // ---------- Seats: crimson breath, cushions bounce in jewel colours ----------
  if (seats) {
    int k = id == SEAT ? 0 : (id == BACK1 ? 1 : 2);
    float breathe = .5 + .5 * sin(s * 1.1 + float(k) * 1.9);
    c += RUBY * (.08 + .14 * energy) * (.6 + .4 * breathe) * (1. - uv.y * .6) * (1. + relief * 2.) * (sec[2] + sec[3] + sec[5]);
    c += mix(GOLD, ROSE, .4) * detail * .5 * (sec[1] + sec[2] + sec[6]) ;
    float b = bounce[k];
    if (b > 0.) {
      vec2 d = (uv - .5) * 2.;
      vec3 n = normalize(vec3(d * (.6 + b * 1.4), 1.));
      float sh = max(dot(n, normalize(vec3(-.4, -.8, .6))), 0.);
      float lift = F(P + vec2(0., 26. * b)).a;
      vec3 kc = jewel(float(k) * .33 + s * .03);
      c += kc * (sh * sh * 1.5 * b + rim * 2. * b) + vec3(1.) * max(lift - app, 0.) * 2. * b;
    }
    c += jewel(float(k) * .3) * hit[id] * (.6 + detail);
  }

  // ---------- Hero: the diya ----------
  if (id == HERO) {
    float y = 1. - uv.y;
    float flick = .75 + .25 * noise(vec2(s * 8., 1.)) + .1 * sin(s * 23.);
    float flame = smoothstep(.9, .0, y) * flick;
    c += mix(SAFFRON, vec3(1., .9, .55), y) * flame * diya * 2.2;
    c += vec3(1., .85, .5) * smoothstep(.17, .1, uv.y) * diya * (1. + beatEnv * 1.5);      // the cap glows like a wick
    c += jewel(s * .1) * hit[id] * 2.;
    c *= 1.8;
  }

  // ---------- slab2: a glowing gold jali screen ----------
  if (id == SLAB2) {
    vec2 g = uv * vec2(12., 4.);
    vec2 fg = fract(g) - .5;
    float star = min(max(abs(fg.x), abs(fg.y)), (abs(fg.x) + abs(fg.y)) * .7071);
    c += GOLD * smoothstep(.07, .0, abs(star - .32)) * (.5 + .9 * beatEnv + hit[id]) * (1. - .5 * gapCut) + SAFFRON * rim * beatEnv;
  }
  // ---------- block4: jewel colours stepping on the beat ----------
  if (id == CTL) {
    c += jewel(floor(beatCount) * .17 + uv.x * .3) * (.35 + 1.5 * beatEnv + hit[id]) * (.6 + detail) + vec3(1., .9, .6) * rim * beatEnv;
  }

  // ---------- Ripples from the slab on the strong drum hits ----------
  vec2 disp = vec2(0.);
  float ringL = 0.;
  vec2 dir = normalize(P - slabC + .001);
  for (int i = 0; i < 3; i++) {
    if (shockA[i] <= 0.) continue;
    float r = exp(-pow((max(dSlab, 0.) - shockR[i]) / 70., 2.));
    disp += dir * r * shockA[i] * 36.;
    ringL += exp(-pow((max(dSlab, 0.) - shockR[i]) / 22., 2.)) * shockA[i];
  }
  if (length(disp) > .5 && id != SLAB && id != HERO) c += vec3(1., .9, .7) * clamp(1.5 * (F(P - disp).a - app) + .15 * length(disp) / 30., 0., 1.4);
  c += jewel(hue + rSlab * .0005) * ringL * (.9 + detail);

  // ---------- Final chorus: jali lattice bursts into petals, then rebuilds ----------
  if (shatterT >= 0. && (id == WALL3 || id == WALL1 || seats || id == BLOCK3 || id == LEDGE1 || id == LEDGE2)) {
    float tau = shatterT < 4.5 ? shatterT : shatterT < 5.5 ? 4.5 : max(0., (8.9 - shatterT) / 3.4 * 2.2);
    vec4 sr = shatter(P, tau);
    if (sr.z < 9.) {
      float a = F(sr.xy).a;
      vec3 pc = jewel(sr.w + s * .02);
      c = pc * (a * .9 + .35) * (sr.z < .4 ? 1. : .45) + vec3(1.) * smoothstep(.47, .44, sr.z) * smoothstep(.40, .44, sr.z) * .6;
    } else {
      c = vec3(0.);
    }
  }

  // ---------- Silences: only the diya stays ----------
  if (id != HERO) c *= 1. - gapCut;
  c += mix(GOLD, vec3(1.), .5) * gapFlash * (id == HERO ? 0. : .9);
  c += vec3(1., .92, .75) * flash * (id == SLAB ? .2 : 1.);
  c *= id == HERO ? 1. : fadeAll;

  // ---------- The hero's 20 s solo: everything else goes dark ----------
  if (bsoloT >= 0.) {
    float k = smoothstep(0., .8, bsoloT) * (1. - smoothstep(19.6, 20., bsoloT));
    c = id == HERO ? diyaShow(P, uv, edge, rim, bsoloT, bsoloB, s) * 1.4 : c * (1. - k);
  }
  return c * 1.25;
}`

export const shader = STAGE.wrap(SHOW_SHADER)
