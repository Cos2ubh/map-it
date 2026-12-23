// Lipstick kisses (from "Pink Lips", pl_kiss): glossy kiss prints raining over the room, stamping on the beat, one
// kiss blown from a source to a target, or a burst of kisses out of a source. Drawn in projector pixels, so a kiss
// crossing from one surface to the next stays one drawing: put rain, flight and burst on "all".
// Generalised: the original's seconds-per-beat constant (.44 = Pink Lips' 136 BPM) is a uniform set from the song's
// tempo (rounded to .01 s, so Pink Lips stays .44); flight can aim at a surface by name (params.target).
import {fx as PL} from './src/pl-kiss.js'
import {wrapFx, box} from './util.js'

export const KISS_MODES = {rain: 0, stamp: 1, flight: 2, burst: 3}

export function beatSeconds(song = {}) {
  let s = song.tempo > 0 ? 60 / song.tempo : 0
  if (!s && song.beats?.length > 2) { const d = song.beats.slice(1).map((x, i) => x - song.beats[i]).sort((a, b) => a - b); s = d[d.length >> 1] }
  return Math.round((s || .5) * 100) / 100
}

export const kit = {
  name: 'kisses',
  about: 'Glossy lipstick kiss prints: raining over the room, stamping on the beat, one blown across the room, a burst out of an object.',
  fx: {
    kit_kiss: wrapFx(PL.pl_kiss, 'pl_kiss', 'kit_kiss', {
      prefixes: [['plk', 'kitPlk']],
      pairs: [['const float PLK_BEAT = .44;', 'uniform float kitPlkBeat;  // the kit: seconds per beat (from the song)'], [/\bPLK_BEAT\b/g, 'kitPlkBeat']],
    }),
  },
  uniforms: ctx => ({kitPlkBeat: {value: beatSeconds(ctx.song)}}),
  prepare(cue, ctx) {
    if (cue.fx !== 'kit_kiss') return cue
    const p = {...cue.params}
    if (typeof p.mode === 'string') p.mode = KISS_MODES[p.mode] ?? 0
    if (typeof p.target === 'string') {                     // flight: land on the middle of a named surface
      const b = box(ctx.layout, p.target)
      if (b) { p.a = Math.round((b[0] + b[1]) / 2); p.b = Math.round((b[2] + b[3]) / 2) }
    }
    return {...cue, params: p}
  },
}
