// Shared pieces of the effects library: music drivers (from song.json / drums.json), the room's
// appearance texture (features.js), and the GLSL prelude every effect can use.
import * as T from 'three'

const clamp01 = x => Math.min(1, Math.max(0, x))
const smooth = x => { x = clamp01(x); return x * x * (3 - 2 * x) }
export {clamp01, smooth}

// 95th percentile, so one loud moment doesn't flatten the rest
function p95(values) {
  const v = values.filter(Number.isFinite).slice().sort((a, b) => a - b)
  return v.length ? Math.max(1e-6, v[Math.floor(v.length * .95)]) : 1
}

// Music at time t, all roughly 0..1, seek-safe (pure functions of t).
export function musicDrivers(song, drums = {}) {
  const R = song.rate ?? 20, N = song.energy.length
  const eScale = p95(song.energy), fScale = p95(song.flux ?? song.energy)
  const nb = song.bands?.[0]?.length ?? 0
  const bScale = Array.from({length: nb}, (_, k) => p95(song.bands.map(b => b[k])))
  const at = (arr, t) => {
    const x = Math.min(Math.max(t * R, 0), N - 1.001), i = Math.floor(x), f = x - i
    return arr[i] + (arr[i + 1] - arr[i]) * f
  }
  const bandsAt = t => {
    const x = Math.min(Math.max(t * R, 0), N - 1.001), i = Math.floor(x), f = x - i
    return song.bands ? song.bands[i].map((a, k) => clamp01((a + (song.bands[i + 1][k] - a) * f) / bScale[k])) : []
  }
  const last = (list, t) => {                  // index of the last entry at or before t (list sorted by time)
    let lo = 0, hi = list.length
    while (lo < hi) { const m = (lo + hi) >> 1; if ((Array.isArray(list[m]) ? list[m][0] : list[m]) <= t) lo = m + 1; else hi = m }
    return lo - 1
  }
  const hitEnv = (list = [], t, k, minS = 0) => {
    let best = 0
    for (let i = last(list, t); i >= 0 && t - list[i][0] < 1; i--) if (list[i][1] >= minS) best = Math.max(best, Math.exp(-(t - list[i][0]) * k) * list[i][1])
    return best
  }
  const kicks = drums.kicks ?? (song.accents ?? []).map(a => [a[0], Math.min(1, a[1] / 2)])
  const beats = song.beats ?? []
  return {
    duration: song.duration,
    sections: song.sections ?? [],
    kicks, snares: drums.snares ?? [], hats: drums.hats ?? [],
    energyAt: t => clamp01(at(song.energy, t) / eScale),
    at(t) {
      const band = bandsAt(t), avg = (a, b) => band.length ? band.slice(a, b).reduce((s, x) => s + x, 0) / (b - a) : 0
      const bi = last(beats, t)
      const period = beats.length > 1 ? beats[Math.min(Math.max(bi, 0) + 1, beats.length - 1)] - beats[Math.max(bi, 0)] || .6 : .6
      const frac = bi >= 0 ? clamp01((t - beats[bi]) / period) : 0
      const ki = last(kicks, t)
      return {
        energy: clamp01(at(song.energy, t) / eScale), flux: clamp01(at(song.flux ?? song.energy, t) / fScale),
        low: avg(0, Math.max(1, Math.round(nb * .2))), mid: avg(Math.round(nb * .25), Math.round(nb * .6)), high: avg(Math.round(nb * .65), nb),
        bands: band,
        beat: bi >= 0 ? Math.exp(-frac * 5) : 0, phase: frac, beatN: Math.max(0, bi) + frac,
        kick: hitEnv(kicks, t, 9), snare: hitEnv(drums.snares, t, 10), hat: hitEnv(drums.hats, t, 20), big: hitEnv(kicks, t, 6, .65),
        kickAge: ki >= 0 ? t - kicks[ki][0] : 99, kickS: ki >= 0 ? kicks[ki][1] : 0,
        vocal: song.vocal ? clamp01(at(song.vocal, t)) : .5,
      }
    },
  }
}

