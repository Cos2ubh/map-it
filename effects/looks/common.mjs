// The auto-director's shared brain: reads a song's analysis (song.json + drums.json) into a structure every look can
// choreograph on (sections with a kind, drops, stops, the hero solo, object-solo blocks, the parts windows and the
// signature slots), and a cue builder with the rules every look must keep (the block1 and the block2 always lit, at most
// two cues of one effect at once, the 20 s hero solo, blackouts on stops). Plain Node, no browser: runs in ~50 ms.
//
//   const S = analyse(song, drums)        // the structure (see the return value at the end of analyse)
//   const B = builder(S, {colors})       // B.cue(fx, on, from, to, extra), B.hit(t, ...), B.finish(look) -> the recipe
// Looks (effects/looks/<look>.mjs) call these; tools/direct.mjs turns the result into a show folder.

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
// a colour scaled toward black (k = 0..1) or mixed toward white (k > 1, e.g. 1.3): for glows, shards and tints
export const dim = (hex, k) => {
  const n = parseInt(hex.replace('#', ''), 16), ch = [n >> 16 & 255, n >> 8 & 255, n & 255]
  const out = ch.map(v => Math.round(k <= 1 ? v * k : v + (255 - v) * Math.min(1, k - 1)))
  return '#' + out.map(v => v.toString(16).padStart(2, '0')).join('')
}
const r3 = x => Math.round(x * 1000) / 1000

