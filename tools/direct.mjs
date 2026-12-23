// The auto-director: a song's analysis -> a complete, beat-synced show folder in about a second, styled by a look.
//   node tools/direct.mjs <videoId> --id <show-id> --look <look> [--title ...] [--text ...] [--artist ...] [--colors a,b,c]
//                         [--kits cat,card,...] [--dir <folder>] [--force]
// --kits turns on signature kits (characters born in one show: cat, card, dancers, prism, kisses...) where the look has a
// place for them; by default a look uses only its family's language kits, so a new song doesn't clone the old show.
// Reads .run/inbox/<videoId>/ (song.json, drums.json, info.json) and writes shows/<id>/ (or --dir, e.g. .run/direct_test/<id>):
//   song.json, drums.json      the analysis (beats trimmed where the music ends, so nothing keeps time in a silent tail)
//   card.json                  the launcher card: the YouTube url, player "chrome", the next free order number
//   index.js                   compose + the stage layer + the kits (useKits) + the parts' and signature's effects
//   recipe.base.json           the look's choreography (effects/looks/<look>.mjs)
//   parts/                     windows.json (s1 = the opening through the first drop, s2 = to the middle, s3 = the second
//                              half), stub s1-3.mjs + s1-3-fx.js, stub sig.mjs + sig-fx.js (the song's signature animation)
//   merge-parts.mjs            recipe.base.json + parts -> recipe.json (run at the end, so the show plays at once)
// Looks: chrome-club, water-cinema, stadium-laser, glam-pink, neon-noir, sunlit (effects/looks/README.md).
// An existing show folder is never overwritten without --force, and existing parts/ files are always kept.
import {readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import path from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'

const t0 = performance.now()
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const argv = process.argv.slice(2), opt = {}
const videoId = argv[0]?.startsWith('--') ? null : argv.shift()
for (let i = 0; i < argv.length; i++) {
  const a = argv[i]
  if (a === '--force') opt.force = true
  else if (a.startsWith('--')) opt[a.slice(2)] = argv[++i]
}
const looksDir = path.join(root, 'effects', 'looks')
const LOOKS = readdirSync(looksDir).filter(f => f.endsWith('.mjs') && f !== 'common.mjs').map(f => f.slice(0, -4))
if (!videoId || !opt.id || !opt.look) {
  console.log('usage: node tools/direct.mjs <videoId> --id <show-id> --look <look> [--title ...] [--text ...] [--artist ...] [--colors a,b,c] [--kits a,b] [--dir <folder>] [--force]')
  console.log('looks: ' + LOOKS.join(', '))
  process.exit(1)
}
if (!LOOKS.includes(opt.look)) { console.error(`no look "${opt.look}" (have: ${LOOKS.join(', ')})`); process.exit(1) }
if (!/^[a-z0-9][a-z0-9-]*$/.test(opt.id)) { console.error('the show id must be lowercase letters, digits and dashes'); process.exit(1) }

// ---- the analysis ----
const inbox = path.join(root, '.run', 'inbox', videoId)
const readJSON = f => JSON.parse(readFileSync(f, 'utf8'))
for (const f of ['song.json', 'drums.json']) if (!existsSync(path.join(inbox, f))) { console.error('not analysed yet: ' + path.join(inbox, f)); process.exit(1) }
const song = readJSON(path.join(inbox, 'song.json')), drums = readJSON(path.join(inbox, 'drums.json'))
// A YouTube title -> {title, artist}: drops "- YouTube", bracketed noise ("(Official Music Video)", "[Official Audio]",
// "(Lyrics)", "(feat. X)"), the same phrases without brackets ("Official Music Video", "Full Video Song", "with Lyrics"),
// hashtags and "|"-separated channel noise ("#Video | हिरोइन | #Heroine with Lyrics | #Artist New Song" -> "Heroine"), and
// "feat./ft./featuring" credits. "Artist - Song" splits into the two; a Bollywood "Song - Movie | Actors" keeps the song.
// Words that can be real titles ("Clean", "Song 2", "Live") are only dropped inside brackets.
const BRACKET_NOISE = /official|video|audio|lyric|visuali[sz]er|full\s+song|\bhd\b|\b4k\b|\bhq\b|remaster|explicit|clean|\blive\b|\bmv\b|^\s*(feat|ft|featuring)\b/i
const INLINE_NOISE = String.raw`official(?:\s+(?:music|lyrics?|lyrical|hd|4k))?\s+(?:video|audio|visuali[sz]er)|(?:full\s+)?(?:video|audio|lyrical)\s+song|full\s+(?:video|song|audio)|(?:lyric(?:al)?|music)\s+video|with\s+lyrics?|(?:new|latest)\s+(?:\w+\s+)?songs?|visuali[sz]er|gaana`
const NOISE_WORDS = new Set(['video', 'audio', 'lyrics', 'lyric', 'lyrical', 'official', 'song', 'songs', 'full', 'new', 'latest', 'hd', '4k', 'hq', 'music', 'gaana', 'visualizer', 'visualiser', 'mv'])
function cleanTitle(raw = '') {
  let s = String(raw).replace(/\s*[-|]\s*YouTube(\s+Music)?\s*$/i, '').replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
  s = s.replace(/\s*[([{]([^)\]}]*)[)\]}]/g, (m, inner) => BRACKET_NOISE.test(inner) ? ' ' : m)
  const inline = new RegExp(String.raw`\b(?:${INLINE_NOISE})\b`, 'i')
  // noise in the middle of a phrase ends the title there ("Badtameez Dil Full Video Song Yeh Jawaani..."); at the start it's cut
  const trim = p => {
    p = p.replace(/#([^\s#]+)/g, (m, w) => NOISE_WORDS.has(w.toLowerCase()) ? ' ' : w).replace(/\s+/g, ' ').trim()
    for (let m; (m = p.match(inline));) p = m.index > 0 ? p.slice(0, m.index) : p.slice(m[0].length)
    p = p.replace(/\s+(?:lyrics?|hd|4k|hq)\s*$/i, '')
    return p.replace(/^[\s\-:,.|]+|[\s\-:,.|]+$/g, '').trim()
  }
  const segs = s.split(/\s+[|｜•]\s+|\s*｜\s*/), piped = segs.length > 1
  let parts = segs.map(trim).filter(p => p && !p.toLowerCase().split(/\s+/).every(w => NOISE_WORDS.has(w)))
  if (!parts.length) parts = [s.trim()]
  s = parts.find(p => /[a-z]/i.test(p)) ?? parts[0]               // the first with Latin letters (the laser font is A-Z)
  let artist = ''
  const dash = s.split(/\s+[-–—]\s+/)
  if (dash.length > 1) {
    if (piped) s = dash[0]                                        // "Song - Movie | Actor | Actor"
    else { artist = dash[0].trim(); s = dash.slice(1).join(' - ') }
  }
  return {title: trim(s).replace(/\s+(?:feat|ft|featuring)\b\.?\s.*$/i, '').trim() || String(raw).trim(), artist}
}
let info = existsSync(path.join(inbox, 'info.json')) ? readJSON(path.join(inbox, 'info.json')) : {}
if (!info.title && existsSync(path.join(inbox, 'load.log'))) {                 // the YouTube page title from the load log
  try { info = {...cleanTitle(readFileSync(path.join(inbox, 'load.log'), 'utf8').split('\n').map(l => { try { return JSON.parse(l) } catch { return null } }).find(x => x?.title)?.title ?? '')} } catch {}
}
const title = opt.title ?? (info.title ? cleanTitle(info.title).title : opt.id)
const artist = opt.artist ?? info.artist ?? ''
const url = info.url ?? 'https://www.youtube.com/watch?v=' + videoId
// the sign's words: --text, else the title without a bracketed subtitle ("Marea (We've Lost Dancing)" -> "Marea")
const text = opt.text ?? (title.replace(/\s*[([].*?[)\]]\s*/g, ' ').replace(/\s+/g, ' ').trim() || title)

