// The black card (from "No Broke Boys", nbb_card): a black titanium card spinning in 3D, chrome rim, chip, the show's
// words embossed, a cat-head logo; the back has the magnetic stripe and a signature. Text: see chrome-text.js.
import {fx as NBB} from './src/nbb-fx.js'
import {wrapFx} from './util.js'
import {chromeText, CHROME_TEXT_PAIRS} from './chrome-text.js'

export const kit = {
  name: 'card',
  about: 'A black titanium card spinning in 3D on the big canvas, the show\'s words embossed on it.',
  fx: {
    kit_card: wrapFx(NBB.nbb_card, 'nbb_card', 'kit_card', {prefixes: [['nbb', 'kitNbb']], guards: ['NBB_LIB', 'NBB_TEXT'], pairs: CHROME_TEXT_PAIRS}),
  },
  uniforms: ctx => chromeText(ctx),
}