// ---------------------------------------------------------------- analysis ----------------------------------------
export function analyse(song, drums = {}) {
  const R = song.rate ?? 20, E = song.energy, N = E.length, D = song.duration
  const sorted = E.filter(Number.isFinite).slice().sort((a, b) => a - b)
  const p95 = Math.max(1e-6, sorted[Math.floor(sorted.length * .95)])
  const e = t => clamp(E[clamp(Math.round(t * R), 0, N - 1)] / p95, 0, 1.5)
  const mean = (a, b, f = e) => { let s = 0, n = 0; for (let t = Math.max(0, a); t < Math.min(D, b); t += 1 / R) { s += f(t); n++ } return n ? s / n : 0 }
  const vocalAt = t => song.vocal ? clamp(song.vocal[clamp(Math.round(t * R), 0, song.vocal.length - 1)]) : .5

  // where the music really ends (videos often run on in silence) and starts
  let end = D
  for (let t = D; t > 10; t -= .25) if (mean(t - .5, t) > .12) { end = Math.min(D, t + .25); break }
  let start = 0
  for (let t = 0; t < 10; t += .1) if (mean(t, t + .3) > .1) { start = t; break }

  const beats = (song.beats ?? []).filter(b => b <= end + .3)
  const period = beats.length > 4 ? (beats[beats.length - 1] - beats[0]) / (beats.length - 1) : 60 / (song.tempo || 120)
  const beatIdx = t => { let lo = 0, hi = beats.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (beats[m] < t) lo = m + 1; else hi = m } return lo > 0 && Math.abs(beats[lo - 1] - t) < Math.abs(beats[lo] - t) ? lo - 1 : lo }
  const snap = t => beats.length ? beats[beatIdx(t)] : t
  // beat i (clamped; past the last beat, extrapolate on the grid)
  const beat = i => i < 0 ? Math.max(0, beats[0] + i * period) : i < beats.length ? beats[i] : beats[beats.length - 1] + (i - beats.length + 1) * period
  const kicks = (drums.kicks ?? []).filter(k => k[0] < end)
  const kickRate = (a, b) => kicks.filter(k => k[0] >= a && k[0] < b && k[1] >= .4).length / Math.max(1, (b - a) / period)

  // ---- boundaries: the analysis' section lines, each refined onto the beat where the energy really changes ----
  const lift = t => mean(t, t + 1.6) - mean(t - 1.6, t)
  const refine = t => {
    if (!beats.length) return t
    const i0 = beatIdx(t), dir = Math.sign(lift(t)) || 1
    let best = beats[i0], score = -1e9
    for (let i = Math.max(0, i0 - 4); i <= Math.min(beats.length - 1, i0 + 4); i++) {
      const s = dir * lift(beats[i]) - Math.abs(beats[i] - t) * .04
      if (s > score) { score = s; best = beats[i] }
    }
    return best
  }
  let cuts = (song.sections ?? []).filter(x => x > start + 2.5 && x < end - 3).map(refine)
  cuts = [...new Set(cuts.map(r3))].sort((a, b) => a - b)
  // cuts closer than 2.5 s are one change: keep the stronger
  const merged = []
  for (const c of cuts) {
    const prev = merged[merged.length - 1]
    if (prev !== undefined && c - prev < 2.5) { if (Math.abs(lift(c)) > Math.abs(lift(prev))) merged[merged.length - 1] = c; continue }
    if (c < 2.5) continue
    merged.push(c)
  }
  if (merged.length && end - merged[merged.length - 1] < 5) merged.pop()
  const feat = s => {
    s.len = r3(s.to - s.from)
    s.energy = mean(s.from + Math.min(.3, s.len / 5), s.to - Math.min(.3, s.len / 5))
    s.head = mean(s.from, Math.min(s.to, s.from + 4)); s.tail = mean(Math.max(s.from, s.to - 4), s.to)
    s.kicks = kickRate(s.from, s.to)
    s.vocal = mean(s.from, s.to, vocalAt)
    return s
  }
  let bounds = [0, ...merged, end]
  let secs = bounds.slice(0, -1).map((from, i) => feat({from: r3(from), to: r3(bounds[i + 1])}))
  // short sections (< 6 s) fold into the neighbour they sound like, except a dip right before something louder
  // (a stop or a pickup into a drop), which stays its own short section
  for (let again = true; again;) {
    again = false
    for (let i = 0; i < secs.length; i++) {
      const s = secs[i], prev = secs[i - 1], next = secs[i + 1]
      if (s.len >= 6 || secs.length < 3) continue
      if (next && next.energy - s.energy > .15 && s.len >= 2.5 && i > 0) continue
      const into = !prev ? next : !next ? prev : Math.abs(prev.energy - s.energy) <= Math.abs(next.energy - s.energy) ? prev : next
      const j = secs.indexOf(into), lo = Math.min(i, j)
      secs.splice(lo, 2, feat({from: secs[lo].from, to: secs[lo + 1].to}))
      again = true; break
    }
  }
  // levels: relative to this song's own range (duration-weighted), so a flat mix still gets drops and breakdowns
  const es = secs.map(s => s.energy), lo = Math.min(...es), hi = Math.max(...es), span = Math.max(.05, hi - lo)
  for (const s of secs) s.rel = (s.energy - lo) / span
  const LOUD = .6
  let dropped = false
  secs.forEach((s, i) => {
    const prev = secs[i - 1], next = secs[i + 1]
    if (i === 0) s.kind = 'intro'
    else if (s.rel >= LOUD) {
      // a drop is a real lift: louder by a fifth of the song's range, or the kick coming in under a smaller lift;
      // straight after a drop it takes a bigger one (otherwise it's the same drop going on: a peak)
      const after = prev.kind === 'drop' || prev.kind === 'peak', up = s.rel - prev.rel, kin = s.kicks - prev.kicks
      const lifts = after ? up >= .3 : prev.kind === 'build' || up >= .2 || (up >= .1 && kin >= .5)
      s.kind = lifts ? 'drop' : dropped ? 'peak' : 'verse'
    }
    else if (next && next.rel >= LOUD && next.rel - s.rel >= .2) s.kind = 'build'
    else if (i === secs.length - 1) s.kind = 'outro'
    else if (dropped && (s.rel < .3 || prev.rel >= LOUD)) s.kind = 'breakdown'
    else s.kind = 'verse'
    if (s.kind === 'drop') dropped = true
  })
  // a long build is a verse that builds at the end: the build is its last 8 bars
  for (let i = secs.length - 1; i >= 0; i--) {
    const s = secs[i], keep = 32 * period
    if (s.kind !== 'build' || s.len < keep + 8) continue
    const cut = r3(beat(beatIdx(s.to - keep)))
    const before = feat({from: s.from, to: cut}); before.rel = s.rel
    before.kind = i === 0 ? 'intro' : secs.slice(0, i).some(x => x.kind === 'drop') ? 'breakdown' : 'verse'
    secs.splice(i, 1, before, feat({...s, from: cut}))
    secs[i + 1].rel = s.rel; secs[i + 1].kind = 'build'
  }
  // a long quiet opening (a vocal groove) is intro + verse: the intro is its first 4-8 bars
  if (secs[0].len > 24) {
    const cut = r3(beats.length ? beat(Math.round(Math.min(16, secs[0].len / 3) / period / 4) * 4) : 10)
    const v = feat({from: cut, to: secs[0].to}); v.rel = secs[0].rel; v.kind = secs[0].rel >= LOUD ? 'verse' : 'verse'
    const intro = feat({from: 0, to: cut}); intro.rel = secs[0].rel; intro.kind = 'intro'
    secs.splice(0, 1, intro, v)
  }
  const drops = secs.filter(s => s.kind === 'drop')
  if (!drops.length) {                                        // no clear drop: the loudest section is the chorus
    const top = secs.slice(1).reduce((a, b) => b.energy > a.energy ? b : a, secs[1] ?? secs[0]); top.kind = 'drop'; drops.push(top)
  }
  const firstDrop = drops[0], lastDrop = drops[drops.length - 1]
  const biggest = drops.reduce((a, b) => (b.energy - (secs[secs.indexOf(b) - 1]?.energy ?? 0)) > (a.energy - (secs[secs.indexOf(a) - 1]?.energy ?? 0)) ? b : a, drops[0])
  const loudSpans = secs.filter(s => s.kind === 'drop' || s.kind === 'peak').map(s => [s.from, s.to])

  // ---- stops: the dead air just before a drop (a held vocal, a cut): blackouts ----
  const stops = []
  for (const d of drops) {
    const t1 = d.from, ref = Math.max(.2, d.head)
    let a = null
    for (let t = t1 - .1; t > t1 - 3.2; t -= .05) { if (mean(t - .1, t + .1) < ref * .45 && !kicks.some(k => k[0] >= t - .05 && k[0] < t + .05 && k[1] > .5)) a = t; else if (a !== null) break; else if (t < t1 - .7) break }
    if (a !== null && t1 - a >= .3) stops.push([r3(snap(a) < t1 ? Math.max(a, snap(a)) : a), r3(t1)])
  }

  // ---- the hero solo: the calmest 20 s that runs into a peak (calm -> peak), between 25 % and 85 % of the music,
  // clear of the drops and peaks ----
  const SOLO = 20
  let solo = null, bestS = -1e9
  const ends = [...drops.map(d => d.from), ...stops.map(s => s[0]), ...secs.filter(s => s.kind === 'build').map(s => s.from), ...secs.map(s => s.to)]
  for (const z of [...new Set(ends.map(r3))]) {
    const a = z - SOLO
    if (a < end * .25 || z > end * .85) continue
    const inside = mean(a, z), after = mean(z, z + 8)
    const loud = loudSpans.reduce((n, [x, y]) => n + Math.max(0, Math.min(y, z) - Math.max(x, a)), 0)
    const s = (after - inside) * 1.2 - inside - (loud > 1.5 ? 1 + loud * .05 : 0) + (a > firstDrop.from ? .25 : 0)
    if (s > bestS) { bestS = s; solo = [a, z] }
  }
  if (!solo) {                                               // fallback: the calmest 20 s in the middle
    let calm = 1e9
    for (let a = end * .3; a + SOLO <= end * .78; a += 1) { const m = mean(a, a + SOLO); if (m < calm) { calm = m; solo = [a, a + SOLO] } }
  }
  if (solo) solo = [r3(solo[1] - SOLO), r3(solo[1])]          // ends on the beat the peak starts

  // ---- the parts windows: the first half in detail (s1 = the opening through the first drop, s2 = to the middle),
  // the second half in one window (s3), carried by the look on its own ----
  const mid = end / 2
  const near = secs.map(s => s.from).filter(t => t > end * .4 && t < end * .6)
  const midCut = near.length ? near.reduce((a, b) => Math.abs(b - mid) < Math.abs(a - mid) ? b : a) : beats.length ? beat(beatIdx(mid)) : mid
  let w1 = Math.min(firstDrop.to, beat(beatIdx(firstDrop.from) + 32))   // through the first drop's arrival (8 bars)
  if (midCut - w1 < 16) w1 = Math.max(Math.min(firstDrop.from + 4, midCut - 8), midCut - 16)
  if (w1 < 12) w1 = Math.min(midCut - 12, 30)
  const windows = [{part: 's1', from: 0, to: r3(w1)}, {part: 's2', from: r3(w1), to: r3(midCut)}, {part: 's3', from: r3(midCut), to: r3(D + 1)}]

  // ---- signature slots (first half): the reveal, the first drop, the first calm after it (or the build into it) ----
  const reveal = [0, r3(Math.min(firstDrop.from, Math.max(secs[0].to, beat(16)), beat(40)))]
  const dropSlot = [r3(firstDrop.from), r3(Math.min(firstDrop.to, beat(beatIdx(firstDrop.from) + 32)))]
  const calm1 = secs.find(s => s.from >= firstDrop.to - .01 && s.from < midCut && ['breakdown', 'verse'].includes(s.kind))
  const build1 = secs.find(s => s.kind === 'build' && s.to <= firstDrop.from + .01)
  const third = calm1 ? [r3(calm1.from), r3(Math.min(calm1.to, beat(beatIdx(calm1.from) + 32))), 'the first breakdown: a quiet showcase']
    : build1 ? [r3(build1.from), r3(build1.to), 'the build into the first drop'] : null
  const signatureSlots = [[...reveal, 'the intro reveal: the signature appears'], [...dropSlot, 'the first drop: the signature at full power'], ...(third ? [third] : [])]
  const callback = [r3(lastDrop.from), r3(Math.min(lastDrop.to, beat(beatIdx(lastDrop.from) + 32))), 'the final peak: a callback of the signature']

  // ---- object solos: 2-3 blocks of ~5 s each (a whole number of beats) in calm stretches, clear of the drops, the
  // hero solo, the stops and the signature slots; one per region of the song if it can ----
  const soloBeats = Math.max(4, Math.round(5 / period))
  const busy = [...loudSpans.map(([a, b]) => [a - 1, b]), solo ? [solo[0] - 6, solo[1] + 4] : [0, 0], ...stops.map(([a, b]) => [a - 1, b]),
    ...signatureSlots.map(([a, b]) => [a, b]), [0, 3]]
  const blocks = []
  const tryBlock = (s, n, busyList) => {
    const len = n * soloBeats * period
    for (let i = beatIdx(s.from + Math.min(2, (s.to - s.from) * .1)); beat(i) + len <= s.to - .3; i += 4) {
      const at = beat(i)
      if (!busyList.some(([x, y]) => at < y && at + len > x) && blocks.every(b => at > b.at + b.len + 12 || at + len < b.at - 12)) { blocks.push({at: r3(at), n, len: r3(len)}); return true }
    }
    return false
  }
  const carve = (list, busyList) => {
    for (const [x, y] of busyList) list = list.flatMap(r => r.to <= x || r.from >= y ? [r] : [{...r, to: x}, {...r, from: y}].filter(q => q.to - q.from > 4))
    return list.map(r => ({...r, len: r.to - r.from})).sort((a, b) => b.len - a.len)
  }
  // calm runs: neighbouring sections that aren't drops or peaks, split by whatever is busy
  let runs = []
  for (const s of secs) {
    if (s.kind === 'drop' || s.kind === 'peak') continue
    const last = runs[runs.length - 1]
    if (last && Math.abs(last.to - s.from) < .05) { last.to = s.to; last.kinds.push(s.kind) } else runs.push({from: s.from, to: s.to, kinds: [s.kind]})
  }
  runs = carve(runs, [...busy, [end - 2, D + 1]])
  for (const r of runs) { if (blocks.length >= 3) break; tryBlock(r, r.len > 18 ? 3 : 2, busy) || tryBlock(r, 2, busy) }
  for (const r of runs) { if (blocks.length >= 2) break; tryBlock(r, 2, busy) }
  // a song that's loud nearly all the way (no calm stretches): every show still gets 2-3 blocks (an owner rule), in the
  // middle of its loud sections, clear of each drop's arrival (its first 8 bars), the hero solo and the stops; first
  // clear of the signature slots too, then, if it must, inside them
  if (blocks.length < 2) {
    const hard = [...drops.map(d => [d.from - 1, Math.min(d.to, beat(beatIdx(d.from) + 32))]), solo ? [solo[0] - 4, solo[1] + 3] : [0, 0],
      ...stops.map(([a, b]) => [a - 1, b]), [0, 3], [end - 2, D + 1]]
    for (const extra of [signatureSlots.map(([a, b]) => [a, b]), []]) {
      const busy2 = [...hard, ...extra], pool = carve([{from: 0, to: end}], busy2)
      for (const r of pool) { if (blocks.length >= 2) break; tryBlock(r, r.len > 24 ? 3 : 2, busy2) }
      if (blocks.length >= 2) break
    }
  }
  blocks.sort((a, b) => a.at - b.at)

  return {
    D, end: r3(end), start: r3(start), period, tempo: 60 / period, beats, beat, beatIdx, snap, e, mean, vocalAt, kicks,
    snares: (drums.snares ?? []).filter(k => k[0] < end), hats: (drums.hats ?? []).filter(k => k[0] < end),
    sections: secs, drops, firstDrop, lastDrop, biggest, stops, solo, soloBeats, blocks, windows, signatureSlots, callback,
  }
}

