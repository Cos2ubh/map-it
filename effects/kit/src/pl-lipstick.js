// VENDORED from shows/pink-lips/fx-lipstick.js by effects/kit/vendor.mjs: don't edit here (the kit's GLSL renames happen in the kit modules).
// Pink Lips signature effects, lipstick writing: the words written in lipstick, like on a mirror (agent: lipstick).
// Same format as effects/modern.js. Names start with pl_.
//
// pl_lipstick writes "Pink Lips" in a confident script, stroke by stroke, like someone writing on a bathroom mirror.
// The hand is drawn below as pen paths (quadratic B-splines). bake() packs them into two small GLSL constant tables
// (constant tables are what costs compile time on D3D: 880 per-cell lists took 1.5-3 s, so it's one float per control
// point plus one per 2-unit column of each word, naming two runs of nearby segments). A pixel walks its column's runs
// along the pen path with a sliding window of three control points: one loop with a data bound (median 13, max 32 cheap
// steps inside the text; the curve maths only runs for segments within reach), one copy of the curve code, no uniforms.

// ---- the hand: "Pink Lips" as pen paths ----
// Each stroke is a quadratic B-spline control polygon (x, y pairs; y up, baseline 0, x-height 10, caps 22), in its
// word's own units, upright (the slant is added below). A repeated point is a sharp turn. Strokes are in writing order.
const WORDS = [
  [ // Pink
    [6.5, 21.5, 5.6, 15, 4.2, 6, 3.2, .5, 1.5, -1.2, -.6, -.4],                                   // P stem
    [1.5, 14.5, 2.5, 20, 8, 23.5, 16, 22, 17.5, 16, 12, 11, 5.5, 10.5, 3, 11.5],                    // P bowl
    [17, 2.5, 19.5, 5.5, 21.5, 10.5, 21.5, 10.5, 20.5, 3, 21, -.2, 23.5, .3,                        // i
      25.5, 5, 26.5, 10.2, 26.5, 10.2, 25.8, 0, 25.8, 0, 26.6, 6, 29, 10.4, 32, 10, 32.6, 5.5,      // n
      32.2, 1.2, 33.6, -.3, 36.5, 1.5,
      39.5, 7, 42, 15, 42.5, 21, 40.5, 23, 38.5, 20, 38, 12, 37.4, 4, 37.2, 0, 37.2, 0,             // k
      38, 4.5, 40.5, 8.5, 43.5, 9.2, 44.2, 7, 42, 4.8, 39, 4.2, 39, 4.2, 41.5, 3.6, 43, 1, 44.5, -.2,
      47, .6, 48.5, 2.5],
    [21.1, 15.2, 21.9, 15.7],                                                                      // i dot
  ],
  [ // Lips
    [7, 18.5, 9.5, 22.5, 8.5, 23.8, 6, 22, 5, 15, 4.3, 6, 3.8, 1, 2, -1.3, -.5, -.6, 0, 1.3,       // L
      3, 1.5, 7, 0, 10.5, -.4, 13.5, 1.5,
      15, 6, 16.5, 10.4, 16.5, 10.4, 15.8, 2.5, 16.3, -.2, 18.8, .4,                                // i
      20.3, 5.5, 21.5, 10.4, 21.5, 10.4, 20.2, -2, 19.4, -12, 19.4, -12, 20.5, -3, 21.6, 5,         // p
      23.5, 9.6, 27, 10.4, 28.6, 7, 27.5, 2, 25, 0, 22, 1.5, 22, 1.5, 25.5, .2, 29, .8, 31, 3,
      32, 6.5, 33, 10.5, 33, 10.5, 35.5, 5.5, 35.5, 1.5, 33, -.3, 30.5, .5, 30.3, 2.2],             // s
    [16.4, 15.2, 17.2, 15.7],                                                                      // i dot
  ],
]
const SLANT = .25                                  // x += y * SLANT
const ORIGIN2 = {one: [53, 0], two: [12, -30]}     // where word 2 starts: on one line, or on a second line
const KISS = {x: 38, y: -7.5, r: 5.8, a: -.22}     // the kiss print in word 2's units: centre, half width, angle
const HW = 1.                                     // the lipstick's half width (x-height 10)
const CW = 2, REACH = 2.6                          // column width (units) and how far a column looks for segments
const END = .93                                    // the strokes end here on the writing clock; the kiss lands at .965

