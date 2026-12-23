// VENDORED from shows/pink-lips/fx-girl.js by effects/kit/vendor.mjs: don't edit here (the kit's GLSL renames happen in the kit modules).
// Pink Lips signature effects, the girl on the slab: an animated glam woman dancing on the slab (agent: girl).
// Same format as effects/modern.js. Names start with pl_.
//
// pl_girl: a diva in neon line art (fashion-illustration style) who lives on the slab screen. A 2D figure made of
// signed distance shapes, posed per pixel from hand-made key poses blended on the song's beat grid (mBeatN), with
// layers on top: a dip on the beat, a head sway, shoulder pops on the snare, a breath. Her long hair, blown by a wind
// machine, trails her head (each lock bends from where her head is now toward where it was half a beat ago, so it
// whips when she tosses her head) and flies out on the snare; hoop earrings swing. She lip-syncs to the vocal.
// Framing: head to knees on the slab, her knees at its bottom edge.
// Colours: C0 the neon (lines, lips), C1 the fill (dress, hair, halo), C2 the highlight (gloss, sparkle, rim).

const LIB = /* glsl */`
// The key poses, 3 vec4 each (radians and girl units: her height = 1, feet at 0, y up).
// S: hip shift x, torso lean (+ toward the viewer's right), head tilt on top of the lean, hip tilt (+ raises the right hip).
// A: left shoulder, left elbow, right shoulder, right elbow (shoulder 0 = hanging, + outwards; elbow + turns the forearm
//    out/up, - folds it in). X: left shoulder lift, right shoulder lift, dip (knees bend), right upper arm toward us (0..1).
// A dance move is two keys and their mirror images: a, b, mirror a, mirror b, one step per beat (or per 2 beats).
// (Only constant indices: a dynamic index into this table cost 150-200 ms of compile time.)
const vec4 PLGK[45] = vec4[45](
  vec4(-.035, .05, -.12, -.15), vec4(.68, -1.31, .3, -1.6),    vec4(0., .01, .01, 0.),     // 0 sultry a: hips left, hands on her hip and waist
  vec4(-.03, .07, -.2, -.13),   vec4(.68, -1.31, 2.75, -4.67), vec4(0., .018, .01, 0.),    // 1 sultry b: the hand slides up her body into her hair
  vec4(-.045, .04, -.07, -.19), vec4(.5, -1.6, .9, 1.),        vec4(.026, 0., .02, 0.),    // 2 groove a: hip pop, shoulder pop, a hand up
  vec4(.012, -.02, .1, .06),    vec4(.35, -.9, .4, -1.7),      vec4(0., 0., .045, 0.),     // 3 groove b: down on the beat
  vec4(-.03, .05, -.22, -.1),   vec4(2.75, .25, 2.2, 1.3),     vec4(.015, .02, 0., 0.),    // 4 diva a: arms up
  vec4(.035, -.06, .4, .13),    vec4(1.4, .8, .7, -1.4),       vec4(0., .025, .03, 0.),    // 5 diva b: the hair whip
  vec4(-.02, .03, -.1, -.12),   vec4(2.88, 1.31, 2.88, 1.31),  vec4(.012, .012, .01, 0.),  // 6 vogue a: both hands on top of her head, elbows out
  vec4(.04, -.04, .17, .15),    vec4(2.3, .05, .7, .05),       vec4(.02, 0., .015, 0.),    // 7 vogue b: a diagonal point
  vec4(-.045, .06, -.17, -.18), vec4(.68, -1.31, 2.75, 1.61),  vec4(0., .02, .008, 0.),    // 8 pose 0: hand on hip, hand behind her head
  vec4(.03, -.05, .13, .14),    vec4(2.6, 2., 2.6, 2.),        vec4(.02, .02, 0., 0.),     // 9 pose 1: lifting her hair
  vec4(.045, -.06, .22, .17),   vec4(2.6, .1, .68, -1.31),     vec4(.025, 0., .01, 0.),    // 10 pose 2: pointing to the sky
  vec4(-.02, .03, -.28, -.1),   vec4(.32, -1.25, .32, -1.25),  vec4(0., 0., .012, 0.),     // 11 pose 3: demure, head down
  vec4(-.045, .05, -.16, -.19), vec4(.68, -1.31, .68, -1.31),  vec4(0., 0., .012, 0.),     // 12 pose 4: both hands on her hips
  vec4(-.015, .02, .08, -.05),  vec4(.68, -1.31, .5, -3.12),   vec4(0., .01, 0., .56),     // 13 kiss: fingers to her lips
  vec4(-.025, -.03, .14, -.08), vec4(.68, -1.31, 1.75, .25),   vec4(0., .015, 0., 0.));    // 14 kiss: blown out to the room
float plgSeg(vec2 p, vec2 a, vec2 b, float r1, float r2) {   // a tapered capsule
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-8), 0., 1.);
  return length(pa - ba * h) - mix(r1, r2, h);
}
float plgEll(vec2 p, vec2 r) { return (length(p / r) - 1.) * min(r.x, r.y); }   // an ellipse (approximate distance)
float plgU(float a, float b, float k) { float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
// her pose at beat position B and cue time T (md mode, mv move, R the kiss time); Sp = S half a beat ago (for her hair)
void plgPose(float B, float T, int md, int mv, float R, out vec4 S, out vec4 A, out vec4 X, out vec4 Sp) {
  // the move's two keys, picked by one-hot weights (sultry, groove, diva, vogue); the kiss sways sultry
  vec4 W = vec4(equal(ivec4(clamp(mv, 0, 3) * int(md != 1)), ivec4(0, 1, 2, 3)));
  vec4 Sa = mat4(PLGK[0], PLGK[6], PLGK[12], PLGK[18]) * W, Sb = mat4(PLGK[3], PLGK[9], PLGK[15], PLGK[21]) * W;
  vec4 Aa = mat4(PLGK[1], PLGK[7], PLGK[13], PLGK[19]) * W, Ab = mat4(PLGK[4], PLGK[10], PLGK[16], PLGK[22]) * W;
  vec4 Xa = mat4(PLGK[2], PLGK[8], PLGK[14], PLGK[20]) * W, Xb = mat4(PLGK[5], PLGK[11], PLGK[17], PLGK[23]) * W;
  float fast = W.y + W.w, kp = max(B, 0.) / (2. - fast), f = fract(kp), s = mod(floor(kp), 4.), o = mod(s, 2.);
  float m0 = step(1.5, s), m1 = step(.5, s) * step(s, 2.5);         // mirrored on steps 2, 3
  vec4 S0 = mix(Sa, Sb, o), A0 = mix(Aa, Ab, o), X0 = mix(Xa, Xb, o), S1 = mix(Sb, Sa, o), A1 = mix(Ab, Aa, o), X1 = mix(Xb, Xa, o);
  S0 *= 1. - 2. * m0; A0 = mix(A0, A0.zwxy, m0); X0 = mix(X0, X0.yxzw, m0);
  S1 *= 1. - 2. * m1; A1 = mix(A1, A1.zwxy, m1); X1 = mix(X1, X1.yxzw, m1);
  float land = dot(W, vec4(1., .5, .3, .18));
  float e = smoothstep(0., land, f);                                // eases into the next key, lands before the beat ends
  S = mix(S0, S1, e); A = mix(A0, A1, e); X = mix(X0, X1, e);
  Sp = mix(S0, S1, smoothstep(0., land, f - .5 / (2. - fast)));
  float slow = W.x, amp = .8 + .45 * mEnergy, odd = mod(floor(B), 2.), nod = mix(.04, .022, slow);
  S *= amp; X.xyz *= amp; Sp *= amp;
  S.z += nod * sin(3.1416 * B + .4); Sp.z += nod * sin(3.1416 * B - 1.17);                   // the head sways with the beat
  X.z += mix(.024, .007, slow) * (.5 + .5 * cos(6.2832 * (fract(B) - .05))) + .01 * mKick;   // down on the beat
  X.xy += .024 * mSnare * vec2(odd, 1. - odd) * (1. - .6 * slow);                             // shoulder pops on the snare
  // modes 2, 3: a still pose, breathing, her head drifting a little
  float still = step(1.5, float(md));
  vec4 V = vec4(equal(ivec4(clamp(mv, 0, 4)), ivec4(0, 1, 2, 3)));
  float v4 = float(mv >= 4);
  vec4 Ss = mat4(PLGK[24], PLGK[27], PLGK[30], PLGK[33]) * V + PLGK[36] * v4;
  vec4 As = mat4(PLGK[25], PLGK[28], PLGK[31], PLGK[34]) * V + PLGK[37] * v4;
  vec4 Xs = mat4(PLGK[26], PLGK[29], PLGK[32], PLGK[35]) * V + PLGK[38] * v4;
  S = mix(S, Ss + vec4(.005 * sin(T * .45), 0., .03 * sin(T * .6), 0.), still); Sp = mix(Sp, S, still);
  A = mix(A, As, still); X = mix(X, Xs, still);
  X.z += .004 * sin(T * 1.7);                                                                 // breath
  // mode 1, the blown kiss: fingers to her lips, then out to the room at R (her forearm's angle is unwrapped so the
  // hand folds up the short way, and leaves upwards)
  float r = T - R, isK = float(md == 1);
  float k1 = isK * smoothstep(-1.05, -.5, r) * (1. - smoothstep(0., .3, r)), k2 = isK * smoothstep(0., .3, r) * (1. - smoothstep(1., 1.7, r));
  vec4 Ak = vec4(.68, -1.31, .5, mix(-3.12 + 6.2832 * floor((A.w + 3.12) / 6.2832 + .5), 3.1632, step(0., r)));
  float wd = max(0., 1. - k1 - k2);
  Sp = Sp * wd + PLGK[39] * k1 + PLGK[42] * k2;
  S = S * wd + PLGK[39] * k1 + PLGK[42] * k2; A = A * wd + Ak * k1 + PLGK[43] * k2; X = X * wd + PLGK[41] * k1 + PLGK[44] * k2;
}
vec2 plgHead(vec4 S, vec4 X, out float tl) {         // head centre and tilt from a pose
  tl = S.y + S.z;
  return vec2(S.x, .5 - X.z) + vec2(sin(S.y), cos(S.y)) * .35 + vec2(sin(tl), cos(tl)) * .068;
}
float plgLips(vec2 q, float o) {                     // q in lip units (half width 1, y up); o = open 0..1
  float x = clamp(q.x, -1., 1.), w = 1. - x * x;
  float up = .34 - .26 * x * x - .1 * exp(-x * x * 30.) + .22 * o * w, lo = -.42 * w - .02 - .3 * o * w;
  float g0 = .03 * w - .3 * o * w, g1 = .03 * w + .22 * o * w;
  return max(max(max(q.y - up, lo - q.y), abs(q.x) - 1.), -max(q.y - g1, g0 - q.y));
}
void plgLay(inout vec3 col, inout float cov, float d, vec3 fill, vec3 ink, float px, float op) {   // one layer, front to back
  float x = d / px, ax = abs(x), a = clamp(.5 - .5 * x, 0., 1.) * op;
  col += (fill * a + ink * (clamp(1.7 - .6 * ax, 0., 1.) * 1.25 + exp(-ax * .3) * .45 + exp(-max(x, 0.) * .08) * .16) * op) * (1. - cov);
  cov = max(cov, a);
}
`

