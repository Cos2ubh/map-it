// VENDORED from shows/marea/parts/s2-fx.js by effects/kit/vendor.mjs: don't edit here (the kit's GLSL renames happen in the kit modules).
// Effects of section s2 (names: <prefix>_s2_*). Same format as ../fx.js.
// Both read the tide uniform mrTide (x = the room's water level, z/w = the water in the hero); each carries the
// guarded declaration from ../fx.js, so it compiles whatever order the effects land in.
import {TIDE_UNIFORMS} from './marea-fx.js'
export const fx = {
  // The hero as a vessel of light: a thin cold rim on its real outline, two vertical glints down its sides, light
  // shafts falling through its water from a bright meniscus. The waterline matches marea_tide's own exactly.
  marea_s2_glass: {
    about: 'The hero as a vessel of light: a crisp cold rim, vertical glints, light shafts falling through its water from the meniscus (reads the vessel level).',
    suits: ['hero'],
    params: {amount: 1, _: 0, __: 0, ___: 0},
    glsl: TIDE_UNIFORMS + `vec3 fx_marea_s2_glass(Px p, int k) {
  float top = p.box.y - p.box.w, hgt = 2. * p.box.w, lv = mrTide.z;
  float wy = top + hgt * (1. - lv) + .35 * mrTide.w * (9. * sin(p.P.x * .0055 + p.t * 1.1) + 5. * sin(p.P.x * .017 - p.t * 1.9) + 8. * (noise(vec2(p.P.x * .012, p.t * .6)) - .5));
  float d = p.P.y - wy, under = step(0., d), lift = .35 + .65 * clamp(lv, 0., 1.);
  float rim = realEdge(p.id, p.edge, p.P) * exp(-p.edge / 2.2);
  vec2 b = p.bp;
  float spec = exp(-pow((b.x - .17) / .035, 2.)) * smoothstep(.22, .42, b.y) * smoothstep(.97, .8, b.y)    // glints hug the
             + .6 * exp(-pow((b.x - .85) / .02, 2.)) * smoothstep(.4, .6, b.y) * smoothstep(.95, .82, b.y);    // edges, off her body
  float sh = noise(vec2(p.P.x * .11 + d * .018 + p.t * .35, p.t * .22));
  float shafts = sh * sh * sh * exp(-max(d, 0.) / (hgt * .45)) * under;
  float men = exp(-d * d / 5.) * (.75 + .25 * sin(p.P.x * .4 + p.t * 3.));
  vec3 c = C0(k) * rim * lift * 1.3 + C2(k) * spec * lift * .5 + C1(k) * shafts * 1.5 + C2(k) * men * .55;
  return c * cp[k].x * (.9 + .2 * mBeat);
}`},

  // Water light thrown up a wall from the tide: thin wavering bands that drift upward from the waterline and fade
  // with height (so the words above stay on black), brightening on every vocal chop and kick.
  marea_s2_shimmer: {
    about: 'Light reflected off the tide onto the walls: wavering horizontal bands drifting up from the waterline, fading with height, flashing on vocal chops and kicks.',
    suits: ['wall1', 'wall2', 'wall4'],
    params: {reach: 170, speed: 1.2, amount: 1, _: 0},
    glsl: TIDE_UNIFORMS + `vec3 fx_marea_s2_shimmer(Px p, int k) {
  float h = 1080. * (1. - mrTide.x) - p.P.y;               // height above the room's waterline (px)
  if (h < 0.) return vec3(0.);
  float fall = exp(-h / max(cp[k].x, 10.)) * smoothstep(0., 24., h);
  float y = h * .05 - p.t * cp[k].y;
  float wob = 1.3 * sin(p.P.x * .011 + p.t * .9 + 1.4 * sin(p.P.y * .021 - p.t * .7)) + 2. * noise(vec2(p.P.x * .006, p.t * .3));
  float l = (.7 * exp(-6. * abs(sin(y + wob))) + .5 * exp(-9. * abs(sin(y * 1.7 - wob * .8 + 1.3)))) * fall;
  float chop = .3 + .9 * mVocal + .35 * mKick;
  return (C0(k) * l + C2(k) * l * l * .7) * chop * cp[k].z;
}`},
}
