// Modern effects: neon with real bloom, a neon sign that spells the song, holographic chrome, a moving
// key light that sculpts the room's real texture, a warp tunnel, concert beams in haze, particle streams,
// shattering surfaces, silk ribbons, water caustics, an LED wall, glam glitter, and floating lips.
// Same contract as catalog.js: vec3 fx_<name>(Px p, int k), params in cp[k], colours C0/C1/C2 or pal(k, x),
// the cue's clock in cA[k].y, its source point in cA[k].zw, music in the m* uniforms (see core.js).
export const modern = {
  neon: {
    about: 'Neon tubes along every edge: a white-hot core, a saturated bloom, and the odd buzz.', suits: ['all'],
    params: {radius: 2.2, buzz: 1, drift: 1, _: 0},
    glsl: `vec3 fx_neon(Px p, int k) {
  float w = max(1., cp[k].x), d = max(p.edge - 1.5, 0.), id = float(p.id);
  float real = realEdge(p.id, p.edge, p.P);                     // true outlines only, not scan gaps
  if (real < .5) return vec3(0.);
  float core = exp(-d * d / (w * w * .6));
  float glow = exp(-d / (w * 3.)) * .6 + exp(-d / (w * 8.)) * .25;
  float buzz = step(.985, hash(vec2(id, floor(p.t * 24.)))) * cp[k].y;
  float flick = (.92 + .08 * sin(p.t * 120. + id)) * (1. - .85 * buzz);
  vec3 col = pal(k, id * .13 + p.t * .02 * cp[k].z);
  return (col * glow * 1.4 + mix(col, vec3(1.), .75) * core * 1.7) * flick * (.75 + .5 * mBeat + .4 * mKick);
}`},

  sign: {
    about: "A neon sign spelling the show's own words (recipe.text) on a surface; the letters buzz on one by one.",
    suits: ['curtain', 'door', 'leftwall'],
    params: {width: .8, y: .3, x: .5, _: 0},
    glsl: `uniform sampler2D textTex;   // r: letters, g: their blurred glow (drawn by compose.js from recipe.text)
uniform vec2 textInfo;       // x: width / height of the text image, y: number of letters
vec3 fx_sign(Px p, int k) {
  float aspect = p.box.z / max(p.box.w, 1.);
  vec2 q = (p.bp - vec2(cp[k].z, cp[k].y)) * vec2(1., 1. / aspect) / max(cp[k].x, .05);
  vec2 uv = vec2(q.x + .5, .5 + q.y * textInfo.x);
  if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return vec3(0.);
  vec2 tx = texture(textTex, vec2(uv.x, 1. - uv.y)).rg;
  float letter = floor(uv.x * textInfo.y), T = cA[k].y, start = letter * .12 + hash(vec2(letter, 3.)) * .25;
  float lit = step(start, T) * mix(step(.4, hash(vec2(letter, floor(T * 20.)))), 1., smoothstep(0., .6, T - start))
    * (.88 + .12 * sin(p.t * 90. + letter));
  vec3 col = pal(k, letter / max(textInfo.y, 1.) * .5 + p.t * .03);
  return (col * tx.g * 1.7 + mix(col, vec3(1.), .7) * tx.r * 1.9) * lit * (.8 + .5 * mBeat);
}`},

  sheen: {
    about: 'Holographic chrome: oil-slick colours flowing over every surface, a specular band gliding across.', suits: ['all'],
    params: {scale: 1, tint: .7, speed: 1, _: 0},
    glsl: `vec3 fx_sheen(Px p, int k) {
  float film = fbm(p.P / 640. * cp[k].x + vec2(p.t * .07, -p.t * .05));
  vec3 iri = .5 + .5 * cos(6.2832 * (film * 1.6 + vec3(0., .33, .67) + p.t * .05));
  vec3 tint = mix(iri, pal(k, film), cp[k].y);
  float band = (p.P.x + p.P.y * .45) / 1920. - fract(p.t * .08 * cp[k].z) * 1.8 + .4;
  float spec = exp(-band * band * 260.) * (1. + 2. * mKick), rim = exp(-p.edge / 10.) * realEdge(p.id, p.edge, p.P);
  return tint * (.25 + .35 * mEnergy) * (.75 + .25 * p.app) + vec3(1.) * spec * .9 + mix(tint, vec3(1.), .5) * rim * .35;
}`},

  keylight: {
    about: "A virtual key light circling the room: the real folds and textures catch it like sculpture.", suits: ['all'],
    params: {relief: 1, speed: 1, height: 380, _: 0},
    glsl: `vec3 fx_keylight(Px p, int k) {
  float e = 4., rx = F(p.P + vec2(e, 0.)).g - F(p.P - vec2(e, 0.)).g, ry = F(p.P + vec2(0., e)).g - F(p.P - vec2(0., e)).g;
  vec3 n = normalize(vec3(-rx * cp[k].x * 6., -ry * cp[k].x * 6., 1.));
  float a = p.t * .35 * cp[k].y;
  vec3 L = vec3(960. + 900. * cos(a), 540. + 420. * sin(a * 1.3), max(cp[k].z, 60.));
  vec3 l = normalize(L - vec3(p.P, 0.));
  float diff = max(dot(n, l), 0.), spec = pow(max(dot(reflect(-l, n), vec3(0., 0., 1.)), 0.), 24.);
  float fall = 1. / (1. + pow(length(L.xy - p.P) / 900., 2.));
  return (C0(k) * diff * (.3 + .7 * p.app) + C1(k) * spec * 1.5) * fall * (1.2 + .8 * mBeat);
}`},

  tunnel: {
    about: 'A warp tunnel rushing toward you: rings and ribs flying out of a vanishing point.', suits: ['curtain', 'door', 'tv'],
    params: {speed: 1, sides: 8, _: 0, __: 0},
    glsl: `vec3 fx_tunnel(Px p, int k) {
  vec2 q = (p.bp - .5) * vec2(p.box.z / max(p.box.w, 1.), 1.);
  float r = length(q) + 1e-3, a = atan(q.y, q.x) / 6.2832;
  float z = .25 / r + p.t * cp[k].x * .8 + mBeatN * .05;
  float ring = smoothstep(.05, 0., abs(fract(z * 2.) - .5) - .44);
  float spoke = smoothstep(.04, 0., abs(fract(a * max(3., floor(cp[k].y))) - .5) - .47);
  float depth = smoothstep(.02, .4, r) * (1. - smoothstep(.9, 1.4, r));
  return pal(k, z * .25 + a) * (ring + spoke * .5) * depth * (.45 + .6 * mBeat + .45 * mKick);
}`},

  beams: {
    about: 'Moving-head beams sweeping down through haze from the top of the room.', suits: ['all'],
    params: {fixtures: 6, speed: 1, _: 0, __: 0},
    glsl: `vec3 fx_beams(Px p, int k) {
  vec3 c = vec3(0.);
  int n = int(clamp(cp[k].x, 2., 8.));
  float haze = .55 + .45 * fbm(p.P * .006 + vec2(p.t * .15, -p.t * .1));      // one haze for all beams
  for (int i = 0; i < 8; i++) {
    if (i >= n) break;
    float fi = float(i), ang = sin(p.t * cp[k].y * (.4 + .13 * fi) + fi * 1.7) * .55 + (mod(fi, 2.) * 2. - 1.) * .12;
    vec2 d = p.P - vec2((fi + .5) / float(n) * 1920., -40.);
    float across = d.x * cos(ang) - d.y * sin(ang), wdt = 14. + max(d.y, 0.) * .09;
    c += pal(k, fi / float(n) + p.t * .02) * exp(-across * across / (wdt * wdt)) * step(0., d.y) * exp(-d.y / 1600.);
  }
  return c * haze * (.6 + 1.1 * mEnergy + .6 * mBeat) * .9;
}`},

  flow: {
    about: 'Streams of light particles riding a swirling flow field across the room.', suits: ['all'],
    params: {cell: 22, speed: 1, _: 0, __: 0},
    glsl: `vec2 flowDir(vec2 x, float t) {
  float e = .6;
  return normalize(vec2(noise(x + vec2(0., e) + t) - noise(x - vec2(0., e) + t), noise(x - vec2(e, 0.) + t) - noise(x + vec2(e, 0.) + t)) + 1e-4);
}
vec3 fx_flow(Px p, int k) {
  float cell = max(14., cp[k].x), speed = cp[k].y * (.6 + 1.2 * mEnergy);
  vec2 i0 = floor(p.P / cell);
  vec3 c = vec3(0.);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 i = i0 + vec2(float(x), float(y)), h = vec2(hash(i), hash(i + 9.1)), base = (i + h) * cell;
    vec2 dir = flowDir(base / 260., p.t * .05);
    float life = fract(p.t * speed * (.3 + h.x * .4) + h.y);
    vec2 head = base + dir * (life - .5) * cell * 2.2, tail = head - dir * cell * (.5 + 1.5 * mEnergy);
    vec2 pa = p.P - tail, ba = head - tail;
    float s = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-3), 0., 1.), d = length(pa - ba * s);
    c += pal(k, h.x + life * .3) * exp(-d * d / 3.) * s * sin(3.1416 * life);
  }
  return c * 1.6 * (.6 + .6 * mBeat);
}`},

  shatter: {
    about: "The surface breaks into shards that fly apart and fall back (its own image, displaced).", suits: ['all'],
    params: {seconds: 2.5, shard: 70, _: 0, __: 0},
    glsl: `vec3 fx_shatter(Px p, int k) {
  float T = cA[k].y, dur = max(.5, cp[k].x), cell = max(20., cp[k].y);
  float burst = smoothstep(0., .25, T) * (1. - smoothstep(dur * .6, dur, T));
  vec2 g = p.P / cell, i = floor(g), f = fract(g), id = vec2(0.);
  float d1 = 9., d2 = 9.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(float(x), float(y)), r = o + vec2(hash(i + o), hash(i + o + 3.7)) - f;
    float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; id = i + o; } else if (d < d2) d2 = d;
  }
  vec2 cen = (id + .5) * cell;
  vec2 away = normalize(cen - p.box.xy + 1e-3) * burst * (30. + 90. * hash(id)) + vec2(0., burst * burst * 60. * hash(id + 2.));
  float tilt = (hash(id + 5.) - .5) * burst * 2., img = F(p.P - away).a;
  float crack = smoothstep(.06, 0., sqrt(d2) - sqrt(d1)) * burst;
  vec3 col = mix(C0(k), C1(k), hash(id));
  return col * img * (.7 + tilt) * (.8 + burst) + mix(col, vec3(1.), .6) * crack * 2.2;
}`},

  ribbons: {
    about: 'Silk ribbons twisting across the room, catching the light as they turn.', suits: ['all'],
    params: {speed: 1, _: 0, __: 0, ___: 0},
    glsl: `vec3 fx_ribbons(Px p, int k) {
  vec3 c = vec3(0.);
  float y = p.P.y / 1080., x = p.P.x / 1920.;
  for (int i = 0; i < 4; i++) {
    float fi = float(i), ph = p.t * cp[k].x * (.25 + .08 * fi) + fi * 2.1;
    float cy = .25 + .18 * fi + .12 * sin(x * 4. + ph) + .05 * sin(x * 9. - ph * 1.3) + .06 * mLow * sin(ph * 3.);
    float wdt = .02 + .015 * sin(x * 6. + ph * 2.), d = (y - cy) / max(abs(wdt), .004);
    float shade = .55 + .45 * sin(x * 6. + ph * 2.);
    c += pal(k, fi * .25 + x * .3) * (exp(-d * d) * shade + exp(-pow(abs(d) - 1., 2.) * 12.) * .5);
  }
  return c * (.6 + .7 * mEnergy + .4 * mBeat);
}`},

  caustics: {
    about: 'Water caustics: rippling light as if the room were at the bottom of a pool.', suits: ['all'],
    params: {scale: 1, speed: 1, _: 0, __: 0},
    glsl: `vec3 fx_caustics(Px p, int k) {
  vec2 a = p.P / (120. * max(.3, cp[k].x));
  float t = p.t * .4 * cp[k].y, v = 0.;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    a += vec2(cos(a.y * 1.3 + t + fi), sin(a.x * 1.1 - t * 1.2 + fi)) * .6;
    v += 1. / (1. + 20. * abs(sin(a.x) * sin(a.y)));
  }
  return mix(C0(k), C1(k), clamp(v * .2, 0., 1.)) * pow(v * .3, 2.) * 2.6 * (.5 + .6 * mEnergy) * (.6 + .5 * p.app);
}`},

  led: {
    about: 'An LED wall: the music drawn in glowing dots, band levels rising over a slow plasma.', suits: ['curtain', 'marble', 'door'],
    params: {cell: 10, plasma: 1, _: 0, __: 0},
    glsl: `vec3 fx_led(Px p, int k) {
  float cell = max(6., cp[k].x);
  vec2 g = p.P / cell, f = fract(g) - .5, c = (floor(g) + .5) * cell;
  vec2 b = (c - (p.box.xy - p.box.zw)) / max(2. * p.box.zw, vec2(1.));
  float bar = step(1. - mBands[int(clamp(floor(b.x * 12.), 0., 11.))], b.y);
  float pl = .5 + .5 * sin(c.x * .01 + p.t + sin(c.y * .013 - p.t * .7) * 2.);
  return pal(k, b.x * .5 + b.y * .2 + p.t * .03) * smoothstep(.45, .2, length(f)) * max(bar, pl * .45 * cp[k].y) * 2.4;
}`},

  glitter: {
    about: 'Glam glitter: sparkles with four-point flares twinkling over the surfaces, more on the hi-hats.', suits: ['all'],
    params: {cell: 26, density: 1, _: 0, __: 0},
    glsl: `vec3 fx_glitter(Px p, int k) {
  vec2 g = p.P / max(6., cp[k].x), i = floor(g), f = fract(g) - .5;
  float h = hash(i);
  if (h > cp[k].y * .5) return vec3(0.);
  vec2 d = f - (vec2(hash(i + 1.7), hash(i + 4.1)) - .5) * .5;
  float life = fract(p.t * (.6 + h * 1.5) + h * 7.), tw = pow(sin(3.1416 * life), 6.) * (1. + 2. * mHat);
  float flare = (exp(-abs(d.x) * 30.) * exp(-abs(d.y) * 3.5) + exp(-abs(d.y) * 30.) * exp(-abs(d.x) * 3.5)) * .7;
  float star = exp(-dot(d, d) * 900.) * 1.5;
  return mix(pal(k, h * 3.), vec3(1.), .45) * (star + flare) * tw * 3.;
}`},

  lips: {
    about: 'Glossy lips floating over the surfaces, pulsing on the beat (made for "Pink Lips").', suits: ['curtain', 'all'],
    params: {cell: 150, speed: 1, _: 0, __: 0},
    glsl: `float lipsShape(vec2 q) {          // q in lip units, x -1..1, y up; < 0 inside
  float x = clamp(q.x, -1., 1.);
  float up = .30 - .22 * x * x - .10 * exp(-x * x * 30.);       // upper lip with the cupid's bow
  float lo = -.36 * (1. - x * x) - .02;                         // lower lip
  return max(max(q.y - up, lo - q.y), abs(q.x) - 1.);
}
vec3 fx_lips(Px p, int k) {
  vec3 c = vec3(0.);
  float cell = max(60., cp[k].x);
  for (int j = 0; j < 2; j++) {
    float fj = float(j);
    vec2 g = p.P / cell + vec2(fj * .5, -p.t * cp[k].y * (.15 + .1 * fj)), i = floor(g), f = fract(g) - .5;
    float h = hash(i + fj * 17.);
    if (h > .45) continue;
    float s = .28 + .1 * h + .06 * mBeat, ang = (hash(i + 3.) - .5) * .7 + sin(p.t + h * 9.) * .15;
    vec2 q = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * (f + (vec2(hash(i + 5.), hash(i + 7.)) - .5) * .3) / s;
    q.y = -q.y;
    float d = lipsShape(q), fill = smoothstep(.02, -.02, d);
    float seam = smoothstep(.035, 0., abs(q.y - (.02 + .05 * (1. - q.x * q.x)))) * fill;
    float shine = smoothstep(.12, 0., length(q - vec2(-.35, -.18))) * fill;
    vec3 col = mix(C0(k), C1(k), h * 2.);
    c += col * fill * (1. - .7 * seam) + vec3(1.) * shine * .8 + col * smoothstep(.15, 0., abs(d)) * .4;
  }
  return c * (.85 + .5 * mBeat);
}`},
}
