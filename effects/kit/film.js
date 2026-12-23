// Film light (from "Marea", marea_leak): a sodium streetlamp striking up red and warming to amber over a surface
// (mode 0), a warm light leak burning slowly across the room like the edge of a reel (mode 1), or dust motes drifting
// in the light (mode 2). All carry film grain.
import {fx as MAREA} from './src/marea-fx.js'
import {wrapFx} from './util.js'

export const kit = {
  name: 'film',
  about: 'Film light: a sodium streetlamp striking up, a warm light leak crossing the room, dust drifting in the light.',
  fx: {kit_leak: wrapFx(MAREA.marea_leak, 'marea_leak', 'kit_leak')},
}