// ---- the kits that exist right now (effects/kit): a look uses them where it can, library effects otherwise ----
let kitFx = []
try {
  const {KITS} = await import(pathToFileURL(path.join(root, 'effects', 'kit', 'index.js')).href)
  kitFx = Object.values(KITS ?? {}).flatMap(k => Object.keys(k?.fx ?? {}))
} catch (error) { console.log('(kits not loadable in node, using library effects only: ' + error.message.split('\n')[0] + ')') }

// ---- the look ----
const look = (await import(pathToFileURL(path.join(looksDir, opt.look + '.mjs')).href)).default
const colors = opt.colors ? opt.colors.split(',').map(c => c.trim()).filter(Boolean).map(c => c.startsWith('#') ? c : '#' + c) : undefined
const tl = performance.now()
const kits = opt.kits ? opt.kits.split(',').map(k => k.trim()).filter(Boolean) : []
const recipe = look(song, drums, {title, text, artist, colors, kitFx, kits})
const lookMs = performance.now() - tl

// ---- the folder ----
const dir = path.resolve(root, opt.dir ?? path.join('shows', opt.id))
if (existsSync(path.join(dir, 'index.js')) && !opt.force) { console.error(`${path.relative(root, dir)} already has a show (use --force to rebuild its base; parts/ is kept)`); process.exit(1) }
mkdirSync(path.join(dir, 'parts'), {recursive: true})
const write = (f, s) => writeFileSync(path.join(dir, f), s)
const writeNew = (f, s) => { if (!existsSync(path.join(dir, f))) write(f, s) }
const q = JSON.stringify

