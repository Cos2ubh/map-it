// Effects of section s3 (names: <prefix>_s3_*). Same format as ../fx.js.
export const fx = {
  // THE FREEZE: the film sticks in the projector gate. The held frame (the room's own image) shudders and its
  // emulsion melts, then the heat burns holes through it: a ragged white-hot edge, a charred ring, dark inside.
  marea_s3_burn: {
    about: 'Film burn: the held frame shudders and melts, then burn holes open from the source with a white-hot ragged edge.',
    suits: ['all'],
    params: {seconds: 3.9, reach: 900, image: .2, _: 0},
    glsl: `vec3 fx_marea_s3_burn(Px p, int k) {
  float T = cA[k].y, dur = max(cp[k].x, .5), u = clamp(T / dur, 0., 1.);
  vec2 jit = (vec2(hash(vec2(floor(T * 16.), 1.)), hash(vec2(floor(T * 16.), 2.))) - .5) * (2. + 5. * u);
  vec2 wob = (vec2(noise(p.P * .007 + vec2(0., T * .7)), noise(p.P * .007 + vec2(5., T * .9))) - .5) * 70. * u * u;
  float img = F(p.P + jit + wob).a;
  float e = 1e4;
  int nh = 3 + int(min(cA[k].x, 0.));                 // always 3; a uniform bound keeps a real loop (faster compile)
  for (int i = 0; i < nh; i++) {                      // three holes: the source, then two further left, later
    float fi = float(i), g = max(T - fi * .2 * dur, 0.) / dur;
    vec2 c = cA[k].zw + vec2(-640. * fi, 170. * sin(fi * 2.3));
    vec2 d = p.P - c;
    float R = cp[k].y * g * g * (1. - .3 * fi);
    float rag = 1. + .22 * (noise(vec2(atan(d.y, d.x) * 2., fi + T * .3)) - .5) + .1 * (noise(d * .02 + fi * 3.) - .5);
    e = min(e, R > 1. ? length(d) - R * rag : 1e4);
  }
  float hot = exp(-e * e / 140.);                                      // the white-hot melting edge
  float glow = exp(-abs(e) / 42.);                                     // amber either side of it
  float charred = exp(-pow((e - 34.) / 18., 2.));                      // a scorched ring just outside
  float bub = smoothstep(.62, .8, noise(p.P * .045 + vec2(T * 1.7, -T))) * exp(-max(e, 0.) / 30.) * step(0., e);   // the emulsion bubbles
  float inside = smoothstep(4., -4., e);
  vec3 frame = C1(k) * img * img * cp[k].z * (1. - .4 * u) * (1. - inside) * (1. - .7 * charred);
  vec3 col = frame + C2(k) * hot * 1.1 + C1(k) * glow * .5 + C0(k) * charred * .5 + C1(k) * bub * .7 + C1(k) * inside * exp(e / 40.) * .3;
  float flick = .9 + .2 * hash(vec2(floor(T * 24.), 9.));
  return col * flick;
}`},

  // THE FINALE: a sun comes up over the tide behind the crowd on the wall1, its path broken into streaks on
  // the water below, breathing with the kick; it sets again as the room empties. Horizon = the dancers' floor.
  marea_s3_sun: {
    about: 'A low sun rising over the waterline (y = horizon in the surface, w = seconds until it sets), its path streaked on the water.',
    suits: ['wall1'],
    params: {y: .78, rise: 8, size: .24, w: 18},
    glsl: `vec3 fx_marea_s3_sun(Px p, int k) {
  float T = cA[k].y, R = max(cp[k].z, .05);
  float h = smoothstep(0., max(cp[k].y, .1), T) - smoothstep(cp[k].w, cp[k].w + 5., T);
  vec2 q = (p.bp - vec2(.5, cp[k].x)) * vec2(p.box.z / max(p.box.w, 1.), 1.);   // surface heights, y down, 0 on the horizon
  vec2 d = q - vec2(0., R * (.5 - 1.38 * h));
  float r = length(d) / R, above = smoothstep(.004, -.004, q.y);
  float disc = smoothstep(1., .965, r);
  float cloud = smoothstep(.58, .8, noise(vec2(q.x * 2.2 - p.t * .04, q.y * 22.)));          // thin streaks of cloud drifting across
  float y = clamp(.5 - d.y / R * .5, 0., 1.);                                                 // 0 at its foot .. 1 at its top
  vec3 sun = (mix(C0(k), C1(k), smoothstep(.05, .85, y)) * (.5 + .2 * y) + C2(k) * exp(-r * r * 2.2) * .28) * disc * (1. - .55 * cloud);
  float halo = (exp(-max(r - 1., 0.) * 2.4) * .2 + exp(-max(r - 1., 0.) * 11.) * .3) * (1. - disc);
  vec3 col = (sun + C1(k) * halo) * above * (.9 + .3 * mKick);
  col += C2(k) * exp(-q.y * q.y * 3e4) * exp(-abs(q.x) / (R * 1.6)) * .55 * h;          // the horizon catches it
  float w = R * (.55 + q.y * 1.6), path = exp(-q.x * q.x / (w * w)) * step(0., q.y);
  float st = smoothstep(.56, .86, noise(vec2(q.x * 10. + sin(q.y * 38. + p.t) * .6, q.y * 70. - p.t * 1.6)));
  col += mix(C1(k), C2(k), st) * st * path * exp(-q.y * 2.6) * .75 * h * (.75 + .6 * mKick);
  return col;
}`},
}
