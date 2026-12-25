// VENDORED from shows/no-broke-boys/fx.js by effects/kit/vendor.mjs: don't edit here (the kit's GLSL renames happen in the kit modules).
// "No Broke Boys" own effects (prefix nbb_): a black-card chrome club in black space, one acid-lime accent.
//   nbb_cat     the resident dancer: a neon-line cat in chrome shades on the block3, feet on the hero's base line.
//               It bobs on kicks, swishes on hats, hits poses on snares; cp.w picks the dance move (see NBB_MOVES).
//   nbb_type    NO BROKE BOYS as kinetic chrome type: stamp, glitch slice, ticker rows, one huge word per beat.
//   nbb_card    a black titanium card spinning in 3D: chrome rim, chip, the words embossed, a cat-head logo.
//   nbb_hero    the hero in chrome; in its solo it charges up with acid lime, one notch a beat.
// Contract as in effects/catalog.js: vec3 fx_<name>(Px p, int k); params cp[k], colours C0/C1/C2, cue clock cA[k].y.
// Colours: C0 = the accent (lime), C1 = chrome (silver), C2 = a second tone (eyes, inner lines).

const LIB = `#ifndef NBB_LIB
#define NBB_LIB
float nbbSeg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0., 1.)); }
float nbbEll(vec2 p, vec2 r) { float k0 = length(p / r), k1 = length(p / (r * r)); return k0 * (k0 - 1.) / max(k1, 1e-5); }
float nbbSmin(float a, float b, float k) { float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
vec2 nbbRot(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
float nbbBox(vec2 p, vec2 b, float r) { vec2 d = abs(p) - b + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
float nbbTri(vec2 p, vec2 p0, vec2 p1, vec2 p2) {             // signed distance to a triangle (no sign(): see CLAUDE.md)
  vec2 e0 = p1 - p0, e1 = p2 - p1, e2 = p0 - p2, v0 = p - p0, v1 = p - p1, v2 = p - p2;
  vec2 q0 = v0 - e0 * clamp(dot(v0, e0) / dot(e0, e0), 0., 1.);
  vec2 q1 = v1 - e1 * clamp(dot(v1, e1) / dot(e1, e1), 0., 1.);
  vec2 q2 = v2 - e2 * clamp(dot(v2, e2) / dot(e2, e2), 0., 1.);
  float s = e0.x * e2.y - e0.y * e2.x > 0. ? 1. : -1.;
  vec2 d = min(min(vec2(dot(q0, q0), s * (v0.x * e0.y - v0.y * e0.x)), vec2(dot(q1, q1), s * (v1.x * e1.y - v1.y * e1.x))),
               vec2(dot(q2, q2), s * (v2.x * e2.y - v2.y * e2.x)));
  return d.y > 0. ? -sqrt(d.x) : sqrt(d.x);
}
// liquid chrome: bright sky, a dark horizon, the acid colour reflected in the lower half
vec3 nbbChrome(float y, vec3 silver, vec3 acc) {
  vec3 hi = mix(silver * 1.1, silver * .28, smoothstep(.0, .5, y));
  vec3 lo = mix(acc * .55 + silver * .18, silver * .95, smoothstep(.52, .95, y));
  return y < .5 ? hi : lo;
}
#endif
`

const TEXT = `#ifndef NBB_TEXT
#define NBB_TEXT
uniform sampler2D textTex;   // compose.js draws recipe.text: r = letters, g = their glow
uniform vec2 textInfo;
// uv: x 0..1 across the 1024 x 256 text image, y 0..1 top-down. Words of "NO BROKE BOYS" (measured, .run/nbb_textmeasure.mjs):
// NO .050-.223, BROKE .254-.625, BOYS .656-.950; the letters stand between y .309 and .621.
vec2 nbbTx(vec2 uv) {
  if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return vec2(0.);
  return texture(textTex, vec2(uv.x, 1. - uv.y)).rg;
}
vec2 nbbWord(float i) { return i < .5 ? vec2(.050, .223) : i < 1.5 ? vec2(.254, .625) : i < 2.5 ? vec2(.656, .950) : vec2(.05, .95); }
#endif
`