// bars of a stretch: [[from, to], ...] in phrases of `bars` bars (4 beats each) from the stretch's start
export function phrases(S, from, to, bars = 8) {
  const out = [], step = bars * 4
  let i = S.beatIdx(from)
  let a = from
  while (a < to - .5) {
    const b = Math.min(to, S.beat(i + step))
    out.push([r3(a), r3(b < to - 2 ? b : to)])
    if (b >= to - 2) break
    a = b; i += step
  }
  return out
}

// ---------------------------------------------------------------- the cue builder ----------------------------------
// Groups used by the looks (names from the scan; compose skips what a room lacks).
export const ROOM = {
  heroes: ['wall1', 'slab'],
  walls: ['wall2', 'wall4', 'wall3', 'wall5'],
  wood: ['block3', 'ledge1', 'ledge2', 'top3'],
  seats: ['seat1', 'seat2', 'seat3'],
  objects: ['block1', 'block2'],
  small: ['top1', 'top2'],
}

// effects that start from black or only flash on hits: they don't count as lighting the block1 or the block2
const DARKISH = new Set(['riser', 'fill', 'vines', 'pulse', 'strobe', 'shock', 'heartbeat', 'fireworks', 'shatter'])

export function builder(S, {colors}) {
  const cues = []
  const cue = (fx, on, from, to, extra = {}) => {
    if (to - from < .05) return null
    const c = {fx, on, from: r3(from), to: r3(to), fadeIn: .3, fadeOut: .3, ...extra}
    cues.push(c); return c
  }
  // a hit: a short flash that decays (drops, accents)
  const hit = (t, on, fx = 'pulse', extra = {}) => cue(fx, on, t, t + (extra.len ?? .6), {fadeIn: .01, fadeOut: .4, params: {amount: 1.3}, ...extra})

  // Every look's last step. Checks the block1 and the block2 are lit wherever the room is (filling any gap with the
  // look's object fallback), counts slots per effect, and packs the recipe.
  function finish(look) {
    const {fill = {}, quietExtra = []} = look
    const dark = [...(S.stops ?? []), S.solo, ...quietExtra, [S.end + 1.5, S.D + 2]].filter(Boolean)
    const stageWins = (look.stageBlocks ?? []).map(b => [b.at, b.at + b.len])
    const want = []                                           // [obj, from, to] still dark on purpose-less time
    for (const obj of ['block1', 'block2']) {
      // (cues that start from black or only flash on hits don't count: a riser is dark for its first seconds)
      const lit = cues.filter(c => !c.solo && !DARKISH.has(c.fx) && (c.on === 'all' || [].concat(c.on).includes(obj))).map(c => [c.from, c.to]).sort((a, b) => a[0] - b[0])
      let t = 1.5                                             // the first moments may stay black (the show fades in)
      for (const [a, b] of [...lit, [S.end, S.end]]) {
        if (a - t > .6) {
          // only fill what isn't dark on purpose (stops, the hero solo, stage solos, the silent tail)
          let pieces = [[t, a]]
          for (const [x, y] of [...dark, ...stageWins]) pieces = pieces.flatMap(([p, q]) => q <= x || p >= y ? [[p, q]] : [[p, x], [y, q]].filter(([u, v]) => v - u > .6))
          for (const [p, q] of pieces) want.push([obj, r3(p), r3(q)])
        }
        t = Math.max(t, b)
      }
    }
    // the same hole on both objects with the same fill = one cue (one slot)
    for (const [obj, p, q] of want) {
      const {fx, ...rest} = fill[obj] ?? {}
      if (!fx) continue
      const twin = want.find(w => w[0] !== obj && w[1] === p && w[2] === q), same = twin && fill[twin[0]]?.fx === fx && JSON.stringify(fill[twin[0]]) === JSON.stringify(fill[obj])
      if (same && obj === 'block2') continue
      cue(fx, same ? ['block1', 'block2'] : [obj], p, q, {...rest, fadeIn: .4, fadeOut: .4, _fill: true})
    }
    const out = cues.filter(c => c.to > c.from).map(c => { const o = {...c}; delete o.fx; return {fx: c.fx, ...o} })
    out.sort((a, b) => a.from - b.from)
    return out
  }

  // most cues of one effect playing at once (compose compiles one copy of the effect per slot)
  const slots = list => {
    const by = {}
    for (const c of list) (by[c.fx] ??= []).push([c.from, 1], [c.to, -1])
    return Object.fromEntries(Object.entries(by).map(([n, ev]) => { ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]); let now = 0, most = 0; for (const [, d] of ev) most = Math.max(most, now += d); return [n, most] }))
  }
  return {cues, cue, hit, finish, slots, colors}
}

