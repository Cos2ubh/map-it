// VENDORED from shows/more-than-you-know/fx.js by effects/kit/vendor.mjs: don't edit here (the kit's GLSL renames happen in the kit modules).
// "More Than You Know" (Axwell Λ Ingrosso): the show's own effects, prefix mtyk_. Stadium architecture of
// light: a floating wireframe Λ prism with real perspective, its shatter into a laser fan, a hall of Λ arches
// you fly through, laser-drawn vector type, and tungsten blinders. Same contract as effects/catalog.js:
// vec3 fx_<name>(Px p, int k); params in cp[k], colours C0/C1/C2, the cue's clock in cA[k].y, its source in cA[k].zw.
//
// Anchors: params.anchor is a surface id (index.js turns a name like "wall1" into the id from the layout);
// the effect reads that surface's box from boxes[], so it follows the room after a rescan. -1 = the surface
// being drawn.
import * as T from 'three'

// helpers every mtyk_ effect shares, compiled once however many of the effects a recipe uses
const LIB = `
#ifndef MTYK_LIB
#define MTYK_LIB
vec3 mtykRot(vec3 v, vec2 r) {                  // yaw about y, then pitch about x
  float a = cos(r.x), b = sin(r.x);
  v = vec3(a * v.x + b * v.z, v.y, a * v.z - b * v.x);
  a = cos(r.y); b = sin(r.y);
  return vec3(v.x, a * v.y - b * v.z, b * v.y + a * v.z);
}
// the prism's pose: a slow turn that ratchets forward on every beat, looked at from slightly below
vec2 mtykPose(float t, float spin) {
  return vec2(.6 + spin * (.2 * t + .16 * (floor(mBeatN) + smoothstep(0., .3, fract(mBeatN)))), -.3 + .06 * sin(t * .41));
}
// the Λ prism: 0-2 front triangle (apex, left foot, right foot), 3-5 the back one
vec3 mtykVert(int i) {
  int j = i - (i / 3) * 3;
  vec3 o = j == 0 ? vec3(0., 1., 0.) : vec3(j == 1 ? -.8 : .8, -.62, 0.);
  return o + vec3(0., 0., i < 3 ? -.32 : .32);
}
float mtykSeg(vec2 p, vec2 a, vec2 b, out float h) {
  vec2 pa = p - a, ba = b - a;
  h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0., 1.);
  return length(pa - ba * h);
}
vec2 mtykGlow(float d, float w) { return vec2(exp(-d * d / (w * w)), exp(-d / (w * 5.))); }   // white core, coloured bloom
float mtykTri(vec2 p, vec2 a, vec2 b, vec2 c) {     // 1 inside the triangle abc, either winding
  vec3 e = vec3((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x),
                (c.x - b.x) * (p.y - b.y) - (c.y - b.y) * (p.x - b.x),
                (a.x - c.x) * (p.y - c.y) - (a.y - c.y) * (p.x - c.x));
  return (all(greaterThanEqual(e, vec3(0.))) || all(lessThanEqual(e, vec3(0.)))) ? 1. : 0.;
}
vec4 mtykBox(Px p, float id) { return id < -.5 ? p.box : boxes[int(id + .5)]; }
float mtykLam(vec3 n) { return max(dot(normalize(n), normalize(vec3(-.5, .7, -.55))), 0.); }   // key light, upper left front
#endif
`

