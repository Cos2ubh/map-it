// Water light (from "Marea"): a tide line across the whole room that rises and falls with the song and breathes with
// the kick (kit_tide), the hero as a vessel with its own water (kit_tide on the hero / depth -1, kit_glass),
// water light thrown up the walls from the waterline (kit_shimmer), and one wave rushing out of the hero across the
// room (kit_surge). The effects share one uniform: the room's water level and waves, and the vessel's.
//
// Recipe-level timelines, exactly Marea's format (read from recipe.water.<field> or recipe.<field>):
//   tide   [[t, level, waves]...]  level = share of the projector height from the bottom, or "floor", "floor+.03",
//                                   "floor-.1" (the wall1's floor line: the top of the seats back); waves 0..2
//   vessel [[t, level, waves]...]  the water inside the hero (share of its height)
// Missing tide: each kit_tide (room) or kit_shimmer cue raises the water to the floor line over its first 4 s
// (waves 1.1) and lets it fall back over its last 2 s. Missing vessel: the hero half full ([[0, .45, 1]]).
import * as T from 'three'
import {fx as MAREA} from './src/marea-fx.js'
import {fx as MAREA_S2} from './src/marea-s2-fx.js'
import {keyed, findStages} from './src/marea-dancers.js'
import {wrapFx, memo, cuesOf, surfaceId} from './util.js'

const opt = {prefixes: [['mr', 'kitMr']], guards: ['MAREA_TIDE_UNIFORMS']}

export function waterPlan({recipe = {}, layout}) {
  const R = {...recipe, ...(recipe.water ?? {})}
  const H = layout?.projector?.[1] ?? 1080, cu = findStages(layout ?? {surfaces: []}).wall1
  const floor = cu ? (H - cu.floor) / H : .38
  let tide = R.tide
  if (!tide) {
    tide = [[0, 0, .3]]
    const room = cuesOf(recipe, 'kit_tide', 'kit_shimmer').filter(c => c.fx === 'kit_shimmer' || !(c.params?.depth < 0) && [].concat(c.on ?? 'all').some(n => n !== 'hero'))
    const spans = []                                         // overlapping (or nearly touching) cues hold the water up
    for (const c of room) {
      const a = c.from ?? 0, b = c.to ?? 1e9, last = spans[spans.length - 1]
      if (last && a <= last[1] + 1) last[1] = Math.max(last[1], b); else spans.push([a, b])
    }
    for (const [a, b] of spans) {
      const rise = Math.min(4, (b - a) / 3)
      tide.push([a, 0, .3], [a + rise, 'floor', 1.1], [Math.max(a + rise, b - 2), 'floor', 1.1], [b, 0, .3])
    }
  }
  const lv = v => typeof v === 'string' ? floor + (Number(v.slice(5)) || 0) : v
  return {floor, tide: keyed(tide.map(([t, l, a]) => [t, lv(l), a])), vessel: keyed(R.vessel ?? [[0, .45, 1]])}
}
const planFor = memo(waterPlan)

export const kit = {
  name: 'water',
  about: 'Water light: a tide line across the room, the hero as a vessel of water, shimmer up the walls, a surge out of the hero.',
  fx: {
    kit_tide: wrapFx(MAREA.marea_tide, 'marea_tide', 'kit_tide', opt),
    kit_shimmer: wrapFx(MAREA_S2.marea_s2_shimmer, 'marea_s2_shimmer', 'kit_shimmer', opt),
    kit_glass: wrapFx(MAREA_S2.marea_s2_glass, 'marea_s2_glass', 'kit_glass', opt),
    kit_surge: wrapFx(MAREA.marea_surge, 'marea_surge', 'kit_surge', {source: 'hero'}),
  },
  uniforms: ctx => ({kitMrTide: {value: new T.Vector4()}, kitMrVessel: {value: surfaceId(ctx.layout, 'hero') ?? -1}}),
  frame(seconds, u, ctx) {
    const P = planFor(ctx)
    u.kitMrTide.value.set(...P.tide(seconds), ...P.vessel(seconds))
  },
}
