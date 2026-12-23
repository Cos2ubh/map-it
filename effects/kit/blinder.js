// Tungsten blinders (from "More Than You Know", mtyk_blinder): a grid of lamp heads that slam white on a hit and cool
// through amber to ember; or a warm singalong glow breathing with the vocal; or rows chasing up on the half beat.
// Lamps that would sit behind another object are left out (it checks the scan's surface map).
import {fx as MTYK} from './src/mtyk-fx.js'
import {wrapFx} from './util.js'

export const kit = {
  name: 'blinder',
  about: 'Stadium blinders: lamp heads that slam white on hits and cool to ember, glow with the singalong, or chase upward.',
  fx: {kit_blinder: wrapFx(MTYK.mtyk_blinder, 'mtyk_blinder', 'kit_blinder', {prefixes: [['mtyk', 'kitMtyk']], guards: ['MTYK_LIB']})},
}