const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
const bez = (s, t) => { const u = 1 - t; return [u * u * s[0] + 2 * u * t * s[2] + t * t * s[4], u * u * s[1] + 2 * u * t * s[3] + t * t * s[5]] }
const arc = s => { let L = 0, q = bez(s, 0); for (let i = 1; i <= 32; i++) { const r = bez(s, i / 32); L += Math.hypot(r[0] - q[0], r[1] - q[1]); q = r } return L }

// The control points of every stroke in one list, each stroke framed by two phantom ends (2 P0 - P1 and 2 Pn - Pn-1),
// so every segment is simply (mid(P[i-1], P[i]), P[i], mid(P[i], P[i+1])) for a real P[i]. The writing clock gives
// every point one equal slot: the pen slows into tight turns (short segments), sweeps through long curves, and the
// two phantom slots between strokes are the pen lifting.
export function geometry() {
  const points = [], segs = [], strokes = []
  WORDS.forEach((word, w) => word.forEach(raw => {
    let P = []
    for (let i = 0; i < raw.length; i += 2) P.push([raw[i] + raw[i + 1] * SLANT, raw[i + 1]])
    if (P.length === 2) { const m = mid(P[0], P[1]), dx = P[1][0] - P[0][0], dy = P[1][1] - P[0][1]; P = [P[0], [m[0] - dy * .12, m[1] + dx * .12], P[1]] }   // a dab
    for (let i = 1; i < P.length - 1; i++) {        // a control point exactly between its neighbours makes a flat curve: nudge it
      const b = [P[i - 1][0] + P[i + 1][0] - 2 * P[i][0], P[i - 1][1] + P[i + 1][1] - 2 * P[i][1]]
      if (Math.hypot(...b) < .02) P[i] = [P[i][0] + .02, P[i][1] + .02]
    }
    const n = P.length - 1, id = strokes.length, first = points.length
    const E = [[2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1]], ...P.slice(1, n), [2 * P[n][0] - P[n - 1][0], 2 * P[n][1] - P[n - 1][1]]]
    let L = 0
    E.forEach((p, k) => {
      const real = k > 0 && k < E.length - 1
      points.push({x: p[0], y: p[1], ph: !real, w, id})
      if (!real) return
      const s = [...mid(E[k - 1], p), ...p, ...mid(p, E[k + 1])], len = arc(s)
      segs.push({w, id, s, s0: L, len, pi: points.length - 1})
      L += len
    })
    for (const g of segs) if (g.id === id) g.sEnd = L
    strokes.push({w, id, L, first, end: points.length})
  }))
  const NP = points.length
  for (const g of segs) { g.t0 = g.pi / NP * END; g.t1 = (g.pi + 1) / NP * END }
  return {points, segs, strokes, NP, ORIGIN2, KISS, SLANT}
}