// the analysis, its beat grid trimmed where the music ends (a silent tail must not keep time)
const end = recipe.structure?.end ?? song.duration
const trimmed = end < song.duration - 2 ? {...song, beats: song.beats.filter(b => b <= end + .5), accents: (song.accents ?? []).filter(a => a[0] <= end + .5)} : song
write('song.json', JSON.stringify(trimmed))
write('drums.json', JSON.stringify(drums))

// the card: the next free order number among the library's shows
let order = 1
for (const s of readdirSync(path.join(root, 'shows'))) {
  try { order = Math.max(order, (readJSON(path.join(root, 'shows', s, 'card.json')).order ?? 0) + 1) } catch {}
}
const prevCard = existsSync(path.join(dir, 'card.json')) ? readJSON(path.join(dir, 'card.json')) : null
write('card.json', JSON.stringify({
  order: prevCard?.order ?? order, subtitle: artist, glyph: [...title.trim()][0]?.toUpperCase() ?? '?',
  tagline: recipe.about ?? `${opt.look} look`, colors: recipe.colors, look: opt.look,
  music: {source: 'youtube', by: artist, url, player: 'chrome'},
}, null, 2) + '\n')

write('recipe.base.json', JSON.stringify(recipe, null, 1))

write('index.js', `// ${q(title)}${artist ? ' (' + artist + ')' : ''}: made by the auto-director (tools/direct.mjs) with the ${q(opt.look)} look
// (effects/looks/${opt.look}.mjs), then personalised in parts/.
// recipe.base.json is the look's choreography; parts/s1-3.mjs rework its three windows (s1 = the opening through the first
// drop, s2 = to the middle, s3 = the second half), parts/sig.mjs adds the song's signature animation (its effects in
// parts/sig-fx.js), and merge-parts.mjs merges them into recipe.json, which this file plays. Rebuild from the repo root:
//   node ${path.relative(root, dir).split(path.sep).join('/')}/merge-parts.mjs
// The kits it uses (recipe.kits) come from effects/kit; the looks' own effects from effects/looks/fx.js. The music plays from YouTube (card.json), so the show is silent.
import song from './song.json'
import drums from './drums.json'
import recipe from './recipe.json'
import * as F from './features.js'
import {compose} from '../effects/compose.js'
import {makeStage} from '../effects/stage.js'
import {useKits} from '../effects/kit/index.js'
import {fx as LOOK} from '../effects/looks/fx.js'
import * as P1 from './parts/s1-fx.js'
import * as P2 from './parts/s2-fx.js'
import * as P3 from './parts/s3-fx.js'
import * as SIG from './parts/sig-fx.js'
/* global __LAYOUT__ */
export const DURATION = ${Math.round(song.duration * 100) / 100}
export const title = ${q(title)}

const K = useKits(recipe.kits ?? [], {layout: __LAYOUT__, song, drums, recipe})
const show = compose({recipe: {...recipe, cues: K.prepare(recipe.cues)}, song, drums, features: F, layout: __LAYOUT__,
  fx: {...LOOK, ...K.fx, ...P1.fx, ...P2.fx, ...P3.fx, ...SIG.fx}})
// the shared stage layer (effects/stage.js): the object solos and the top4, from recipe.stage
const ST = recipe.stage ?? {}
const STAGE = makeStage({song, drums, F, plan: {
  top4: ST.top4,
  quiet: [recipe.solo, ...(recipe.quiet ?? []), ...recipe.cues.filter(c => c.solo).map(c => [c.from, c.to])].filter(q => Array.isArray(q) && q.length === 2),
  colors: ST.colors ?? recipe.colors,
  blocks: ST.solos ?? []}})
export const duration = show.duration, seed = show.seed
// look_type (effects/looks/fx.js) reads the words through its own names, so it can share a show with the sign
export const uniforms = {...STAGE.uniforms, ...show.uniforms, ...K.uniforms, lkTex: show.uniforms.textTex, lkInfo: show.uniforms.textInfo}
export function frame(args) {
  STAGE.frame(args.seconds, args.uniforms)
  K.frame(args.seconds, args.uniforms)
  return show.frame(args)
}
export const shader = STAGE.wrap(show.shader)
`)