// ---------------------------------------------------------------- keeping a show compilable ---------------------------
// A show's shader holds 6 uniform vectors per cue and stops compiling past 1024 (about 140 cues), so long songs are
// compacted: back-to-back cues of the same layer merge into one (effects whose look depends on the cue's own clock are
// left alone), and if that isn't enough the least important cues go, latest first (drop: [predicates, in order]).
export const CAP = 130
// effects whose picture depends on the cue's own clock (they restart when a cue starts): never merged
export const CLOCKED = new Set(['riser', 'shatter', 'scan', 'fill', 'vines', 'shock', 'kit_kiss', 'kit_slab_girl', 'kit_lipstick'])
export const CLOCKED_ALL = new Set([...CLOCKED, 'sign', 'look_type', 'kit_typed', 'kit_laser_type', 'kit_chrome_type', 'kit_surge', 'kit_burst',
  'kit_prism', 'kit_cat', 'kit_card', 'kit_dancer'])
export const timed = (c, clocked = CLOCKED) => (clocked.has(c.fx) && !(c.fx === 'kit_slab_girl' && c.params?.mode === 0 && c.params?.screen <= 1))
  || (c.fx === 'kit_leak' && c.params?.mode === 1) || (c.fx === 'kit_blinder' && !c.params?.mode && clocked === CLOCKED_ALL)
  || (c.fx === 'kit_chrome_hero' && c.params?.mode === 1 && clocked === CLOCKED_ALL)