// ---- bake the hand into GLSL constants ----
const num = x => { const s = (Math.round(x * 1000) / 1000).toString(); return /[.e]/.test(s) ? s : s + '.' }
const v4 = a => `vec4(${a.map(num).join(', ')})`
function bake() {
  const {points, segs, strokes, NP} = geometry()
  const samples = segs.map(g => Array.from({length: 33}, (_, i) => bez(g.s, i / 32)))
  const xo = Math.floor(Math.min(...points.map(p => p.x))) - 1, yo = Math.floor(Math.min(...points.map(p => p.y))) - 1
  if (Math.max(...points.map(p => p.x)) - xo > 127 || Math.max(...points.map(p => p.y)) - yo > 127) throw new Error('pl_lipstick: the hand is too big to pack')
  const XY = points.map(p => (Math.round((p.x - xo) * 32) * 4096 + Math.round((p.y - yo) * 32)) * (p.ph ? -1 : 1))
  const w2p = strokes.find(s => s.w === 1).first
  // the phrase's box per layout (centre x, y, width, height in units, y up), strokes plus the kiss print
  const box = lay => {
    const o2 = ORIGIN2[lay], pts = samples.flatMap((pts, i) => pts.map(p => segs[i].w ? [p[0] + o2[0], p[1] + o2[1]] : p))
    const kx = KISS.x + o2[0], ky = KISS.y + o2[1], r = KISS.r
    pts.push([kx - r, ky - r * .55], [kx + r, ky + r * .5])
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), m = HW * 1.2
    const x0 = Math.min(...xs) - m, x1 = Math.max(...xs) + m, y0 = Math.min(...ys) - m, y1 = Math.max(...ys) + m
    return [(x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0]
  }
  // columns per word: each names up to two runs of segments (by control point index) that come within REACH of it
  const cols = [], reach = []
  for (const w of [0, 1]) {
    const ks = segs.map((g, i) => i).filter(i => segs[i].w === w), pts = ks.flatMap(i => samples[i])
    const x0 = Math.min(...pts.map(p => p[0])) - REACH, x1 = Math.max(...pts.map(p => p[0])) + REACH
    reach.push([x0, Math.min(...pts.map(p => p[1])) - REACH, x1, Math.max(...pts.map(p => p[1])) + REACH, cols.length])
    for (let i = 0; i * CW < x1 - x0; i++) {
      const rx = x0 + i * CW
      const idx = ks.filter(k => samples[k].some(([x]) => x > rx - REACH && x < rx + CW + REACH)).map(k => segs[k].pi)
      let r = [0, 0, 0, 0]
      if (idx.length) {
        let gi = -1, gap = 1
        for (let k = 1; k < idx.length; k++) if (idx[k] - idx[k - 1] > gap) { gap = idx[k] - idx[k - 1]; gi = k }
        r = gi < 0 ? [idx[0], idx.at(-1) - idx[0] + 1, 0, 0] : [idx[0], idx[gi - 1] - idx[0] + 1, idx[gi], idx.at(-1) - idx[gi] + 1]
      }
      if (r[0] > 127 || r[2] > 127 || r[1] > 31 || r[3] > 31) throw new Error('pl_lipstick: a column run does not pack')
      cols.push(r[0] * 131072 + r[1] * 4096 + r[2] * 32 + r[3])
    }
  }
  const fl = a => a.map(x => x + '.').join(',')
  const ka = KISS.a
  return `#ifndef PLW_LIB
#define PLW_LIB
// the hand, baked by fx-lipstick.js. Control points: x, y packed 12 + 12 bits (1/32 unit, from PLW_XYO); < 0 = a
// stroke's phantom end. Segment i (a real point) is written in slot i of ${NP} on the writing clock.
const float PLW_XY[${XY.length}] = float[${XY.length}](${fl(XY)});
// per column (${num(CW)} units) of each word: two runs of segments, first (7 bits) and count (5 bits) each
const float PLW_COL[${cols.length}] = float[${cols.length}](${fl(cols)});
const vec4 PLW_R0 = ${v4(reach[0].slice(0, 4))}, PLW_R1 = ${v4(reach[1].slice(0, 4))};   // each word's reach: x0, y0, x1, y1
const float PLW_BASE1 = ${num(reach[1][4])}, PLW_W2P = ${num(w2p)}, PLW_HW = ${num(HW)}, PLW_NP = ${num(NP / END)};
const vec2 PLW_XYO = vec2(${num(xo)}, ${num(yo)});
const vec4 PLW_BOX1 = ${v4(box('one'))}, PLW_BOX2 = ${v4(box('two'))};   // the phrase: centre, width, height (units)
const vec2 PLW_O1 = vec2(${num(ORIGIN2.one[0])}, ${num(ORIGIN2.one[1])}), PLW_O2 = vec2(${num(ORIGIN2.two[0])}, ${num(ORIGIN2.two[1])});
const vec4 PLW_KISS = ${v4([KISS.x, KISS.y, KISS.r, 0])};
const mat2 PLW_KROT = mat2(${num(Math.cos(ka))}, ${num(-Math.sin(ka))}, ${num(Math.sin(ka))}, ${num(Math.cos(ka))});
#endif
`
}