export const fx = {
  nbb_cat: {
    about: 'The resident dancer: a neon-line cat in chrome shades standing on the hero\'s base line, dancing on the beat.',
    suits: ['block3', 'top3'],
    // x, y: the feet (projector px, from the hero outline in index.js); h: height in px; move: the dance
    //   0 intro (draws itself on, hands on hips)  1 two-step groove  2 drop: hop + raise the roof + spins
    //   3 vogue (a new pose each beat)  4 presents the hero and freezes  5 slow-motion glide (breakdown)
    //   6 flexes the black card  7 shades down: lowers its shades and winks  8 waves goodbye and switches off
    //   9 winds up before a drop (sinks low, tail up)
    params: {x: 830, y: 1045, h: 155, move: 1},
    glsl: LIB + `
void nbbVogue(float i, out vec4 A, out vec4 S) {   // A: left shoulder/elbow, right shoulder/elbow; S: sway, lean, crouch, tilt
  if (i < .5)       { A = vec4(1.95, 1.6, 1.95, 1.6);  S = vec4(0., 0., .2, 0.); }          // framing the face
  else if (i < 1.5) { A = vec4(.95, -1.9, 2.8, .05);   S = vec4(-.03, .12, .05, .14); }     // disco point
  else if (i < 2.5) { A = vec4(1.65, .6, 1.65, .6);    S = vec4(0., 0., .45, 0.); }         // wings out, low
  else              { A = vec4(2.5, 1.8, .95, -1.9);   S = vec4(.05, -.15, .1, -.2); }      // hand behind the head, hip pop
}
float nbbLn(float d, float H) { return smoothstep(2.1, .7, abs(d) * H); }
vec3 fx_nbb_cat(Px p, int k) {
  float H = max(cp[k].z, 40.);
  vec2 q = vec2(p.P.x - cp[k].x, cp[k].y - p.P.y) / H;          // cat units: feet at y 0, y up, height 1
  if (q.x < -.9 || q.x > .8 || q.y < -.28 || q.y > 1.4) return vec3(0.);
  int mv = int(cp[k].w + .5);
  float T = cA[k].y, B = mBeatN, ph = mPhase, kick = mKick, sn = mSnare, hat = mHat, PI = 3.14159;
  float alt = sin(PI * B), land = exp(-ph * 8.), side = mod(floor(B * .5), 2.) * 2. - 1.;

  // ---- the pose for this frame ----
  float sway = 0., hop = 0., lean = 0., crouch = 0., tilt = 0., bob = -.03 * kick, look = 0., spin = 0., squash = 0.;
  vec4 A = vec4(.95, -1.9, .95, -1.9);                         // hands on hips
  float lL = 0., lR = 0., sw = .35 * sin(B * PI * .5) + .3 * hat * alt, shade = 0., wink = 0., card = 0., reveal = 9., blink = 0.;
  if (mv == 0) {                                               // intro: lights up from the feet, cool stance, a nod per kick
    reveal = T * .55 - .05; tilt = .05 * sin(T * 1.3); sw = .3 * sin(T * 1.6) + .25 * hat;
  } else if (mv == 1) {                                        // two-step: side to side, knees dip, finger snaps on the snare
    sway = .04 * alt; lean = -.07 * alt; crouch = .22 * land; tilt = .1 * alt;
    lL = max(0., alt) * .55; lR = max(0., -alt) * .55;
    A = vec4(.5 + .22 * alt, 1.25, .5 - .22 * alt, 1.25);
    A.xy += side < 0. ? vec2(1.5, .5) * sn : vec2(0.); A.zw += side > 0. ? vec2(1.5, .5) * sn : vec2(0.);
  } else if (mv == 2) {                                        // the drop: a hop each beat, raise the roof, a spin every 8 beats
    hop = .075 * (1. - pow(2. * ph - 1., 2.)); squash = .07 * land; crouch = .4 * land;
    A = vec4(2.45 + .35 * sn, .25 + .9 * land, 2.45 + .35 * sn, .25 + .9 * land);
    tilt = .14 * alt; bob = -.045 * kick; sw = .55 * alt + .35 * hat;
    float f8 = fract(B / 8.);
    spin = smoothstep(.76, 1., f8) * 6.2832;
  } else if (mv == 3 || mv == 6) {                             // vogue: a new pose on every beat (6: the same with the card)
    vec4 A0, S0, A1, S1;
    float i1 = mod(floor(B), 4.);
    nbbVogue(mod(i1 + 3., 4.), A0, S0); nbbVogue(i1, A1, S1);
    float e = smoothstep(0., .16, ph);
    A = mix(A0, A1, e); vec4 S = mix(S0, S1, e);
    sway = S.x; lean = S.y; crouch = S.z; tilt = S.w;
    if (mv == 6) { A.zw = vec2(1.9 + .25 * sn, .9); card = 1.; }
  } else if (mv == 4) {                                        // turns to the hero, presents it, freezes
    float e = smoothstep(0., .45, T);
    look = e; A = mix(A, vec4(.95, -1.9, 1.55, .3), e); lean = -.06 * e; tilt = -.1 * e; bob = .006 * sin(T * 2.);
    sw = .45 * (1. - e) + .15;
  } else if (mv == 5) {                                        // slow-motion glide with a robot arm wave
    float s4 = sin(PI * B * .25), s2 = sin(PI * B * .5);
    sway = .07 * s4; lean = -.09 * s4; tilt = .12 * sin(PI * B * .25 + 1.);
    A = vec4(1.45 + .45 * s2, .7 * sin(PI * B * .5 - 1.3), 1.45 - .45 * s2, .7 * sin(PI * B * .5 + 1.9));
    lL = .3 * max(0., s2); lR = .3 * max(0., -s2); sw = .45 * sin(PI * B * .25 + 2.); bob = -.012 * kick;
  } else if (mv == 7) {                                        // shades down: lowers them, winks, nods, pushes them back up
    float down = smoothstep(.15, .9, T) * (1. - smoothstep(5.05, 5.45, T));
    float paw = max(smoothstep(0., .25, T) * (1. - smoothstep(.85, 1.2, T)), smoothstep(4.8, 5.05, T) * (1. - smoothstep(5.45, 5.7, T)));
    shade = down; wink = smoothstep(1.1, 1.2, T) * (1. - smoothstep(1.45, 1.6, T));
    A = mix(vec4(.95, -1.9, .95, -1.9), vec4(.95, -1.9, 2.55, 2.25), paw);
    bob = T > 1.9 ? -.05 * kick : 0.; tilt = .06 * sin(T * 1.7); crouch = T > 1.9 ? .25 * land : 0.;
    sw = .25 * sin(T * 2.) + .3 * hat;
  } else if (mv == 9) {                                        // wind-up before a drop: sinks lower and lower, arms back, tail up
    float e = smoothstep(0., 3., T);
    crouch = .2 + .55 * e; A = vec4(.35 - .5 * e, .5, .35 - .5 * e, .5); sw = -.6 + .08 * sin(T * 30.) * e; bob = -.03 * kick * (1. - e);
    tilt = .04 * sin(T * 2.);
  } else {                                                     // waves goodbye, then the neon switches off from the top
    A = vec4(.95, -1.9, 2.55, .35 + .45 * sin(T * 7.));
    tilt = .08 * sin(T * 3.5); reveal = 1.45 - smoothstep(2.4, 4.4, T) * 1.6; sw = .3 * sin(T * 2.2);
  }

  // ---- the glossy floor: the cat reflected below its feet ----
  vec2 q0 = q;
  float floorLine = smoothstep(1.6, .4, abs(q.y) * H) * step(-.66, q.x) * step(q.x, .4) * (.35 + .65 * exp(-q.x * q.x * 9.));
  float att = 1.;
  if (q.y < 0.) { att = .2 * exp(q.y * 14.); q.y = -q.y; }

  // ---- skeleton ----
  vec2 H0 = vec2(sway, .28 - crouch * .075 + hop);
  float cs = cos(spin), sx = cs < 0. ? min(cs, -.3) : max(cs, .3);
  q.x = (q.x - H0.x) / sx + H0.x;                              // a 2D spin: narrows to the side view, shows its back, front again
  float front = step(0., cs);
  q.y = q.y / (1. - squash) ;
  vec2 tq = nbbRot(q - H0, -lean);                             // torso frame (origin at the hips)

  // legs (cat frame): hips to knees to feet, the feet stay on the floor unless lifted
  float dLeg = 9.;
  for (int i = 0; i < 2; i++) {
    float sd = i == 0 ? -1. : 1., lift = i == 0 ? lL : lR;
    vec2 hip = H0 + nbbRot(vec2(sd * .065, 0.), lean);
    vec2 ft = vec2(sd * .095 + sway * .3, hop + lift * .09);
    vec2 kn = mix(hip, ft, .5) + vec2(sd * (.015 + crouch * .06 + lift * .035), lift * .03);
    dLeg = min(dLeg, min(nbbSeg(q, hip, kn), nbbSeg(q, kn, ft)) - .042);
    dLeg = min(dLeg, nbbEll(q - ft - vec2(sd * .03, .0), vec2(.06, .027)));
  }
  // tail: four segments curling up on the left, swished by the hats
  float dTail = 9.;
  { vec2 a = H0 + vec2(-.1, .03); float ang = 3.5 + .22 * sw;
    for (int i = 0; i < 4; i++) {
      ang -= .5 + .28 * sw;
      vec2 b = a + vec2(cos(ang), sin(ang)) * .085;
      dTail = min(dTail, nbbSeg(q, a, b) - (.03 - .004 * float(i)));
      a = b;
    } }
  // torso and the chest bib
  float dTorso = nbbEll(tq - vec2(0., .135), vec2(.135, .165));
  // arms (torso frame): shoulder, elbow, paw; angles from straight down, turning outwards
  float dArm = 9.; vec2 pawR = vec2(0.); float aR2 = 0.;
  for (int i = 0; i < 2; i++) {
    float sd = i == 0 ? -1. : 1.;
    float a1 = i == 0 ? A.x : A.z, a2 = a1 + (i == 0 ? A.y : A.w);
    vec2 s = vec2(sd * .105, .235), e = s + vec2(sd * sin(a1), -cos(a1)) * .15, w = e + vec2(sd * sin(a2), -cos(a2)) * .14;
    dArm = min(dArm, min(min(nbbSeg(tq, s, e), nbbSeg(tq, e, w)) - .033, length(tq - w) - .043));
    if (i == 1) { pawR = w; aR2 = a2; }
  }
  // head (head frame: tilted, bobbing)
  vec2 hc = vec2(0., .29) + nbbRot(vec2(0., .135), tilt) + vec2(0., bob);
  vec2 hq = nbbRot(tq - hc, -tilt);
  float dHeadE = nbbEll(hq, vec2(.19, .15));
  vec2 eq = vec2(abs(hq.x), hq.y);
  float dEar = nbbTri(eq, vec2(.055, .11), vec2(.185, .025), vec2(.165, .255 + .02 * kick));
  float dHead = min(dHeadE, dEar);
  float dBody = nbbSmin(nbbSmin(dTorso, dLeg, .03), dTail, .02);
  dBody = nbbSmin(dBody, dHead, .012);
  float dAll = min(dBody, dArm);

  // ---- light it ----
  vec3 lime = C0(k), chrome = C1(k), eye = C2(k);
  float inside = smoothstep(.8, -.8, dAll * H);
  float line = nbbLn(dAll, H) + nbbLn(dArm, H) * step(dBody, 0.) + nbbLn(dHeadE, H) * step(dTorso, 0.) * .85
             + nbbLn(dEar + .032, H) * step(dEar, -.032) * .6 * front;
  float x = abs(dAll) * H, glow = exp(-x / 3.5) * .5 + exp(-x / 11.) * .16;
  float bib = smoothstep(.006, -.006, nbbEll(tq - vec2(0., .12), vec2(.07, .1))) * front;
  vec3 c = chrome * inside * (.07 + .06 * clamp(1. - q.y, 0., 1.) + .06 * bib);
  c += lime * glow * 1.25 + mix(lime, vec3(1.), .45) * line * 1.45;

  // the face: shades (chrome, a lime reflection, a glint), eyes when they come down, whiskers, mouth
  if (front > .5 && abs(hq.x) < .42 && hq.y > -.2 && hq.y < .16) {
    float fc = look * .06, fx = abs(hq.x - fc), sdx = hq.x - fc > 0. ? 1. : -1.;
    vec2 lp = vec2(fx - .082, hq.y - .012 + shade * .072);
    float dLens = nbbBox(lp, vec2(.066, .041), .022);
    // eyes behind the shades
    float er = .032 * (1. - (sdx > 0. ? wink : 0.)) + .003;
    vec2 ep = vec2(fx - .08, hq.y - .018);
    float dEye = nbbEll(ep, vec2(.047, er));
    float eyeIn = smoothstep(.006, -.006, dEye) * step(.02, shade);
    float pupil = smoothstep(.004, -.004, nbbEll(ep - vec2(.004 * look, 0.), vec2(.01, max(er - .006, .002))));
    c = mix(c, eye * (1.25 + .4 * kick) * (1. - .85 * pupil) + vec3(1.) * smoothstep(.012, 0., length(ep - vec2(-.018, .012))) * .9, eyeIn);
    c += eye * nbbLn(dEye, H) * step(.02, shade) * .8;
    float lens = smoothstep(.8, -.8, dLens * H);
    float ly = clamp((lp.y + .041) / .082, 0., 1.);
    vec3 glass = nbbChrome(1. - ly, chrome, lime) * .95;
    float glint = exp(-pow((lp.x * 1.2 + lp.y - .09 + .18 * fract(B * .25)) * 34., 2.)) * (1. + 1.5 * mBeat);
    c = mix(c, glass + vec3(1.) * glint * .9, lens);
    c += mix(chrome, vec3(1.), .5) * nbbLn(dLens, H) * 1.1;
    float dWire = min(nbbSeg(vec2(fx, hq.y + shade * .072), vec2(0., .03), vec2(.02, .03)), nbbSeg(vec2(fx, hq.y + shade * .072), vec2(.148, .035), vec2(.186, .05)));
    c += chrome * nbbLn(dWire, H) * 1.1;
    // whiskers twitch on the hats; a nose and a little w mouth
    vec2 wq = vec2(fx, hq.y);
    float tw = .012 * hat;
    float dWh = min(min(nbbSeg(wq, vec2(.11, -.045), vec2(.3, -.018 + tw)), nbbSeg(wq, vec2(.12, -.062), vec2(.31, -.068 + tw))),
                    nbbSeg(wq, vec2(.11, -.078), vec2(.29, -.118 + tw)));
    float dMouth = abs(length(wq - vec2(.021, -.064)) - .021) + step(-.064, hq.y) * 9.;
    float dNose = nbbEll(vec2(hq.x - fc, hq.y + .045), vec2(.019, .011));
    c += mix(lime, vec3(1.), .3) * nbbLn(dWh, H) * .9;
    c += mix(lime, vec3(1.), .35) * (nbbLn(dMouth, H) + smoothstep(.006, -.006, dNose) * 1.2);
  }
  // the black card in the right paw (move 6): a titanium card, chrome rim, an acid stripe
  if (card > .5) {
    vec2 cq = nbbRot(tq - pawR - vec2(0., .14), .18 + .4 * sn);   // held up high beside the ear, fanned on the snare
    float dC = nbbBox(cq, vec2(.095, .06), .012);
    float inC = smoothstep(.8, -.8, dC * H);
    vec3 cc = chrome * .06 + lime * smoothstep(.01, 0., abs(cq.y - .025) - .008) * .9 + chrome * .5 * step(nbbBox(cq - vec2(-.05, -.005), vec2(.022, .016), .004), 0.);
    c = mix(c, cc, inC) + mix(chrome, vec3(1.), .5) * nbbLn(dC, H) * (1.2 + 1.5 * kick);
  }

  // switch on from the feet up (intro) or off from the ears down (finale): a hot scan line at the edge
  float shown = smoothstep(.02, -.02, q.y - reveal);
  c = c * shown + mix(lime, vec3(1.), .6) * exp(-abs(q.y - reveal) * H / 2.5) * step(dAll, .02) * step(reveal, 1.4) * 1.3;
  c *= (.82 + .25 * mBeat + .3 * kick) * att;
  // the floor line and a pool of light under the feet (brighter while the cat stands alone, move 7)
  float pool = exp(-pow(q0.x / .28, 2.) - pow(q0.y / .03, 2.)) * (mv == 7 ? .4 : .2);
  return c + (mix(chrome * .5, lime, .5 * kick) * floorLine * (.5 + .7 * kick) + chrome * pool) * step(0., reveal - .02);
}`},

  nbb_type: {
    about: 'NO BROKE BOYS as kinetic chrome type: words stamped on the beat, glitch slices, ticker rows, one huge word per beat.',
    suits: ['wall1'],
    // mode: 0 stamp (NO, BROKE, BOYS land on beats 1-3, all flash on 4)  1 slice (the phrase in chrome, sliced on snares)
    //       2 ticker (rows scrolling a notch a beat, alternate directions, the centre row solid)  3 word (one huge word a beat)
    // y: centre (0..1 down the surface); size: width as a share of the surface; beat: shifts the beat count (so NO lands on a downbeat)
    params: {mode: 1, y: .5, size: .8, beat: 0},
    glsl: LIB + TEXT + `
vec3 fx_nbb_type(Px p, int k) {
  int md = int(cp[k].x + .5);
  vec4 b = p.box;
  float Wt = max(cp[k].z, .05) * 2. * b.z;                      // width of the text image on screen (px)
  vec2 c = vec2(b.x, b.y - b.w + 2. * b.w * cp[k].y);
  float B = mBeatN + cp[k].w, ph = mPhase, wi = mod(floor(B), 4.), hitE = exp(-ph * 9.);
  vec3 lime = C0(k), chrome = C1(k), col = vec3(0.);
  if (md == 2) {
    float rowH = Wt * .312 * .25 * 1.6, yr = (p.P.y - c.y) / rowH, ri = floor(yr + .5);
    if (abs(ri) > 3.) return vec3(0.);
    float dir = mod(ri, 2.) < .5 ? 1. : -1.;
    float x = (p.P.x - c.x) / Wt + dir * (floor(B) + smoothstep(0., .3, ph)) * .0769 + ri * .37;
    vec2 uv = vec2(fract(x), .465 + (yr - ri) * rowH / (Wt * .25));
    float r = nbbTx(uv).r, e = 1.6 / Wt;
    float lo = min(min(nbbTx(uv + vec2(e, 0.)).r, nbbTx(uv - vec2(e, 0.)).r), min(nbbTx(uv + vec2(0., e * 4.)).r, nbbTx(uv - vec2(0., e * 4.)).r));
    float hi = max(max(nbbTx(uv + vec2(e, 0.)).r, nbbTx(uv - vec2(e, 0.)).r), max(nbbTx(uv + vec2(0., e * 4.)).r, nbbTx(uv - vec2(0., e * 4.)).r));
    float outl = smoothstep(.25, .7, hi - lo), solid = smoothstep(.3, .7, r);
    float yy = clamp((uv.y - .309) / .312, 0., 1.), fade = 1. - abs(ri) * .2;
    float flash = step(.8, hash(vec2(ri, floor(B)))) * hitE;     // now and then a row lights solid lime on the beat
    if (ri == 0.) col = nbbChrome(yy, chrome, lime) * solid * 1.2 + lime * outl * .5;
    else col = mix(lime, vec3(1.), .15) * outl * (1.15 + .4 * mBeat) * fade + lime * solid * flash * .8;
    return col;
  }
  // a phrase or a single word, centred on c
  vec2 wr = md == 3 ? nbbWord(wi) : vec2(.05, .95);
  float scale = Wt / ((wr.y - wr.x) * 1024.), punch = 1. + (md == 3 ? .1 : 0.) * hitE;
  vec2 uv = vec2((wr.x + wr.y) * .5 + (p.P.x - c.x) / (scale * punch * 1024.), .465 + (p.P.y - c.y) / (scale * punch * 256.));
  if (md == 3 && (uv.x < wr.x - .012 || uv.x > wr.y + .012)) return vec3(0.);
  // glitch slices: rows of the letters jump sideways on the snare, an acid ghost splits off
  float row = floor((uv.y - .309) / .312 * 11.);
  float g = step(.58, hash(vec2(row, floor(p.t * 11.)))) * clamp(mSnare * 1.3 + (md == 1 ? .3 * mHat : 0.), 0., 1.);
  float sh = (hash(vec2(row, floor(p.t * 23.))) - .5) * .07 * g;
  vec2 u0 = uv + vec2(sh, 0.);
  float split = .004 + .014 * g + (md == 3 ? .02 * hitE : 0.);
  vec2 t0 = nbbTx(u0);
  float m = smoothstep(.3, .7, t0.r), ghost = smoothstep(.3, .7, nbbTx(u0 + vec2(split, 0.)).r);
  float on = 1.;
  if (md == 0) {                                                // stamp: earlier words hold, this beat's word lands big
    float w0 = u0.x < .2385 ? 0. : u0.x < .6405 ? 1. : 2.;
    on = step(w0, wi - .5) + step(2.5, wi);
    if (wi < 2.5) {
      vec2 wr1 = nbbWord(wi), wc = vec2((wr1.x + wr1.y) * .5, .465);
      vec2 u1 = wc + (u0 - wc) / (1. + .35 * hitE);
      float m1 = smoothstep(.3, .7, nbbTx(u1).r) * step(wr1.x - .01, u1.x) * step(u1.x, wr1.y + .01);
      m = max(m * on, m1); ghost *= on; on = 1.;
      col += vec3(1.) * m1 * hitE * .9;
    }
  }
  float yy = clamp((uv.y - .309) / .312, 0., 1.);
  float spec = exp(-pow((uv.x * 3.2 - uv.y * 1.2) - (fract(B * .125) * 4.6 - 1.2), 2.) * 18.);
  col += (nbbChrome(yy, chrome, lime) * 1.15 + vec3(1.) * spec * .8) * m * on
       + lime * ghost * (1. - m) * (.35 + 1.2 * g) * on;
  if (md == 0 || md == 3) col += vec3(1.) * m * on * step(2.5, wi) * hitE * .7;   // the whole phrase flashes on beat 4
  return col * (.85 + .3 * mKick);
}`},

  nbb_card: {
    about: 'A black titanium card spinning in 3D on the big canvas: chrome rim, chip, the words embossed, a cat-head logo.',
    suits: ['wall1'],
    // size: half width as a share of the surface's half width; y: centre (0..1 down); mode: 0 slow spin, 1 flips every bar,
    // 2 flips every beat, 3 hangs face-on and sways; tilt: how far it tips back and forth
    params: {size: .6, y: .45, mode: 0, tilt: .25},
    glsl: LIB + TEXT + `
vec3 fx_nbb_card(Px p, int k) {
  float S = max(cp[k].x, .1) * p.box.z;
  vec2 c = vec2(p.box.x, p.box.y - p.box.w + 2. * p.box.w * cp[k].y);
  vec2 s = (p.P - c) / S; s.y = -s.y;
  if (abs(s.x) > 1.5 || abs(s.y) > 1.15) return vec3(0.);
  int md = int(cp[k].z + .5);
  float T = cA[k].y, B = mBeatN, th;
  if (md == 0) th = T * .55 + .5 * smoothstep(0., .25, mPhase) * 0.;
  else if (md == 3) th = .35 * sin(T * .8);
  else { float n = md == 1 ? 4. : 1., f = fract(B / n); th = 3.14159 * (floor(B / n) + smoothstep(0., .45, f)); }
  float tl = cp[k].w * sin(T * .7 + 1.), cy = cos(th), sy = sin(th), cx = cos(tl), sx = sin(tl);
  vec3 ex = vec3(cy, sx * sy, -cx * sy), ey = vec3(0., cx, sx), n = cross(ex, ey);
  vec3 ro = vec3(0., 0., -3.2), rd = vec3(s, 3.2);
  float dn = dot(n, rd);
  if (abs(dn) < 1e-4) return vec3(0.);
  vec3 h = ro + rd * (-dot(n, ro) / dn);
  vec2 u = vec2(dot(h, ex), dot(h, ey));
  float frontF = step(0., dn);
  if (frontF < .5) u.x = -u.x;                                   // the back reads the right way round
  float d = nbbBox(u, vec2(1., .63), .075);
  float pxU = length(h - ro) / 3.2 / S;                          // card units per screen pixel (roughly)
  float inside = smoothstep(pxU, -pxU, d);
  float rim = smoothstep(2.2 * pxU, .6 * pxU, abs(d)), halo = exp(-max(d, 0.) / (pxU * 9.)) * step(0., d);
  vec3 lime = C0(k), chrome = C1(k);
  float facing = abs(dn) / length(rd), edgeOn = pow(1. - facing, 5.);
  float sweep = exp(-pow(u.x * .8 + u.y * .5 - 2.2 * sin(th * .5 + T * .35), 2.) * 6.);
  vec3 col = chrome * (.045 + .03 * hash(vec2(floor(u.y * 140.), 3.))) * inside + chrome * sweep * .35 * inside;
  if (frontF > .5) {
    float chip = nbbBox(u - vec2(-.6, .1), vec2(.15, .11), .03);
    float lines = step(abs(u.y - .1), .004 * 9.) * 0.;
    vec2 cu = u - vec2(-.6, .1);
    float grid = smoothstep(pxU * 1.5, 0., min(abs(cu.x + .02), min(abs(cu.y - .035), abs(cu.y + .035)))) * step(chip, 0.);
    col += (nbbChrome(clamp(.5 - cu.y * 4., 0., 1.), chrome, lime) * .8 * (1. - .7 * grid)) * smoothstep(pxU, -pxU, chip);
    vec2 wv = u - vec2(-.32, .1);
    float ang = abs(atan(wv.y, wv.x)), wr = length(wv);
    float waves = smoothstep(2. * pxU, .5 * pxU, abs(fract(wr / .06 + .5) - .5) * .06) * step(ang, .55) * step(wr, .2) * step(.04, wr);
    col += lime * waves * (.6 + .8 * mHat);
    vec2 tu = vec2(.5 + (u.x + .2) / 1.5, .465 - (u.y + .43) / (1.5 / 4.));   // the words, embossed bottom left
    float tm = smoothstep(.3, .7, nbbTx(tu).r);
    col += nbbChrome(clamp((tu.y - .309) / .312, 0., 1.), chrome, lime) * tm * 1.1;
    vec2 lq = u - vec2(.72, .36);                                // the cat-head logo
    float dl = min(nbbEll(lq, vec2(.12, .095)), nbbTri(vec2(abs(lq.x), lq.y), vec2(.035, .07), vec2(.115, .015), vec2(.105, .16)));
    col += lime * (smoothstep(2. * pxU, .6 * pxU, abs(dl)) * 1.3 + smoothstep(pxU, -pxU, dl) * .18);
  } else {
    col += chrome * .05 * step(abs(u.y - .36), .11) * inside;     // the magnetic stripe
    col += chrome * smoothstep(1.5 * pxU, .3 * pxU, abs(abs(u.y - .36) - .11)) * .5 * step(abs(u.x), .98);
    vec2 sq = u - vec2(-.25, -.05);
    float panel = nbbBox(sq, vec2(.5, .11), .02);
    col += chrome * .22 * smoothstep(pxU, -pxU, panel);
    col += lime * smoothstep(2. * pxU, .4 * pxU, abs(sq.y - .05 * sin(sq.x * 22. + 1.) * smoothstep(.45, .2, abs(sq.x)))) * step(abs(sq.x), .42) * 1.1;
  }
  col += mix(chrome, vec3(1.), .55) * rim * (1. + 2.5 * edgeOn + 1.2 * mKick) + lime * halo * (.25 + .35 * mBeat);
  return col;
}`},

  nbb_hero: {
    about: 'The hero in chrome (a rim, a running highlight, a lime glow on the kick); mode 1 charges it with acid lime over the cue.',
    suits: ['hero'],
    // mode: 0 chrome, 1 the charge (fills a notch a beat over "seconds", full = it flashes on every kick); seconds: the charge time
    params: {mode: 0, seconds: 20, _: 0, __: 0},
    glsl: `vec3 fx_nbb_hero(Px p, int k) {
  vec3 lime = C0(k), chrome = C1(k);
  float y = 1. - p.bp.y, x = p.bp.x, T = cA[k].y;
  float rim = smoothstep(4., 1., p.edge) * realEdge(p.id, p.edge, p.P);
  float stripe = exp(-pow((x - .3 - .04 * sin(p.t * .7)) * 22., 2.)) * smoothstep(.05, .25, y) * smoothstep(.95, .7, y);
  vec3 c = mix(chrome, vec3(1.), .4) * rim * (.6 + .5 * mBeat) + chrome * stripe * (.35 + .5 * mHat);
  if (cp[k].x < .5) return c + lime * smoothstep(.75, 0., y) * (.08 + .45 * mKick) * (.5 + .5 * p.app);
  float dur = max(cp[k].y, 1.), lvl = clamp(floor(T / .46) * .46 / dur, 0., 1.) * 1.02;
  float wob = .012 * sin(x * 18. + p.t * 6.) * (.4 + mKick), surf = lvl + wob;
  float liquid = smoothstep(.006, -.006, y - surf);
  float full = step(.99, lvl);
  // charge bands rising through it (faster once full), bubbles; full = it boils on every kick: brighter, white-hot rim
  float bands = pow(.5 + .5 * sin((y - T * (.35 + .5 * full)) * 40.), 6.) * liquid;
  vec2 bc = vec2(x * 8., y * 30. - T * 3.), bf = (fract(bc) - .5) * vec2(1.2, 1.);   // round bubbles rising
  float bub = step(.9 - .08 * full * mKick, hash(floor(bc))) * liquid * smoothstep(.34, .2, length(bf));
  c += lime * liquid * (.3 + .32 * y / max(surf, .05)) * (.75 + .3 * mBeat) * (1. + .35 * full * mKick) + lime * bands * (.3 + .2 * full)
     + vec3(1.) * bub * (.3 + .3 * full * mKick) + vec3(1.) * smoothstep(.012, 0., abs(y - surf)) * (1. - full) * 1.1
     + mix(chrome, vec3(1.), .5) * rim * full * mKick * 1.2;
  return c;
}`},

  nbb_strips: {
    about: 'Architectural LED strips: thin lime lines across a dark wall that stack up on the kick, run dashes on the hats, or scan.',
    suits: ['wall2', 'wall4', 'seat2'],
    // lines: how many across the surface; vertical: 1 = upright lines; mode: 0 kick stack (lines light from the bottom
    // with the kick, like a meter), 1 dashes running along every line (faster on hats), 2 one line scans across per beat;
    // width: line half-width in px
    params: {lines: 16, vertical: 0, mode: 0, width: 1.6},
    glsl: `vec3 fx_nbb_strips(Px p, int k) {
  float n = max(cp[k].x, 2.), w = max(cp[k].w, .8), vert = step(.5, cp[k].y);
  float u = mix(p.bp.y, p.bp.x, vert), v = mix(p.bp.x, 1. - p.bp.y, vert);
  float span = mix(2. * p.box.w, 2. * p.box.z, vert);
  float f = u * n, i = floor(f), d = abs(fract(f) - .5) * span / n;
  float line = smoothstep(w + .9, w * .4, d), glow = exp(-d / (w * 2.5)) * .3;
  int md = int(cp[k].z + .5);
  float lit, from = vert > .5 ? i / n : (n - 1. - i) / n;              // 0 at the bottom (or the left)
  if (md == 0) lit = step(from, mKick * 1.05 - .02) * (.55 + .45 * mKick) + .12;
  else if (md == 1) {
    float dir = mod(i, 2.) < .5 ? 1. : -1.;
    lit = step(.55, fract(v * 7. - dir * (p.t * .6 + mBeatN * .25))) * (.35 + .65 * mHat) + .06;
  } else lit = smoothstep(.6, 0., abs(mod(floor(mBeatN * 2.), n) - from * n)) + .08;
  vec3 col = mix(C0(k), vec3(1.), .35 * line);
  return col * (line * 1.5 + glow) * lit * (.8 + .4 * mBeat);
}`},
}