export function compact(cues, drop = [], {cap = CAP, clocked = CLOCKED, keep = () => false, cuts = []} = {}) {
  const key = c => JSON.stringify([c.fx, c.on, c.params, c.colors, c.intensity, c.gate, c.solo, c.src])
  cues.sort((a, b) => a.from - b.from)
  for (let i = 0; i < cues.length; i++) {
    const c = cues[i]
    if (timed(c, clocked)) continue
    for (let j = i + 1; j < cues.length && cues[j].from <= c.to + .05; j++) {
      const d = cues[j]
      if (Math.abs(d.from - c.to) <= .05 && key(d) === key(c) && !cuts.some(t => Math.abs(t - d.from) < .06)) { c.to = d.to; c.fadeOut = d.fadeOut; cues.splice(j, 1); j = i }
    }
  }
  for (const test of drop) {
    for (let i = cues.length - 1; i >= 0 && cues.length > cap; i--) if (!cues[i].solo && !keep(cues[i]) && test(cues[i])) cues.splice(i, 1)
  }
  return cues
}

// The room's cues of the effects the hero solo uses are cut out of the solo's window (the solo ducks them anyway), so
// the solo adds no extra copies of those effects to the shader (compile time). (runLook also cuts every other cue there.)
export function clearSolo(cues, solo) {
  if (!solo) return
  const [a, b] = solo, used = new Set(cues.filter(c => c.solo && c.from >= a - .01 && c.to <= b + .01).map(c => c.fx))
  for (const c of [...cues]) {
    if (c.solo || !used.has(c.fx) || c.to <= a || c.from >= b) continue
    cues.splice(cues.indexOf(c), 1)
    if (c.from < a - .6) cues.push({...c, to: a, fadeOut: Math.min(1.5, c.fadeOut ?? .3, a - c.from)})
    if (c.to > b + .6) cues.push({...c, from: b, fadeIn: .3})
  }
}

