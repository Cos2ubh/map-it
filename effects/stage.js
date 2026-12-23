// A shared "stage" layer for the library shows. Three set pieces, timed on each song's beat grid:
//   IDENTIFY  a laser line scans the room top to bottom; every object it reaches is outlined, pinged
//             and bracketed like a HUD target, then the outlines pulse on the beat.
//   SOLOS     one object at a time performs for ~5 s (a whole number of beats), everything else black.
//   DOOR ACT  the door's panels become drum pads (kick = lower, snare = upper, hats = mouldings) and
//             end in a portal, while the rest of the room keeps the show at a quarter brightness.
// Everything is a pure function of time, so seeking works.
//
// Use in a show:
//   const STAGE = makeStage({song, drums, F, plan})
//   uniforms: {...STAGE.uniforms, ...}       frame(): STAGE.frame(t, u)
//   export const shader = STAGE.wrap(SHOW_SHADER)   (renames the show's shade() and adds the layer)
/* global __LAYOUT__ */
import * as T from 'three'
import {musicDrivers, roomTexture} from './core.js'

const KINDS = {glow: 0, door: 1, slab: 2, hero: 3, block2: 4, top4: 5, top1: 6, block1: 7, wall5: 8, wall3: 9,
  ledges: 10, rise: 11, block3: 12, seats: 13, top3: 14, top2: 15, wall1: 16}

// solo name -> [surfaces it lights, effect]
const GROUPS = {
  door: [['door'], 'door'], slab: [['slab'], 'slab'], hero: [['hero'], 'hero'], block2: [['block2'], 'block2'],
  top4: [['top4'], 'top4'], top1: [['top1'], 'top1'], block1: [['block1'], 'block1'], wall5: [['wall5'], 'wall5'],
  wall3: [['wall3'], 'wall3'], ledges: [['ledge1', 'ledge2', 'top2'], 'ledges'], wall2: [['wall2'], 'rise'],
  wall4: [['wall4'], 'rise'], block3: [['block3'], 'block3'], seats: [['seat1', 'seat2', 'seat3'], 'seats'],
  top3: [['top3'], 'top3'], top2: [['top2'], 'top2'], wall1: [['wall1'], 'wall1'],
}