// the parts scaffolding (existing parts are kept)
write('parts/windows.json', JSON.stringify(recipe.windows, null, 1))
for (const w of recipe.windows) {
  writeNew(`parts/${w.part}.mjs`, `// Section ${w.part} of ${opt.id}: ${w.from}-${w.to} s. See .run/brief_sections.md and merge-parts.mjs.\n` +
    `export default function part(base, {from, to, song, drums, owned}) {\n  return {cues: owned}\n}\n`)
  writeNew(`parts/${w.part}-fx.js`, `// Effects of section ${w.part} (names: <prefix>_${w.part}_*). Same format as effects/modern.js.\nexport const fx = {}\n`)
}
writeNew('parts/sig.mjs', `// The song's signature animation (effects/looks/README.md). It runs after the window parts: return new cues (they may
// start anywhere; put the signature in recipe.signatureSlots, the first half, and reprise it in recipe.callback), the kit
// families they use, and optionally edit(cue) -> cue | null to change or drop the base's cues. Effects: sig-fx.js (sig_*).
export default function sig(recipe, {song, drums, slots, callback}) {
  return {cues: [], kits: []}
}
`)
writeNew('parts/sig-fx.js', `// The signature animation's own effects (names: sig_*). Same format as effects/modern.js.\nexport const fx = {}\n`)