export const fx = {
  mtyk_prism: {
    about: 'A floating wireframe Λ prism in real perspective: hidden edges dashed, glass faces shaded by a key light, turning a notch on every beat. build > 0 draws it edge by edge with a laser from the source over that many seconds; build < 0 flies it at you.',
    suits: ['all'], source: 'hero',
    params: {size: .62, spin: .5, build: 0, anchor: -1},
    glsl: LIB + `
vec3 mtykEdge(vec2 P, vec3 a, vec3 b, float vis, float g, float zc, float ws, inout vec2 tip) {
  if (g <= 0.) return vec3(0.);
  vec2 e = b.xy - a.xy, bb = a.xy + e * g;
  float h, d = mtykSeg(P, a.xy, bb, h);
  float z = mix(a.z, b.z, h * g);
  float w = clamp(1.6 * zc / max(z, .2), .9, 7.) * ws, depth = clamp(1. + (zc - z) * .5, .3, 1.7);
  float dash = vis > .5 ? 1. : .22 * step(.5, fract(h * g * length(e) / 11.));
  if (g < 1.) tip = bb;
  return vec3(mtykGlow(d, w) * depth * dash, 0.);
}
vec3 fx_mtyk_prism(Px p, int k) {
  vec4 B = mtykBox(p, cp[k].w);
  float T = cA[k].y, build = cp[k].z;
  float R = min(B.z, B.w) * cp[k].x * (1. + .03 * mKick);
  vec2 C = B.xy + vec2(0., -B.w * .1 + sin(p.t * .8) * R * .04);
  float prog = build > 0. ? 9. * pow(clamp(T / build, 0., 1.), 1.2) : 9.;
  float dive = build < 0. ? pow(clamp(T / -build, 0., 1.), 2.4) : 0.;
  float zc = 3.2 - 2.95 * dive, f = R * 3.2, ws = clamp(R / 180., .4, 1.);   // small prisms get finer lines
  if (build == 0. && length(p.P - C) > R * 2.4) return vec3(0.);
  vec2 pose = mtykPose(p.t, cp[k].y);
  vec3 s[6];                                     // screen x, y and view depth of each corner
  for (int i = 0; i < 6; i++) {
    vec3 v = mtykRot(mtykVert(i), pose);
    v.z += zc;
    s[i] = vec3(C + f * vec2(v.x, -v.y) / max(v.z, .06), v.z);
  }
  // which faces look at the camera (outward normal against the view ray)
  vec3 nF = mtykRot(vec3(0., 0., -1.), pose);
  vec3 vF = mtykRot(mtykVert(0), pose) + vec3(0., 0., zc), vB = mtykRot(mtykVert(3), pose) + vec3(0., 0., zc);
  float fF = step(dot(nF, vF), 0.), fB = step(0., dot(nF, vB));
  vec3 nS[3]; float fS[3];
  for (int i = 0; i < 3; i++) {
    int j = i == 2 ? 0 : i + 1;
    vec3 e = mtykVert(j) - mtykVert(i);
    nS[i] = mtykRot(vec3(e.y, -e.x, 0.), pose);
    fS[i] = step(dot(nS[i], mtykRot(mtykVert(i), pose) + vec3(0., 0., zc)), 0.);
  }
  vec3 acc = vec3(0.);
  vec2 tip = vec2(-1e4);
  float nodes = 0., fill = 0.;
  int ni = 3 - int(step(1e6, p.t));        // a run-time bound: a real loop instead of 3 unrolled heavy copies
  for (int i = 0; i < ni; i++) {
    int j = i == 2 ? 0 : i + 1, h = i == 0 ? 2 : i - 1;
    float fi = float(i);
    acc += mtykEdge(p.P, s[i], s[j], max(fF, fS[i]), clamp(prog - fi, 0., 1.), zc, ws, tip);              // front Λ
    acc += mtykEdge(p.P, s[i], s[i + 3], max(fS[i], fS[h]), clamp(prog - 3. - fi, 0., 1.), zc, ws, tip);   // depth rails
    acc += mtykEdge(p.P, s[i + 3], s[j + 3], max(fB, fS[i]), clamp(prog - 6. - fi, 0., 1.), zc, ws, tip);  // back
    float vf = max(fF, max(fS[i], fS[h])), vb = max(fB, max(fS[i], fS[h]));
    vec2 df = p.P - s[i].xy, db = p.P - s[i + 3].xy;
    float wf = 2.2 * ws * zc / max(s[i].z, .2), wb = 2.2 * ws * zc / max(s[i + 3].z, .2);
    nodes += exp(-dot(df, df) / (wf * wf)) * (.35 + .65 * vf) + exp(-dot(db, db) / (wb * wb)) * (.2 + .6 * vb);
    // glass faces: the sides that face us, shaded by the key light
    vec2 a2 = s[i].xy, b2 = s[j].xy, c2 = s[j + 3].xy, d2 = s[i + 3].xy;
    fill += fS[i] * max(mtykTri(p.P, a2, b2, c2), mtykTri(p.P, a2, c2, d2)) * (.25 + .75 * mtykLam(nS[i]));
  }
  fill += fF * mtykTri(p.P, s[0].xy, s[1].xy, s[2].xy) * (.25 + .75 * mtykLam(nF));
  fill += fB * mtykTri(p.P, s[3].xy, s[4].xy, s[5].xy) * (.25 + .75 * mtykLam(-nF));
  fill *= smoothstep(8.6, 9., prog);
  float band = dot((p.P - C) / R, vec2(.86, .5)) - (fract(p.t * .11) * 3.6 - 1.8);
  float sheen = exp(-band * band * 14.);
  float weld = build > 0. && prog < 9. ? exp(-fract(prog) * 7.) * step(1., prog) : 0.;   // each edge locks with a flash
  float pulse = (.8 + .35 * mKick + .12 * mBeat + .5 * weld) * (1. - smoothstep(.75, 1., dive));
  vec3 c = C0(k) * acc.x * 1.3 + C1(k) * acc.y * .95 + C1(k) * fill * (.08 + .05 * mBeat) + mix(C1(k), C0(k), .5) * fill * sheen * .3
         + mix(C0(k), C2(k), .35) * nodes * (.9 + .8 * mHat);
  if (build > 0. && prog < 9. && tip.x > -1e3) {   // the laser drawing it, out of the source
    vec2 E = cA[k].zw;
    float h, d = mtykSeg(p.P, E, tip, h);
    vec2 g = mtykGlow(d, 1.2);
    c += C0(k) * g.x * 1.1 + C1(k) * g.y * .8 + C0(k) * exp(-dot(p.P - E, p.P - E) / 60.) * 1.5
       + C0(k) * exp(-dot(p.P - tip, p.P - tip) / 25.) * 2.;
  }
  return c * pulse;
}`},

  mtyk_burst: {
    about: 'The prism shatters: eight glass shards fly apart (some straight at you), glowing hot and cooling to ice, each trailing a laser beam; then the beams are a laser fan out of the same point, scissoring on the beat and switching pattern every bar.',
    suits: ['all'],
    params: {seconds: 2.6, size: .62, spin: .5, anchor: -1},
    glsl: LIB + `
vec3 mtykSpin(vec3 v, vec3 ax, float a) { float c = cos(a), s = sin(a); return v * c + cross(ax, v) * s + ax * dot(ax, v) * (1. - c); }
vec3 fx_mtyk_burst(Px p, int k) {
  vec4 B = mtykBox(p, cp[k].w);
  float T = cA[k].y, dur = max(.8, cp[k].x), R = min(B.z, B.w) * cp[k].y, f = R * 3.2;
  vec2 C = B.xy + vec2(0., -B.w * .1 + sin(p.t * .8) * R * .04);
  vec2 pose = mtykPose(p.t, cp[k].z);
  float Tc = min(T, dur * 1.2), shardA = 1. - smoothstep(dur * .5, dur, T);
  float beamOn = smoothstep(.12, .9, T), sweep = smoothstep(dur * .7, dur * 1.6, T);
  float bar = mod(floor(mBeatN / 4.), 4.);
  vec2 q = p.P - C;
  vec2 acc = vec2(0.), hot = vec2(0.);
  float fill = 0.;
  int nj = 8 - int(step(1e6, p.t));        // a run-time bound: D3D keeps a real loop instead of unrolling 8 heavy copies
  for (int j = 0; j < nj; j++) {
    ivec3 tr = j == 0 ? ivec3(0, 1, 2) : j == 1 ? ivec3(3, 5, 4) : j == 2 ? ivec3(0, 1, 4) : j == 3 ? ivec3(0, 4, 3)
             : j == 4 ? ivec3(1, 2, 5) : j == 5 ? ivec3(1, 5, 4) : j == 6 ? ivec3(2, 0, 3) : ivec3(2, 3, 5);
    vec3 a = mtykVert(tr.x), b = mtykVert(tr.y), d3 = mtykVert(tr.z), g = (a + b + d3) / 3.;
    float fj = float(j), h1 = hash(vec2(fj, 1.3)), h2 = hash(vec2(fj, 7.9)), h3 = hash(vec2(fj, 4.1));
    vec3 dir = normalize(g * vec3(1., 1., 1.4) + (vec3(h1, h2, h3) - .5) * .9);
    float fly = (1.2 + 1.4 * h2) * (1. - exp(-Tc * 2.2)) + Tc * .15;
    vec3 off = dir * fly, ax = normalize(vec3(h3, h1, h2) - .5 + 1e-3);
    float ang = (h1 - .5) * 9. * (1. - exp(-Tc * 1.3)), toward = step(.5, h3) * fly * .8;
    vec3 gv = mtykRot(g + off, pose) + vec3(0., 0., 3.2 - toward);
    vec2 S = C + f * vec2(gv.x, -gv.y) / max(gv.z, .3);
    // the beam this shard leaves: from the centre through the shard, then it settles into a fan spread across
    // the room (to the left of the wall1) that scissors on the beat
    float even = mod(fj, 2.), lit = bar == 1. ? even : bar == 3. ? 1. - even : 1.;
    float fa = radians(98. + fj * 23.) + sweep * .3 * sin(mBeatN * 1.5708 + fj * .9) * (even * 2. - 1.);
    vec2 bd = normalize(mix(normalize(S - C + vec2(1e-3)), vec2(cos(fa), sin(fa)), sweep) + 1e-4);
    float along = dot(q, bd), across = abs(q.x * bd.y - q.y * bd.x);
    if (along > 0.) {
      float haze = .65 + .35 * noise(vec2(along * .012 - p.t * 3., fj * 7.));
      acc += mtykGlow(across, 1.3 + along * .002) * beamOn * mix(1., lit, sweep) * haze * exp(-along / 2400.) * smoothstep(0., 50., along);
    }
    // the shard itself
    if (shardA > 0. && gv.z > .35 && length(p.P - S) < f * 1.2 / gv.z + 24.) {
      vec3 base = g + off, va = mtykRot(base + mtykSpin(a - g, ax, ang), pose), vb = mtykRot(base + mtykSpin(b - g, ax, ang), pose),
           vc = mtykRot(base + mtykSpin(d3 - g, ax, ang), pose);
      va.z += 3.2 - toward; vb.z += 3.2 - toward; vc.z += 3.2 - toward;
      vec2 A = C + f * vec2(va.x, -va.y) / max(va.z, .3), Bp = C + f * vec2(vb.x, -vb.y) / max(vb.z, .3), Cp = C + f * vec2(vc.x, -vc.y) / max(vc.z, .3);
      float h, w = clamp(1.8 * 3.2 / gv.z, 1., 6.);
      vec2 e = mtykGlow(mtykSeg(p.P, A, Bp, h), w) + mtykGlow(mtykSeg(p.P, Bp, Cp, h), w) + mtykGlow(mtykSeg(p.P, Cp, A, h), w);
      hot += e * shardA;
      fill += mtykTri(p.P, A, Bp, Cp) * (.3 + .7 * abs(dot(normalize(cross(vb - va, vc - va)), normalize(vec3(-.5, .7, -.55))))) * shardA;
    }
  }
  vec3 cool = mix(C2(k), C1(k), smoothstep(.1, 1.3, T));             // the shards cool from hot to ice
  float flare = exp(-dot(q, q) / 320.) * 1.6 + exp(-abs(q.y) / 2.2) * exp(-abs(q.x) / (R * 1.4)) * .55;
  vec3 c = C0(k) * hot.x * 1.4 + cool * hot.y * 1.1 + cool * fill * .16
         + C0(k) * acc.x * 1.1 + C1(k) * acc.y * .75
         + mix(C0(k), C1(k), .3) * flare * beamOn * (.6 + .7 * mKick)
         + mix(C0(k), C2(k), .4) * exp(-T * 3.5) * exp(-length(q) / (R * .55)) * 1.1;   // the flash as it breaks
  return c * (.8 + .4 * mKick);
}`},

  mtyk_hall: {
    about: 'Anamorphic depth: the surface becomes a hall of Λ arches on a laser-grid floor, and you fly through it, one arch per beat with a surge on each kick (speed = arches per beat). Every bar arch can glow warm.',
    suits: ['wall1', 'wall3'],
    params: {speed: 1, size: .7, warm: 0, anchor: -1},
    glsl: LIB + `
vec3 fx_mtyk_hall(Px p, int k) {
  // two halls in one cue (one compiled copy): anchor = a1 + 1000 (a2 + 1), size = s1 + 100 round(10 s2) (index.js
  // packs them from params anchor2 / size2); pixels on a1's surface use the first hall, the rest the second
  float an = cp[k].w, sz = cp[k].y;
  if (an > 999.) {
    float a2 = floor(an / 1000.) - 1., a1 = an - (a2 + 1.) * 1000.;
    bool first = abs(float(p.id) - a1) < .5;
    an = first ? a1 : a2; sz = first ? mod(sz, 100.) : floor(sz / 100.) * .1;
  }
  vec4 B = mtykBox(p, an);
  vec2 q = p.P - (B.xy + vec2(0., -B.w * .1));
  float f = min(B.z, B.w) * sz, sp = .5, n = mBeatN * cp[k].x;
  float travel = sp * (floor(n) + mix(fract(n), 1. - pow(1. - fract(n), 3.), .75));
  const float Ha = 1., Hf = .75, Wf = 1.1;
  float K = (Hf + Ha) / Wf, rq = length(q);
  vec2 acc = vec2(0.);
  float warm = 0.;
  // the arches: the one whose leg runs through this pixel, snapped to the nearest real arch
  float s = (abs(q.x) * K - q.y) / Ha;
  if (s > 0.) {
    float z = f / s, nn = floor((z + travel) / sp + .5), zn = nn * sp - travel;
    if (zn > .1 && q.y < Hf * f / zn + 2.) {
      float d = abs(s - f / zn) * Ha / sqrt(1. + K * K);
      float down = step(mod(nn - 1., 4.), .5);                      // the arch that reaches you on the downbeat
      vec2 g = mtykGlow(d, 1.1 + 1.4 / zn) * exp(-zn * .3) * smoothstep(.1, .45, zn) * (1. + .5 * down * mKick);
      acc += g; warm += g.y * down;
    }
  }
  // the floor: a line at each arch's feet and five rails running to the vanishing point
  if (q.y > 0.) {
    float zf = Hf * f / q.y, nn = floor((zf + travel) / sp + .5), zn = nn * sp - travel;
    if (zn > .1) {
      float xr = Wf * f / zn;
      acc += mtykGlow(abs(q.y - Hf * f / zn), .9 + 1. / zn) * exp(-zn * .3) * smoothstep(.1, .45, zn) * smoothstep(xr + 3., xr - 3., abs(q.x)) * .75;
    }
    float xw = q.x * Hf / q.y, xs = clamp(floor(xw / (Wf * .5) + .5), -2., 2.) * Wf * .5;
    float d = abs(q.x - xs * q.y / Hf) / sqrt(1. + xs * xs / (Hf * Hf));
    acc += mtykGlow(d, .9) * exp(-zf * .22) * .6;
  } else acc += mtykGlow(abs(q.x), .9) * smoothstep(0., f * .5, -q.y) * .5;   // the ridge
  vec3 c = C0(k) * acc.x * 1.15 + mix(C1(k), C2(k), clamp(warm * cp[k].z * 3., 0., 1.)) * acc.y * 1.;
  c += C1(k) * exp(-rq / (f * .1)) * (.35 + .5 * mKick);            // light at the end of the hall
  return c * (.8 + .3 * mBeat);
}`},

  mtyk_type: {
    about: "Laser-projector type: the show's words (recipe.text) drawn stroke by stroke by a beam head, then held, with a spark retracing the whole text once a bar. One line or two; draw = seconds to draw it all.",
    suits: ['wall3', 'wall1'],
    params: {y: .5, width: .8, lines: 1, draw: 4},
    glsl: LIB + `
uniform vec4 mtykGly[64];   // glyph strokes (x0, y0, x1, y1); a glyph is 4 wide and 6 tall, y down (index.js fills these)
uniform vec4 mtykChr[24];   // per character: first stroke, stroke count, strokes drawn before it, 0
uniform vec4 mtykTxt;       // line 1 length, line 2 start, line 2 length, total strokes
// one character's strokes at lc (glyph units): x white core, y bloom, z beam head + retrace spark
vec3 mtykGlyph(vec2 lc, vec4 ch, float sc, float w, float T, float per, float scan) {
  vec3 r = vec3(0.);
  int ns = int(ch.y);                       // a run-time bound: a real loop, not 8 unrolled copies
  for (int i = 0; i < ns; i++) {
    vec4 sg = mtykGly[int(ch.x) + i];
    float o = ch.z + float(i), g = clamp((T - o * per) / per, 0., 1.);
    if (g <= 0.) break;
    vec2 b = mix(sg.xy, sg.zw, g);
    float h, d = mtykSeg(lc, sg.xy, b, h) * sc;
    r.xy += vec2(exp(-d * d / (w * w)), exp(-d / (w * 3.5)));
    vec2 db = (lc - b) * sc;
    if (g < 1.) r.z += exp(-dot(db, db) / 14.) * 2.5;                   // the beam head drawing
    float q = o + h * g - scan;
    r.z += exp(-q * q * 30.) * exp(-d * d / (w * w * 2.)) * .9;         // the retrace spark
  }
  return r;
}
vec3 fx_mtyk_type(Px p, int k) {
  float two = step(1.5, cp[k].z), cw = 5.4, lh = 9.5;
  float all_ = mtykTxt.y + mtykTxt.z, maxLen = two > .5 ? max(mtykTxt.x, mtykTxt.z) : all_;
  float wpx = cp[k].y * 2. * p.box.z, sc = wpx / (maxLen * cw - 1.4);
  float lines = 1. + two, hU = lines * lh - 3.5;
  vec2 org = vec2(p.box.x - wpx * .5, p.box.y - p.box.w + cp[k].x * 2. * p.box.w - hU * sc * .5);
  vec2 u = (p.P - org) / sc;
  float pad = 36. / sc;                                                  // how far the glow reaches, in glyph units
  if (u.y < -pad || u.y > hU + pad || u.x < -pad || u.x > maxLen * cw + pad) return vec3(0.);
  // the nearest character (cells centred on the glyphs, clamped to the text), plus its nearer neighbour, so the
  // glow is continuous across cell edges instead of sitting in boxes
  float row = clamp(floor((u.y + 1.75) / lh), 0., lines - 1.);
  float len = two > .5 ? (row > .5 ? mtykTxt.z : mtykTxt.x) : all_, off = (maxLen - len) * cw * .5, first = row > .5 ? mtykTxt.y : 0.;
  float x = u.x - off, col = clamp(floor((x + .7) / cw), 0., len - 1.), lx = x - col * cw, nb = lx < 2. ? col - 1. : col + 1.;
  vec2 lc = vec2(lx, u.y - row * lh);
  float T = cA[k].y, N = max(mtykTxt.w, 1.), per = max(cp[k].w, .1) / N, scan = fract(mBeatN * .25) * N;
  float w = clamp(sc * .16, 1.1, 2.6);
  vec3 r = mtykGlyph(lc, mtykChr[int(first + col)], sc, w, T, per, scan);
  if (nb >= 0. && nb < len) r += mtykGlyph(lc + vec2((col - nb) * cw, 0.), mtykChr[int(first + nb)], sc, w, T, per, scan);
  if (two > .5) r.y *= row < .5 ? smoothstep(7.75, 6.1, lc.y) : smoothstep(-1.75, -.1, lc.y);   // two lines: the glow tapers to 0 between them, no seam
  return (C0(k) * r.x * 1.3 + C1(k) * r.y * .9 + C2(k) * r.z) * (.85 + .3 * mKick);
}`},

  mtyk_blinder: {
    about: 'Tungsten blinders: a grid of lamp heads on the surface that slam white on a hit and cool through amber to ember (mode 0: a hit at the cue start and on big kicks; 1: a warm singalong glow breathing with the vocal; 2: rows chasing up on the half beat).',
    suits: ['wall4', 'wall2', 'ledge1', 'ledge2'],
    params: {cols: 1, rows: 6, size: .8, mode: 0},
    glsl: LIB + `
vec3 fx_mtyk_blinder(Px p, int k) {
  float ny = max(1., floor(cp[k].y + .5));
  float nx = cp[k].x > .5 ? floor(cp[k].x + .5) : max(1., floor(p.box.z * ny / p.box.w + .5));   // cols 0: square cells, so one cue fits both wall4 and wall2
  vec2 g = clamp(p.bp, 0., .999) * vec2(nx, ny), i = floor(g), cell = 2. * p.box.zw / vec2(nx, ny);
  vec2 d = (fract(g) - .5) * cell;
  float r = min(cell.x, cell.y) * .5 * cp[k].z, dist = length(d), T = cA[k].y, mode = cp[k].w, lamp = i.y * nx + i.x;
  vec2 lc = p.box.xy - p.box.zw + (i + .5) * cell;
  if (surfAt(lc) != p.id || surfAt(lc - vec2(r * .8, 0.)) != p.id || surfAt(lc + vec2(r * .8, 0.)) != p.id) return vec3(0.);   // a lamp hidden behind something: no lamp
  float I;
  if (mode < .5) I = max(exp(-T * 1.4), mBig * .85);
  else if (mode < 1.5) I = .3 + .3 * mVocal + .1 * sin(p.t * 1.6 + lamp * 1.3);
  else I = exp(-mod(mBeatN * 2. - (ny - 1. - i.y), ny) * 1.1);
  vec3 hot = I < .5 ? mix(C2(k), C1(k), I * 2.) : mix(C1(k), C0(k), I * 2. - 1.);
  float lens = smoothstep(r, r * .86, dist), fil = exp(-dist * dist / (r * r * .1)), halo = exp(-dist / (r * .8));
  float rim = exp(-pow((dist - r * 1.1) / 1.6, 2.));
  return hot * (lens * (.012 + .85 * I * I) + fil * I * 1.4 + halo * I * .55) + C1(k) * rim * (.03 + .22 * I);
}`},
}

