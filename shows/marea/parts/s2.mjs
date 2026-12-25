// Section s2 of marea: 111.73-199.85 s. See .run/brief_sections.md and merge-parts.mjs.
// THE HOOK 111.73: the words flash on the vocal chops on clean black; water light thrown up from the tide shivers
//   behind the crowd on every chop and kick (it replaces the draft's aurora, which read as stage-light bars over the words).
// THE HERO 143.2-163.2 (the 20 s solo, untouched in time): she dances alone in a vessel of light, a cold rim,
//   glints, light shafts falling from the meniscus, the water rising in one swell per phrase.
// OVERFLOW 163.2: the vessel brims; caustics climb the walls and water light rises up the wall1 with the tide, under
//   the words typed once more on black.
// THE SPILL 172.6: one wave of water light out of the hero, dancers on every surface as it reaches them; then the
//   room lives under the sea's light, a new move every phrase, and a second, warmer wave on the 190.3 phrase.
export default function part(base, {from, to, song, drums, owned}) {
  const pick = (fx, t) => owned.find(c => c.fx === fx && Math.abs(c.from - t) < .2)
  const cues = []
  const keep = (fx, t, edit = {}) => { const c = pick(fx, t); if (c) cues.push({...c, ...edit}); return c }
  const add = (fx, on, a, b, extra = {}) => cues.push({fx, on, from: a, to: b, fadeIn: 1, fadeOut: 1, ...extra})

  const HOOK = 111.73, SEC = 122.97, STOP2 = 141.35, BSOLO = 143.2, BUILD2 = 163.21, SPILL = 172.62, SWELL = 199.85
  const PH = [119.55, 127.35, 135.16, 143.2, 151.0, 158.81, 166.61, 174.66, 182.47, 190.28, 198.08]   // 4-bar phrases
  const WATER = ['#2f7bff', '#5aa8ff', '#ffd9a0']           // reflected water light: blue bands, warm crests
  const TOP3 = ['#8fd3ff', '#3d8bff', '#ffe3b3']           // the hero: ice rim, blue shafts, warm glints
  const WALLS = ['wall2', 'wall4', 'wall3', 'block3', 'wall5', 'ledge1', 'ledge2']

  // ---- THE HOOK 111.73-141.35 ----
  keep('marea_type', HOOK)                                                            // typed fast, flashing on the chops
  add('marea_s2_shimmer', ['wall1', 'wall2', 'wall4'], HOOK, STOP2 + .3,
    {params: {reach: 150, speed: 1.3, amount: 1.1}, colors: WATER, fadeIn: .25, fadeOut: .6})
  keep('marea_leak', SEC)                                                             // dust on the ledges as she gets company

  // ---- THE HERO SOLO 143.2-163.21 ----
  keep('marea_dancer', BSOLO)
  keep('marea_tide', BSOLO, {colors: ['#0a2a7a', '#3d8bff', '#cfe9ff']})            // an ice crest and fine pale bubbles, not amber dots
  add('marea_s2_glass', ['hero'], BSOLO, BUILD2, {params: {amount: 1}, colors: TOP3, solo: true, fadeIn: 1.2, fadeOut: .05})

  // ---- OVERFLOW 163.21-172.62 ----
  add('marea_s2_glass', ['hero'], BUILD2, SPILL + .6, {params: {amount: 1.15}, colors: TOP3, fadeIn: .05, fadeOut: .5})
  // water light climbs the walls through the build; on the wall1 it rises from the incoming tide, so the words stay on black
  keep('caustics', 163.41, {fadeIn: 6.5, on: WALLS.concat(['seat1'])})
  add('marea_s2_shimmer', ['wall1'], 163.41, SPILL + .3, {params: {reach: 260, speed: 1.6, amount: 1.25}, colors: WATER, fadeIn: 5, fadeOut: .3})
  keep('marea_type', 163.71)

  // ---- THE SPILL 172.62-199.85 ----
  keep('marea_surge', SPILL, {params: {speed: 700, width: 28, fade: 2.4}})
  // the room under the sea's light once the wave has passed
  add('marea_s2_shimmer', ['wall1', 'wall2', 'wall4', 'wall3', 'ledge1', 'ledge2'], PH[7], PH[10],
    {params: {reach: 230, speed: .9, amount: 1}, colors: WATER, fadeIn: 2.5, fadeOut: 1.6})
  // a second, warmer wave out of the hero on the 190.3 phrase; the vessel flashes as it leaves
  add('marea_surge', 'all', PH[9], PH[9] + 4, {src: 'hero', params: {speed: 820, width: 18, fade: 1.6}, colors: ['#ff8a3d', '#ffa53a', '#ffe0b0'], intensity: .8, fadeIn: .02, fadeOut: .6})
  add('marea_s2_glass', ['hero'], PH[9] - .4, PH[9] + 2.5, {params: {amount: 1.6}, colors: TOP3, fadeIn: .3, fadeOut: 1.2})
  // (the draft's light leak on the 199.85 swell is dropped: it washed the wall3 in a flat maroon)

  const keys = {
    // the water in the hero rises in one swell per phrase of the solo, brims through the build, spills on the drop
    vessel: [[141.35, .3, 1], [BSOLO, .04, .5], [PH[4], .24, .8], [PH[5], .52, .9], [BUILD2, .9, 1.1], [171.6, 1, 1.2],
      [172.32, 1.03, 1.4], [173.62, .45, 1], [PH[9] - .5, .45, 1], [PH[9] - .1, .72, 1.6], [PH[9] + 1.6, .45, 1]],
    // the room's tide (draft values kept), plus a swell on each phrase of the spill so the sea breathes with the song
    tide: [[HOOK, 'floor+.015', 1.4], [STOP2, 'floor', 1], [143.15, 0, .3], [BUILD2, 0, .3], [168.5, 'floor-.12', .9],
      [172.42, 'floor', 1.2], [174.12, 'floor+.04', 1.6], [177.62, 'floor', 1.2],
      [PH[8] - .3, 'floor', 1.2], [PH[8] + .3, 'floor+.03', 1.6], [PH[8] + 3, 'floor', 1.2],
      [PH[9] - .3, 'floor', 1.2], [PH[9] + .3, 'floor+.045', 1.7], [PH[9] + 3.5, 'floor', 1.2]],
    // a new move every phrase of the spill
    moves: [[HOOK, 'groove'], [SEC, 'hands'], [132.8, 'groove'], [STOP2, 'lost'], [BSOLO, 'reach'], [157.3, 'sway'], [168.5, 'open'],
      [SPILL, 'hands'], [PH[8], 'step'], [PH[9], 'groove']],
  }
  return {cues, keys}
}