// one cue of an effect at a time: higher-ranked cues keep their time, lower ones are cut around them (and resume after)
export function serial(cues, fx, rank) {
  const list = cues.filter(c => c.fx === fx).sort((x, y) => rank(y) - rank(x) || x.from - y.from), placed = []
  for (const c of list) {
    let pieces = [[c.from, c.to]]
    for (const p of placed) pieces = pieces.flatMap(([x, y]) => y <= p.from || x >= p.to ? [[x, y]] : [[x, p.from], [p.to, y]].filter(([u, v]) => v - u > .6))
    cues.splice(cues.indexOf(c), 1)
    pieces.forEach(([x, y], i) => {
      const q = {...c, from: +x.toFixed(3), to: +y.toFixed(3)}
      if (x > c.from) q.fadeIn = .3
      if (y < c.to) q.fadeOut = .25
      cues.push(q); placed.push(q)
    })
  }
}

// The last pass for EVERY look (runLook), only when a show has more than CAP cues: merge back-to-back cues (not across a
// parts window, so each window keeps its cues), then drop the least important cues until the show is
// under the cap. Never dropped: solo cues, the block1/block2 safety net, the drop hits, anything on the wall1, the slab or
// the hero alone.
const DECOR = new Set(['wall2', 'wall4', 'ledge1', 'ledge2', 'block3', 'top3', 'seat1', 'seat2', 'seat3', 'top1', 'top2', 'wall5', 'wall3'])
export function capCues(cues, S, cap = CAP) {
  if (cues.length <= cap) return cues                             // nothing to do: every cue stays with its parts window
  const dropAt = new Set(S.drops.map(d => d.from.toFixed(2)))
  const on = c => c.on === 'all' ? ['all'] : [].concat(c.on)
  const keep = c => c._fill || (c.fx === 'pulse' && dropAt.has((+c.from).toFixed(2)))
  compact(cues, [
    c => c.fx === 'pulse',                                           // the phrase hits inside a drop
    c => c.fx === 'strobe',
    c => c.to - c.from < 1.2,
    c => (c.intensity ?? 1) < .5 && on(c).every(n => DECOR.has(n)),
    c => on(c).every(n => DECOR.has(n)),                             // decoration on the walls and the furniture
  ], {cap, clocked: CLOCKED_ALL, keep, cuts: S.windows.map(w => w.from)})   // never merged across a parts window
  return cues
}

