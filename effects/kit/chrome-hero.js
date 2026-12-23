// The hero in chrome (from "No Broke Boys", nbb_hero): a rim, a running highlight, a glow on the kick; mode 1
// charges it with the accent colour a notch a beat (a hero solo that fills up, then boils on every kick).
import {fx as NBB} from './src/nbb-fx.js'
import {wrapFx} from './util.js'

export const kit = {
  name: 'chrome-hero',
  about: 'The hero in chrome; mode 1 charges it up with the accent colour over the cue (a hero solo).',
  fx: {kit_chrome_hero: wrapFx(NBB.nbb_hero, 'nbb_hero', 'kit_chrome_hero')},
}
