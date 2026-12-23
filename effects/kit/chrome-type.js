// Kinetic chrome type (from "No Broke Boys", nbb_type): the show's words in liquid chrome, stamped a word a beat,
// glitch-sliced on the snare, as scrolling ticker rows, or one huge word a beat. Text: see chrome-text.js.
import {fx as NBB} from './src/nbb-fx.js'
import {wrapFx} from './util.js'
import {chromeText, CHROME_TEXT_PAIRS} from './chrome-text.js'

export const kit = {
  name: 'chrome-type',
  about: 'The show\'s words as kinetic chrome type: stamp, glitch slice, ticker rows, one huge word per beat.',
  fx: {
    kit_chrome_type: wrapFx(NBB.nbb_type, 'nbb_type', 'kit_chrome_type', {
      prefixes: [['nbb', 'kitNbb']], guards: ['NBB_LIB', 'NBB_TEXT'],
      pairs: [...CHROME_TEXT_PAIRS,
        ['vec2 wr = md == 3 ? nbbWord(wi) : vec2(.05, .95);', 'vec2 wr = md == 3 ? nbbWord(wi) : kitTW[1].zw;'],
        ['float w0 = u0.x < .2385 ? 0. : u0.x < .6405 ? 1. : 2.;',
         'float w0 = u0.x < (kitTW[0].y + kitTW[0].z) * .5 ? 0. : u0.x < (kitTW[0].w + kitTW[1].x) * .5 ? 1. : 2.;']],
    }),
  },
  uniforms: ctx => chromeText(ctx),
}
