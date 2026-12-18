// The effects library. Each effect is a GLSL function  vec3 fx_<name>(Px p, int k)  that lights one
// pixel of one surface for cue k. It reads its four parameters from cp[k], its colours from
// C0(k)/C1(k)/C2(k) or pal(k, x), the cue's own clock from cA[k].y and its source point from cA[k].zw,
// and the music from the m* uniforms (see core.js). Effects are additive; compose.js sums the cues.
//
// "suits" names the surfaces an effect was designed for (any surface works); "params" are defaults.
// Many effects are lifted from the hand-made shows in shows/ and generalised to any room.
export const catalog = {
  // ---------- washes and textures ----------
  glow: {
    about: 'A soft colour wash that breathes with the music.', suits: ['all'],
    params: {speed: 1, react: .6, spread: .3, _: 0},
    glsl: `vec3 fx_glow(Px p, int k) {
  float b = .3 + cp[k].y * mEnergy + .25 * mBeat;
  return pal(k, p.t * .03 * cp[k].x + (p.bp.x + p.bp.y) * cp[k].z) * b * (.55 + .6 * p.detail);
}`},
  relight: {
    about: 'Re-lights the surface with its own real texture, tinted.', suits: ['all'],
    params: {amount: 1, _: 0, __: 0, ___: 0},
    glsl: `vec3 fx_relight(Px p, int k) {
  return mix(C0(k), C1(k), p.app) * (p.app * .8 + p.detail * .6) * (.4 + .8 * mEnergy) * cp[k].x;
}`},
  ink: {
    about: 'Ink blooming in silk: slow domain-warped clouds.', suits: ['curtain', 'leftwall', 'marble'],
    params: {scale: 3, speed: 1, _: 0, __: 0},
    glsl: `vec3 fx_ink(Px p, int k) {
  vec2 q = p.bp * cp[k].x * vec2(p.box.z / max(p.box.w, 1.), 1.);
  float s = p.t * .05 * cp[k].y;
  vec2 w = vec2(fbm(q + s), fbm(q + vec2(5.2, 1.3) - s));
  float n = fbm(q + 3. * w + vec2(s * 2., 0.));
  return pal(k, n * 1.2 + s * .3) * smoothstep(.25, .9, n) * (.5 + .9 * mEnergy + .4 * mBeat);
}`},
  plasma: {
    about: 'Classic flowing plasma across the room.', suits: ['all'],
    params: {scale: 1, speed: 1, _: 0, __: 0},
    glsl: `vec3 fx_plasma(Px p, int k) {
  vec2 q = p.P / (200. * max(.2, cp[k].x));
  float s = p.t * .3 * cp[k].y;
  float v = sin(q.x + s) + sin(q.y * 1.3 - s) + sin((q.x + q.y) * .7 + s * 1.7) + sin(length(q - vec2(5., 3.)) * 1.5 - s);
  return pal(k, v * .125 + .5 + s * .05) * (.35 + .5 * mEnergy + .4 * mBeat);
}`},
  aurora: {
    about: 'Northern lights: ribbons rising up a wall.', suits: ['curtain', 'leftwall', 'pillar'],
    params: {speed: 1, _: 0, __: 0, ___: 0},
    glsl: `vec3 fx_aurora(Px p, int k) {
  vec2 b = p.bp;
  float s = p.t * .1 * cp[k].x;
  float x = b.x * 3. + fbm(vec2(b.x * 2., s)) * 1.5;
  float ribbon = pow(.5 + .5 * sin(x * 6.2832 + s * 3.), 4.) * smoothstep(1., .15, b.y) * (.6 + .4 * fbm(vec2(b.x * 8., b.y * 2. - s * 2.)));
  return pal(k, b.x + s * .2) * ribbon * (.6 + 1.2 * mMid);
}`},
  waves: {
    about: 'A sea with a rolling waterline and foam crests.', suits: ['curtain'],
    params: {scale: 1, speed: 1, level: .45, _: 0},
    glsl: `vec3 fx_waves(Px p, int k) {
  float y = p.bp.y, x = p.bp.x * cp[k].x * (p.box.z / max(p.box.w, 1.));
  float s = p.t * cp[k].y;
  float h = cp[k].z + .06 * sin(x * 6. + s) + .04 * sin(x * 13. - s * 1.7) - .08 * mLow;
  float sea = smoothstep(h - .01, h + .02, y);
  float crest = exp(-pow((y - h) * 70., 2.));
  float caustic = pow(noise(vec2(x * 9., y * 9. - s)), 3.);
  return (mix(C0(k), C1(k), clamp((y - h) * 2., 0., 1.)) * (.5 + caustic) * sea + C2(k) * crest * (1. + 2. * mBeat)) * (.6 + .6 * mEnergy);
}`},
  kaleido: {
    about: 'A turning kaleidoscope.', suits: ['curtain', 'tv', 'marble'],
    params: {mirrors: 8, speed: 1, _: 0, __: 0},
    glsl: `vec3 fx_kaleido(Px p, int k) {
  vec2 q = (p.bp - .5) * vec2(p.box.z / max(p.box.w, 1.), 1.);
  float r = length(q), a = atan(q.y, q.x);
  float seg = 6.2832 / max(3., floor(cp[k].x));
  a = abs(mod(a + p.t * .1 * cp[k].y, seg) - seg * .5);
  vec2 z = vec2(cos(a), sin(a)) * r * 3.;
  float f = fbm(z * 2. + p.t * .2) + .5 * sin(r * 20. - p.t * 2. - mBeatN * 1.5);
  return pal(k, f * .7 + r - p.t * .05) * smoothstep(.1, .9, f) * (.6 + .9 * mEnergy + .5 * mBeat);
}`},
  glass: {
    about: 'Stained glass: lead lines and cells that flash on the snare.', suits: ['all'],
    params: {cell: 60, _: 0, __: 0, ___: 0},
    glsl: `vec3 fx_glass(Px p, int k) {
  vec2 g = p.P / max(20., cp[k].x), i = floor(g), f = fract(g), id = vec2(0.);
  float d1 = 9., d2 = 9.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(float(x), float(y)), r = o + vec2(hash(i + o), hash(i + o + 7.3)) - f;
    float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; id = i + o; } else if (d < d2) d2 = d;
  }
  float lead = smoothstep(0., .06, sqrt(d2) - sqrt(d1));
  float flash = mSnare * step(.5, hash(id + floor(p.t * 4.)));
  return pal(k, hash(id + floor(mBeatN * .25))) * lead * (.35 + .5 * mEnergy + 1.2 * flash);
}`},
  jali: {
    about: 'A carved jali lattice whose stars glow in turn.', suits: ['cabinet', 'ps', 'shelf1', 'shelf2'],
    params: {cell: 34, speed: 2, _: 0, __: 0},
    glsl: `vec3 fx_jali(Px p, int k) {
  vec2 q = p.P / max(10., cp[k].x), f = fract(q) - .5;
  float a = abs(f.x) + abs(f.y);
  float line = smoothstep(.06, 0., min(abs(a - .35), min(abs(f.x), abs(f.y)) + .05));
  float spin = .5 + .5 * sin(p.t * cp[k].y + (floor(q.x) + floor(q.y)) * .7);
  return mix(C0(k), C1(k), spin) * line * (.5 + .8 * mEnergy + .8 * mBeat);
}`},
  veins: {
    about: 'Liquid gold running through the real texture (marble veins).', suits: ['marble', 'cabinet'],
    params: {speed: 2, amount: 1.2, _: 0, __: 0},
    glsl: `vec3 fx_veins(Px p, int k) {
  float flow = .5 + .5 * sin(p.t * cp[k].x + p.detail * 18. + p.P.x * .01);
  return mix(C0(k), C1(k), flow) * pow(p.detail, 1.5) * (1. + 1.5 * mKick) * cp[k].y + C2(k) * .06;
}`},
  melt: {
    about: "Heat haze: the room's own image wobbles.", suits: ['all'],
    params: {amount: 1, _: 0, __: 0, ___: 0},
    glsl: `vec3 fx_melt(Px p, int k) {
  vec2 o = vec2(fbm(p.P * .01 + vec2(0., p.t)), fbm(p.P * .01 + vec2(4., p.t * 1.3))) - .5;
  float a = F(p.P + o * 40. * (1. + mLow)).a;
  return pal(k, a + p.t * .05) * a * (.6 + .8 * mEnergy) * cp[k].x;
}`},

  // ---------- outlines ----------
  outline: {
    about: 'A neon line along every edge, pulsing on the beat.', suits: ['all'],
    params: {width: 3, kick: 1, _: 0, __: 0},
    glsl: `vec3 fx_outline(Px p, int k) {
  float w = max(1., cp[k].x), r = smoothstep(w + 1.5, w * .3, p.edge) * realEdge(p.id, p.edge, p.P);
  float a = atan(p.P.y - p.box.y, p.P.x - p.box.x) / 6.2832;
  return pal(k, a + p.t * .1) * r * (.7 + 1.6 * mBeat + cp[k].y * mKick);
}`},
  chase: {
    about: 'Marquee bulbs chasing around the outlines.', suits: ['tv', 'all'],
    params: {bulbs: 24, speed: .5, _: 0, __: 0},
    glsl: `vec3 fx_chase(Px p, int k) {
  float r = smoothstep(4.5, 1., p.edge) * realEdge(p.id, p.edge, p.P);
  float a = atan(p.P.y - p.box.y, p.P.x - p.box.x) / 6.2832 + .5;
  float n = max(4., cp[k].x), d = fract(a * n - p.t * cp[k].y - mBeatN * .25);
  float bulb = smoothstep(.45, .2, abs(d - .5));
  return mix(C0(k), C1(k), step(.5, fract(a * n * .5 - mBeatN * .5))) * bulb * r * (1.2 + mBeat);
}`},
  scan: {
    about: 'A laser line sweeps down and leaves a wireframe of the room (an opening).', suits: ['all'],
    params: {seconds: 6, grid: 8, _: 0, __: 0},
    glsl: `vec3 fx_scan(Px p, int k) {
  float T = cA[k].y, dur = max(1., cp[k].x), y = clamp(T / dur, 0., 1.2) * float(textureSize(feat, 0).y) * 2.;
  float line = exp(-pow((p.P.y - y) / 3., 2.)) * step(T, dur * 1.1);
  vec2 g = abs(fract(p.uv * cp[k].y) - .5);
  float mesh = smoothstep(.46, .5, max(g.x, g.y)) + smoothstep(4., 1., p.edge);
  float left = step(p.P.y, y) * exp(-max(0., T - dur) * .6);
  return C0(k) * line * 2.5 + C1(k) * mesh * left * .8;
}`},

  // ---------- rhythm ----------
  pulse: {
    about: 'The surface flashes its colour on each kick (or snare with "onSnare").', suits: ['all'],
    params: {amount: 1, onSnare: 0, _: 0, __: 0},
    glsl: `vec3 fx_pulse(Px p, int k) {
  float e = cp[k].y > .5 ? mSnare : mKick;
  return pal(k, mBeatN * .25) * e * (.6 + .6 * p.detail) * cp[k].x;
}`},
  strobe: {
    about: 'White strobe on snare hits. Use sparingly.', suits: ['all'],
    params: {amount: 1, tint: .2, _: 0, __: 0},
    glsl: `vec3 fx_strobe(Px p, int k) {
  return mix(vec3(1.), C0(k), cp[k].y) * pow(mSnare, 2.) * cp[k].x;
}`},
  ripples: {
    about: 'Rings rippling out from the middle of the surface, kicked by the drum.', suits: ['sofaseat', 'marble', 'curtain'],
    params: {speed: 1, rings: 3, _: 0, __: 0},
    glsl: `vec3 fx_ripples(Px p, int k) {
  float r = length((p.P - p.box.xy) / max(p.box.zw, vec2(1.)));
  float ring = pow(.5 + .5 * sin(r * cp[k].y * 6.2832 - p.t * cp[k].x * 6.), 8.);
  return pal(k, r * .5 - p.t * .1) * ring * smoothstep(1.2, .2, r) * (.2 + 1.6 * mKick + .5 * mBeat);
}`},
  heartbeat: {
    about: 'A heartbeat ring travelling across the room from a source on each kick.', suits: ['all'], source: 'sofaseat',
    params: {speed: 1.2, _: 0, __: 0, ___: 0},
    glsl: `vec3 fx_heartbeat(Px p, int k) {
  float d = length(p.P - cA[k].zw) / 1000.;
  float ring = exp(-pow((d - mKickAge * cp[k].x) * 18., 2.)) * exp(-mKickAge * 2.5);
  return pal(k, d) * ring * 2.2 * mKickS;
}`},
  eq: {
    about: 'Equaliser bars, one per frequency band.', suits: ['curtain', 'tv'],
    params: {_: 0, __: 0, ___: 0, ____: 0},
    glsl: `vec3 fx_eq(Px p, int k) {
  float i = floor(clamp(p.bp.x, 0., .999) * 12.), lvl = mBands[int(i)];
  float bar = step(1. - lvl, p.bp.y) * smoothstep(0., .08, fract(p.bp.x * 12.)) * smoothstep(1., .92, fract(p.bp.x * 12.));
  return pal(k, i / 12.) * bar * step(.25, fract(p.bp.y * 24.)) * 1.3;
}`},
  shock: {
    about: 'One big shockwave ring from a source when the cue starts (for drops).', suits: ['all'], source: 'bottle',
    params: {speed: 1.4, _: 0, __: 0, ___: 0},
    glsl: `vec3 fx_shock(Px p, int k) {
  float T = cA[k].y, d = length(p.P - cA[k].zw);
  return mix(vec3(1.), C0(k), .5) * exp(-pow((d - T * cp[k].x * 1000.) / (14. + T * 40.), 2.)) * exp(-T * 1.5) * 2.5;
}`},
  glitch: {
    about: 'Machine-gun glitch: RGB-split slices of the room on the snare.', suits: ['all'],
    params: {amount: 1, _: 0, __: 0, ___: 0},
    glsl: `vec3 fx_glitch(Px p, int k) {
  float row = floor(p.P.y / 24.), on = step(.6, hash(vec2(row, floor(p.t * 12.)))) * mSnare;
  float sh = (hash(vec2(row, floor(p.t * 20.))) - .5) * 60. * on;
  vec3 c = vec3(F(p.P + vec2(sh, 0.)).a, F(p.P).a, F(p.P - vec2(sh, 0.)).a);
  return c * (.5 + 1.5 * on) * cp[k].x + pal(k, row * .1) * on * .3;
}`},

  riser: {
    about: 'An EDM build-up: light climbs every surface from the bottom, faster and faster, stuttering into the drop.', suits: ['all'],
    params: {seconds: 16, _: 0, __: 0, ___: 0},
    glsl: `vec3 fx_riser(Px p, int k) {
  float x = clamp(cA[k].y / max(1., cp[k].x), 0., 1.), h = 1. - p.bp.y;     // build progress; height on the surface
  float fill = smoothstep(x * 1.1, x * 1.1 - .15, h);
  float stripes = .5 + .5 * sin((h * 12. - cA[k].y * (2. + 14. * x * x)) * 2.094);
  float stutter = mix(1., .35 + .65 * step(.5, fract(mBeatN * (1. + floor(x * 4.)))), x);   // 1, 2, 4, 8 flashes a beat
  return mix(C0(k), C1(k), x) * fill * (.25 + .75 * stripes) * stutter * (.3 + 1.5 * x * x);
}`},

  // ---------- particles and light ----------
  stars: {
    about: 'Twinkling stars, brighter on hi-hats.', suits: ['curtain', 'leftwall', 'all'],
    params: {cell: 14, density: 1, _: 0, __: 0},
    glsl: `vec3 fx_stars(Px p, int k) {
  vec2 g = p.P / max(4., cp[k].x), i = floor(g), f = fract(g) - .5;
  float h = hash(i), star = step(1. - cp[k].y * .06, h) * smoothstep(.14, 0., length(f));
  float tw = .5 + .5 * sin(p.t * (1. + h * 4.) + h * 60.);
  return mix(C0(k), C1(k), hash(i + 3.)) * star * tw * (1. + mHat) * 1.4;
}`},
  fireflies: {
    about: 'Fireflies drifting across the whole room.', suits: ['all'],
    params: {count: 24, amount: 1, _: 0, __: 0},
    glsl: `vec3 fx_fireflies(Px p, int k) {
  vec3 c = vec3(0.);
  int n = int(clamp(cp[k].x, 4., 40.));
  for (int i = 0; i < 40; i++) {
    if (i >= n) break;
    float fi = float(i);
    vec2 pos = vec2(hash(vec2(fi, 1.7)), hash(vec2(fi, 9.1))) * vec2(1920., 1080.)
      + vec2(sin(p.t * .21 + fi * 1.3), cos(p.t * .17 + fi * 2.1)) * 140.;
    float d = length(p.P - pos), fl = .5 + .5 * sin(p.t * (2. + hash(vec2(fi, 4.)) * 3.) + fi);
    c += pal(k, fi * .13) * exp(-d * d / 162.) * (.6 + 1.4 * fl) * (1. + mHat);
  }
  return c * cp[k].y;
}`},
  petals: {
    about: 'Petals tumbling down.', suits: ['all'],
    params: {speed: 1, density: 1, _: 0, __: 0},
    glsl: `vec3 fx_petals(Px p, int k) {
  vec3 c = vec3(0.);
  for (int j = 0; j < 2; j++) {
    float fj = float(j);
    vec2 q = p.P / 90. + vec2(fj * .5, -p.t * cp[k].x * (.6 + .3 * fj)), i = floor(q), f = fract(q) - .5;
    float h = hash(i + fj * 13.);
    if (h > cp[k].y * .5) continue;
    float ang = p.t * (1. + h * 2.) + h * 6.;
    vec2 r = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * (f + vec2(sin(p.t + h * 9.) * .2, 0.));
    c += mix(C0(k), C1(k), h * 2.) * smoothstep(.12, .07, length(r * vec2(1., 2.2)));
  }
  return c * (.8 + .6 * mBeat);
}`},
  rain: {
    about: 'Rain streaks falling, thicker on hi-hats.', suits: ['all'],
    params: {speed: 1, density: 1, _: 0, __: 0},
    glsl: `vec3 fx_rain(Px p, int k) {
  vec2 q = vec2(p.P.x / 6., p.P.y / 60. + p.t * cp[k].x * 6.), i = floor(q);
  float h = hash(vec2(i.x, 3.));
  float drop = smoothstep(0., .9, fract(q.y + h * 10.)) * step(1. - cp[k].y * .3, hash(vec2(i.x, floor(q.y + h * 10.))));
  return C0(k) * drop * smoothstep(.5, 0., abs(fract(q.x) - .5)) * (.5 + mHat);
}`},
  fireworks: {
    about: 'Fireworks launched on the big kicks.', suits: ['all'],
    params: {amount: 1, _: 0, __: 0, ___: 0},
    glsl: `vec3 fx_fireworks(Px p, int k) {
  vec3 c = vec3(0.);
  for (int i = 0; i < 4; i++) {
    vec4 f = fw[i];
    if (f.z > 3.) continue;
    if (f.z < 0.) {
      vec2 rp = vec2(f.x, 1080. - (1080. - f.y) * (1. + f.z / .6));
      c += vec3(1., .8, .5) * exp(-dot(p.P - rp, p.P - rp) / 30.);
      continue;
    }
    vec2 d = p.P - f.xy;
    float r = length(d), spoke = pow(.5 + .5 * cos(atan(d.y, d.x) * 18.), 30.);
    float shell = exp(-pow((r - f.z * 260. * (1. - f.z * .15)) / 10., 2.));
    c += pal(k, f.w) * shell * (.4 + spoke * 2.) * exp(-f.z * 1.4) * 2.;
  }
  return c * cp[k].x;
}`},
  lasers: {
    about: 'Laser fans sweeping up out of a source object.', suits: ['all'], source: 'bottle',
    params: {beams: 6, speed: 1, _: 0, __: 0},
    glsl: `vec3 fx_lasers(Px p, int k) {
  vec2 d = p.P - cA[k].zw;
  float a = atan(d.x, -d.y), r = length(d), n = clamp(cp[k].x, 2., 8.), sw = sin(p.t * cp[k].y) * .6, beams = 0.;
  for (int i = 0; i < 8; i++) {
    if (float(i) >= n) break;
    float ba = (float(i) / (n - 1.) - .5) * 1.4 + sw * (mod(float(i), 2.) * 2. - 1.) * .3;
    beams += exp(-pow((a - ba) * r / 3., 2.));
  }
  return pal(k, floor(p.t * .5) * .33) * beams * (.5 + .5 * fbm(p.P * .01 + p.t * .3)) * step(-40., -d.y) * (.6 + 1.5 * mEnergy) * exp(-r / 1500.);
}`},
  spotlight: {
    about: 'A spotlight roaming the room.', suits: ['all'],
    params: {speed: 1, radius: 160, _: 0, __: 0},
    glsl: `vec3 fx_spotlight(Px p, int k) {
  vec2 c = vec2(960. + 700. * sin(p.t * .3 * cp[k].x), 540. + 300. * sin(p.t * .47 * cp[k].x + 1.));
  float r = max(60., cp[k].y);
  return C0(k) * smoothstep(r, r * .7, length(p.P - c)) * (1. + mBeat);
}`},
  vines: {
    about: 'Vines growing up the surface over the length of the cue.', suits: ['pillar', 'leftwall', 'curtain'],
    params: {seconds: 20, _: 0, __: 0, ___: 0},
    glsl: `vec3 fx_vines(Px p, int k) {
  float grow = clamp(cA[k].y / max(1., cp[k].x), 0., 1.), c = 0.;
  vec2 b = p.bp;
  for (int i = 0; i < 4; i++) {
    float fi = float(i), x = .15 + fi * .23 + .06 * sin(b.y * 14. + fi * 3.), on = step(1. - grow, b.y);
    c += smoothstep(.012, 0., abs(b.x - x)) * on;
    c += .8 * on * smoothstep(.04, 0., length((b - vec2(x + .03 * sin(b.y * 40.), floor(b.y * 12.) / 12. + .04)) * vec2(1., 1.6)));
  }
  return mix(C0(k), C1(k), b.y) * min(c, 1.5) * (.6 + .5 * mBeat);
}`},

  // ---------- the bottle (or any small object) ----------
  lamp: {
    about: 'The object becomes a lamp: a warm core that flickers and breathes.', suits: ['bottle', 'vase'],
    params: {amount: 1, _: 0, __: 0, ___: 0},
    glsl: `vec3 fx_lamp(Px p, int k) {
  float fl = .8 + .2 * noise(vec2(p.t * 8., 1.));
  float core = smoothstep(1., 0., length((p.bp - vec2(.5, .6)) * vec2(2., 1.4)));
  return mix(C0(k), C1(k), core) * (core * 1.4 + .25) * fl * (.7 + .6 * mEnergy + .5 * mBeat) * cp[k].x;
}`},
  flame: {
    about: 'A flame burning inside the object (a diya in the bottle).', suits: ['bottle'],
    params: {amount: 1.2, _: 0, __: 0, ___: 0},
    glsl: `vec3 fx_flame(Px p, int k) {
  float x = (p.bp.x - .5) * 2., y = 1. - p.bp.y;
  float n = fbm(vec2(x * 3., y * 4. - p.t * 3.));
  float shape = smoothstep(.9, 0., abs(x) / max(.05, (1. - y) * .9)) * smoothstep(1., .3, y + n * .35);
  vec3 col = mix(C0(k), C1(k), y) + C2(k) * smoothstep(.2, 0., abs(x)) * (1. - y);
  return col * shape * (1. + .6 * mVocal + .8 * mBeat) * cp[k].x;
}`},
  fill: {
    about: 'The object fills up like a glass, one notch per beat.', suits: ['bottle', 'vase'],
    params: {beats: 32, _: 0, __: 0, ___: 0},
    glsl: `vec3 fx_fill(Px p, int k) {
  float lvl = clamp(floor(cA[k].y / max(.2, 60. / 100.)) / max(1., cp[k].x), 0., 1.);
  float y = 1. - p.bp.y, liquid = step(y, lvl + .02 * sin(p.bp.x * 12. + p.t * 4.));
  float surface = exp(-pow((y - lvl) * 60., 2.));
  return (mix(C0(k), C1(k), y) * liquid * (.6 + .8 * mBeat) + C2(k) * surface * 2.);
}`},
  helix: {
    about: 'A spinning double helix inside the object.', suits: ['bottle', 'pillar'],
    params: {turns: 4, speed: 2, _: 0, __: 0},
    glsl: `vec3 fx_helix(Px p, int k) {
  float y = p.bp.y * cp[k].x * 6.2832 + p.t * cp[k].y, x = p.bp.x - .5;
  float a = exp(-pow((x - .35 * sin(y)) * 18., 2.)), b = exp(-pow((x + .35 * sin(y)) * 18., 2.));
  return C0(k) * a * (.6 + .6 * cos(y)) + C1(k) * b * (.6 - .6 * cos(y)) + C2(k) * mBeat * .3;
}`},
  candles: {
    about: 'Wax candles glowing from within, each flame flickering on its own.', suits: ['candles'],
    params: {amount: 1, count: 3, _: 0, __: 0},
    glsl: `vec3 fx_candles(Px p, int k) {
  vec3 c = vec3(0.);
  float n = clamp(floor(cp[k].y), 1., 6.);
  for (int i = 0; i < 6; i++) {
    if (float(i) >= n) break;
    float fi = float(i), x = (fi + .5) / n, fl = .7 + .3 * noise(vec2(p.t * 9. + fi * 7., fi));
    c += mix(C0(k), C1(k), 1. - p.bp.y) * exp(-pow((p.bp.x - x) * n * 2.4, 2.)) * smoothstep(1.1, 0., p.bp.y) * fl;
  }
  return c * (.6 + .4 * mEnergy + .4 * mBeat) * cp[k].x + C0(k) * .12 * (.5 + p.detail);
}`},

  // ---------- the door (its panels come from the scan: layout surface "door", field "panels") ----------
  panels: {
    about: 'The door panels light up one by one on the beat (or at random), each with a glowing bevel.', suits: ['door'],
    params: {perBeat: 1, random: 0, bevel: 14, _: 0},
    glsl: `uniform vec2 pq[24];
uniform int pn;
// which panel the point is in (-1 if none), and how far inside its nearest edge it is
int panelAt(vec2 p, out float inset) {
  inset = 0.;
  for (int i = 0; i < 6; i++) {
    if (i >= pn) break;
    float lo = 1e9, hi = -1e9, near = 1e9;
    for (int j = 0; j < 4; j++) {
      vec2 a = pq[i * 4 + j], b = pq[i * 4 + (j + 1) % 4], e = b - a;
      float d = ((p.x - a.x) * e.y - (p.y - a.y) * e.x) / max(length(e), 1.);
      lo = min(lo, d); hi = max(hi, d); near = min(near, abs(d));
    }
    if (lo >= 0. || hi <= 0.) { inset = near; return i; }     // same side of all four edges
  }
  return -1;
}
vec3 fx_panels(Px p, int k) {
  float inset;
  int i = panelAt(p.P, inset);
  if (i < 0) return C2(k) * .12 * (.5 + mEnergy);              // the frame between the panels
  float n = max(1., float(pn)), fi = float(i), b = floor(mBeatN * max(cp[k].x, .25));
  float on = cp[k].y > .5 ? step(.55, hash(vec2(b, fi))) : step(abs(mod(b, n) - fi), .5);
  float bevel = smoothstep(max(cp[k].z, 2.), 1.5, inset);
  vec3 col = pal(k, fi / n + p.t * .02);
  float glow = .55 + .45 * exp(-mPhase * 2.);                  // holds through the beat, flares on it
  return col * (on * (1. + 1.3 * bevel) * (.9 + .8 * mKick) * glow + bevel * .35 * (.4 + mEnergy));
}`},
}

export const names = Object.keys(catalog)