// ---------------------------------------------------------------- running a look ------------------------------------
// A look spec (see chrome-club.mjs for a full one):
//   {name, palette: {role: '#hex'}, roles: [3 palette keys that --colors replaces, in order], text: s => s (the sign's case),
//    top4: stage top4 style, solos: [object-solo pool, best first], stageColors: P => [3],
//    hero(ctx, from, to)        the hero all night (called around its solo)
//    heroSolo(ctx, from, to)    THE 20 s hero-only solo (cues with solo: true)
//    scenes: {intro, verse, build, drop, peak, breakdown, outro}(ctx, sec)   sec = a section + {n (1st, 2nd... of its kind),
//             i, ph (8-bar phrases), prev, next, last}
//    hit(ctx, t, sec)             the hit on each drop      stop(ctx, from, to)   the dead air before a drop (default: blackout)
//    callback(ctx, from, to)      the signature's callback at the final peak     ending(ctx, from, to)   after the music
//    fill: P => ({block1: cue, block2: cue})   the safety net that keeps the block1 and the block2 lit
//    names: {kind: 'chapter name'}, init: ctx => {} (set up the look's own state on ctx),
//    extra: ctx => ({recipe-level fields a kit reads, e.g. tide, typing}) (called last)}
const NAMES = {intro: 'intro', verse: 'verse', build: 'build', drop: 'drop', peak: 'drop', breakdown: 'breakdown', outro: 'outro'}
const FALLBACK = {peak: 'drop', outro: 'breakdown', build: 'verse', breakdown: 'verse', intro: 'verse'}