// ---- the laser font for mtyk_type: straight strokes in a 4 x 6 box, y down; A is drawn as Λ ----
const GLYPHS = {
  M: [[0, 6, 0, 0], [0, 0, 2, 3.4], [2, 3.4, 4, 0], [4, 0, 4, 6]],
  O: [[1, 0, 3, 0], [3, 0, 4, 1], [4, 1, 4, 5], [4, 5, 3, 6], [3, 6, 1, 6], [1, 6, 0, 5], [0, 5, 0, 1], [0, 1, 1, 0]],
  R: [[0, 6, 0, 0], [0, 0, 3, 0], [3, 0, 4, 1], [4, 1, 4, 2], [4, 2, 3, 3], [3, 3, 0, 3], [2, 3, 4, 6]],
  E: [[4, 0, 0, 0], [0, 0, 0, 6], [0, 6, 4, 6], [0, 3, 3, 3]],
  T: [[0, 0, 4, 0], [2, 0, 2, 6]],
  H: [[0, 0, 0, 6], [4, 0, 4, 6], [0, 3, 4, 3]],
  A: [[0, 6, 2, 0], [2, 0, 4, 6]],
  N: [[0, 6, 0, 0], [0, 0, 4, 6], [4, 6, 4, 0]],
  Y: [[0, 0, 2, 3], [4, 0, 2, 3], [2, 3, 2, 6]],
  U: [[0, 0, 0, 5], [0, 5, 1, 6], [1, 6, 3, 6], [3, 6, 4, 5], [4, 5, 4, 0]],
  K: [[0, 0, 0, 6], [4, 0, 0, 3.6], [1.4, 2.34, 4, 6]],
  W: [[0, 0, 1, 6], [1, 6, 2, 2.4], [2, 2.4, 3, 6], [3, 6, 4, 0]],
  I: [[2, 0, 2, 6]], L: [[0, 0, 0, 6], [0, 6, 4, 6]], V: [[0, 0, 2, 6], [2, 6, 4, 0]],
}