const hex3 = h => { const n = parseInt(h.replace('#', ''), 16); return new T.Vector3((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255) }

const boxOf = list => {
  const xs = list.flatMap(s => s.outline.map(p => p[0])), ys = list.flatMap(s => s.outline.map(p => p[1]))
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
  return [(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2]
}

// generated music (no song.json): a plain beat grid with a kick on every beat
function gridSong(bpm, duration) {
  const p = 60 / bpm, beats = [], R = 20, N = Math.ceil(duration * R) + 2
  for (let t = 0; t <= duration + p; t += p) beats.push(+t.toFixed(4))
  return {song: {duration, rate: R, beats, energy: new Array(N).fill(.7), flux: new Array(N).fill(.5)},
    drums: {kicks: beats.map(b => [b, .8])}}
}

export function makeStage({song, drums = {}, F, plan, layout = __LAYOUT__}) {
  const [W, H] = layout.projector ?? [1920, 1080]
  const NB = Math.max(1, ...layout.surfaces.map(s => s.id)) + 1      // the bench loads an empty layout while a map is unverified
  const byName = Object.fromEntries(layout.surfaces.map(s => [s.name, s]))
  if (!song) ({song, drums} = gridSong(plan.bpm ?? 120, plan.duration))
  const drv = musicDrivers(song, drums)
  const beats = song.beats
  const near = t => {
    let best = 0
    for (let i = 1; i < beats.length; i++) if (Math.abs(beats[i] - t) < Math.abs(beats[best] - t)) best = i
    return best
  }
  const at = i => beats[Math.min(i, beats.length - 1)]

  // the timeline of set pieces, in beats
  const windows = []
  for (const blk of plan.blocks ?? []) {
    let i = near(blk.at)
    if (blk.identify) { windows.push({mode: 1, b0: i, b1: i + blk.identify}); i += blk.identify }
    for (const name of blk.solos) {
      const [names, kind] = GROUPS[name] ?? [[name], 'glow']
      const ss = names.map(n => byName[n]).filter(Boolean)
      if (!ss.length) continue                                 // not in this room: skip it, no dark gap
      windows.push({mode: 2, b0: i, b1: i + blk.beats, name, kind: KINDS[kind], ids: ss.map(s => s.id), box: boxOf(ss)})
      i += blk.beats
    }
  }
  if (plan.door && byName.door) windows.push({mode: 3, b0: near(plan.door[0]), b1: near(plan.door[1])})
  for (const w of windows) { w.t0 = at(w.b0); w.t1 = at(w.b1) }

  const panels = (byName.door?.panels ?? []).slice(0, 6)

  // ---- the top4 (three electric top4 on the block2): geometry from the traced outline ----
  // each top4 = a run of columns with a level top; [centre x, top y, half width, bottom y]
  const top4 = []
  if (byName.top4) {
    const pts = byName.top4.outline, xs = pts.map(p => p[0]), ys = pts.map(p => p[1])
    const x0 = Math.min(...xs), x1 = Math.max(...xs), yb = Math.max(...ys), top = []
    for (let x = x0; x <= x1; x++) {
      let best = Infinity
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]
        if ((ax <= x && bx >= x) || (bx <= x && ax >= x)) best = Math.min(best, ax === bx ? Math.min(ay, by) : ay + (by - ay) * (x - ax) / (bx - ax))
      }
      top.push(best)
    }
    let run = [0]
    const runs = []
    for (let i = 1; i <= top.length; i++) {
      // a step between two top4 can be spread over 2 columns after rounding, so look 2 back too
      if (i < top.length && Math.abs(top[i] - top[i - 1]) < 7 && (run.length < 2 || Math.abs(top[i] - top[i - 2]) < 7)) { run.push(i); continue }
      if (run.length >= 10) runs.push(run)
      run = [i]
    }
    runs.sort((a, b) => b.length - a.length)
    for (const r of runs.slice(0, 3).sort((a, b) => a[0] - b[0])) {
      const tops = r.map(i => top[i]).sort((a, b) => a - b)
      top4.push([x0 + (r[0] + r[r.length - 1]) / 2, tops[tops.length >> 1], (r.length - 1) / 2 + 1, yb])
    }
  }
  const CSTYLE = {glow: 0, diya: 1, spark: 2, beacon: 3, lovers: 4, neon: 5, glitter: 6, arcade: 7}
  const cplan = plan.top4 ?? {}
  const quiet = (plan.quiet ?? []).filter(q => Array.isArray(q) && q.length === 2)
  const lightBeat = near(cplan.lightAt ?? 1)                 // the top4 light one by one from here
  const songEnd = song.duration ?? plan.duration ?? 1e9
  const uniforms = {
    stMode: {value: 0}, stT: {value: 0}, stDur: {value: 1}, stP: {value: 0}, stSB: {value: 0}, stKind: {value: 0},
    stScan: {value: -1e4}, stDoorId: {value: byName.door?.id ?? -1}, stWall5: {value: F?.wall5 ?? 24},
    stIds: {value: new T.Vector4(-1, -1, -1, -1)}, stGB: {value: new T.Vector4()},
    stM: {value: new T.Vector4()}, stD: {value: new T.Vector4()}, stB: {value: new T.Vector4()},
    stBand: {value: new Array(12).fill(0)},
    stPing: {value: new Array(NB).fill(-1)},
    stBox: {value: Array.from({length: NB}, () => new T.Vector4(0, 0, 0, 0))},
    stPQ: {value: Array.from({length: 24}, (_, k) => new T.Vector2(...(panels[k >> 2]?.[k & 3] ?? [0, 0])))},
    stPN: {value: panels.length},
    stFeat: {value: F ? roomTexture(F) : null},
    stCol: {value: (plan.colors ?? ['#22d3ee', '#a855f7', '#f43f5e']).map(hex3)},
    stCd: {value: [0, 1, 2].map(i => new T.Vector4(...(top4[i] ?? [0, 0, 0, 0])))}, stCdN: {value: top4.length},
    stCdOn: {value: 0}, stCdStyle: {value: CSTYLE[cplan.style] ?? 0}, stCdLit: {value: [0, 0, 0]}, stCdP: {value: 0},
    stLeftId: {value: byName.wall2?.id ?? -1}, stTop4Id: {value: byName.top4?.id ?? -1},
  }
  for (const s of layout.surfaces) uniforms.stBox.value[s.id].set(...boxOf([s]))

  function frame(t, u) {
    const m = drv.at(t)
    const odd = Math.floor(m.beatN) % 2 === 1
    const snare = drv.snares.length ? m.snare : odd ? m.beat : 0               // no snare track: the backbeat
    const hat = drv.hats.length ? m.hat : Math.exp(-((m.beatN * 2) % 1) * 7) * .6
    u.stM.value.set(m.beat, m.phase, m.beatN, m.energy)
    u.stD.value.set(m.kick, snare, hat, m.big)
    u.stB.value.set(m.low, m.mid, m.high, m.flux)
    const nb = m.bands.length, band = u.stBand.value
    for (let k = 0; k < 12; k++) {
      if (nb) {
        const a = Math.floor(k * nb / 12), b = Math.max(a + 1, Math.floor((k + 1) * nb / 12))
        band[k] = m.bands.slice(a, b).reduce((s, x) => s + x, 0) / (b - a)
      } else band[k] = Math.min(1, .3 + .55 * m.beat * (1 - k / 14) + .15 * Math.sin(t * 2.3 + k * 1.7))
    }
    // top4: dark during the show's quiet windows (hero solo, blackouts, silences), lit one by one at the start
    let on = top4.length ? 1 : 0
    for (const [a, b] of quiet) on = Math.min(on, 1 - Math.min(1, Math.max(0, Math.min(t - a + .12, b + .12 - t) / .12)))
    u.stCdOn.value = on
    for (let k = 0; k < 3; k++) {
      const tl = at(lightBeat + 2 * k)                       // one top4 every 2 beats
      u.stCdLit.value[k] = Math.min(1, Math.max(0, (t - tl) / .35))
    }
    u.stCdP.value = Math.min(1, Math.max(0, t / songEnd))
    const w = windows.find(w => t >= w.t0 && t < w.t1)
    if (!w) { u.stMode.value = 0; return }
    const dur = Math.max(w.t1 - w.t0, 1e-3)
    u.stMode.value = w.mode
    u.stT.value = t - w.t0; u.stDur.value = dur; u.stP.value = (t - w.t0) / dur
    u.stSB.value = Math.max(0, m.beatN - w.b0)
    if (w.mode === 2) {
      const ids = [...w.ids, -1, -1, -1, -1]
      u.stIds.value.set(ids[0], ids[1], ids[2], ids[3])
      u.stGB.value.set(...w.box)
      u.stKind.value = w.kind
    }
    if (w.mode === 1) {                                        // the sweep takes the first 62% of the window
      const sweep = .62 * dur, k = (t - w.t0) / sweep
      u.stScan.value = k <= 1 ? k * (H + 80) - 40 : 1e4
      for (const s of layout.surfaces) {
        const cy = u.stBox.value[s.id].y, pass = w.t0 + sweep * (cy + 40) / (H + 80)
        u.stPing.value[s.id] = t >= pass ? t - pass : -1
      }
    }
  }

  const glsl = /* glsl */`
// ---------------- stage layer (effects/stage.js) ----------------
uniform float stMode, stT, stDur, stP, stSB, stKind, stScan, stDoorId, stWall5;
uniform vec4 stIds, stGB, stM, stD, stB;
uniform float stBand[12];
uniform float stPing[${NB}];
uniform vec4 stBox[${NB}];
uniform vec2 stPQ[24];
uniform int stPN;
uniform sampler2D stFeat;
uniform vec3 stCol[3];

float stHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float stNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
  return mix(mix(stHash(i), stHash(i + vec2(1., 0.)), u.x), mix(stHash(i + vec2(0., 1.)), stHash(i + vec2(1., 1.)), u.x), u.y);
}
vec4 stF(vec2 P) { return texture(stFeat, clamp(P, vec2(0.), vec2(${W - 1}., ${H - 1}.)) / vec2(${W}., ${H}.)); }
vec3 stPal(float x) {
  x = fract(x) * 3.;
  return x < 1. ? mix(stCol[0], stCol[1], x) : x < 2. ? mix(stCol[1], stCol[2], x - 1.) : mix(stCol[2], stCol[0], x - 2.);
}
vec2 stPx() { return vec2(gl_FragCoord.x, ${H}. - gl_FragCoord.y); }
float stTri(vec2 p, float r) {                     // equilateral triangle distance, y up
  const float k = 1.7320508;
  p.x = abs(p.x) - r; p.y = p.y + r / k;
  if (p.x + k * p.y > 0.) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.;
  p.x -= clamp(p.x, -2. * r, 0.);
  return p.y < 0. ? length(p) : -length(p);       // (no sign(): Taar Bijli has a texture called "sign")
}
// door panels: which panel holds P (-1 = none) and how far inside its border it is
int stPanel(vec2 P, out float d) {
  d = 0.;
  for (int i = 0; i < 6; i++) {
    if (i >= stPN) break;
    float m = 1e9;
    for (int j = 0; j < 4; j++) {
      vec2 a = stPQ[i * 4 + j], b = stPQ[i * 4 + (j + 1) % 4], e = b - a;
      m = min(m, (e.x * (P.y - a.y) - e.y * (P.x - a.x)) / max(length(e), 1e-3));
    }
    if (m >= 0.) { d = m; return i; }
  }
  return -1;
}
vec2 stPanelC(int i) { return (stPQ[i * 4] + stPQ[i * 4 + 1] + stPQ[i * 4 + 2] + stPQ[i * 4 + 3]) * .25; }

vec3 stIdentify(int id, vec2 P, float edge) {
  const vec3 CY = vec3(.25, .9, 1.);
  vec4 f = stF(P);
  float line = exp(-abs(P.y - stScan) / 5.);
  float seen = step(P.y, stScan);
  float trail = seen * exp(-(stScan - P.y) / 120.);
  float ping = stPing[id];
  float pg = ping >= 0. ? exp(-ping * 4.) : 0.;
  float known = ping >= 0. ? 1. : 0.;
  float rim = known * smoothstep(3.5, 1., edge);
  float after = smoothstep(.62, .7, stP);
  vec3 c = CY * line * 1.5 + CY * trail * (.12 + .55 * f.a);
  c += mix(CY, vec3(1.), .6) * pg * (.3 + .6 * f.a);
  c += vec3(.85, 1., 1.) * rim * (.55 + .45 * stM.x * after);
  c += stPal(float(id) * .13) * known * after * (.05 + .25 * stM.x) * (.3 + .7 * f.a);
  for (int k = 1; k < ${NB}; k++) {                // HUD brackets round every identified object
    if (stPing[k] < 0.) continue;
    vec4 b = stBox[k];
    if (b.z < 1.) continue;
    vec2 d = abs(P - b.xy);
    float L = min(30., .4 * min(b.z, b.w) + 8.), gx = b.z + 7., gy = b.w + 7.;
    float v = step(abs(d.x - gx), 1.6) * step(gy - L, d.y) * step(d.y, gy + 1.6);
    float h = step(abs(d.y - gy), 1.6) * step(gx - L, d.x) * step(d.x, gx + 1.6);
    c += CY * max(v, h) * clamp(stPing[k] * 4., 0., 1.) * .9;
  }
  float fin = smoothstep(.88, .93, stP) * (1. - smoothstep(.95, .99, stP));   // last beat: flash, then black
  return c + vec3(1.) * fin * (.25 + .5 * rim + .3 * f.a);
}

bool stMine(int id) { float f = float(id); return f == stIds.x || f == stIds.y || f == stIds.z || f == stIds.w; }

vec3 stSolo(int id, vec2 P, float edge) {
  if (!stMine(id)) return vec3(0.);
  vec4 b = stGB;
  vec2 bp = (P - (b.xy - b.zw)) / max(2. * b.zw, vec2(1.));   // 0..1 across the solo's box, y down
  vec2 q = (P - b.xy) / max(min(b.z, b.w), 1.);
  vec4 f = stF(P);
  float beat = stM.x, ph = stM.y, sb = stSB, kick = stD.x, snare = stD.y, hat = stD.z;
  float rim = smoothstep(3.5, 1., edge);
  int k = int(stKind + .5);
  vec3 c = vec3(0.);
  if (k == 1) {                                    // door: one panel per beat, then all of them together
    float d; int pi = stPanel(P, d);
    float n = float(max(stPN, 1)), on = mod(floor(sb), n), all_ = step(.7, stP);
    if (pi >= 0) {
      float lit = max((float(pi) == on ? 1. : 0.) * (.55 + .45 * beat), all_ * (.45 + .55 * beat));
      c = stPal(float(pi) / n + sb * .07) * (.05 + lit) * (.55 + .45 * f.a) + vec3(1.) * exp(-d / 5.) * (.2 + .9 * lit);
    } else c = stPal(sb * .1 + .5) * (.04 + .3 * kick);
    c += vec3(1.) * rim * (.25 + .5 * beat);
  } else if (k == 2) {                             // slab: marquee bulbs chasing round the bezel
    vec2 qq = P - b.xy;
    float a = atan(qq.y, qq.x) / 6.28318 + .5, nb = 56.;
    float idx = floor(a * nb), cell = fract(a * nb);
    float bulb = smoothstep(.42, .1, abs(cell - .5)) * smoothstep(9., 3., abs(edge - 10.));
    float on = smoothstep(.6, 1., fract((idx - sb * 7.) / 14.)) + .7 * snare;
    vec3 col = stPal(idx / nb + sb * .08);
    c = col * bulb * (.15 + 1.2 * on) + col * smoothstep(30., 10., edge) * (.05 + .25 * kick);
    float r = length(qq / b.zw);
    c += stPal(.35) * step(.5, stP) * smoothstep(30., 40., edge) * exp(-abs(r - (1. - kick) * 1.2) * 18.) * kick * .7;
  } else if (k == 3) {                             // hero: it fills up with light, bubbles, the cap flashes
    float y = 1. - bp.y;
    float level = mix(.06, 1.02, stP) + .04 * sin(bp.x * 14. + stT * 7.) * (.5 + kick);
    float liquid = step(y, level);
    float bub = step(.93, stHash(vec2(floor(bp.x * 9.), floor(y * 26. - stT * 5.)))) * liquid;
    c = mix(stCol[0], stCol[1], clamp(y + .2 * sin(stT), 0., 1.)) * liquid * (.45 + .55 * beat)
      + vec3(1.) * bub * .7 + vec3(1.) * smoothstep(.015, 0., abs(y - level)) * liquid
      + vec3(1.) * smoothstep(.86, 1., y) * snare;
  } else if (k == 4) {                             // block2: the cone pumps rings on every kick
    float r = length((P - b.xy) / max(b.w, 1.));
    c = stPal(.1) * smoothstep(.8, 0., r) * (.25 + .9 * kick) + vec3(1.) * exp(-abs(r - (1. - kick) * 1.4) * 12.) * kick * 1.2
      + stPal(.6) * exp(-abs(r - fract(stT * .9) * 1.5) * 16.) * .35 + vec3(1.) * rim * .4 * beat;
  } else if (k == 5) {                             // top4: lit one by one on the first beats, then flicker
    float y = 1. - bp.y, ci = floor(bp.x * 3.);
    float lit = step(ci, sb - .5);
    float fl = .7 + .3 * stNoise(vec2(bp.x * 9. + ci * 3., stT * 8.)) + .25 * beat;
    vec3 warm = mix(vec3(1., .32, .04), vec3(1., .86, .5), y);
    c = warm * lit * fl * (.35 + .65 * y) + vec3(1., .9, .7) * lit * smoothstep(.8, 1., y) * snare * .6 + warm * (1. - lit) * .04;
  } else if (k == 6) {                             // top1: the tulips bloom through the palette
    float head = smoothstep(.15, -.25, q.y);
    c = stPal(sb * .125 + length(q) * .25) * (.3 + .7 * beat) * (.35 + .65 * head) + vec3(1., .95, .6) * head * snare * .5
      + vec3(1.) * rim * .35;
  } else if (k == 7) {                             // block1: triangle, circle, cross, square, one per beat
    vec2 s2 = vec2(q.x, -q.y);
    int sh = int(mod(floor(sb), 4.));
    float R = .55, dist;
    if (sh == 0) dist = abs(stTri(s2 + vec2(0., .12), R));
    else if (sh == 1) dist = abs(length(s2) - R);
    else if (sh == 2) dist = length(s2) < R * 1.05 ? min(abs(s2.x + s2.y), abs(s2.x - s2.y)) * .7071 : 1.;
    else dist = abs(max(abs(s2.x), abs(s2.y)) - R * .82);
    vec3 col = sh == 0 ? vec3(.2, 1., .7) : sh == 1 ? vec3(1., .25, .35) : sh == 2 ? vec3(.4, .6, 1.) : vec3(1., .45, .9);
    float line = smoothstep(.1, .04, dist);
    c = col * line * (.55 + .7 * beat) + col * .06 + vec3(1.) * line * snare * .5;
  } else if (k == 8) {                             // wall5: a live equaliser, one bar per rib
    float n = stWall5, i = floor(bp.x * n), fx = fract(bp.x * n);
    float h = clamp(stBand[int(clamp(i / n * 12., 0., 11.))] * (.75 + .45 * beat) + .08, 0., 1.);
    float y = 1. - bp.y;
    float bar = step(y, h) * smoothstep(0., .2, fx) * smoothstep(1., .8, fx);
    c = stPal(i / n + sb * .06) * bar * (.5 + .6 * y / max(h, .01)) + vec3(1.) * bar * step(h - .05, y) * .8;
  } else if (k == 9) {                             // wall3: the veins run gold under a sweeping light
    float vein = smoothstep(.2, .65, f.r), sweep = exp(-abs(bp.x - fract(sb * .25)) * 7.);
    c = vec3(1., .74, .3) * vein * (.25 + 1.1 * sweep) * (.6 + .5 * beat) + vec3(.9, .85, .75) * f.a * sweep * .12 + stPal(.2) * .04;
  } else if (k == 10) {                            // ledges: one ledge row per beat; the top2 blushes on the kick
    float row = floor(bp.y * 3.);
    float on = 1. - step(.5, abs(row - mod(floor(sb), 3.)));
    c = stPal(row * .33 + .1) * (.08 + .95 * on * (.5 + .5 * beat)) * (.35 + .65 * f.a);
    c = mix(c, vec3(1., .25, .4) * (.35 + .9 * kick), float(id) == stIds.z ? 1. : 0.);
  } else if (k == 11) {                            // wall2 / wall4: streaks of light racing upward
    float n = 7., i = floor(bp.x * n);
    float sp = fract(bp.y * 1.3 + stT * (.5 + .5 * stHash(vec2(i, 1.))) + stHash(vec2(i, 2.)));
    c = stPal(i / n + sb * .05) * smoothstep(0., .08, sp) * smoothstep(.3, .08, sp) * (.4 + .9 * beat) + stPal(.5) * .03;
  } else if (k == 12) {                            // block3: the grain catches a light that crosses on each beat
    float sweep = exp(-pow((bp.x - fract(sb * .5)) * 5., 2.));
    c = vec3(1., .58, .22) * (.08 + .9 * sweep) * (.45 + .9 * f.r) * (.55 + .45 * beat);
  } else if (k == 13) {                            // seats: a heartbeat, lub-dub
    float hb = exp(-ph * 11.) + .65 * step(.2, ph) * exp(-(ph - .2) * 13.);
    c = vec3(1., .14, .3) * hb * (.35 + .65 * f.a) * (.6 + .6 * stM.w) + vec3(1.) * rim * hb * .3;
  } else if (k == 14) {                            // glass: glints on the hi-hats
    c = vec3(1., .88, .65) * step(.955, stHash(floor(P / 9.) + floor(stT * 7.))) * (.35 + 1.2 * hat) + vec3(1., .5, .2) * .05;
  } else if (k == 16) {                            // wall1: light runs down the folds, a sweep crosses on each beat
    float fold = smoothstep(.15, .6, f.r);
    float sweep = exp(-abs(bp.x - fract(sb * .25)) * 6.);
    float fall = fract(bp.y * 2. - stT * .8 + stHash(vec2(floor(bp.x * 40.), 3.)));
    float drip = smoothstep(0., .1, fall) * smoothstep(.35, .1, fall);
    c = stPal(bp.x * .5 + sb * .05) * (.1 + .6 * fold * (.4 + .6 * beat) + .8 * sweep * (.5 + .5 * f.a))
      + stPal(.6) * drip * fold * .6 + vec3(1.) * fold * snare * .25;
  } else if (k == 15) {                            // top2
    c = vec3(1., .25, .45) * (.3 + .9 * kick) + vec3(1.) * rim * .5 * beat;
  } else {
    c = stPal(sb * .1) * (.2 + .8 * beat) * (.4 + .6 * f.a) + vec3(1.) * rim * .4;
  }
  return c * smoothstep(0., .05, stP) * (1. - smoothstep(.95, 1., stP));
}

vec3 stDoorAct(vec2 P, float edge) {
  float d; int pi = stPanel(P, d);
  float sb = stSB, kick = stD.x, snare = stD.y, hat = stD.z;
  vec4 f = stF(P);
  vec4 b = stBox[int(stDoorId)];
  float por = smoothstep(.62, .78, stP);           // the portal opens in the last third
  vec3 c;
  if (pi >= 0) {
    bool upper = pi < 2;                           // panel order: upper left, upper right, lower left, lower right
    float hit = upper ? snare : kick;
    float alt = mod(float(pi) + floor(sb), 2.);    // left and right trade places every beat
    float bevel = exp(-d / 4.);
    c = (upper ? stCol[1] : stCol[0]) * (.06 + 1.15 * hit * (.55 + .45 * alt)) * (.55 + .45 * f.a)
      + vec3(1.) * bevel * (.15 + .9 * hat + .5 * hit);
    vec2 pc = stPanelC(pi);
    float r = length(P - pc);
    float sw = sin(r * .09 - stT * 9. + atan(P.y - pc.y, P.x - pc.x) * 3.);
    c = mix(c, stPal(r * .004 - stT * .3 + float(pi) * .25) * (.4 + .8 * smoothstep(.2, 1., sw)) + vec3(1.) * bevel * .6, por);
  } else {
    c = stPal(sb * .1) * (.05 + .3 * stM.x) + vec3(1.) * smoothstep(3.5, 1., edge) * (.2 + .6 * stM.x);
    c += stPal(.5) * por * .15 * (.5 + .5 * sin(length(P - b.xy) * .05 - stT * 7.));
  }
  return mix(c, vec3(1.), smoothstep(.93, .97, stP) * .9);   // a white flash on the door, then back to the show
}

// ---------------- the top4: three electric top4 on the block2 ----------------
// The wax bodies glow from the top down; a flame stands on each top4 on the wall behind it.
// One style per show (plan.top4.style); dark in the show's quiet windows; lit one by one at the start.
uniform vec4 stCd[3];             // per top4: centre x, top y, half width, bottom y (projector px)
uniform int stCdN;
uniform float stCdOn, stCdStyle, stCdLit[3], stCdP, stLeftId, stTop4Id;

vec2 stFlame(vec2 P, vec4 cd, float k, float h, float lean, float t) {   // (body, core) of a teardrop flame
  float w0 = cd.z * .85, H = max(cd.z * 3.4 * h, 4.);
  vec2 q = vec2((P.x - cd.x) / w0, (cd.y + 2. - P.y) / H);
  if (q.y < -.1 || q.y > 1.3 || abs(q.x) > 2.) return vec2(0.);
  float yy = clamp(q.y, 0., 1.);
  float sway = (.22 * sin(t * 3.3 + k * 2.1) + .3 * (stNoise(vec2(k * 7.3, t * 5.)) - .5) + lean) * yy * yy;
  float x = q.x - sway;
  float w = mix(.62, .05, pow(yy, .75));
  float body = smoothstep(w, w * .2, abs(x)) * smoothstep(-.1, .08, q.y) * (1. - smoothstep(.8, 1.25, q.y));
  float core = smoothstep(w * .55, 0., abs(x)) * smoothstep(0., .12, q.y) * (1. - smoothstep(.25, .6, q.y));
  return vec2(body, core);
}

vec3 stTop4Layer(vec3 c, int id, vec2 P, float edge, float t) {
  if (stCdN == 0 || stCdOn <= 0.) return c;
  float fid = float(id);
  bool onTop4 = fid == stTop4Id, wall = fid == stLeftId;
  if (!onTop4 && !wall) return c;
  int sty = int(stCdStyle + .5);
  float beat = stM.x, en = stM.w, kick = stD.x, snare = stD.y, hat = stD.z;
  vec3 add = vec3(0.);
  for (int i = 0; i < 3; i++) {
    if (i >= stCdN) break;
    vec4 cd = stCd[i];
    float k = float(i), lit = stCdLit[i];
    if (lit <= 0.) continue;
    // colours: outer flame, flame core, wax
    vec3 A = vec3(1., .55, .12), B = vec3(1., .93, .62), Wx = vec3(1., .66, .3);
    float h = .8 + .3 * en + .3 * beat, lean = 0., flick = 1.;
    if (sty == 0) { A = stPal(k * .33 + stCdP); B = mix(A, vec3(1.), .6); Wx = A; }
    else if (sty == 2) {                         // spark: electric blue, flickers like a failing bulb on the snare
      A = vec3(.35, .6, 1.); B = vec3(.9, .96, 1.); Wx = vec3(.55, .75, 1.);
      flick = 1. - .85 * step(.55, stNoise(vec2(k * 11., floor(t * 18.)))) * snare;
      h = .6 + .7 * stD.w + .4 * snare;
    } else if (sty == 3) {                       // beacon: a lighthouse beam sweeps across the three
      float sweep = pow(.5 + .5 * cos(t * 1.9 - k * 2.1), 6.);
      A = mix(stCol[0], vec3(1.), .25); B = vec3(1.); Wx = stCol[1];
      flick = .35 + .9 * sweep; h = .6 + .8 * sweep;
    } else if (sty == 4) {                       // lovers: rose on the left, gold on the right, they meet in the middle
      vec3 rose = stCol[0], gold = stCol[1];
      A = k < .5 ? rose : k > 1.5 ? gold : mix(rose, gold, .5 + .5 * sin(t * .9));
      B = mix(A, vec3(1.), .55); Wx = A;
      lean = (1. - k) * .35 * (.5 + .5 * stCdP);  // the outer flames lean in towards each other as the song goes on
    } else if (sty == 5) {                       // neon: palette colours, punched by the kick
      A = stPal(k * .33 + floor(stM.z) * .125); B = mix(A, vec3(1.), .5); Wx = A;
      flick = .45 + .9 * kick; h = .7 + .6 * kick;
    } else if (sty == 6) {                       // glitter: rose gold with sparkles
      A = mix(stCol[0], vec3(1., .75, .45), .5); B = vec3(1., .92, .8); Wx = A;
    } else if (sty == 7) {                       // arcade: 8-bit pixel flames cycling the palette
      A = stPal(k * .33 + t * .25); B = mix(A, vec3(1.), .5); Wx = A;
    }
    if (wall && P.y < cd.y + 3. && abs(P.x - cd.x) < cd.z * 3.2) {
      vec2 PP = sty == 7 ? floor(P / 5.) * 5. + 2.5 : P;
      vec2 f = stFlame(PP, cd, k, h, lean, t);
      float halo = exp(-dot((P - vec2(cd.x, cd.y - cd.z * 1.3)) / vec2(cd.z * 2.6, cd.z * 3.2), (P - vec2(cd.x, cd.y - cd.z * 1.3)) / vec2(cd.z * 2.6, cd.z * 3.2)) * 1.8);
      vec3 fl = A * f.x * 1.15 + B * f.y * 1.1 + A * halo * .22 * (.7 + .3 * beat);
      if (sty == 6) fl += vec3(1.) * step(.985, stHash(floor(P / 3.) + floor(t * 12.))) * (f.x + halo) * (.6 + hat);
      add += fl * lit * flick;
    }
    if (onTop4 && abs(P.x - cd.x) <= cd.z + 2.) {
      float y = clamp((P.y - cd.y) / max(cd.w - cd.y, 1.), 0., 1.);
      float glow = (.3 + .7 * exp(-y * 2.4)) * (.82 + .18 * stNoise(vec2(k * 3.1, t * 9.)));
      vec3 wx = Wx * glow * (.75 + .35 * beat) + vec3(1.) * smoothstep(3., 0., edge) * .18;
      if (sty == 6) wx += vec3(1.) * step(.975, stHash(floor(P / 2.) + floor(t * 10.))) * .7;
      add += wx * lit * flick;
    }
  }
  return onTop4 ? mix(c, c * .25 + add, stCdOn) : c + add * stCdOn;
}

vec3 shade(int id, vec2 uv, float edge, float t) {
  int mode = int(stMode + .5);
  if (mode == 2) return stSolo(id, stPx(), edge);           // solos: nothing else is drawn
  if (mode == 1) return stIdentify(id, stPx(), edge);
  vec3 c = showShade(id, uv, edge, t);
  if (mode == 3) return float(id) == stDoorId ? stDoorAct(stPx(), edge) : c * .22;
  return stTop4Layer(c, id, stPx(), edge, t);
}
`

  function wrap(src) {
    const out = src.replace(/vec3\s+shade\s*\(/, 'vec3 showShade(')
    if (out === src) throw Error('stage: the show shader has no shade()')
    return out + glsl
  }

  return {uniforms, frame, wrap, windows}
}
