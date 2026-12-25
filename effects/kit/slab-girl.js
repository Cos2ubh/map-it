// The girl on the slab (from "Pink Lips", pl_girl): a glam diva in neon line art, head to knees on the slab, dancing on
// the beat grid, lip-syncing to the vocal, tossing her wind-machine hair, blowing kisses, posing under a spotlight.
// She fills the box of whatever surface she's put on (made for "slab"; "slab2" works as a smaller stage).
import {fx as PL} from './src/pl-girl.js'
import {wrapFx} from './util.js'

export const GIRL_MODES = {dance: 0, kiss: 1, pose: 2, silhouette: 3}
export const GIRL_MOVES = {sultry: 0, groove: 1, diva: 2, vogue: 3}                       // in dance
export const GIRL_POSES = {'hand-on-hip': 0, hair: 1, sky: 2, demure: 3, hips: 4}         // in pose / silhouette
export const GIRL_SCREENS = {black: 0, halo: 1, 'switch-on': 2}

export const kit = {
  name: 'slab-girl',
  about: 'A glam diva in neon line art living on the slab: dances on the beat, lip-syncs, tosses her hair, blows a kiss to the room.',
  fx: {
    kit_slab_girl: wrapFx(PL.pl_girl, 'pl_girl', 'kit_slab_girl', {prefixes: [['plg', 'kitPlg']], pairs: [[/\bPLK\b/g, 'KIT_PLG_KEYS']]}),
  },
  prepare(cue) {
    if (cue.fx !== 'kit_slab_girl') return cue
    const p = {...cue.params}
    if (typeof p.mode === 'string') p.mode = GIRL_MODES[p.mode] ?? 0
    if (typeof p.move === 'string') p.move = GIRL_MOVES[p.move] ?? GIRL_POSES[p.move] ?? (p.move === 'left' ? 1 : 0)
    if (typeof p.screen === 'string') p.screen = GIRL_SCREENS[p.screen] ?? 1
    return {...cue, params: p}
  },
}