export const fx = {
  pl_girl: {
    about: 'The girl on the slab: a glam diva in neon line art (head to knees, filling the screen) who dances on the beat, lip-syncs, tosses her hair and blows kisses. ' +
      'Put it on ["slab"]. params: ' +
      'mode: 0 dance | 1 blow a kiss | 2 a still pose under a spotlight | 3 silhouette (a black cut-out with a hot rim in a bright spotlight; for intros and breaks). ' +
      'move: in dance, 0 sultry (hips sway, a hand on her hip, the other slides up her body into her hair; 2 beats a step: verses, quiet parts), ' +
      '1 groove (hip pop + shoulder pop, a hand up, down on every beat), 2 diva (arms up, then a head toss that whips her hair; 2 beats a step), ' +
      '3 vogue (snaps on every beat: hands on top of her head, then a diagonal point, mirrored); ' +
      'in pose/silhouette, the pose: 0 hand on hip + hand behind her head, 1 lifting her hair, 2 pointing to the sky, 3 demure, head down, 4 hands on hips; ' +
      'in kiss, 0 blows it to the viewer\'s right (toward the wall1), 1 to the left (she is mirrored); she sways sultry around it. ' +
      'at: kiss mode = seconds after the cue starts when the kiss leaves her lips. The camera pushes in to a close-up of her face from at-2.2 to at-1.3 s, ' +
      'her hand rises to her lips from at-1.05 s (there at at-0.5 s, lips puckered), at "at" a flare fires at her lips and her hand sweeps out and up over 0.3 s, ' +
      'she smiles, the hand comes back from at+1 s, the camera pulls back from at+1.3 to at+2.3 s. Her lips at that moment: projector px (624, 353), or (632, 353) ' +
      'when blown left: start a flying kiss there at cue.from + at. Use at >= 2.3 and a cue at least at + 2.5 s long. (While she dances, her lips move around (615-643, 240-256).) ' +
      'Other modes with screen 2: seconds after the cue starts when the slab switches off (0 = never). ' +
      'screen: 0 her alone on black, 1 a backlit halo and a thin ring behind her that pulse on the kick (default), 2 the same and the slab switches on like an old set ' +
      'at the cue start (a bright line opens into the picture; use fadeIn .05). ' +
      'Music: key poses on the beat grid, a dip on the beat and the kick, shoulder pops and flying hair on the snare, sequins twinkling on the hats, ' +
      'her mouth opening with the vocal, bigger moves with the energy, the outline brighter on the beat. ' +
      'To change move, abut two cues with short fades (.15-.3 s); one cue per phrase. ' +
      'colors: [neon lines + lips, fill (dress, hair, halo, spotlight), highlight (gloss, sparkle, rim)], e.g. ["#ff0a78", "#b5179e", "#ffd1e8"].',
    suits: ['slab'],
    params: {mode: 0, move: 0, at: 0, screen: 1},
    glsl: LIB + /* glsl */`
vec3 fx_pl_girl(Px p, int k) {
  int md = int(cp[k].x + .5), mv = int(cp[k].y + .5);
  float T = cA[k].y, R = cp[k].z, scr = cp[k].w, B = mBeatN, rk = T - R, isK = float(md == 1);
  vec4 bx = p.box;
  vec2 P = p.P;
  // screen 2: the slab switches on like an old set (and off at "at", outside the kiss mode)
  float vO = 1., hO = 1.;
  if (scr > 1.5) {
    float off = mix(-1., T - R, (1. - isK) * step(.001, R));
    vO = smoothstep(.12, .45, T) * (1. - smoothstep(0., .25, off));
    hO = smoothstep(0., .12, T) * (1. - smoothstep(.25, .42, off));
    P.y = bx.y + (P.y - bx.y) / max(vO, .015);
  }
  // framing: her height Hs px from her feet (below the slab) to her crown; head to knees fill the screen.
  // The kiss pushes the camera in to her face (zoom 1.9) and lifts it to 40 % of the screen height.
  float Hs = 2.54 * bx.w;
  float cl = isK * smoothstep(-2.2, -1.3, rk) * (1. - smoothstep(1.3, 2.3, rk)), z = 1. + .9 * cl;
  vec2 q = (P - vec2(bx.x, mix(bx.y + 1.69 * bx.w - .93 * Hs, bx.y - .2 * bx.w, cl))) / (Hs * z);
  q.y = .93 - q.y;
  if (md == 1 && mv == 1) q.x = -q.x;
  float px = 1. / (Hs * z);
  vec3 c0 = C0(k), c1 = C1(k), c2 = C2(k);

  // the light behind her: a backlit halo and a thin ring pulsing on the kick (screen 1, 2), or in modes 2, 3 a
  // spotlight disc that snaps on with a flicker
  float spot = step(1.5, float(md)), hal = step(.5, scr) * (1. - spot);
  float on = step(.04, T) * mix(step(.45, hash(vec2(floor(T * 22.), 7.))), 1., clamp(T * 5. - 1.25, 0., 1.));
  float r = length(q - vec2(0., .72)), ra = abs(r - .255) / px;
  vec3 back = (c1 * exp(-r * r * 28.) * (.4 + .3 * mKick) + mix(c0, c2, .25) * exp(-ra * .4) * (.4 + .6 * mKick + .4 * mBig) + c1 * exp(-ra * .07) * .2) * hal
            + mix(c1, c2, .3 + .45 * clamp(1. - r * 2.8, 0., 1.)) * clamp((.37 - r) * 25., 0., 1.) * on * spot * (.55 + .8 * float(md == 3)) * (.92 + .12 * mKick);

  vec3 col = vec3(0.);
  float cov = 0.;
  if (abs(q.x) < .62 && q.y > .2 && q.y < 1.2) {
    // ---- her pose now, and her head half a beat ago (for the hair and the earrings) ----
    vec4 S, A, X, Sp;
    plgPose(B, T, md, mv, R, S, A, X, Sp);
    float tl, tlp;
    vec2 hc = plgHead(S, X, tl), hcp = plgHead(Sp, X, tlp);
    // frames: torso (up, rt), hips (hr, hu), head (hup, hrt); a point in a frame is two dot products
    vec2 up = vec2(sin(S.y), cos(S.y)), rt = vec2(up.y, -up.x), hr = vec2(cos(S.w), sin(S.w)), hu = vec2(-hr.y, hr.x);
    vec2 hup = vec2(sin(tl), cos(tl)), hrt = vec2(hup.y, -hup.x);
    vec2 pel = vec2(S.x, .5 - X.z), nb = pel + up * .305, d0 = q - pel, d1 = q - hc;
    vec2 tq = vec2(dot(d0, rt), dot(d0, up)), hpq = vec2(dot(d0, hr), dot(d0, hu)), hq = vec2(dot(d1, hrt), dot(d1, hup));
    vec2 shL = nb - rt * .09 - up * (.024 - X.x), shR = nb + rt * .09 - up * (.024 - X.y);   // sloping shoulders

    // body: ribcage and bust, waist, hips, a mini dress to mid-thigh, shoulders, neck, thighs down to the knees
    float dT = plgU(plgU(plgEll(tq - vec2(0., .222), vec2(.072, .06)), length(vec2(abs(tq.x) - .034, tq.y - .2)) - .037, .015),
                    plgSeg(tq, vec2(0., .07), vec2(0., .2), .052, .062), .03);
    float dSkirt = max(abs(hpq.x) - .086 - .06 * max(-hpq.y, 0.), abs(hpq.y + .0625) - .0625);
    float dDr = plgU(plgU(dT, plgEll(hpq, vec2(.088, .064)), .04), dSkirt, .02);
    float dDress = max(dDr, tq.y - .232 + .016 * exp(-tq.x * tq.x * 1500.));   // a sweetheart neckline
    float wgt = clamp(S.x * 25., -1., 1.), kny = .262 - X.z * .5;
    vec2 hj = pel - hu * .035;
    float dLeg = min(plgSeg(q, hj - hr * .05, vec2(-.058 + S.x * .3 + .03 * max(wgt, 0.), kny), .056, .036),
                     plgSeg(q, hj + hr * .05, vec2(.058 + S.x * .3 - .03 * max(-wgt, 0.), kny), .056, .036));
    float dSk = plgU(plgSeg(q, shL, shR, .026, .026), plgSeg(q, nb - up * .02, hc - hup * .045, .02, .018), .035);
    float dBody = plgU(plgU(dDr, dSk, .025), dLeg, .012);

    // head: an egg with a narrow jaw, a big crown of hair, a fringe swept over one side of her forehead
    float dFace = plgEll(vec2(hq.x * (1. + .4 * clamp(-hq.y * 16.7, 0., 1.)), hq.y), vec2(.046, .064));
    float yh = .036 - 9. * (hq.x + .02) * (hq.x + .02);
    float dCrown = plgEll(hq - vec2(.004, .016), vec2(.058, .07));
    float dFr = max(dCrown, yh - hq.y), dHead = min(dFace, dCrown);

    // long hair in a wind machine: two locks from her temples, each point bent from her head now toward her head half a
    // beat ago (more toward the tips: it trails her and whips when she tosses her head), flaring out with the energy and
    // flying on the snare
    float dLk = 9., hAl = 0., hAc = 0., fly = .012 + .035 * mSnare + .015 * mEnergy;
    vec2 pL = hc - hrt * .04 + hup * .004, pR = hc + hrt * .044 + hup * .01;
    int nSeg = 3 + int(min(mBeat, 0.));             // a uniform bound keeps a real loop (compile time)
    for (int i = 1; i <= nSeg; i++) {
      float t = float(i) / 3., lag = t * 1.2, g = mix(tl, tlp, lag) * (1.15 - .66 * t), cg = cos(g), sg = sin(g), tA = t - .3333;
      vec2 hh = mix(hc, hcp, lag), gx = vec2(cg, -sg), gy = vec2(sg, cg);
      float wind = t * (.015 + .03 * mEnergy) * (1. + .5 * sin(p.t * 1.3 + t * 2.));   // the wind machine blows it to her left
      float rx = .045 + .085 * t + t * fly + .02 * t * sin(p.t * 2.3 + t * 4.), ry = .01 - .27 * t;
      vec2 nL = hh - gx * rx * .8 + gy * ry + vec2(wind, 0.), nR = hh + gx * rx * 1.25 + gy * ry + vec2(wind, .015 * t);
      float rA = .036 + .03 * tA - .055 * tA * tA, rB = .036 + .03 * t - .055 * t * t;
      // the nearer lock: distance, how far along it, which strand across it
      float side = step(dot(q - pR - nR + q, q - pR - nR + q), dot(q - pL - nL + q, q - pL - nL + q));
      vec2 a = mix(pL, pR, side), ba = mix(nL, nR, side) - a, pa = q - a;
      float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-8), 0., 1.), rr = mix(rA, rB, h);
      vec2 dd = pa - ba * h;
      float al = tA * 3. + h, dl = length(dd) - rr + .007 * sin(al * 5.5 - p.t * 2.6 + side * 2.) * min(al, 1.);   // waves
      if (dl < dLk) { hAl = al; hAc = (side * 2. - 1.) * (dd.x * ba.y - dd.y * ba.x) / max(length(ba), 1e-5) / rr; }
      dLk = plgU(dLk, dl, .02);
      pL = nL; pR = nR;
    }
    float dHair = plgU(plgU(dCrown, plgEll(d1 + hup * .1, vec2(.072, .09)), .03), dLk, .02);   // crown, the mass behind her neck, the locks

    // hoop earrings, swinging as her head moves
    float sw = clamp((tl - tlp) * 2.5 + .2 * mHat * sin(p.t * 23.), -.9, .9);
    vec2 he = d1 + hup * .022 + vec2(sin(sw), cos(sw)) * .013;
    float dHoop = min(abs(length(he + hrt * .046) - .011), abs(length(he - hrt * .046) - .011)) - .0014;

    // ---- shading, front to back ----
    float glow = .9 + .22 * mBeat + .18 * mKick;
    vec3 ink = mix(c0, vec3(1.), .5) * glow, skin = c1 * .07, rim = mix(c0, c2, .5);
    // arms: two bones and a slim hand (the right upper arm shortens when it comes toward us, for the kiss). The upper
    // arms join her body's silhouette (sculpted shoulders, no doll joints); forearms and hands are drawn in front, or
    // behind her head when the hand is above her eyes. One arm per pass (a uniform bound keeps a real loop: compile time)
    float dArms = 9., dUp = 9.;
    int nArm = 2 + int(min(mBeat, 0.));
    for (int i = 0; i < nArm; i++) {
      float fi = float(i), sd = fi * 2. - 1., a = mix(A.x, A.z, fi), e = a + mix(A.y, A.w, fi);
      vec2 u1 = rt * (sd * sin(a)) - up * cos(a), u2 = rt * (sd * sin(e)) - up * cos(e);
      vec2 sh = mix(shL, shR, fi), el = sh + u1 * .152 * (1. - fi * X.w), ha = el + u2 * .136;
      dUp = min(dUp, plgSeg(q, sh, el, .024, .016));
      float d = plgU(plgSeg(q, el, ha, .016, .011), plgSeg(q, ha, ha + u2 * .046, .013, .005), .008);
      d = mix(d, max(d, -dHead), step(.025, dot(ha - hc, hup)));
      dArms = min(dArms, d);
    }
    plgLay(col, cov, dArms, skin + rim * .5 * exp(min(dArms, 0.) / (5. * px)), ink, px, 1.);
    dBody = plgU(dBody, dUp, .012);
    // the fringe, with strands following her hairline
    float st = .5 + .5 * cos((hq.y - yh) * 300. + hq.x * 40.);
    st *= st * st; st *= st;
    plgLay(col, cov, dFr, c1 * (.2 + .35 * st) + c0 * st * .3, ink, px, 1.);
    // her face: winged liner on closed sultry lids, brows, blush, and the glossy pink lips (lip-synced to the vocal;
    // a pucker for the kiss, a smile after it)
    vec2 ae = vec2(abs(hq.x), hq.y);
    float dEye = min(abs(length(ae - vec2(.02, .016)) - .0175) + step(.006, ae.y), plgSeg(ae, vec2(.034, .003), vec2(.042, .009), 0., 0.));
    float dBrow = abs(length(ae - vec2(.021, -.004)) - .029) + step(ae.y, .017) + step(.035, abs(ae.x - .021));
    float lwf = max(.0017, 1.1 * px);
    float puck = isK * smoothstep(-.6, -.35, rk) * (1. - smoothstep(.12, .4, rk));
    float open = smoothstep(.15, .75, mVocal) * (1. - puck) + isK * .35 * smoothstep(.3, .5, rk) * (1. - smoothstep(1.1, 1.6, rk));
    vec2 lq = (hq - vec2(0., -.036)) / vec2(.0165 - .0063 * puck, .0165 + .0025 * puck);
    float dLip = plgLips(lq, open) * .0165, lipIn = clamp(.5 - .5 * dLip / px, 0., 1.), lw = 1. - lq.x * lq.x;
    vec3 lipC = mix(c0, vec3(1., .04, .32), .3) * (1.5 + .5 * smoothstep(.2, .8, mVocal));
    vec2 g1 = lq - vec2(-.3, -.22), bl = vec2(ae.x - .028, ae.y + .017);
    float seam = clamp(1. - abs(lq.y - .03 * lw) * 14., 0., 1.) * (1. - clamp(open * 7., 0., 1.));
    vec3 face = skin * 1.3 + rim * .45 * exp(min(dFace, 0.) / (6. * px)) + c0 * .35 * exp(-dot(bl, bl) * 8300.)   // rim, blush
      + ink * (clamp((lwf - dEye) / px, 0., 1.) * 1.1 + clamp((lwf * .7 - dBrow) / px, 0., 1.) * .8);
    face = mix(face, lipC * (1. - .75 * seam) + vec3(1.) * exp(-dot(g1, g1) * 18.) * .9, lipIn) + lipC * exp(-max(dLip, 0.) / (3. * px)) * .5;
    face *= 1. - .9 * step(abs(lq.x), 1.) * step(abs(lq.y - .03 * lw + .04 * open * lw), .26 * open * lw);   // her open mouth is dark
    plgLay(col, cov, dFace, face, ink, px, 1.);
    // the hoops (behind her face, in front of her hair)
    plgLay(col, cov, dHoop, vec3(0.), mix(c0, c2, .6) * (.8 + .8 * mHat), px, 1.);
    // the body: a sequinned dress that catches the hats, a gloss sweeping across it every bar; skin with a rim glow
    vec2 sq = tq / .0105, gf = fract(sq) - .5;
    float hs = hash(floor(sq)), tw = .5 + .5 * sin(p.t * (2. + 5. * hs) + hs * 40.);
    tw *= tw; tw *= tw * tw;
    float sparkle = step(.62, hs) * clamp(1.4 - length(gf) * 3.3, 0., 1.) * tw * (.5 + 1.8 * mHat) * .9
                  + exp(-pow(tq.x * 1.1 + tq.y - fract(B * .25) * 1.1 + .25, 2.) * 830.) * .45;
    vec3 dress = mix(c1, c0, .35) * (.3 + .4 * exp(min(dDr, 0.) / (9. * px))) + mix(c2, vec3(1.), .5) * sparkle;
    vec3 body = mix(skin + rim * .5 * exp(min(dBody, 0.) / (5. * px)), dress, clamp(.5 - .5 * dDress / px, 0., 1.))
              + ink * clamp(1.6 - .7 * abs(dDress) / px, 0., 1.) * step(dBody, -1.5 * px) * .8;   // the neckline and the hem
    plgLay(col, cov, dBody, body, ink, px, 1.);
    // the hair: deep colour, strands running down each lock
    float ls = .5 + .5 * cos(mix(length(hq - vec2(-.022, .075)) * 330., hAc * 11. + hAl * 1.3 + sin(hAl * 3. + p.t) * .9, step(dLk, .004)));
    ls *= ls * ls * ls;
    plgLay(col, cov, dHair, c1 * (.25 + .4 * hq.y) + mix(c0, c2, .3) * ls * .7, mix(c0, vec3(1.), .2) * glow * .7, px, 1.);
    if (md == 3) {                                   // silhouette: a black cut-out with a hot rim in the spotlight
      float dAll = min(min(min(dBody, dHair), dArms), min(dFace, dHoop)), x = abs(dAll) / px;
      col = mix(c2, vec3(1.), .4) * (clamp(1.6 - .6 * x, 0., 1.) * 1.3 + exp(-x * .4) * .5) * glow;
      cov = clamp(.5 - .5 * dAll / px, 0., 1.);
    }
    // the kiss leaves her lips: a flare where it starts
    if (md == 1) {
      vec2 d = (d1 + hup * .036) / px;
      float fl = smoothstep(-.04, .02, rk) * exp(-max(rk, 0.) * 4.5), ad = length(d);
      float star = exp(-min(abs(d.x) * .3 + abs(d.y) * .025, abs(d.y) * .3 + abs(d.x) * .025));
      col += mix(c2, vec3(1.), .5) * (star * 1.3 + 1.5 / (1. + ad * ad * .03) + exp(-abs(ad - max(rk, 0.) * 380.) * .33) * .8) * fl;
    }
  }
  col += back * (1. - cov);
  col *= clamp((q.y - .255) * 9.5, 0., 1.);          // she fades out toward her knees, at the bottom of the screen
  if (scr > 1.5) {                                   // the picture opens from a bright line, closes back into one
    float inX = step(abs(p.P.x - bx.x), hO * bx.z + 1.);
    col *= step(abs(p.P.y - bx.y), vO * bx.w + 1.) * inX * (1. + 2. * (1. - vO));
    col += mix(c2, vec3(1.), .6) * (1. - vO) * hO * exp(-abs(p.P.y - bx.y) * .4) * inX * 2.5;
  }
  return col;
}`},
}
