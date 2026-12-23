// Dancers of light (from "Marea", marea_dancer + dancers.js): rotoscoped silhouettes with a backlit rim and a film
// halation, dancing on the beat on "stages" found in the scan (rows of dancers standing on a floor line: the wall1
// above the seats back, the block3, the seats, the hero...). Six people are posed on the CPU every frame (the vendored
// dancers.js, unchanged); the shader draws every dancer on every stage from those six.
//
// The choreography is recipe-level, exactly Marea's format, read from recipe.dancers.<field> or recipe.<field>:
//   crowd  [[t, stage, count | 'max', seconds to get there]...]   how many dance on each stage
//   moves  [[t, move]...]       lost, sway, step, groove, hands, reach, open
//   looks  [[t, look, glow]...] look 0 = a silhouette of light .. 1 = a drawn line figure; glow = halation
//   freeze [[from, to]...]      everyone holds still (film grain up)
//   spill  {at, speed}          dancers away from the hero wait for a wave of light from it (px / s)
// Anything missing gets a default built from the kit_dancer cues, so a recipe can be just cues:
//   crowd: each cue brings params.count dancers (0 = auto: 3 on the wall1, 1 on the hero, as many as fit
//          elsewhere) onto each of its stages, arriving over up to 2 s; they leave when no cue keeps them
//   moves: params.move (a name or 0-6 in the order above); -1 / 'auto' = picked from the music every 16 beats
//          (sway when quiet, step, groove, hands up at the loudest)
//   looks: params.look (0..1) from each cue's start; glow 1
//   freeze: none; spill: none (everyone is there at once)
import * as T from 'three'
import {fx as MAREA} from './src/marea-fx.js'
import {makeDancers, findStages, STAGES} from './src/marea-dancers.js'
import {musicDrivers} from '../core.js'
import {wrapFx, memo, alias, cuesOf} from './util.js'

export const DANCER_MOVES = ['lost', 'sway', 'step', 'groove', 'hands', 'reach', 'open']
const ALIAS = {door: 'wall1', seat1: 'seats', seat2: 'seats', seat3: 'seats'}
const NAMES = {mdJ: 'kitMdJ', mdA: 'kitMdA', mdB: 'kitMdB', mdG: 'kitMdG', mdL: 'kitMdL'}

// params.stages: a bit mask (Marea's: 1 hero, 2 wall1, 4 wall2, 8 wall4, 16 block3, 32 seats, 64 wall5,
// 128 wall3), a stage name, a list of names, or 'all'
export function stageMask(s) {
  if (typeof s === 'number') return s
  if (s === undefined || s === null) return 2
  return [].concat(s).reduce((m, n) => {
    if (n === 'all') return 255
    const i = STAGES.indexOf(ALIAS[n] ?? n)
    return i >= 0 ? m | (1 << i) : m
  }, 0)
}
const stagesOf = mask => STAGES.filter((_, i) => mask & (1 << i))
const moveName = m => typeof m === 'string' ? (DANCER_MOVES.includes(m) ? m : 'auto') : m >= 0 && m < DANCER_MOVES.length ? DANCER_MOVES[Math.round(m)] : 'auto'

// moves picked from the music: a 16-beat block's energy -> sway, step, groove, hands
function autoMoves(song, drv, from, to) {
  const beats = (song.beats ?? []).filter(b => b >= from - .05 && b < to)
  const starts = beats.length >= 16 ? beats.filter((_, i) => i % 16 === 0) : []
  if (!starts.length || starts[0] > from + .5) starts.unshift(from)
  return starts.map((s, i) => {
    const e1 = Math.min(to, starts[i + 1] ?? s + 8)
    let e = 0, n = 0
    for (let t = s; t < e1; t += .25) { e += drv.energyAt(t); n++ }
    e /= Math.max(1, n)
    return [s, e < .3 ? 'sway' : e < .55 ? 'step' : e < .78 ? 'groove' : 'hands']
  }).filter((m, i, a) => i === 0 || m[1] !== a[i - 1][1])
}

// the recipe's dancer timelines, with defaults filled in from the kit_dancer cues
export function dancerPlan({song, drums, recipe = {}, layout}) {
  const R = {...recipe, ...(recipe.dancers ?? {})}
  const cues = cuesOf(recipe, 'kit_dancer')
  const stages = findStages(layout)
  const plan = {crowd: R.crowd, moves: R.moves, looks: R.looks, freeze: R.freeze ?? [], spill: R.spill}
  if (!plan.crowd) {
    const on = {}                                            // per stage: [from, to, count] of the cues on it
    for (const c of cues) for (const st of stagesOf(stageMask(c.params?.stages))) {
      if (!stages[st]) continue
      const n = Number(c.params?.count) > 0 ? Math.round(c.params.count) : c.params?.count === 'max' ? 'max' : st === 'wall1' ? 3 : st === 'hero' ? 1 : 'max'
      ;(on[st] ??= []).push([c.from ?? 0, c.to ?? 1e9, n])
    }
    plan.crowd = []
    for (const [st, list] of Object.entries(on)) {
      let end = -1
      list.forEach(([a, b, n], i) => {
        plan.crowd.push([a, st, n, Math.min(2, Math.max(.3, (b - a) / 4))])
        end = Math.max(end, b)
        if (!list[i + 1] || list[i + 1][0] > end + 1) plan.crowd.push([end, st, 0, .01])   // they leave once no cue keeps them
      })
    }
    plan.crowd.sort((x, y) => x[0] - y[0])
  }
  if (!plan.moves) {
    const drv = musicDrivers(song, drums)
    plan.moves = cues.flatMap(c => {
      const m = moveName(c.params?.move ?? -1)
      return m === 'auto' ? autoMoves(song, drv, c.from ?? 0, c.to ?? song.duration) : [[c.from ?? 0, m]]
    })
    if (!plan.moves.length) plan.moves = [[0, 'groove']]
  }
  if (!plan.looks) plan.looks = [[0, 0, 1], ...cues.filter(c => typeof c.params?.look === 'number').map(c => [c.from ?? 0, c.params.look, 1])]
  return plan
}

const dancersFor = memo(ctx => makeDancers({song: ctx.song, drums: ctx.drums ?? {}, layout: ctx.layout, recipe: dancerPlan(ctx)}))

export const kit = {
  name: 'dancers',
  about: 'Dancers of light: rotoscoped silhouettes dancing on the beat, alone or as a crowd, on stages across the room.',
  fx: {
    kit_dancer: wrapFx(MAREA.marea_dancer, 'marea_dancer', 'kit_dancer', {
      prefixes: [['md', 'kitMd']], params: {stages: 2, count: 0, move: -1, look: 0},
    }),
  },
  uniforms(ctx) {
    const D = dancersFor(ctx)
    return Object.fromEntries(Object.entries(NAMES).map(([a, b]) => [b, D.uniforms[a]]))
  },
  frame(seconds, u, ctx) { dancersFor(ctx).frame(seconds, alias(u, NAMES)) },
  prepare(cue) {
    if (cue.fx !== 'kit_dancer') return cue
    const p = {...cue.params, stages: stageMask(cue.params?.stages)}
    if (typeof p.move === 'string') p.move = DANCER_MOVES.indexOf(p.move)
    if (typeof p.count === 'string') p.count = 0
    return {...cue, params: p}
  },
}
