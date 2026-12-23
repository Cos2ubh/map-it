// Effects of section s1 (names: <prefix>_s1_*). Same format as ../fx.js.
export const fx = {
  // THE DROP: one drop of light falls from the streetlamp into the water (lead seconds, accelerating), and on
  // impact a ripple runs out across the water plane: three thin elliptical rings and a hairline along the
  // waterline, all crisp on black. lead = 0: just the rings (the phrase hits). x, y: the impact point (px),
  // top: where the drop falls from (px).
  marea_s1_drop: {
    about: 'A drop of light falls from the streetlamp; on impact crisp elliptical ripples and a waterline hairline snap across the room.',
    suits: ['all'],
    params: {x: 1572, y: 669, lead: .47, top: 119},
    glsl: `vec3 fx_marea_s1_drop(Px p, int k) {
  float T = cA[k].y, lead = cp[k].z, ti = T - lead;
  vec2 o = cp[k].xy, d = p.P - o;
  vec3 col = vec3(0.);
  if (ti < 0.) {                                          // the fall: a short streak, faster and faster
    float f = T / max(lead, .01), yh = mix(cp[k].w, o.y, f * f), yt = mix(cp[k].w, o.y, max(f - .2, 0.) * max(f - .2, 0.));
    float along = clamp((p.P.y - yt) / max(yh - yt, 1.), 0., 1.) * step(yt, p.P.y) * step(p.P.y, yh + 1.);
    vec2 hd = p.P - vec2(o.x, yh);
    float head = exp(-dot(hd, hd) / 10.) * 1.4 + exp(-dot(hd, hd) / 260.) * .35;
    return (C0(k) * exp(-abs(d.x) / 1.4) * along * along * 1.4 + C2(k) * head) * 1.6;
  }
  float sq = .16, e = length(vec2(d.x, d.y / sq));
  float gr = length(vec2(d.x, d.y / (sq * sq))) / max(e, 1.);   // turns the ellipse's distance into pixels
  int nr = 3 + int(min(cA[k].x, 0.));                    // always 3; a uniform bound keeps a real loop (faster compile)
  for (int i = 0; i < nr; i++) {
    float tt = ti - .1 * float(i);
    if (tt < 0.) continue;
    float R = 2000. * (1. - exp(-tt * 4.2)) + 120. * tt;
    float dist = (e - R) / max(gr, .05), w = 1.4 + .8 * float(i);
    float ring = exp(-dist * dist / (w * w)) * exp(-tt * (1.5 + .5 * float(i)));
    col += mix(C2(k), C1(k), float(i) * .5) * ring * (1.6 - .35 * float(i));
  }
  float R0 = 2000. * (1. - exp(-ti * 4.2)) + 120. * ti;
  col += C0(k) * exp(-abs(d.y) / 1.1) * smoothstep(R0 * 1.05, R0 * .5, abs(d.x)) * exp(-ti * 1.3) * 1.3;   // the waterline
  col += C2(k) * exp(-dot(d, d) / (60. + 12000. * ti)) * exp(-ti * 5.) * 2.;                              // the splash
  // the rebound: a thin jet of light thrown up from the impact, rising and falling back
  float jf = clamp(ti / .34, 0., 1.), jh = 170. * sin(3.1416 * jf), up = o.y - p.P.y, jon = step(ti, .34) * (1. - jf * jf);
  col += C2(k) * exp(-abs(d.x) / 1.6) * step(0., up) * smoothstep(jh + 2., jh - 30., up) * (1. - .5 * up / max(jh, 1.)) * jon * 1.3;
  vec2 tip = d + vec2(0., jh);
  col += C2(k) * exp(-dot(tip, tip) / 14.) * jon * 1.5;
  return col;
}`},
}
