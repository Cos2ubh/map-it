// Effects of section s3 (names: <prefix>_s3_*). Same format as ../fx.js.
// pl_s3_pour: the 20 s light-hero solo. The glass is drawn in light, pink light pours in a notch per beat,
// a lipstick kiss is pressed onto the glass, and the light charges up to a white-hot flash (the kiss burst follows).
export const fx = {
  pl_s3_pour: {
    about: 'The light-hero solo (on ["hero"], solo). The glass rim is drawn in light from the base up over 2.2 s, a vertical reflection and a ' +
      'glint sweeping up once a bar; pink light pours in one eased notch per beat (from beat b0 + 6, full after "beats" beats) with a glossy ' +
      'meniscus that sloshes on the kick, rising bubbles, a marbled swirl and mica flecks on the hats; at "kiss" seconds a lipstick print is ' +
      'pressed onto the glass (press-in, bloom ring); from then the light charges (hotter, faster, a pulse up the glass each beat, the cap ' +
      'flashing) to a white-hot flash peaking at "end" seconds. params: b0 = song beat index of the first beat after the cue start (the part ' +
      'computes it), beats = fill length in beats (22), kiss = seconds after the cue start (12.8), end = seconds (19.9). ' +
      'Colours: [light deep (base), light hot (top), gloss], e.g. ["#b5179e", "#ff0a78", "#ffd1e8"].',
    suits: ['hero'],
    params: {b0: 0, beats: 22, kiss: 12.8, end: 19.9},
    glsl: /* glsl */`
vec3 fx_pl_s3_pour(Px p, int k) {
  float T = cA[k].y, nb = max(1., cp[k].y), tk = cp[k].z, te = max(tk + .5, cp[k].w);
  vec2 P = p.P, bp = p.bp;
  float wpx = 2. * p.box.z, hpx = 2. * p.box.w, y = 1. - bp.y;
  float bn = mBeatN - cp[k].x;                               // beats since the first beat of the solo
  float cg = clamp((T - tk) / (te - tk), 0., 1.), fl = smoothstep(te - .55, te - .02, T);
  // the glass: a rim of light drawn up from the base, a vertical reflection, a glint sweeping up once a bar
  float r = clamp(T / 2.2, 0., 1.);
  float rim = exp(-p.edge * .3) * (1. - smoothstep(r - .03, r + .03, y))
            + exp(-pow((y - r) * 26., 2.)) * exp(-p.edge * .12) * (1. - step(2.3, T)) * 1.6;
  float refl = exp(-pow((bp.x - .28 - .02 * sin(T * .9)) * 16., 2.)) * smoothstep(.05, .25, y) * smoothstep(.95, .8, y);
  float sweep = exp(-pow((y - fract(bn * .25)) * 7., 2.)) * step(2.3, T);
  // the light: one eased notch per beat, a meniscus sloshing on the kick
  float fb = bn - 6.;
  float lvl = .9 * clamp((floor(fb) + smoothstep(0., .3, fract(fb))) / nb, 0., 1.) * step(0., fb);
  float has = step(.005, lvl);
  float ys = lvl + (.008 + .022 * mKick) * sin(bp.x * 11. + T * 5.) * has;
  float dy = (y - ys) * hpx;
  float liq = smoothstep(1.2, -1.2, dy) * has;
  float sw = T * (.3 + 1.6 * cg);
  vec2 q = P / 30.;
  vec2 qm = q + vec2(.6 * sin(sw * .7), -sw) + 1.5 * noise(q * .6 + vec2(sw * .4, 0.));
  float m = .62 * noise(qm) + .38 * noise(qm * 2.03 + 17.1);   // two octaves (a 5-octave fbm cost compile time)
  vec3 lc = mix(C0(k), C1(k), smoothstep(-.1, 1., y / max(lvl, .1) + .4 * (m - .5)));
  lc = mix(lc, C2(k), smoothstep(.62, .92, m) * (.25 + .2 * cg));
  vec3 col = lc * liq * (.45 + .35 * m + .3 * mBeat + .2 * mVocal + .45 * cg);
  col += mix(C2(k), vec3(1.), .4) * exp(-abs(dy) * .7) * has * (.7 + .7 * mKick);   // the glossy meniscus
  // bubbles: two per 11 px column at opposite phases, more and faster when charged
  float cx = floor(P.x / 11.), hb = hash(vec2(cx, 7.3)), spd = (.3 + .4 * hb) * (1. + 1.8 * cg);
  float xb = (cx + .5 + .25 * sin(T * 2.3 + hb * 9.)) * 11., base = p.box.y + p.box.w, rb = 1.5 + 1.5 * hash(vec2(cx, 2.));
  float d1 = length(P - vec2(xb, base - fract(T * spd + hb) * lvl * hpx));
  float d2 = length(P - vec2(xb + 2. * sin(hb * 20.), base - fract(T * spd + hb + .5) * lvl * hpx));
  float bub = exp(-abs(d1 - rb) * 1.3) + exp(-abs(d2 - rb * .8) * 1.3);
  col += mix(C2(k), vec3(1.), .5) * bub * liq * .8 * clamp(step(.45, hash(vec2(cx, 11.))) + cg * 2., 0., 1.);
  // the empty glass holds a slow blush mist; mica flecks twinkle on the hats
  col += C2(k) * smoothstep(.5, .9, m) * .16 * (1. - liq) * smoothstep(0., 1.5, T);
  float h = hash(floor(P / 3.) + floor(T * 12.));
  col += mix(C2(k), vec3(1.), .5) * step(.988 - .02 * mHat - .01 * cg, h) * (.5 + 1.5 * mHat) * (.3 + liq);
  // glass light
  col += mix(C2(k), C1(k), .2) * (rim * (1.2 + .6 * mBeat + .4 * mHat) + refl * (.35 + .4 * mHat + .5 * cg) + sweep * (refl * 1.3 + .1));
  // the lipstick kiss pressed onto the glass at tk
  float kt = T - tk, pr = step(0., kt), kp = max(kt, 0.);
  vec2 u = (P - vec2(p.box.x, p.box.y + .1 * hpx)) / (.44 * wpx * (1. + .6 * exp(-kp * 14.)));
  u = vec2(.984 * u.x - .179 * u.y, -.179 * u.x - .984 * u.y);   // rotated a little, y up
  u.y *= 1. + .3 * exp(-kp * 9.);                               // a squash as it presses in
  float ax = abs(u.x), w = max(1. - ax * ax, 1e-4);
  float top = .44 * pow(w, .5) - .15 * exp(-ax * ax * 30.), bot = -.5 * pow(w, .55), mid = .02 - .06 * exp(-ax * ax * 12.);
  float dl = max(u.y - top, bot - u.y), lip = smoothstep(.03, -.01, dl) * step(ax, 1.);
  float edgeL = exp(-abs(dl + .02) * 28.) * smoothstep(1.02, .9, ax) * pr * smoothstep(0., .08, kt);
  float gap = smoothstep(.045, .008, abs(u.y - mid)) * smoothstep(1., .55, ax);
  float ink = lip * (1. - .9 * gap) * (.72 + .28 * (.5 + .5 * sin(u.x * 42. + 3. * sin(u.y * 11.)))) * pr * smoothstep(0., .08, kt);
  vec2 g = (u - vec2(.2, -.2)) * vec2(3., 7.);
  col = mix(col, vec3(.62, .02, .2) * (1. + .5 * mBeat + .4 * cg) + C2(k) * exp(-dot(g, g)) * (.9 + 1.3 * mHat), ink * .95);
  col += mix(C2(k), vec3(1.), .4) * edgeL * (.8 + .6 * mBeat);
  col += mix(C2(k), vec3(1.), .5) * (exp(-abs(length(u) - kp * 5.) * 6.) * exp(-kp * 3.) + exp(-kp * 6.) * exp(-dot(u, u) * 2.)) * pr * 1.3;
  // the charge: the cap glints on the snare, a pulse runs up the glass every beat, then a white-hot flash
  col += C2(k) * smoothstep(.86, .9, y) * (.3 + 1.2 * mSnare + 2. * cg * mBeat);
  col += mix(C1(k), C2(k), .5) * exp(-pow((y - fract(bn)) * 6., 2.)) * cg * .9;
  return mix(col, vec3(1., .88, .95) * 2.2, fl);
}`,
  },
}