const GLSL = bake() + /* glsl */`
// distance from p to the quadratic Bezier A B C, and the curve parameter of the nearest point (after Inigo Quilez)
vec2 plwBez(vec2 p, vec2 A, vec2 B, vec2 C) {
  vec2 a = B - A, b = A - 2. * B + C, c = a * 2., d = A - p;
  float kk = 1. / max(dot(b, b), 1e-5), kx = kk * dot(a, b), ky = kk * (2. * dot(a, a) + dot(d, b)) / 3., kz = kk * dot(d, a);
  float pp = ky - kx * kx, q = kx * (2. * kx * kx - 3. * ky) + kz, h = q * q + 4. * pp * pp * pp, t;
  if (h >= 0.) {
    h = sqrt(h);
    vec2 x = (vec2(h, -h) - q) * .5;
    vec2 r = (step(0., x) * 2. - 1.) * pow(abs(x), vec2(1. / 3.));
    t = clamp(r.x + r.y - kx, 0., 1.);
  } else {
    float z = sqrt(-pp), v = acos(clamp(q / (pp * z * 2.), -1., 1.)) / 3., m = cos(v), n = sin(v) * 1.732050808;
    vec2 tt = clamp(vec2(m + m, -n - m) * z - kx, 0., 1.);
    vec2 qx = d + (c + b * tt.x) * tt.x, qy = d + (c + b * tt.y) * tt.y;
    t = mix(tt.y, tt.x, step(dot(qx, qx), dot(qy, qy)));
  }
  vec2 e = d + (c + b * t) * t;
  return vec2(length(e), t);
}
float plwN1(float x) { float i = floor(x), f = fract(x); return mix(hash(vec2(i, 7.1)), hash(vec2(i + 1., 7.1)), f * f * (3. - 2. * f)); }
vec4 plwRuns(vec2 q, vec4 R, float base) {                     // the two runs of segments listed for q's column of a word
  if (q.x < R.x || q.y < R.y || q.x >= R.z || q.y >= R.w) return vec4(0.);
  float v = PLW_COL[int(base + floor((q.x - R.x) / ${num(CW)}))], f1 = floor(v / 131072.), c1 = floor(v / 4096.) - f1 * 32.;
  float f2 = floor(v / 32.) - floor(v / 4096.) * 128.;
  return vec4(f1, c1, f2, v - floor(v / 32.) * 32.);
}
vec3 fx_pl_lipstick(Px p, int k) {
  float two = step(0., cp[k].x), W = cp[k].w, T = cA[k].y;
  vec4 BX = mix(PLW_BOX1, PLW_BOX2, two);
  float wr = step(1e-6, W), wi = step(W, -1e-6);              // write, wipe
  float pxu = max(abs(cp[k].x), .02) * 2. * p.box.z / BX.z;    // projector px per unit
  vec2 u = (p.P - p.box.xy + p.box.zw - cp[k].yz * 2. * p.box.zw) / pxu * vec2(1., -1.) + BX.xy;   // the hand's units, y up
  vec2 mr = (u - BX.xy) / (BX.zw * .5 + 6.);                   // the mirror pane, -1..1
  if (max(abs(mr.x), abs(mr.y)) > 1.15) return vec3(0.);
  float tn = mix(2., T / max(W, 1e-4), wr);                              // the writing clock: strokes 0-.93, kiss .965
  float hold = mix(1., smoothstep(.97, 1.1, tn), wr);          // written: the glow pulses, the gleam runs
  // WIPE: a hand swipes left to right; behind it the wax is dragged forward, stretched, thinned and streaked
  float wp = wi * T / max(-W, .05), across = dot(u, vec2(.24, .97));
  float behind = mix(-1., mix(-1.15, 1.2, smoothstep(0., 1., wp)) * (BX.z * .5 + 6.) - dot(u - BX.xy, vec2(.97, -.24)), wi);
  float sm = smoothstep(0., 4., behind), streak = plwN1(across * 3.1);   // streak: the tissue's lines
  vec2 q = u - vec2(.97, -.24) * max(behind, 0.) * .35 * sm * (.85 + .3 * sin(across * .5)), o2 = mix(PLW_O1, PLW_O2, two);
  // one word per pixel: the runs of segments near q's column; a run of n segments takes n + 2 steps (the window fills)
  vec4 rr = plwRuns(q, PLW_R0, 0.);
  vec2 pos = q;
  if (rr.y + rr.w < .5) { pos = q - o2; rr = plwRuns(pos, PLW_R1, PLW_BASE1); }
  float s1 = rr.y + step(.5, rr.y) * 2., n = s1 + rr.w + step(.5, rr.w) * 2.;
  vec2 Pa = vec2(0.), Pb = vec2(0.), bA = vec2(0.), bB = vec2(0.), bC = vec2(0.);
  float ha = 1., hb = 1., best = 9., bw = 0., bt = 0., bi = -1., bte = 1., bdab = 0.;
  for (int i = 0; i < int(n); i++) {                            // a real loop: its bound is data
    float fi = float(i), w2 = step(s1, fi), r = fi - s1 * w2, idx = mix(rr.x, rr.z, w2) + r - 1.;
    float f = PLW_XY[int(idx)], fa = abs(f), xq = floor(fa / 4096.), hc = 1. - step(0., f);
    vec2 Pc = vec2(xq, fa - xq * 4096.) / 32. + PLW_XYO, A = (Pa + Pb) * .5, B = Pb, C = (Pb + Pc) * .5;
    float gg = clamp(tn * PLW_NP - idx + 1., 0., 1.);           // how much of this segment is written
    bool live = r > 1.5 && hb < .5 && gg > 0. && all(greaterThan(pos, min(min(A, B), C) - ${num(REACH)})) && all(lessThan(pos, max(max(A, B), C) + ${num(REACH)}));
    float fl = ha + 2. * hc;                                     // 1: a stroke's first segment, 2: its last
    ha = hb; hb = hc; Pa = Pb; Pb = Pc;
    if (live) {
      vec2 Bq = mix(A, B, gg), Cq = mix(Bq, mix(B, C, gg), gg), dt = plwBez(pos, A, Bq, Cq);
      // this segment's own half width there: a chisel bullet held at ~35 degrees (downstrokes broad, upstrokes
      // finer), tapering into a stroke's end; dabs are round. The segment whose edge is nearest wins.
      vec2 tg = normalize(mix(Bq - A, Cq - Bq, dt.y) + (Cq - A) * .05);   // (+ chord: a sharp turn's end has no derivative)
      float last = step(1.5, fl), te = mix(1., smoothstep(0., 3.2, (1. - dt.y * gg) * length(C - A)), last);
      float w = PLW_HW * (.62 + .38 * abs(tg.y * .82 - tg.x * .57)) * mix(.48 + .52 * te, 1.3, last * mod(fl, 2.));
      if (dt.x - w < best - bw) { best = dt.x; bw = w; bt = dt.y * gg; bi = idx - 1.; bA = A; bB = B; bC = C; bte = te; bdab = last * mod(fl, 2.); }
    }
  }
  vec3 col = vec3(0.), gl = mix(C1(k), vec3(1.), .5);          // gl: the gloss
  float alpha = 0., aa = max(.8 / pxu, .035);
  if (bi >= 0.) {
    vec2 Q = mix(mix(bA, bB, bt), mix(bB, bC, bt), bt), tg = normalize(mix(bB - bA, bC - bB, bt) + (bC - bA) * .05);
    float nrm = tg.x * (pos.y - Q.y) - tg.y * (pos.x - Q.x);   // signed, across the stroke
    float sa = (bi + bt) * 4.4, te = bte, dab = bdab;              // sa: roughly the length along the writing
    float ew = min(bw * (1. + (noise(pos * 2.3) - .5) * .34) * (1. + 2.4 * sm), 2.3);   // a soft ragged edge
    float sa2 = aa + sm * 1.2, cov = smoothstep(sa2, -sa2, best - ew), v = clamp(nrm / ew, -1., 1.);
    // drag: fine streaks along the stroke where the wax skips, drier at the edges and toward a stroke's end
    float st = plwN1(v * 5.5 + sa * .1) * .55 + .45 * (.5 + .5 * sin(v * 14. + sa * .25));
    float dens = min(1., 1. - .8 * smoothstep(.5, .75, st) * (.42 + .2 * smoothstep(.5, 1., abs(v)) + .5 * (1. - te) * (1. - dab))) * (1. - .55 * sm * streak);
    // satin wax: a broad soft sheen on the side that faces the light (top left), broken where the wax drags
    float lit = tg.x * .64 + tg.y * .46, vh = v - .25 * lit;
    float spec = exp(-vh * vh * 9.) * (.35 + .65 * smoothstep(.3, .6, st));
    float tl = (bi + bt) / PLW_NP;                                      // when this bit was written (0..1)
    float fresh = wr * exp(-max(tn - tl, 0.) * W * 2.2);       // fresh wax shines wet
    float gleam = hold * exp(-pow((tl - fract(mBeatN * .25) * 1.3 + .12) * 13., 2.));   // a gleam runs along the words once a bar
    spec *= (1. + 1.4 * fresh + 2. * gleam) * (1. - .85 * sm);
    alpha = cov * (.6 + .4 * dens) * (1. - .5 * sm) * exp(-max(behind, 0.) / 16.);
    // shimmer: a few flecks in the wax that twinkle on the hi-hats
    float fh = hash(floor(p.P / 3.) + 11.3), fleck = step(.972, fh) * (.5 + .5 * sin(p.t * 7. + fh * 60.)) * (.25 + 1.1 * mHat) * (1. - sm);
    vec3 wax = mix(C0(k), mix(C0(k), gl, .4) * .85, smoothstep(.5, 1., abs(v)));   // thinner, see-through at the edge
    col = (wax * dens * (1. + .5 * fresh) + gl * spec * .5 + vec3(1., .86, .93) * fleck * dens) * alpha;
    // the glow around the writing: soft, breathing with the beat and the vocal once written; hot at the pen
    col += C1(k) * exp(-max(best - ew, 0.) / .6) * smoothstep(2.55, 1.6, best) * (1. - cov)
      * (.08 + hold * (.1 + .22 * mBeat + .08 * mVocal) + fresh * (.5 + .5 * mKick)) * (1. - .5 * sm);
  }
  // the kiss print, pressed on as the signature (in word 2's units)
  float kt = mix(9., (tn - .965) * W, wr), kp = smoothstep(0., .16, kt);   // seconds since it landed
  vec2 kz = PLW_KROT * (q - o2 - PLW_KISS.xy) / (PLW_KISS.z * (1.35 - .35 * kp));
  if (kt > 0. && max(abs(kz.x), abs(kz.y)) < 1.6) {
    float x2 = kz.x * kz.x, ym = .02 - .07 * x2, sq = sqrt(max(1. - x2, 0.)), kn = plwN1(kz.x * 3.4 + kz.y * 2.1 + 5.);
    float gap = .015 + .035 * sq, dk = min(max(kz.y - ym - (.4 - .13 * exp(-x2 * 30.)) * sq, ym + gap - kz.y), max(ym - .5 * sq - kz.y, kz.y - ym + gap));
    dk = max(dk, abs(kz.x) - 1.) + (kn - .5) * .09;
    float kc = smoothstep(.035 + sm * .3, -.035, dk) * kp * exp(-max(behind, 0.) / 16.);
    // the lip lines fan out from the mouth; the print is patchy
    float kd = (1. - .38 * smoothstep(.8, .98, abs(sin(kz.x / (abs(kz.y - ym) + .45) * 13. + kn * 3.)))) * (.62 + .48 * kn) * (1. - .45 * sm);
    col = mix(col, C0(k) * kd, kc);
    alpha = max(alpha, kc * kd);
    col += C1(k) * exp(-max(dk, 0.) * 10.) * (1. - kc) * (.18 + hold * .2 * mBeat + 1.2 * exp(-kt * 4.)) * kp;   // it lands with a soft bloom
  }
  // the mirror: a faint tinted pane with a diagonal glare drifting, seen through the thin wax
  float dg = mr.x + mr.y * .8 + .5 + .06 * sin(p.t * .23);
  col += C2(k) * exp(-dot(mr, mr) * 2.4) * (.016 + .04 * exp(-dg * dg * 25.))
    * (1. + .5 * hold * mBeat) * (1. - .75 * alpha);
  return col * (.92 + hold * (.05 + .15 * mBeat) + .06 * mKick) * (1. - smoothstep(.85, 1.25, wp));   // a soft pulse; the wipe clears it all
}`