export function runLook(song, drums, opts = {}, L) {
  const S = analyse(song, drums)
  const P = {...L.palette}
  ;(opts.colors ?? []).forEach((c, i) => { if (L.roles[i] && /^#?[0-9a-f]{6}$/i.test(c)) P[L.roles[i]] = c.startsWith('#') ? c : '#' + c })
  const B = builder(S, {})
  const have = new Set(opts.kitFx ?? []), used = new Set()
  const beatAt = (t, n = 0) => S.beat(S.beatIdx(t) + n)
  const ctx = {
    S, B, P, opts, seen: {},
    cue: B.cue, hit: B.hit,
    beat: beatAt, bar: (t, n = 1) => beatAt(t, 4 * n),
    // a kit effect if the kit exists (effects/kit), else false so the look plays its library fallback
    kit: (family, fx) => { if (!have.has(fx)) return false; used.add(family); return true },
    // a signature kit (a character from one show: cat, card, dancers, prism...): only when asked for (opts.kits / --kits)
    wants: (family, fx) => (opts.kits ?? []).includes(family) && have.has(fx) && (used.add(family), true),
    // the pieces of [a, b] outside the hero solo (and any extra [from, to] windows): for cues that must not run under it
    clear: (a, b, extra = []) => [S.solo, ...extra].filter(Boolean).reduce((ps, [x, y]) => ps.flatMap(([p, q]) => q <= x || p >= y ? [[p, q]] : [[p, x], [y, q]].filter(([u, v]) => v - u > .3)), [[a, b]]),
    // music-aware split points inside a stretch: every n bars from its start
    every: (from, to, bars) => { const out = []; let i = S.beatIdx(from); for (let t = S.beat(i); t < to - .2; i += 4 * bars, t = S.beat(i)) out.push(t); return out },
  }
  const title = opts.title ?? 'Untitled'
  ctx.text = L.text ? L.text(opts.text ?? title) : (opts.text ?? title)
  L.init?.(ctx)                                               // the look's own state (e.g. a tide timeline it builds up)

  // 1. the sections
  S.sections.forEach((sec, i) => {
    const n = ctx.seen[sec.kind] = (ctx.seen[sec.kind] ?? 0) + 1
    let k = sec.kind
    while (!L.scenes[k] && FALLBACK[k]) k = FALLBACK[k]
    L.scenes[k]?.(ctx, {...sec, n, i, ph: phrases(S, sec.from, sec.to, 8), prev: S.sections[i - 1], next: S.sections[i + 1], last: i === S.sections.length - 1})
  })
  // everything that's still playing when the music ends fades with it
  for (const c of B.cues) if (c.to >= S.end - .05) { c.to = Math.min(c.to, S.end + 2.5); c.fadeOut = Math.max(c.fadeOut, 2.5) }
  // 2. the hits, the stops, the hero, its solo, the callback, the ending
  for (const d of S.drops) L.hit?.(ctx, d.from, d)
  for (const [a, b] of S.stops.filter(([a, b]) => !S.solo || b <= S.solo[0] || a >= S.solo[1])) L.stop ? L.stop(ctx, a, b) : B.cue('lamp', ['hero'], a, b, {solo: true, fadeIn: .03, fadeOut: .03, params: {amount: .5}, colors: [P[L.roles[0]], P[L.roles[1]], P[L.roles[1]]]})
  const [s0, s1] = S.solo ?? [S.D, S.D]
  // the hero all night, in pieces around its solo and the stops (so those can use the same effect without a 2nd slot)
  for (const [a, b] of ctx.clear(.3, Math.min(S.D, S.end + 2.5), [...S.stops])) L.hero?.(ctx, a, b)
  if (S.solo) L.heroSolo(ctx, s0, s1)
  if (S.callback && S.lastDrop !== S.firstDrop) L.callback?.(ctx, S.callback[0], S.callback[1])
  L.ending?.(ctx, S.end, S.D)
  // nothing else plays under the hero solo (compose ducks it to black anyway): cut every other cue around it, so the
  // effects there don't need extra slots (a cue that spans the solo goes on after it with its own clock)
  if (S.solo) {
    const [x, y] = S.solo, keep = []
    for (const c of B.cues) {
      if (c.solo || c.to <= x + .05 || c.from >= y - .05) { keep.push(c); continue }
      if (c.from < x - .3) keep.push({...c, to: x, fadeOut: Math.min(c.fadeOut, .6)})
      if (c.to > y + .3) keep.push({...c, from: y, fadeIn: Math.min(c.fadeIn, .3)})
    }
    B.cues.splice(0, B.cues.length, ...keep)
  }

  // 3. the stage layer: object solos from the look's pool, the block1 or the block2 in at least one block
  const pool = [...L.solos]
  const blocks = S.blocks.map(b => ({at: b.at, identify: 0, beats: S.soloBeats, solos: pool.splice(0, b.n)}))
  if (blocks.length && !blocks.some(b => b.solos.some(s => s === 'block1' || s === 'block2'))) blocks[blocks.length - 1].solos[0] = 'block2'
  const fill = L.fill?.(P) ?? {}
  // the safety net for the block1 and the block2, then the cue cap (merge, then drop the least important), every look
  const cues = capCues(B.finish({fill, stageBlocks: S.blocks}), S).map(({_fill, ...c}) => c)
  const quiet = [...S.stops, S.solo, [S.end + 1, S.D + 2]].filter(Boolean)

  // 4. chapters for the launcher
  const lastDrop = S.lastDrop
  let sections = S.sections.map(s => ({name: (L.names ?? {})[s.kind] ?? NAMES[s.kind] ?? s.kind, from: s.from, to: s.to}))
  if (lastDrop && S.drops.length > 1) { const x = sections.find(s => s.from === lastDrop.from); if (x) x.name = L.names?.final ?? 'final ' + x.name }
  const overlay = (a, b, name) => { sections = sections.flatMap(s => s.to <= a || s.from >= b ? [s] : [{...s, to: a}, {name, from: a, to: b}, {...s, from: b}].filter(q => q.to - q.from > .5)).filter((s, i, arr) => !(s.name === name && arr.findIndex(q => q.name === name && q.from === s.from) !== i)) }
  if (S.solo) overlay(s0, s1, 'the hero')
  for (const b of S.blocks) overlay(b.at, b.at + b.len, 'object solos')
  if (S.end < S.D - 1) sections.push({name: 'fade out', from: S.end, to: S.D})
  sections = sections.map(s => ({name: s.name, from: r3(s.from), to: r3(s.to)}))

  return {
    title, text: ctx.text, look: L.name, about: L.about, seed: Math.round(S.tempo), duration: S.D,
    colors: L.roles.map(r => P[r]), kits: [...used],
    stage: {top4: {style: L.top4, lightAt: r3(Math.max(.5, S.sections[0].to * .25))}, solos: blocks, colors: L.stageColors ? L.stageColors(P) : L.roles.map(r => P[r])},
    quiet, solo: S.solo, sections,
    signatureSlots: S.signatureSlots, callback: S.callback,
    structure: {end: S.end, tempo: +S.tempo.toFixed(2), sections: S.sections.map(s => [s.kind, s.from, s.to]), drops: S.drops.map(d => d.from), stops: S.stops},
    windows: S.windows, slots: B.slots(cues),
    ...(L.extra?.(ctx) ?? {}),
    cues,
  }
}