// merge-parts.mjs: the shared one (.run/merge-parts.mjs) plus the signature part and kit lists
let merge = readFileSync(path.join(root, '.run', 'merge-parts.mjs'), 'utf8')
const SIG = `// the song's signature (parts/sig.mjs, effects in parts/sig-fx.js): runs after the windows; returns {cues: [new cues,
// anywhere], kits?: [kit families], edit?: cue => cue | null} (added by tools/direct.mjs)
const sigFile = path.join(dir, 'parts', 'sig.mjs')
if (existsSync(sigFile)) {
  try {
    const mod = await import(pathToFileURL(sigFile).href + '?t=' + Date.now())
    const out = mod.default(structuredClone({...recipe, cues}), {song, drums, slots: recipe.signatureSlots ?? [], callback: recipe.callback ?? null})
    const n = cues.length
    if (typeof out?.edit === 'function') cues = cues.map(c => out.edit({...c})).filter(Boolean)
    const add = Array.isArray(out?.cues) ? out.cues.filter(c => c && c.fx) : []
    cues = cues.concat(add)
    if (Array.isArray(out?.kits)) recipe.kits = [...new Set([...(recipe.kits ?? []), ...out.kits])]
    log.push(\`sig: \${n} -> \${cues.length} cues (+\${add.length} new)\`)
  } catch (error) { log.push(\`sig: SKIPPED (\${error.message})\`) }
}
`
const marker = merge.indexOf('// last: parts/objects.mjs')
if (marker < 0) { console.error('.run/merge-parts.mjs changed shape (no "// last: parts/objects.mjs"); not adding the signature part'); process.exit(1) }
merge = merge.slice(0, marker) + SIG + merge.slice(marker)
// window parts may also name the kits they use
merge = merge.replace("  log.push(`s${k + 1}: ${owned.length} owned -> ${ok.length} cues`)",
  "  if (Array.isArray(out.kits)) recipe.kits = [...new Set([...(recipe.kits ?? []), ...out.kits])]\n  log.push(`s${k + 1}: ${owned.length} owned -> ${ok.length} cues`)")
// the shader holds 6 uniform vectors per cue and stops compiling past about 140 cues: say so loudly
merge = merge.replace("console.log(path.basename(dir) + ': ' + recipe.cues.length + ' cues | ' + log.join(' | '))",
  "console.log(path.basename(dir) + ': ' + recipe.cues.length + ' cues | ' + log.join(' | ') + (recipe.cues.length > 130 ? ` | WARNING: ${recipe.cues.length} cues, over 130 (a show stops compiling at about 140: merge back-to-back cues or drop some)` : ''))")
merge = merge.replace('// usage (repo root): node shows/<id>/merge-parts.mjs',
  '// Then parts/sig.mjs (the signature animation, cues anywhere) and parts/objects.mjs (optional, last).\n// usage (repo root): node shows/<id>/merge-parts.mjs')
write('merge-parts.mjs', merge)
const merged = execFileSync(process.execPath, [path.join(dir, 'merge-parts.mjs')], {encoding: 'utf8'}).trim()

// ---- report ----
const fxs = Object.keys(recipe.slots ?? {}), busy = Object.entries(recipe.slots ?? {}).filter(([, n]) => n > 2)
const fmt = x => x.toFixed(1)
console.log(`${path.relative(root, dir).split(path.sep).join('/')}: "${title}" (${artist || 'unknown artist'}) | look ${opt.look} | ${recipe.cues.length} cues, ${fxs.length} effects` +
  (recipe.kits?.length ? ` | kits ${recipe.kits.join(' ')}` : '') + (busy.length ? ` | WARNING slots>2: ${busy.map(([n, k]) => n + ':' + k).join(' ')}` : ''))
console.log(`  music ${fmt(recipe.structure.end)} of ${fmt(song.duration)} s at ${recipe.structure.tempo} BPM | drops ${recipe.structure.drops.map(fmt).join(' ')} | stops ${recipe.structure.stops.map(s => fmt(s[0])).join(' ') || '-'}`)
console.log(`  hero solo ${recipe.solo ? recipe.solo.map(fmt).join('-') : 'NONE'} | object solos ${recipe.stage.solos.map(b => fmt(b.at) + ' ' + b.solos.join('+')).join(', ')}`)
console.log(`  windows ${recipe.windows.map(w => w.part + ' ' + fmt(w.from) + '-' + fmt(Math.min(w.to, song.duration))).join(', ')} | signature slots ${recipe.signatureSlots.map(s => fmt(s[0]) + '-' + fmt(s[1])).join(', ')} | callback ${recipe.callback ? fmt(recipe.callback[0]) : '-'}`)
console.log(`  chapters: ${recipe.sections.map(s => s.name).join(', ')}`)
console.log(`  ${merged}`)
console.log(`  done in ${Math.round(performance.now() - t0)} ms (look ${Math.round(lookMs)} ms)`)
