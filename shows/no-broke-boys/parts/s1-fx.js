// Effects of section s1 (names: <prefix>_s1_*). Same format as ../fx.js.
//   nbb_s1_stack  NO / BROKE / BOYS stacked and justified to one width on the wall1 (NO huge, BROKE and BOYS below).
//                 mode 0 stamp: one word lands per beat (from beat index "beat"), all flash on the 4th, then hold in chrome
//                 mode 1 scan: lime outlines, a chrome scan fills the letters top to bottom once a bar
//                 mode 2 glitch out: the chrome words slice harder, then switch off like a CRT (one hot line, a point) by 1.8 s

// the same guarded helpers as ../fx.js (textTex is declared once whichever file comes first)
const TEXT = `#ifndef NBB_TEXT
#define NBB_TEXT
uniform sampler2D textTex;
uniform vec2 textInfo;
vec2 nbbTx(vec2 uv) {
  if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return vec2(0.);
  return texture(textTex, vec2(uv.x, 1. - uv.y)).rg;
}
vec2 nbbWord(float i) { return i < .5 ? vec2(.050, .223) : i < 1.5 ? vec2(.254, .625) : i < 2.5 ? vec2(.656, .950) : vec2(.05, .95); }
#endif
#ifndef NBB_S1
#define NBB_S1
float nbbS1T(vec2 uv) { return texture(textTex, vec2(uv.x, 1. - uv.y)).r; }   // no bounds test: callers stay inside a word
vec3 nbbS1Chrome(float y, vec3 silver, vec3 acc) {   // liquid chrome as in ../fx.js
  vec3 hi = mix(silver * 1.1, silver * .28, smoothstep(.0, .5, y));
  vec3 lo = mix(acc * .55 + silver * .18, silver * .95, smoothstep(.52, .95, y));
  return y < .5 ? hi : lo;
}
#endif
`

