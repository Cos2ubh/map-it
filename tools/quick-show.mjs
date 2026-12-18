// Build a quick show for a song out of the effects library (effects/), ready to play in the launcher.
//   node tools/quick-show.mjs <videoId> [show-id] [palette]
// Reads the launcher's silent analysis in .run/inbox/<videoId>/ (info.json, song.json, drums.json) and
// writes shows/<show-id>/: index.js, recipe.json (the choreography, editable), song.json, drums.json
// and card.json. Palettes: rose, ember, ocean, jewel, saffron, neon, aurora, dusk (default: by song).
import {readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {quickRecipe, PALETTES} from '../effects/quick.js'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const [videoId, wantId, palette] = process.argv.slice(2)
if (!videoId) { console.log('usage: node tools/quick-show.mjs <videoId> [show-id] [palette]'); process.exit(1) }
const inbox = path.join(root, '.run', 'inbox', videoId)
for (const f of ['info.json', 'song.json', 'drums.json'])
  if (!existsSync(path.join(inbox, f))) { console.error('not analysed yet: ' + path.join(inbox, f)); process.exit(1) }
const info = JSON.parse(readFileSync(path.join(inbox, 'info.json'), 'utf8'))
const song = JSON.parse(readFileSync(path.join(inbox, 'song.json'), 'utf8'))
const drums = JSON.parse(readFileSync(path.join(inbox, 'drums.json'), 'utf8'))

const title = info.title.replace(/\s*[([].*?(official|video|lyric|audio|full song).*?[)\]]/ig, '').replace(/\s+/g, ' ').trim() || info.title
const slug = s => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'song'
let id = wantId ?? slug(title)
if (!wantId) for (let n = 2; existsSync(path.join(root, 'shows', id)); n++) id = slug(title) + '-' + n
const dir = path.join(root, 'shows', id)
mkdirSync(dir, {recursive: true})

const seed = [...videoId].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
const recipe = quickRecipe({song, drums, title, seed, palette: palette in PALETTES ? palette : undefined})
writeFileSync(path.join(dir, 'recipe.json'), JSON.stringify(recipe, null, 1))
copyFileSync(path.join(inbox, 'song.json'), path.join(dir, 'song.json'))
copyFileSync(path.join(inbox, 'drums.json'), path.join(dir, 'drums.json'))
const q = JSON.stringify
writeFileSync(path.join(dir, 'index.js'), `// ${q(title)}: a quick show composed from the effects library (effects/). The choreography is
// recipe.json (which effect plays on which surfaces, and when); edit it, or ask Claude to refine it.
// The music plays from YouTube (card.json), so the show itself is silent.
import song from './song.json'
import drums from './drums.json'
import recipe from './recipe.json'
import * as F from './features.js'
import {compose} from '../effects/compose.js'
/* global __LAYOUT__ */
export const DURATION = ${Math.round(song.duration * 100) / 100}
export const title = ${q(title)}
const show = compose({recipe, song, drums, features: F, layout: __LAYOUT__})
export const duration = show.duration, seed = show.seed, uniforms = show.uniforms, frame = show.frame, shader = show.shader
`)
const used = [...new Set(recipe.cues.map(c => c.fx))]
writeFileSync(path.join(dir, 'card.json'), JSON.stringify({
  order: 50, subtitle: info.artist ?? '', glyph: title.trim()[0]?.toUpperCase() ?? '?',
  tagline: 'Quick show from your Claude playlist: ' + used.slice(0, 5).join(', ') + (used.length > 5 ? ' and more.' : '.'),
  colors: recipe.colors, quick: true,
  music: {source: 'youtube', by: info.artist ?? '', url: 'https://www.youtube.com/watch?v=' + videoId},
}, null, 2) + '\n')
console.log(`quick show "${title}" -> shows/${id}/ (${recipe.cues.length} cues, ${used.length} effects, ${recipe.sections.length} scenes` +
  (recipe.solo ? `, bottle solo ${recipe.solo[0]}-${recipe.solo[1]} s` : '') + ')')
