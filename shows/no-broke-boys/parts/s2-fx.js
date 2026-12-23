// Effects of section s2 (names: <prefix>_s2_*). Same format as ../fx.js.
export const fx = {
  nbb_s2_gauge: {
    about: 'A level gauge etched on the hero for its solo: a tick a beat up the right side, a light pumping up to the level on each beat, a hot core on the kicks once full.',
    suits: ['hero'],
    // seconds: the charge time (match nbb_hero mode 1 so the gauge and the liquid agree)
    params: {seconds: 18.5, _: 0, __: 0, ___: 0},
    glsl: `vec3 fx_nbb_s2_gauge(Px p, int k) {
  vec3 lime = C0(k), chrome = C1(k);
  float y = 1. - p.bp.y, x = p.bp.x, T = cA[k].y, dur = max(cp[k].x, 1.);
  float n = max(floor(dur / .46), 4.), lvl = clamp(floor(T / .46) / n, 0., 1.), full = step(dur, T);
  float hpx = 2. * p.box.w / n, fy = y * n, fi = floor(fy + .5);
  float d = abs(fy - fi) * hpx;                                             // px to the nearest notch line
  float major = step(mod(fi, 4.), .5);
  float tick = smoothstep(1.3, .35, d) * step(.66 - .1 * major, x) * step(x, .9) * step(.5, fi);
  float lit = step(fi, lvl * n + .01);
  vec3 c = mix(chrome * .35, mix(lime, vec3(1.), .25) * 1.3, lit) * tick * (1. - full * .6);
  // each beat a read-out light pumps from the base up to the level
  float ys = lvl * smoothstep(0., .32, mPhase), px = 2. * p.box.w;
  c += mix(lime, vec3(1.), .55) * exp(-pow((y - ys) * px / 3., 2.)) * (1. - smoothstep(.3, .55, mPhase)) * step(y, lvl + .01) * (1. - full) * 1.4;
  // full: a white-hot core, and a ring running up the glass on every kick
  float core = exp(-pow((x - .5) * 7., 2.)) * (.12 + .8 * mKick);
  float ring = exp(-pow((y - mKickAge * 2.2) * 16., 2.)) * exp(-mKickAge * 2.5);
  c += full * (mix(lime, vec3(1.), .35) * core + mix(lime, vec3(1.), .6) * ring * 1.1);
  return c;
}`},
}
