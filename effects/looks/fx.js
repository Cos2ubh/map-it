// The looks' own effects (same contract as effects/modern.js). Loaded by every show tools/direct.mjs makes (index.js
// passes them to compose and aliases the words texture to lkTex / lkInfo).
export const fx = {
  look_type: {
    about: "The show's words (recipe.text) as premium type on a surface. mode 0 chrome: a mirror gradient inside the letters " +
      '(C1 sky, C2 ground), a glint gliding across, a thin C0 rim; mode 1 neon: a white-hot core tinted C0 with a soft C0/C1 bloom ' +
      'that buzzes; mode 2 punch: neon that kicks bigger and brighter on each kick; mode 3 outline: hollow neon letters (C0 line, ' +
      'C1 bloom). The letters buzz on one by one when the cue starts. params: width (of the surface), y (centre, 0 top), x (centre), mode.',
    suits: ['wall1', 'wall3', 'wall2'],
    params: {width: .86, y: .42, x: .5, mode: 0},
    glsl: `#ifndef LK_TYPE
#define LK_TYPE
uniform sampler2D lkTex;   // the show's words (compose.js draws them for the sign): r = letters, g = their blurred glow
uniform vec2 lkInfo;       // x: the text image's width / height, y: number of letters
#endif
vec3 fx_look_type(Px p, int k) {
  float mode = floor(cp[k].w + .5), T = cA[k].y;
  float aspect = p.box.z / max(p.box.w, 1.), sc = max(cp[k].x, .05) * (mode == 2. ? 1. + .05 * mKick : 1.);
  vec2 q = (p.bp - vec2(cp[k].z, cp[k].y)) * vec2(1., 1. / aspect) / sc;
  vec2 uv = vec2(q.x + .5, .5 + q.y * lkInfo.x);
  if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return vec3(0.);
  vec2 tx = textureLod(lkTex, vec2(uv.x, 1. - uv.y), 0.).rg;
  float n = max(lkInfo.y, 1.), letter = floor(clamp((uv.x - .05) / .9, 0., .999) * n);
  float start = letter * .07 + hash(vec2(letter, 3.)) * .22;
  float lit = step(start, T) * mix(step(.45, hash(vec2(letter, floor(T * 22.)))), 1., smoothstep(0., .45, T - start));
  float body = smoothstep(.3, .62, tx.r), rim = smoothstep(.08, .3, tx.r) * (1. - body);
  // a glow that hugs the letters: the letter mask sampled on two rings (the texture's own blur fills the gaps)
  float halo = 0.;
  for (int i = 0; i < 8; i++) {
    vec2 d = vec2(cos(float(i) * .785), sin(float(i) * .785)) / vec2(1024., 256.);
    halo += textureLod(lkTex, vec2(uv.x, 1. - uv.y) + d * 7., 0.).r * .6 + textureLod(lkTex, vec2(uv.x, 1. - uv.y) + d * 16., 0.).r * .4;
  }
  halo = halo / 8. * (1. - body);
  vec3 c;
  if (mode < .5) {                                         // chrome: sky above the waist, ground below, a running glint
    float y = uv.y - .5;
    vec3 sky = mix(C1(k), vec3(1.), smoothstep(0., .16, -y) * .8), ground = mix(C2(k) * .35, C1(k), smoothstep(.02, .17, y));
    vec3 chrome = y < 0. ? sky : ground;
    chrome *= 1. - .55 * exp(-pow(y * 40., 2.));             // the dark horizon line through the letters
    float glint = exp(-pow((uv.x - fract(p.t * .11) * 1.6 + .3 + y * .8) * 9., 2.));
    c = chrome * body * 1.15 + vec3(1.) * glint * body * .9 + C0(k) * (rim * 1.1 + halo * .45) * (.75 + .6 * mKick);
  } else if (mode < 2.5) {                                 // neon (and punch): white-hot core, soft bloom, the odd buzz
    float buzz = 1. - .7 * step(.988, hash(vec2(letter, floor(p.t * 20.))));
    vec3 core = mix(C0(k), vec3(1.), .55);
    float kick = mode == 2. ? .8 + .6 * mKick : .9 + .25 * mBeat;
    c = (core * body * 1.4 + mix(C0(k), C1(k), uv.x) * (rim * 1.1 + halo * .9)) * buzz * kick;
  } else {                                                 // outline: hollow letters
    float line = smoothstep(.2, .38, tx.r) * (1. - smoothstep(.42, .6, tx.r));
    c = (mix(C0(k), vec3(1.), .4) * line * 1.6 + C1(k) * halo * .5) * (.85 + .4 * mBeat);
  }
  return c * lit;
}`},
}