export const fx = {
  nbb_s1_stack: {
    about: 'NO / BROKE / BOYS stacked and justified on the wall1: stamped a word a beat, scanned in chrome, or glitched out.',
    suits: ['wall1'],
    // mode 0 stamp, 1 scan, 2 glitch out; y: centre (0..1 down the surface); size: block width as a share of the surface;
    // beat: the song's beat index where the cue starts (stamp: word 1 lands there; scan: the bar starts there)
    params: {mode: 0, y: .5, size: .8, beat: 0},
    glsl: TEXT + `
vec3 fx_nbb_s1_stack(Px p, int k) {
  int md = int(cp[k].x + .5);
  vec4 b = p.box;
  float Wb = max(cp[k].z, .1) * 2. * b.z;
  float h0 = Wb * .078 / .173, h1 = Wb * .078 / .371, h2 = Wb * .078 / .294, gap = Wb * .05;   // justified rows
  float Ht = h0 + h1 + h2 + 2. * gap;
  vec2 c = vec2(b.x, b.y - b.w + 2. * b.w * cp[k].y), r = p.P - c, r0 = r;
  float T = cA[k].y;
  // glitch out (mode 2): holds, slices harder, then switches off like a CRT: squashed to one hot line, the line to a point
  vec3 crt = vec3(0.);
  float sqz = 0.;
  if (md == 2) {
    sqz = smoothstep(.9, 1.4, T);
    float shr = 1. - smoothstep(1.4, 1.75, T);
    r.y /= max(1. - sqz, .004); r.x /= max(shr, .004);
    float lw = mix(Ht * .02, 1.2, sqz);
    crt = mix(C0(k), vec3(1.), .55) * sqz * exp(-abs(r0.y) / lw) * smoothstep(1.5, -1.5, abs(r0.x) - Wb * .5 * shr) * 1.6;
    // the point that is left beats with the kick roll under the held vocal, then goes out just before the drop
    float dl = length(r0), dotOn = smoothstep(1.35, 1.6, T) * (1. - smoothstep(2.85, 3., T));
    crt += (vec3(1.) * exp(-dl / (3. + 5. * mKick)) * (.7 + 1.3 * mKick) + C0(k) * exp(-dl / 26.) * mKick * .45) * dotOn;
  }
  if (abs(r.x) > Wb * .75 || abs(r.y) > Ht * .5 + gap) return crt;
  float y0 = r.y + Ht * .5, wi, yl, hh;
  if (y0 < h0 + gap * .5) { wi = 0.; yl = y0; hh = h0; }
  else if (y0 < h0 + h1 + gap * 1.5) { wi = 1.; yl = y0 - h0 - gap; hh = h1; }
  else { wi = 2.; yl = y0 - h0 - h1 - 2. * gap; hh = h2; }
  vec2 wr = nbbWord(wi);
  float ww = wr.y - wr.x, B = mBeatN, ph = mPhase, hitE = exp(-ph * 8.);
  float n = floor(B + .03) - cp[k].w;                           // beats since the cue's first beat
  vec3 lime = C0(k), chrome = C1(k);
  // stamp: words land one a beat; the landing word is stretched wide and snaps in
  float landed = 1., land = 0., punch = 1.;
  if (md == 0) { landed = step(wi - .5, n); land = (abs(n - wi) < .5 ? 1. : 0.) * hitE; punch = 1. + .28 * land; }
  // glitch slices: rows of letters jump sideways on the snare (mode 2: more and more of them)
  float gl = md == 2 ? smoothstep(.1, .9, T) * .7 + mSnare : md == 1 ? .5 * mSnare : mSnare;
  float row = floor(yl / hh * 7.) + wi * 9.;
  float g = step(md == 2 ? .45 : .62, hash(vec2(row, floor(p.t * 13.)))) * clamp(gl, 0., 1.);
  float sh = (hash(vec2(row, floor(p.t * 21.))) - .5) * (md == 2 ? .14 : .09) * g;
  vec2 uv = vec2(wr.x + ((r.x / punch) / Wb + .5 + sh) * ww, .309 + yl / hh * .312);
  if (uv.x < wr.x - .01 || uv.x > wr.y + .01) return crt;
  float m = smoothstep(.3, .7, nbbS1T(uv));
  float ex = ww / Wb * 1.6, ey = .312 / hh * 1.6;
  float a1 = nbbS1T(uv + vec2(ex, 0.)), a2 = nbbS1T(uv - vec2(ex, 0.)), a3 = nbbS1T(uv + vec2(0., ey)), a4 = nbbS1T(uv - vec2(0., ey));
  float outl = smoothstep(.2, .65, max(max(a1, a2), max(a3, a4)) - min(min(a1, a2), min(a3, a4)));
  float ghost = smoothstep(.3, .7, nbbS1T(uv + vec2((.006 + .03 * g) * ww / .3, 0.))) * (1. - m);
  float yy = clamp(yl / hh, 0., 1.), xs = r.x / Wb;
  float spec = exp(-pow((xs * 2.2 - (y0 / Ht) * .9) - (fract((B - cp[k].w) * .125) * 3.4 - 1.3), 2.) * 16.);
  vec3 metal = nbbS1Chrome(yy, chrome, lime) * .98 + vec3(1.) * spec * .7;
  vec3 col;
  if (md == 1) {                                                // lime outlines, a chrome scan per bar
    float sy = fract((B - cp[k].w) * .25) * 1.25 - .1, ys = y0 / Ht;
    float band = exp(-pow((ys - sy) * 11., 2.)), trail = step(ys, sy) * exp(-(sy - ys) * 4.);
    col = lime * outl * (.75 + .45 * mBeat) + metal * m * (band * 1.1 + trail * .45) + vec3(1.) * outl * band * .6;
  } else {
    col = metal * m * landed + lime * outl * landed * (.35 + .5 * mKick) + lime * ghost * landed * (.25 + 1.1 * g);
    col += vec3(1.) * m * land * .7;                            // the landing flash
    if (md == 0) col += vec3(1.) * m * step(2.5, n) * step(n, 3.5) * hitE * .55;   // all three flash on the 4th beat
    float ul = abs(yl - hh - gap * .3) - 1.2;                   // a lime slam line under the word that just landed
    col += lime * smoothstep(1.2, 0., ul) * step(abs(r.x), Wb * .5 * punch) * land * 1.4;
  }
  return col * (.9 + .2 * mKick) * (1. - .75 * sqz) + crt;
}`},
}