// The room's appearance texture from tools/features.py (per scan; kept local in show/features.js).
export function roomTexture(F) {
  const tex = new T.DataTexture(new Uint8Array(F.width * F.height * 4), F.width, F.height, T.RGBAFormat)
  tex.magFilter = tex.minFilter = T.NearestFilter
  tex.needsUpdate = true
  ;(async () => {
    const bin = Uint8Array.from(atob(F.data), c => c.charCodeAt(0))
    const raw = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    tex.image.data.set(new Uint8Array(raw))
    tex.needsUpdate = true
  })()
  return tex
}

// Bounding box (centre x, centre y, half width, half height) of each surface, in projector pixels
export function boxes(layout) {
  const out = {}
  for (const s of layout.surfaces) {
    const xs = s.outline.map(p => p[0]), ys = s.outline.map(p => p[1])
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    out[s.name] = {id: s.id, box: [(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2]}
  }
  return out
}

// GLSL shared by every effect. NC = number of cues, NB = surface ids + 1, W/H = projector size.
export const prelude = ({NC, NB, W, H}) => /* glsl */`
uniform float mEnergy, mFlux, mLow, mMid, mHigh, mBeat, mPhase, mBeatN, mKick, mSnare, mHat, mBig, mKickAge, mKickS, mVocal;
uniform float mBands[12];
uniform vec4 cA[${NC}];        // per cue: weight, seconds since the cue started, source point x, y
uniform vec4 cp[${NC}];        // per cue: four effect parameters
uniform vec3 cc[${NC * 3}];    // per cue: three colours
uniform vec4 boxes[${NB}];     // per surface id: centre x, centre y, half width, half height
uniform vec4 fw[4];            // fireworks shells: x, y, age (negative while rising), hue
uniform sampler2D feat;        // the room's appearance: r detail, g relief, a brightness

struct Px { int id; vec2 uv; float edge; vec2 P; vec2 bp; float t; vec4 box; float detail; float relief; float app; };

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), u.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), u.x), u.y);
}
float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= .5; } return v; }
vec4 F(vec2 P) { return texture(feat, clamp(P, vec2(0.), vec2(${W - 1}., ${H - 1}.)) / vec2(${W}., ${H}.)); }
// the surface id at a projector pixel (the engine's map), and whether a pixel sits on a surface's real
// outline rather than at a little scan gap inside it (8 probes 16 px out, as the hand-made shows do)
int surfAt(vec2 P) { ivec2 s = textureSize(surfaceMap, 0); return int(texelFetch(surfaceMap, clamp(ivec2(P), ivec2(0), s - 1), 0).r); }
float realEdge(int id, float edge, vec2 P) {
  if (edge > 26.) return 0.;
  float n = 0.;
  for (int i = 0; i < 8; i++) { float a = float(i) * .7853982; if (surfAt(P + round(vec2(cos(a), sin(a)) * 16.)) != id) n += 1.; }
  return step(.5, n);
}
vec3 C0(int k) { return cc[k * 3]; }
vec3 C1(int k) { return cc[k * 3 + 1]; }
vec3 C2(int k) { return cc[k * 3 + 2]; }
// a smooth loop through the cue's three colours
vec3 pal(int k, float x) {
  x = fract(x) * 3.;
  return x < 1. ? mix(C0(k), C1(k), x) : x < 2. ? mix(C1(k), C2(k), x - 1.) : mix(C2(k), C0(k), x - 2.);
}
Px pxAt(int id, vec2 uv, float edge, float t) {   // (the engine owns the name "pixel")
  Px p;
  p.id = id; p.uv = uv; p.edge = edge; p.t = t;
  p.P = vec2(gl_FragCoord.x, ${H}. - gl_FragCoord.y);
  p.box = boxes[id];
  p.bp = (p.P - (p.box.xy - p.box.zw)) / max(2. * p.box.zw, vec2(1.));   // 0..1 across the surface, y down
  vec4 f = F(p.P);
  p.detail = f.r; p.relief = f.g - .5; p.app = f.a;
  return p;
}
`
