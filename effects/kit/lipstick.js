// Lipstick on a mirror (from "Pink Lips", pl_lipstick): "Pink Lips" written in a confident script, stroke by stroke,
// signed with a kiss print, over a faint mirror pane; held, it glows on the beat; a wipe smears it away.
// The phrase is hand-drawn pen paths baked into the GLSL, so it ALWAYS writes "Pink Lips" (other words need new paths
// in shows/pink-lips/fx-lipstick.js WORDS, then node effects/kit/vendor.mjs pl-lipstick.js).
import {fx as PL} from './src/pl-lipstick.js'
import {wrapFx} from './util.js'

export const kit = {
  name: 'lipstick',
  about: '"Pink Lips" written in lipstick on a mirror, stroke by stroke, signed with a kiss; it holds and glows, or gets wiped away.',
  fx: {
    kit_lipstick: wrapFx(PL.pl_lipstick, 'pl_lipstick', 'kit_lipstick', {prefixes: [['plw', 'kitPlw']], pairs: [[/\bPLW_/g, 'KIT_PLW_']]}),
  },
}