// The uniforms mtyk_type reads, for a text like "MORE THAN YOU KNOW" (split into two lines at the middle space).
export function typeUniforms(text = '') {
  text = text.toUpperCase().slice(0, 24)
  const seg = [], first = {}
  for (const ch of new Set(text)) if (GLYPHS[ch] && seg.length + GLYPHS[ch].length <= 64) { first[ch] = seg.length; seg.push(...GLYPHS[ch]) }
  let drawn = 0
  const chr = [...text].map(ch => {
    const n = first[ch] === undefined ? 0 : GLYPHS[ch].length, v = [first[ch] ?? 0, n, drawn, 0]
    drawn += n
    return v
  })
  const spaces = [...text].map((c, i) => c === ' ' ? i : -1).filter(i => i >= 0)
  const mid = spaces.length ? spaces.reduce((a, b) => Math.abs(b - text.length / 2) < Math.abs(a - text.length / 2) ? b : a) : text.length
  const V = a => new T.Vector4(...a)
  return {
    mtykGly: {value: Array.from({length: 64}, (_, i) => V(seg[i] ?? [0, 0, 0, 0]))},
    mtykChr: {value: Array.from({length: 24}, (_, i) => V(chr[i] ?? [0, 0, 0, 0]))},
    mtykTxt: {value: V([mid, Math.min(mid + 1, text.length), Math.max(0, text.length - mid - 1), drawn])},
  }
}
