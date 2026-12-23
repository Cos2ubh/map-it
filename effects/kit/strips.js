// Architectural LED strips (from "No Broke Boys", nbb_strips): thin lines across a dark wall that stack up on the kick,
// run dashes on the hats, or scan one line per beat.
import {fx as NBB} from './src/nbb-fx.js'
import {wrapFx} from './util.js'

export const kit = {
  name: 'strips',
  about: 'LED strip lines on walls and furniture: a kick meter, running dashes, or a scanning line.',
  fx: {kit_strips: wrapFx(NBB.nbb_strips, 'nbb_strips', 'kit_strips')},
}