export const fx = {
  pl_lipstick: {
    about: 'Lipstick on a mirror: "Pink Lips" (always these words, not recipe.text) written in a confident script, stroke by stroke: a waxy, slightly see-through line with a soft ragged edge, drag streaks, a satin sheen down its middle and a little shimmer, signed with a small kiss print, over a faint mirror sheen with a drifting diagonal glare. '
      + 'MODE = the sign of write. write > 0 = WRITE: the phrase is written over that many seconds from the cue start (P, then "ink" in one stroke, the i dot after the word, "Lips", its dot; the pen slows into tight turns and lifts between strokes; strokes done at .93 x write, the kiss is pressed on at .965 x write with a soft bloom; fresh wax shines wet and the glow is hot at the pen, flaring on kicks), then it HOLDS. '
      + 'write = 0 = HOLD: fully written from the cue start. Held writing glows and pulses softly on the beat and breathes with the vocal, a gloss gleam runs along the letters in writing order once a bar, the shimmer flecks twinkle on the hi-hats. '
      + 'write < 0 = WIPE (transitions): starts written, then a hand swipes it away left to right over |write| seconds, dragging the wax into a streaky smear; all clear by 1.25 x |write|. Chain WRITE/HOLD -> WIPE with the same size/x/y/colours, the wipe cue starting .2 s before the other ends (fadeOut .2 / fadeIn .2). '
      + 'size = width of the phrase as a fraction of the surface box width: > 0 = two lines ("Pink" over a staggered "Lips", height 1.14 x width), < 0 = one line (height .38 x width). x, y = centre of the phrase in the surface box (0..1, y down, like sign). '
      + 'Placements checked on s12: wall1 size .6 x .5 y .45 (its lower right is hidden below y 670 px, keep the phrase above it); slab size -.85 x .5 y .5; wall3 below the slab size -.4 x .5 y .76 (the wall3 is only a frame: a 117 px strip under the slab). '
      + 'Colours: 1 the lipstick (#e0115f or #ff0a78), 2 glow and gloss (#ff5ec4), 3 the mirror tint (#ffd1e8; #000000 = no mirror).',
    suits: ['wall1', 'slab', 'wall3'],
    params: {size: .6, x: .5, y: .45, write: 7.06},
    glsl: GLSL,
  },
}
