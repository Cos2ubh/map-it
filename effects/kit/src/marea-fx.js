// VENDORED from shows/marea/fx.js by effects/kit/vendor.mjs: don't edit here (the kit's GLSL renames happen in the kit modules).
// "Marea" (Fred again.. & The Blessed Madonna): the show's own effects. Same contract as effects/catalog.js:
// vec3 fx_<name>(Px p, int k), params in cp[k], colours C0/C1/C2, the cue's clock in cA[k].y, its source in cA[k].zw.
// Their extra uniforms (dancer joints, the typed words) are filled in by index.js every frame.
// The tide's uniforms, shared by every effect that reads the water level (marea_tide and the section effects).
// Each of those effects starts its GLSL with this guarded block, so whichever comes first declares them, in any order.
export const TIDE_UNIFORMS = `#ifndef MAREA_TIDE_UNIFORMS
#define MAREA_TIDE_UNIFORMS
uniform vec4 mrTide;    // the room's tide level (fraction of the height) and waves; the same for the water in the vessel
uniform float mrVessel; // the vessel's surface id (the hero): it holds its own water
#endif
`
export const fx = {
  // THE SIGNATURE: dancers of light. Six people are posed on the CPU (dancers.js) and drawn here as soft
  // silhouettes with a backlit rim and a film halation, standing on the stages found in the scan. Under the
  // wall1's floor line they're mirrored in the water.
  marea_dancer: {
    about: 'Dancers of light: rotoscoped silhouettes that dance on the beat, alone or as a crowd, on stages across the room.',
    suits: ['wall1', 'all'],
    params: {stages: 2, _: 0, __: 0, ___: 0},
    glsl: `uniform vec4 mdJ[48];   // 6 posed people x 16 joints (pairs): feet on 0, about 1 tall, y up
uniform vec4 mdA[8];    // per stage: centre x, floor y (px), slot shift, reflection depth (px)
uniform vec4 mdB[8];    // per stage: spacing (px), height (px), dancers visible, seed
uniform vec4 mdG;       // spill: wave radius (px), its origin x, y; film grain
uniform vec4 mdL;       // look: 0 a silhouette of light .. 1 a drawn line figure; halation; z = 2 (the loop bound below)
float mdSeg(vec2 q, vec2 a, vec2 b, float r1, float r2) {   // a limb that tapers from r1 to r2
  vec2 pa = q - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0., 1.);
  return length(pa - ba * h) - mix(r1, r2, h);
}
float mdU(float a, float b, float k) { float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
float mdBody(vec2 q, int tr) {
  int o = tr * 8;
  vec4 j0 = mdJ[o], j1 = mdJ[o + 1], j2 = mdJ[o + 2], j3 = mdJ[o + 3], j4 = mdJ[o + 4], j5 = mdJ[o + 5], j6 = mdJ[o + 6], j7 = mdJ[o + 7];
  // head neck | pelvis shL | shR elL | elR haL | haR hpL | hpR knL | knR ftL | ftR hair
  vec2 chest = mix(j0.zw, j1.xy, .3);
  float d = length((q - j0.xy) * vec2(1.1, .92)) - .057;                   // head
  d = mdU(d, mdSeg(q, j0.zw, chest, .028, .066), .02);                     // neck into a chest
  d = mdU(d, mdSeg(q, chest, j1.xy, .066, .047), .03);                     // waist
  d = mdU(d, mdSeg(q, j1.zw, j2.xy, .032, .032), .045);                    // round shoulders
  d = mdU(d, mdSeg(q, j4.zw, j5.xy, .05, .05), .035);                      // hips
  d = mdU(d, mdSeg(q, j1.zw, j2.zw, .03, .022), .02);                      // upper arms
  d = mdU(d, mdSeg(q, j2.xy, j3.xy, .03, .022), .02);
  d = mdU(d, mdSeg(q, j2.zw, j3.zw, .021, .015), .012);                    // forearms to the hands
  d = mdU(d, mdSeg(q, j3.xy, j4.xy, .021, .015), .012);
  d = min(d, min(length(q - j3.zw), length(q - j4.xy)) - .021);
  d = mdU(d, mdSeg(q, j4.zw, j5.zw, .052, .031), .03);                     // thighs
  d = mdU(d, mdSeg(q, j5.xy, j6.xy, .052, .031), .03);
  d = mdU(d, mdSeg(q, j5.zw, j6.zw, .031, .018), .015);                    // shins
  d = mdU(d, mdSeg(q, j6.xy, j7.xy, .031, .018), .015);
  d = mdU(d, mdSeg(q, j6.zw, j6.zw + vec2(-.04, -.008), .019, .014), .012); // feet
  d = mdU(d, mdSeg(q, j7.xy, j7.xy + vec2(.04, -.008), .019, .014), .012);
  // three of the six wear a dress and a ponytail (for the others the hair tip sits inside the head)
  float her = step(.02, length(j7.zw - j0.xy));
  vec2 waist = mix(j0.zw, j1.xy, .78), hem = mix(j5.zw, j6.xy, .5) + vec2(0., .05);
  d = mix(d, mdU(d, mdSeg(q, waist, hem, .05, .118), .03), her);
  return mdU(d, mdSeg(q, j0.xy + vec2(0., .02), j7.zw, .028, .012), .02);
}
vec3 fx_marea_dancer(Px p, int k) {
  float mask = cp[k].x;
  int s = -1;
  for (int i = 0; i < 8; i++) {
    vec4 a = mdA[i], b = mdB[i];
    if (b.z <= 0. || mod(floor(mask / exp2(float(i))), 2.) < .5) continue;
    if (abs(p.P.x - a.x) > (ceil(b.z) * .5 + 1.) * b.x + b.y * .5) continue;
    if (p.P.y < a.y - b.y * 1.2 || p.P.y > a.y + a.w + 1.) continue;
    s = i; break;
  }
  if (s < 0) return vec3(0.);
  vec4 a = mdA[s], b = mdB[s];
  vec2 P = p.P;
  float under = step(a.y, p.P.y), deep = max(p.P.y - a.y, 0.) / max(a.w, 1.);
  if (under > .5) {                                   // mirrored in the water, rippling apart with depth
    P.y = 2. * a.y - P.y;
    P.x += sin(p.P.y * .11 + p.t * 2.6) * (2. + 10. * deep);
  }
  float u = (P.x - a.x) / b.x + a.z, j0 = floor(u + .5), side = u > j0 ? 1. : -1., cnt = b.z;
  float grain = 1. - mdG.w + 2. * mdG.w * hash(floor(p.P / 2.) + fract(floor(p.t * 24.) * .618) * 91.);
  vec3 col = vec3(0.);
  // its own slot and the neighbour on its side (arms reach < 1 slot). The bound comes from a uniform (always 2) so
  // D3D keeps a real loop instead of inlining the whole body twice: it halves the compile of the dancers.
  int nn = int(mdL.z + .5);
  for (int dj = 0; dj < nn; dj++) {
    float j = j0 + float(dj) * side, ord = j > 0. ? 2. * j - 1. : -2. * j;
    float al = clamp(cnt - ord, 0., 1.);
    if (al <= 0.) continue;
    float hs = hash(vec2(j * 1.7 + 3., b.w)), H = b.y * (.9 + .1 * hs);
    vec2 foot = vec2(a.x + (j - a.z) * b.x, a.y);
    if (s > 0) al *= smoothstep(0., 140., mdG.x - length(foot - mdG.yz));   // the spill reaches them
    if (al <= 0.) continue;
    vec2 q = vec2(P.x - foot.x, foot.y - P.y) / H;
    if (hash(vec2(j + 7., b.w)) > .5 && ord > 0.) q.x = -q.x;
    if (abs(q.x) > .6 || q.y < -.06 || q.y > 1.12) continue;
    float d = mdBody(q, int(mod(ord + floor(b.w), 6.))), px = 1. / H;
    float fill = smoothstep(px, -px, d);
    float rim = exp(min(d, 0.) / (px * 5.));           // backlit: a bright edge over a glowing body
    float line = exp(-abs(d) / (px * 1.3));
    float halo = exp(-max(d, 0.) / .05) * (1. - fill);
    float look = mdL.x;                                 // 0 a silhouette of light .. 1 a drawn line figure
    vec3 body = mix(C0(k), C1(k), hs * .4) * (.8 + .35 * clamp(q.y, 0., 1.));   // lit from above
    vec3 c = body * fill * mix(.5 + .5 * rim, .06 * rim, look) + C2(k) * line * (.22 + .9 * look) + C1(k) * halo * .55 * mdL.y;
    col += c * al * (1. + 2.5 * al * (1. - al));        // a bloom as each one arrives
  }
  if (under > .5) col *= .32 * exp(-deep * 2.2) * (.65 + .35 * sin(p.P.y * .7 - p.t * 5.));
  return col * grain * (.92 + .12 * mBeat) * 1.15;
}`},

  // The words, typed: lowercase monospace on the wall1 like a note typed on a phone in lockdown, one key at
  // a time on the voice, a block cursor that blinks while it waits. Washed letters sink and blur like ink in water.
  marea_type: {
    about: 'Typed lowercase words (recipe.text) with a blinking block cursor; letters strike on with the voice and wash away like ink.',
    suits: ['wall1'],
    params: {width: .78, x: .5, y: .17, _: 0},
    glsl: `uniform sampler2D mtTex;   // r: the letters, g: their glow (index.js draws one cell per letter)
uniform vec4 mtInfo;       // texture width / height, letters, left edge of the first letter (uv), advance (uv)
uniform vec4 mtA;          // letters washed away, letters typed, seconds since the last key, cursor on
uniform vec4 mtB;          // slide (uv)
vec3 fx_marea_type(Px p, int k) {
  float aspect = p.box.z / max(p.box.w, 1.);
  vec2 q = (p.bp - vec2(cp[k].y, cp[k].z)) * vec2(1., 1. / aspect) / max(cp[k].x, .05);
  vec2 uv = vec2(q.x + .5 + mtB.x, .5 + q.y * mtInfo.x);
  if (uv.x < 0. || uv.x > 1. || uv.y < -.6 || uv.y > 1.2) return vec3(0.);
  float li = floor((uv.x - mtInfo.z) / mtInfo.w), cell = fract((uv.x - mtInfo.z) / mtInfo.w);
  float typed = mtA.y, gone = clamp(mtA.x - li, 0., 1.);
  float shown = step(li + .5, typed) * (1. - gone);
  vec2 s = vec2(uv.x + (hash(vec2(li, 2.)) - .5) * gone * .01, uv.y - gone * gone * .45);   // washed letters sink
  vec2 tx = s.y > 0. && s.y < 1. ? texture(mtTex, vec2(s.x, 1. - s.y)).rg : vec2(0.);
  float ink = mix(tx.r, tx.g * .8, gone);
  float fresh = step(typed - 1.5, li) * exp(-mtA.z * 7.);          // the newest key strikes bright
  float flick = .93 + .07 * hash(vec2(floor(p.t * 24.), 5.));
  vec3 c = (C0(k) * ink * 1.5 + C1(k) * tx.g * 1.1 + C2(k) * tx.r * fresh * 1.6) * max(shown, gone * (1. - gone) * 2.);
  // the cursor: a block in the next cell
  float cur = step(abs(li - floor(typed + .001)), .1) * step(.12, cell) * step(cell, .88) * step(.27, uv.y) * step(uv.y, .73);
  c += C2(k) * cur * mtA.w * 1.1;
  return c * flick * (.88 + .12 * mBeat);
}`},

  // The tide: a waterline across the whole room (or inside one object, like the hero) that rises and falls with
  // the song, breathing with the kick like a sidechain. Under it: night water with caustic light; on it: a foam crest.
  marea_tide: {
    about: 'A tide line that rises and falls across the room (recipe.tide), and inside the hero its own water (recipe.vessel): night water, caustics, a crest.',
    suits: ['all'],
    params: {depth: 1, _: 0, __: 0, ___: 0},
    glsl: TIDE_UNIFORMS + `vec3 fx_marea_tide(Px p, int k) {
  float T = p.t;
  bool local = float(p.id) == mrVessel || cp[k].x < 0.;
  float lv = local ? mrTide.z : mrTide.x, amp = local ? mrTide.w : mrTide.y;
  float top = local ? p.box.y - p.box.w : 0., hgt = local ? 2. * p.box.w : 1080.;
  float x = p.P.x, w = local ? .35 : 1.;
  lv += .012 * mKick * amp * (local ? 0. : 1.);                        // the sea ducks with the kick
  float wy = top + hgt * (1. - lv) + w * amp * (9. * sin(x * .0055 + p.t * 1.1) + 5. * sin(x * .017 - p.t * 1.9) + 8. * (noise(vec2(x * .012, p.t * .6)) - .5));
  float d = p.P.y - wy, under = step(0., d);
  float crest = exp(-d * d / (local ? 2. : 5.)) * (.85 + .3 * noise(vec2(x * .08 - p.t * 2., 1.)));
  float foam = smoothstep(.6, .95, noise(vec2(x * .045 - p.t * .9, d * .12))) * exp(-abs(d) / 16.) * under;
  vec2 c = p.P * (local ? .06 : .013);                                 // a net of caustic lines, wobbling
  float caus = exp(-7. * abs(sin(c.x + 1.2 * sin(c.y * 1.6 + p.t * .7) + p.t * .3)))
             + exp(-7. * abs(sin(c.y * 1.1 - p.t * .5 + 1.2 * sin(c.x * 1.3 - p.t * .4))));
  float depthF = exp(-max(d, 0.) / (hgt * (local ? .9 : .3)));
  vec3 water = (C0(k) * (.12 + .1 * depthF) + C1(k) * caus * caus * depthF * .32) * under;
  float glow = exp(-max(-d, 0.) / (local ? 6. : 45.)) * (1. - under) * .16;
  vec3 col = water + C2(k) * (crest * (.9 + 1.1 * mBeat) + foam * .5) + C1(k) * glow;
  if (local) {                                                          // bubbles rising inside
    vec2 g = vec2(p.bp.x * 7., p.bp.y * 26. + T * 2.6), i = floor(g);
    col += mix(C1(k), vec3(.82, .93, 1.), .6) * step(.93, hash(i)) * smoothstep(.45, .1, length(fract(g) - .5)) * under * .8;
  }
  return col * (.75 + .4 * mEnergy);
}`},

  // The surge: one wave of water light rushing out of a source (the hero) across the room, refracting
  // the room's own texture as it passes, leaving a wake of light that fades.
  marea_surge: {
    about: "A single wave of water light rushing out of a source object across the room, refracting the room's texture.",
    suits: ['all'],
    params: {speed: 700, width: 26, fade: 2.5, _: 0},
    glsl: `vec3 fx_marea_surge(Px p, int k) {
  float T = cA[k].y, R = T * cp[k].x;
  vec2 d = p.P - cA[k].zw;
  float r = length(d), front = r - R + 14. * sin(atan(d.y, d.x) * 7. + T * 3.);
  float ring = exp(-front * front / (cp[k].y * cp[k].y));
  float wake = smoothstep(10., -80., front) * exp(-max(-front, 0.) / 420.);
  float img = F(p.P - d / max(r, 1.) * ring * 30.).a;
  vec3 col = mix(C0(k), C1(k), clamp(r / 1500., 0., 1.)) * (ring * (.9 + .9 * img) + wake * .3 * (.3 + img)) + C2(k) * ring * ring * .7;
  return col * exp(-T / max(cp[k].z, .1));
}`},

  // Film light: a sodium streetlamp that strikes up red and warms to amber over a surface (mode 0), or a warm
  // light leak burning slowly across the whole room like the edge of a reel (mode 1). Both carry film grain.
  marea_leak: {
    about: 'Film light: a sodium streetlamp striking up over a surface (mode 0: x, y, size), a warm light leak drifting across the room (mode 1: x = strength, size = seconds to cross), dust in the light (mode 2: x = strength, size = cell).',
    suits: ['wall1', 'all'],
    params: {mode: 0, x: .3, y: .1, size: .5},
    glsl: `vec3 fx_marea_leak(Px p, int k) {
  float T = cA[k].y, g = .88 + .24 * hash(floor(p.P / 2.) + floor(p.t * 24.) * 7.31);
  if (cp[k].x < .5) {
    vec2 d = (p.bp - vec2(cp[k].y, cp[k].z)) * vec2(p.box.z / max(p.box.w, 1.), 1.);   // in surface heights, y down
    float warm = smoothstep(.3, 3.8, T);
    float strike = mix(step(.4, hash(vec2(floor(T * 13.), 3.))) * smoothstep(0., .4, T), 1., warm);
    float w = .025 + max(d.y, 0.) * cp[k].w;                       // the cone widens toward the floor
    float cone = smoothstep(w, w * .45, abs(d.x)) * smoothstep(-.01, .03, d.y) * (.22 + .78 * exp(-d.y * 2.2));
    float haze = exp(-dot(d, d) * 9.) * .35 + exp(-length(d) * 4.) * .12;
    float head = exp(-dot(d, d) * 900.);
    vec3 col = mix(C1(k), C0(k), warm) * (cone * .62 + haze) + C2(k) * head * 1.4 * warm;
    return col * strike * g * (.6 + .4 * p.app);
  }
  if (cp[k].x > 1.5) {                             // dust in the light: motes drifting up, one per cell, catching the beat
    vec2 g = p.P / max(cp[k].w, 12.) + vec2(p.t * .04, p.t * .11), i = floor(g), f = fract(g) - .5;
    float h = hash(i);
    if (h > .26) return vec3(0.);
    vec2 o = (vec2(hash(i + 3.1), hash(i + 7.7)) - .5) * .5 + .12 * vec2(sin(p.t * .7 + h * 40.), cos(p.t * .5 + h * 70.));
    float tw = .45 + .55 * sin(p.t * (1. + 2. * h) + h * 60.) * sin(p.t * (1. + 2. * h) + h * 60.);
    float m = exp(-dot(f - o, f - o) * (90. + 200. * h)) * tw * (.6 + .5 * mBeat) * .8;
    return pal(k, h * 2.4) * m * cp[k].y * 2.2;
  }
  float x = p.P.x / 1920., y = p.P.y / 1080., pos = -.35 + 1.7 * T / max(cp[k].w, .1);
  float n = noise(vec2(x * 3. - T * .3, y * 2. + T * .2)) * .6 + noise(vec2(x * 7., y * 5. - T * .5)) * .4;
  float burn = exp(-pow((x - pos + (n - .5) * .3) * 3.6, 2.)) * smoothstep(1.15, .05, y + (n - .5) * .3);
  vec3 col = mix(C1(k), C0(k), smoothstep(.2, .9, burn)) * burn + C2(k) * pow(burn, 4.) * .6;
  return col * g * cp[k].y;
}`},
}
