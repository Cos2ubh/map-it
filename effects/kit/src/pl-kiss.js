// VENDORED from shows/pink-lips/fx-kiss.js by effects/kit/vendor.mjs: don't edit here (the kit's GLSL renames happen in the kit modules).
// Pink Lips signature effects, kisses: lipstick kiss prints raining over the room, stamping, flying (agent: kiss).
// Same format as effects/modern.js. Names start with pl_.
// Everything is drawn in projector pixels (p.P), so a kiss crossing from one surface to the next stays one continuous
// drawing in the room. Rain and stamp run on the song's beat clock (mBeatN), so landings and stamps fall on the beats.
// All four modes share one code path (an instance = a kiss travelling from a start to a landing point, then a print). The loop
// only finds which kiss covers a pixel (cheap outline); that one kiss is drawn in full after the loop, which keeps the D3D compile down.
export const fx = {
  pl_kiss: {
    about: 'Glossy lipstick kiss prints (real lips: cupid\'s bow, two lobes, crease lines, a gloss highlight), in 4 modes. ' +
      'params {mode, a, b, c}; 0 = that mode\'s default. ' +
      'mode 0 RAIN: kisses fall over the cue\'s surfaces in 4 depth layers (far = small, slow, dim; nearest = soft focus), swaying and turning, ' +
      'land ON the beats with a squash and a flash and stick as prints that fade over ~8 beats; the rain thickens with the energy. ' +
      'a = density 0..1 (.7), b = kiss width px at mid depth (90), c = fall speed x (1). Kisses already falling when the cue starts are shown; prints only from landings after it. ' +
      'mode 1 STAMP: prints stamp onto scattered spots ON the beats: a press-in, a squash, a lipstick smudge on about half, a bloom ring, then a slow fade; ' +
      'each spot re-stamps once per 16 beats, so the prints build up over the first 16 beats (~7 s) of the cue and then keep rolling. ' +
      'a = density 0..1 (.6), b = kiss width px (100), c = trigger: 0 every beat (the kicks), 1 beats 2 and 4 (the snares), 2 once per bar. ' +
      'mode 2 FLIGHT: ONE kiss blown from the cue\'s src (cue.src, e.g. "slab" = the slab centre 628,346) along an upward arc to a target, ' +
      'growing from 0.28x, one full turn in the air, a glitter trail, then it lands as a print with a squash, a flash and a bloom ring at cue.from + c, ' +
      'and stays (fade it with the cue). a, b = target x, y in projector px (1570, 400 = the wall1), c = flight seconds (1.6). ' +
      'Put the cue on "all" so it draws on every surface it crosses. Size: 200 px wide when it lands. ' +
      'For a kiss blown by the girl (pl_girl mode 1) start the flight cue at her kiss moment (girl cue.from + her "at"): her lips are then at the slab centre. ' +
      'mode 3 BURST: a fan of kisses bursts up and out of the src (cue.src, e.g. "hero" = its neck) at cue.from with a flash, flies out spinning, ' +
      'lands as scattered prints 0.7-1.3 s later (0.45-1.25 x the reach away), which fade over ~10 s. a = count 1..8 (7), b = kiss width px (100), c = reach px (420). Put it on "all". ' +
      'Colours: [lipstick, second shade / deep rim, gloss], e.g. ["#ff0a78", "#e0115f", "#ffd1e8"]. Music: landings and stamps on the beats, flashes scaled by the kick, gloss glints on the hats. ' +
      'Cost: ~330 ms compile per pl_kiss slot, and every pl_kiss cue playing at the same time as another adds a slot, so overlap them sparingly (rain + one flight is fine).',
    suits: ['all', 'wall1'],
    params: {mode: 0, a: 0, b: 0, c: 0},
    glsl: `
// ---- pl_kiss ----
const float PLK_BEAT = .44;                       // seconds per beat at 136 BPM (to turn beat ages into seconds)
vec2 plkBez(vec2 a, vec2 b, vec2 c, float t) { return mix(mix(a, b, t), mix(b, c, t), t); }
float plkSq(float x) { return x * x; }

// The outline of a lip print. q in lip units: x -1..1 across the mouth, y up. Returns (signed distance-ish, < 0 inside;
// 1 = upper lip, 0 = lower; height across that lip, 0 at the mouth line .. 1 at the outer edge).
vec3 plkShape(vec2 q) {
  float x = q.x, ax = abs(x), w = max(1. - x * x, 0.), wl = max(1. - x * x * 1.17, 0.);
  float top = .03 + .37 * pow(w, .55) + .05 * exp(-plkSq((ax - .27) / .13)) - .10 * pow(max(0., 1. - ax / .24), 1.6);  // cupid's bow
  float mid = .02 * w - .035 * exp(-x * x / .03), gap = .045 * pow(w, 1.2) + .006;       // the mouth line, parted a little
  float bot = -.04 - .50 * pow(wl, .62) + .045 * exp(-x * x / .02);                     // the fuller lower lip, two lobes
  float uB = mid + gap * .5, lT = mid - gap * .5;
  float dU = max(max(q.y - top, uB - q.y), ax - 1.);
  float dL = max(max(q.y - lT, bot - q.y), ax * 1.08 - 1.);
  float up = step(dU, dL);
  float h = up > .5 ? (q.y - uB) / max(top - uB, .01) : (lT - q.y) / max(lT - bot, .01);
  return vec3(min(dU, dL), up, clamp(h, 0., 1.));
}

// One kiss. C centre px, u half width px, ang rotation, flip = x scale of its turn in the air, pr 0 = flying (puffy,
// glossy) .. 1 = print (creased, satin), sq squash, sm smudge (direction, length in lip units), bl flash, rg bloom ring
// radius (lip units, < 0 = none), sd seed, soft = extra edge blur. Returns premultiplied colour + alpha; adds its halo to glow.
vec4 plkKiss(vec2 P, vec2 C, float u, float ang, float flip, float pr, vec2 sq, vec3 sm, float bl, float rg, float sd, float soft, int k, inout vec3 glow) {
  vec2 d = P - C;
  float cs = cos(ang), sn = sin(ang);
  vec2 q = vec2(cs * d.x + sn * d.y, -sn * d.x + cs * d.y) / (u * sq);
  q.x /= max(abs(flip), .12);
  q.y = .07 - q.y;                                // y up, mouth centred
  float px = 1. / u;                              // one projector pixel in lip units
  vec3 s = plkShape(q);
  float n1 = noise(q * 8. + sd * 31.);
  float dd = s.x + (n1 - .5) * .06 * pr, aa = px * 1.2 + soft;     // a print's edge is torn a little
  float fill = smoothstep(aa, -aa, dd);
  // the smudge: the print smeared along sm.xy as the lips lift, thinning out and streaky along the drag
  float along = dot(q, sm.xy), perp = dot(q, vec2(-sm.y, sm.x));
  float m = clamp(along - .15, 0., sm.z);          // swept: the lips' own outline stretched along the drag
  float smear = smoothstep(aa * 2., -aa * 2., plkShape(q - sm.xy * m).x + (n1 - .5) * .1) * (1. - fill) * step(.001, sm.z)
    * (1. - .65 * m / max(sm.z, .01)) * (.7 + .3 * sin(perp * 47. + sd) * sin(perp * 13. - sd));
  // crease lines: the upper lip's fan up from below the mouth, the lower lip's fan down from above it
  vec2 r = q - (s.y > .5 ? vec2(0., -.85) : vec2(0., .72));
  float rr = max(length(r), .2), tn = r.x / max(abs(r.y), .3), th = tn / (1. + .28 * tn * tn);
  float v = th * 15. + .5 * sin(th * 7. + rr * 5. + sd) + .35 * sin(rr * 9. - th * 3. + sd * 2.);
  float id = floor(v), f = abs(fract(v) - .5), hid = hash(vec2(id, sd + s.y)), lw = .05 + .08 * hid + .07 * (1. - s.z);
  float pp = 15. * px / rr;                       // one pixel in line periods (fade the lines out when too fine)
  float crease = (1. - smoothstep(lw - pp * .6, lw + pp * .6, f)) * (.55 + .45 * fract(hid * 7.3))
    * smoothstep(-.6, .5, sin(id * 2.3 + rr * 11. + sd)) * smoothstep(.6, .25, pp) * (.6 + .4 * (1. - s.z));
  // colour: the lipstick with some per-kiss variation, a deeper rim, volume while flying, pigment grain on a print
  vec3 lip = mix(C0(k), C1(k), .25 * fract(sd * .618));
  vec3 deep = mix(lip, C1(k), .5) * .55;
  float vol = sin(3.1416 * clamp(s.z * .9 + .05, 0., 1.));
  float shade = mix(.42 + .75 * vol, .95 + .1 * vol, pr) * mix(1., .78 + .34 * n1, pr);
  float rim = smoothstep(-.1, -.01, dd);
  vec3 col = lip * shade * (1. - mix(.3, .8, pr) * crease);
  col = mix(col, deep, rim * mix(.35, .5, pr));
  // the gloss: a wet highlight on the lower lip, a smaller one on each lobe of the upper lip, broken by the creases
  vec3 gp = s.y > .5 ? vec3(.45, .42, .55) : vec3(.38, .3, 1.);
  float gl = gp.z * exp(-plkSq((s.z - gp.x) / .18) - plkSq((abs(q.x) - gp.y) / .22));
  gl *= (1. - .7 * crease) * mix(1.05, .5, pr) * (1. + .7 * mHat * (1. - pr));
  col = (col + C2(k) * gl) * (1. + bl * .9);       // + the landing flash
  // a tight halo hugging the lips, and the landing's bloom ring on an ellipse around them
  float ou = max(dd, 0.), eo = max(length((q + vec2(0., .07)) / vec2(1.02, .56)) - 1., 0.) * .56;
  float halo = exp(-ou * 14.) * (1. - fill) * (.1 + .45 * bl);
  float ring = exp(-plkSq((eo - rg) / .04)) * (1. - fill) * bl * step(0., rg);
  glow += lip * halo + mix(lip, C2(k), .5) * ring;
  float a = fill + smear;
  col = col * fill + lip * .9 * smear;
  return vec4(col, a);
}

vec3 fx_pl_kiss(Px p, int k) {
  int mode = int(cp[k].x + .5);
  float A = cp[k].y, Bp = cp[k].z, Cq = cp[k].w, T = cA[k].y, B = mBeatN;
  vec2 P = p.P, S = cA[k].zw;
  bool cell = mode < 2;                           // rain and stamp: spots in cells, beat clock; flight and burst: cue clock
  float dens = A > 0. ? A : mode == 0 ? .7 : .6;
  float size = mode == 2 ? 200. : Bp > 0. ? Bp : mode == 0 ? 90. : 100.;
  float spd = Cq > 0. ? Cq : 1., Tf = Cq > 0. ? Cq : 1.6, reach = Cq > 0. ? Cq : 420.;
  int n = mode == 0 ? 8 : mode == 1 ? 3 : mode == 2 ? 7 : int(clamp(A > 0. ? A : 7., 1., 8.));
  // the flight's arc bows upward
  vec2 tgt = vec2(A != 0. ? A : 1570., Bp != 0. ? Bp : 400.), dv = tgt - S;
  vec2 perp = normalize(vec2(-dv.y, dv.x) + vec2(0., .001));
  perp *= -sign(perp.y + .0001);
  vec2 arc = (S + tgt) * .5 + perp * length(dv) * .3;
  // a little puff of light at the source as the kisses leave
  vec2 ds = P - S;
  vec3 glow = cell ? vec3(0.) : mix(C0(k), C2(k), .6) * exp(-T * 8. - dot(ds, ds) / (mode == 2 ? 1800. : 5000.)) * (mode == 2 ? .7 : 1.4) * (.8 + .5 * mBig);
  vec3 col = vec3(0.), under = vec3(0.);
  // the kiss drawn in full at this pixel
  vec2 kC = vec2(-1e4);
  float kU = 1., kAng = 0., kFlip = 1., kAS = 0., kLand = 0., kH = 0., kSoft = 0., kAl = 0., kD = 2., kIn = 0.;
  // per mode: fade of a print = (floor, hold, time constant, gone by) in beats (rain, stamp) or seconds (flight, burst)
  vec4 fade = mode == 0 ? vec4(.35, 2., 3., 9.) : mode == 1 ? vec4(.55, 0., 3., 15.6) : mode == 2 ? vec4(1., 0., 1., 1e4) : vec4(.55, 0., 2., 10.);
  for (int i = 0; i < n; i++) {
    float fi = float(i);
    // the instance: from S0 via Ct to E over 'travel', 'local' = time since it set off, U = half width, h = its seed
    vec2 S0, Ct, E, wob = vec2(0.);
    float U, travel, local, h, al = 1., z = 1., glint = 0., age = 0.;
    if (cell) {
      float L = mode == 0 ? floor(fi * .5) : 0.;
      z = mode == 0 ? .5 + .22 * L : 1.;
      U = size * z * .5;
      vec2 cs = mode == 0 ? vec2(U / .27, 1e5) : vec2(size * 2.1);
      vec2 off = mode == 0 ? vec2((fi - 2. * L) * .5 * cs.x + L * 53.7, 0.) : vec2(fract(fi * .618), fract(fi * .382 + .1)) * cs;
      vec2 ci = floor((P + off) / cs), cc = (ci + .5) * cs - off;
      float v = (70. + 110. * z) * spd, y0 = -U * 1.6;
      float cyc = mode == 0 ? ceil((1060. - y0) / v) + 10. : 16.;
      float h0 = hash(ci + fi * 19.3);
      float o = mode == 0 ? floor(h0 * cyc) : Cq > 1.5 ? 4. * floor(h0 * 4.) : Cq > .5 ? 2. * floor(h0 * 8.) + 1. : floor(h0 * 16.);
      o -= mode == 1 ? .3 : 0.;                   // a stamp presses in for .3 beat and lands on its beat
      float j = floor((B - o) / cyc);
      local = B - o - j * cyc;
      h = hash(ci * 1.7 + vec2(j * 5.3, fi + 3.));
      vec2 hv = vec2(fract(h * 13.1), fract(h * 71.3));
      E = mode == 0 ? vec2(cc.x + (hv.x - .5) * cs.x * .1, mix(90., 1050., hv.y)) : cc + (hv - .5) * cs * .16;
      S0 = mode == 0 ? vec2(E.x, y0) : E;
      Ct = (S0 + E) * .5;
      travel = mode == 0 ? ceil((E.y - y0) / v) : .3;     // rain lands exactly on a beat
      float swF = .5 + .35 * fract(h * 5.7), ph = min(local, travel) * swF + h * 40.;
      wob = mode == 0 ? vec2(sin(ph) * cs.x * .1, .3 * sin(ph + 1.2)) : vec2(0.);
      al = smoothstep(h - .04, h + .04, mode == 0 ? clamp(dens * (.45 + mEnergy), 0., 1.) : dens) * (mode == 0 ? .5 + .7 * (z - .5) : 1.)
        * step((local - (mode == 0 ? travel : 0.)) * PLK_BEAT, T + .05);   // prints only from after the cue began
    } else {
      float hb = hash(vec2(fi, floor(S.x) * .013 + float(k) * 1.37 + 1.));
      h = mode == 2 ? .37 : hb;
      local = T;
      S0 = S;
      if (mode == 2) {
        E = tgt; Ct = arc; travel = Tf; U = size * .5;
        if (i > 0) {                              // the glitter trail: glints dropped along the path, fading
          local = (floor(T / .055) - fi + 1.) * .055;
          age = T - local;
          glint = 1.;
          al = step(0., local) * step(local, Tf) * max(1. - age / .34, 0.) * (.75 + .25 * sin(p.t * 37. + local * 90.) + .5 * mHat);
        }
      } else {
        float nn = float(n), th = mix(-2.85, -.3, (fi + .5 + (hb - .5) * .9) / nn), R = reach * (.45 + .8 * fract(hb * 7.7));
        vec2 dir = vec2(cos(th), sin(th));
        E = S + dir * R + vec2(0., R * (.1 + .35 * (1. - abs(dir.y))));
        Ct = S + dir * R * .7 - vec2(0., R * .25);
        travel = .7 + .6 * fract(hb * 3.1);
        U = size * .5 * (.8 + .35 * fract(hb * 5.3));
      }
    }
    // shared: travel, land, print
    float t = clamp(local / travel, 0., 1.);
    float e = mode == 3 ? 1. - plkSq(1. - t) : mode == 2 ? mix(t, t * t * (3. - 2. * t), .5) : t;
    float a = local - travel, aS = a * (cell ? PLK_BEAT : 1.), landed = step(0., a), settle = smoothstep(.75, 1., t);
    vec2 C = plkBez(S0, Ct, E, e) + vec2(wob.x, 0.);
    float u = U * mix(mode == 1 ? 1.45 : mode == 2 ? .28 : mode == 3 ? .22 : 1., 1., e) * (mode == 2 ? 1. + .05 * mBeat * (1. - landed) : 1.);
    float fin = mode == 2 ? -.12 : (fract(h * 3.7) - .5) * (mode == 1 ? .9 : .6);
    float ang = fin + (mode == 0 ? wob.y : mode == 2 ? .45 * sin(t * 6.283) : mode == 3 ? (fract(h * 9.1) - .5) * 6. : 0.) * (1. - e);
    float flip = cos(mode == 2 ? 6.283 * smoothstep(.12, .88, t) : (mode == 0 ? local * (.5 + .6 * fract(h * 2.9)) + h * 9. : mode == 3 ? t * 9. : 0.) * (1. - settle));
    // trail glints sit where the kiss was, sinking a little
    C += glint * (perp * (fract(local * 13.7) - .5) * 46. * mix(.4, 1., e) + vec2(0., age * 40.));
    u = mix(u, U * .2 * mix(.45, 1., e) * (1. - age * 1.4) * (.7 + .6 * fract(local * 31.3)), glint);
    float sp = exp(-aS * 9.) * cos(aS * 24.) * landed;
    vec2 sq = vec2(1. + .15 * sp, 1. - .14 * sp);
    al *= landed > .5 ? (fade.x + (1. - fade.x) * exp(-max(a - fade.y, 0.) / fade.z)) * smoothstep(fade.w, fade.w - 3., a) * (.9 + .15 * mKick)
      : mode == 1 ? 1. - plkSq(1. - e) : smoothstep(0., .1, local);
    vec2 d = P - C, gq = d / u;
    glow += glint * al * mix(C0(k), C2(k), .65) * (exp(-dot(gq, gq) * 9.) + .7 * exp(-min(abs(gq.x), abs(gq.y)) * 14. - max(abs(gq.x), abs(gq.y)) * 1.8));
    // is this pixel inside its lips (cheap outline only)? The last kiss that covers it is drawn in full after the loop;
    // where none covers it, the nearest one (for its halo and bloom ring)
    float cs = cos(ang), sn = sin(ang);
    vec2 q = vec2(cs * d.x + sn * d.y, -sn * d.x + cs * d.y) / (u * sq);
    q.x /= max(abs(flip), .12);
    float sd = plkShape(vec2(q.x, .07 - q.y)).x, ok = step(.003, al) * (1. - glint), inside = ok * step(sd, 0.);
    if (inside > .5 || (kIn < .5 && ok > .5 && sd < kD)) {
      under = mix(under, under * (1. - kAl) + mix(C0(k), C1(k), .25 * fract(kH * 35.2)) * kAl * .8, inside * kIn);
      kC = C; kU = u; kAng = ang; kFlip = flip; kAS = aS; kLand = landed; kH = h; kAl = al;
      kSoft = (1. - landed) * (mode == 0 ? step(1., z) * .07 * (1. - settle) : mode == 1 ? .06 * (1. - e) : 0.);
      kD = sd; kIn = inside;
    }
  }
  if (kAl > .003) {                               // no kiss near this pixel: nothing more to draw
    // the landing: print texture, flash, bloom ring, a smudge on about half the stamps
    float sa = step(.5, fract(kH * 17.9)) * 3.1416 + (fract(kH * 23.1) - .5) * 1.1;   // dragged to one side
    vec3 sm = vec3(cos(sa), sin(sa), mode == 1 ? kLand * step(.5, fract(kH * 9.7)) * .45 * smoothstep(.02, .25, kAS) : 0.);
    float rg = mode == 0 ? -1. : .12 + (mode == 2 ? .8 : .5) * (1. - exp(-kAS * 6.));
    float sp = exp(-kAS * 9.) * cos(kAS * 24.) * kLand;
    vec3 g = vec3(0.);
    vec4 kc = plkKiss(P, kC, kU, kAng, kFlip, kLand * smoothstep(0., .05, kAS), vec2(1. + .15 * sp, 1. - .14 * sp), sm,
      kLand * exp(-kAS * 5.) * (.6 + .6 * mKick), rg, kH * 57., kSoft, k, g);
    col = under * (1. - kc.a * kAl) + kc.rgb * kAl;
    glow += g * kAl;
  }
  return col * 1.15 + glow;
}`,
  },
}
