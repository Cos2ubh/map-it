// "Animals": a quick show composed from the effects library (effects/). The choreography is
// recipe.json (which effect plays on which surfaces, and when); edit it, or ask Claude to refine it.
// The music plays from YouTube (card.json), so the show itself is silent.
import song from './song.json'
import drums from './drums.json'
import recipe from './recipe.json'
import * as F from './features.js'
import {compose} from '../effects/compose.js'
/* global __LAYOUT__ */
export const DURATION = 304.9
export const title = "Animals"
const show = compose({recipe, song, drums, features: F, layout: __LAYOUT__})
export const duration = show.duration, seed = show.seed, uniforms = show.uniforms, frame = show.frame, shader = show.shader
