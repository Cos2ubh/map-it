# effects/kit: reusable signature effects for fast show production

Signature effects that were born in one show (the cat, the dancers, the prism, the blinders, the kisses, the girl...) are
wrapped here so ANY show can use them. A show never edits the kit; it lists the kits it uses in `recipe.kits` and plays
their `kit_*` effects in ordinary cues (same cue format as `effects/compose.js`: `fx, on, from, to, fadeIn, fadeOut,
colors, params, src, solo, gate, intensity`).

## Using kits in a show (the whole index.js)
```js
import song from './song.json'
import drums from './drums.json'
import recipe from './recipe.json'
import * as F from './features.js'
import {compose} from '../effects/compose.js'
import {useKits} from '../effects/kit/index.js'
/* global __LAYOUT__ */
const own = {}                                              // the show's own effects, if any
const K = useKits(recipe.kits ?? [], {layout: __LAYOUT__, song, drums, recipe})
const show = compose({recipe: {...recipe, cues: K.prepare(recipe.cues)}, song, drums, features: F, layout: __LAYOUT__, fx: {...K.fx, ...own}})
export const title = recipe.title
export const duration = show.duration, seed = show.seed
export const uniforms = {...show.uniforms, ...K.uniforms}
export function frame(args) { K.frame(args.seconds, args.uniforms); return show.frame(args) }
export const shader = show.shader
```
(With the stage layer: `uniforms = {...STAGE.uniforms, ...show.uniforms, ...K.uniforms}`, call `STAGE.frame` too, and
`shader = STAGE.wrap(show.shader)`, as in any show.) Working example: `.run/kit_test/` (every kit in one show).

- `recipe.kits`: the kit names. A kit whose `kit_*` effect a cue uses is added automatically even if the list forgets it.
- Only the effects the cues use are compiled. Studio compile+load on a fresh cache (2026-12-24, laptop under load):
  the 17 effects of the first 12 kits in one show 13-15.5 s (`.run/kit_test12`), about a hand-made signature show
  (No Broke Boys 13.7, More Than You Know 14.0); the Pink Lips trio alone 8.7 s; ALL 20 effects of all 15 kits in one
  show 42-43 s (`.run/kit_test`). The D3D compile grows faster than the effect count, so budget a show at about
  8-10 kit effects (plus a few library ones), and keep the heavy ones (slab_girl, cat, kiss, prism, dancer, burst) to
  the ones the song needs. The shader cache makes later plays of the same show fast.
- Each effect's own compile cost (`.run/fx_cost.mjs`, one cue, headless D3D11): kit_cat 618 ms, kit_kiss 301,
  kit_prism 272, kit_dancer 226, kit_burst 225, kit_chrome_type 153, kit_card 146, kit_chrome_hero 89,
  kit_laser_type 75, kit_leak 72, kit_tide 64, kit_hall 55, kit_glass 49, kit_blinder 41, kit_strips 37, kit_typed 34,
  kit_surge 29, kit_shimmer 28 ms; kit_slab_girl 744, kit_lipstick 258 ms (a second run: kit_cat 381, kit_kiss 315).
- Cues of one effect share its compiled code; only cues of the same effect overlapping in time add call sites
  (compose.js slots), so prefer back-to-back cues to stacked ones of the same heavy effect (cat, kiss, prism).
- Kit effects never clash with a show's own effects: every GLSL function, uniform and guard is renamed `kit*`/`KIT_*`.
  A show can play `nbb_cat` and `kit_cat` side by side.
- Params can be given by name (`{"move": "drop"}`), surface names where a surface is meant (`"anchor": "wall1"`,
  `"stages": ["wall1", "block3"]`, `"target": "wall1"`); `prepare()` turns them into numbers from the scan.
- Colours are always `[C0, C1, C2]` per cue (see each effect). `gate` (energy, vocal, kick...) works as usual.

## The kits

| kit | effect | what it does | params (default) | where it looks best | recipe-level fields |
|---|---|---|---|---|---|
| `cat` | `kit_cat` | The resident dancer (No Broke Boys): a neon-line cat in chrome shades on the hero's base line, dancing on the beat; bobs on kicks, swishes its tail on hats, snaps on snares; a glossy floor reflection. Colours: line accent, chrome, eyes. | `x, y` feet in projector px, `h` height px: filled from the scan (just left of the hero, 0.68 of its height) unless the cue sets them. `move` 0-9 or a name: `intro` (draws itself on), `groove` (two-step), `drop` (hops, raise the roof, spins every 8 beats), `vogue` (a pose a beat), `present` (presents the hero, freezes), `glide` (slow motion, breakdowns), `card` (flexes a black card; add `hero` to `on`), `shades` (lowers its shades and winks: give it a `solo`), `goodbye` (waves, switches off), `windup` (sinks low before a drop) | `on: ["block3", "top3"]` (default) beside the hero; one cue per section, moves matched to the music | none |
| `strips` | `kit_strips` | Architectural LED strips: thin lines across a dark surface. Colour: C0. | `lines` (16) across the surface, `vertical` 0/1, `mode` 0 kick meter (lines light up from the bottom with the kick) / 1 dashes running along every line, faster on hats / 2 one line scans across per beat, `width` line half-width px (1.6) | wall2, block2 (horizontal, 12-18 lines), wall4 (3 vertical lines), ledges, seats back | none |
| `chrome-type` | `kit_chrome_type` | The show's words as kinetic liquid-chrome type with an acid ghost. Colours: accent, chrome, (unused). | `mode` 0 stamp (word groups 1-3 land on beats 1-3, the whole phrase flashes on 4) / 1 slice (the phrase, glitch-sliced on snares) / 2 ticker (rows scrolling a notch a beat, best with 10+ letters) / 3 one huge word a beat; `y` centre 0..1 down (.5), `size` width share of the surface (.8), `beat` shifts the beat count so word 1 lands on a downbeat | wall1 (the big canvas); `y .1, size .5` = a small headline over another effect | `chromeText` else `text` else `title`; up to 3 word groups (2 words: each, then both; 4+: grouped evenly) |
| `card` | `kit_card` | A black titanium card spinning in 3D: chrome rim, chip, contactless waves, the show's words embossed, a cat-head logo; the back has the stripe and a signature. Colours: accent, chrome. | `size` half width share (.6), `y` centre (.45), `mode` 0 slow spin / 1 flips every bar / 2 flips every beat / 3 hangs face-on swaying, `tilt` tip back and forth (.25) | wall1 | `chromeText` / `text` (embossed) |
| `chrome-hero` | `kit_chrome_hero` | The hero in chrome: a rim on its real outline, a running highlight, a glow on the kick; mode 1 charges it up with the accent colour a notch a beat, then it boils on every kick. Colours: accent, chrome. | `mode` 0 chrome / 1 charge, `seconds` charge time (20) | `on: ["hero"]`; mode 1 as a `solo` hero moment | none |
| `prism` | `kit_prism` | A floating wireframe Λ prism in real perspective: hidden edges dashed, glass faces lit, turning a notch each beat. Colours: laser core, glass + bloom, corner nodes. | `size` share of the anchor's box (.62), `spin` turn speed (.5), `build` > 0: drawn edge by edge by a laser out of the cue's source (default the hero's neck) over that many s; < 0: flies at you over that many s; `anchor` a surface name (its box frames the prism) or -1 = the surface being drawn | `on: "all", anchor: "wall1"` (floats over the wall1, crosses onto neighbours); `on: ["hero"], anchor: -1, size 1.05` = a prism inside the hero (solo) | none |
| | `kit_burst` | The prism shatters: eight glass shards fly apart (some at you) and cool from hot to ice, each trailing a beam; then the beams are a laser fan scissoring on the beat, switching pattern each bar. Colours: core, bloom, hot shards. | `seconds` shard time (2.6), `size`, `spin`, `anchor` (same as the prism it replaces) | `on: "all"` right after a prism cue with the same size/spin/anchor (a drop) | none |
| | `kit_hall` | Anamorphic depth: a hall of Λ arches on a laser-grid floor that you fly through, an arch per beat, a surge on each kick. Colours: core, bloom, warm downbeat arch. | `speed` arches per beat (1), `size` (.7), `warm` 0/1 (the downbeat arch glows C2), `anchor` surface name; `anchor2` + `size2`: a second hall in the same cue (e.g. `"anchor": "wall1", "anchor2": "slab", "size2": 2.6`) | wall1; `on: ["wall3", "wall5"], anchor: "slab", size 2.6` (the hall around the slab) | none |
| `blinder` | `kit_blinder` | Stadium tungsten blinders: a grid of lamp heads (lamps hidden behind objects are skipped). Colours: white-hot, amber, ember. | `cols` (1; 0 = square cells, so one cue fits wall4 and wall), `rows` (6), `size` lamp size (.8), `mode` 0 slam at the cue start and on big kicks / 1 warm singalong glow breathing with the vocal / 2 rows chasing up on the half beat | wall4, wall2, block2, ledges (`cols 0, rows 6`) | none |
| `laser-type` | `kit_laser_type` | Laser-projector type: the words drawn stroke by stroke by a beam head, held, a spark retracing them once a bar. Full A-Z, 0-9, `. , ! ? ' - +`; A is drawn as Λ. Colours: core, bloom, beam head + spark. | `y` centre (.5), `width` share (.8), `lines` 1 or 2 (split at the middle space), `draw` seconds to draw it all (4) | wall3 ledge (`y .148, width .95, lines 1`), wall1 (`y .36, width .8, lines 2`) | `laserText` else `text` else `title` (upper-cased, 24 chars, 64 distinct strokes); `laserPlainA: true` = A with a crossbar |
| `dancers` | `kit_dancer` | Dancers of light (Marea): rotoscoped silhouettes with a backlit rim and film halation, on "stages" found in the scan (a row standing on a floor line); mirrored in the water under the wall1's floor line; the wall1 zooms out as the crowd grows. Six people with their own timing and taste in moves. Colours: body light, second tone, rim/line. | `stages` a name, a list or `"all"`: `hero` (one tiny dancer inside), `wall1`, `wall2`, `wall4`, `block3`, `seats`, `wall5`, `wall3` (or Marea's bit mask); `count` (0 = auto: 3 on the wall1, 1 on the hero, as many as fit elsewhere; or a number, or `"max"`), `move` (`lost, sway, step, groove, hands, reach, open`, or `"auto"`/-1 = picked from the music every 16 beats), `look` 0 silhouette .. 1 line figure | wall1 alone (one, then a crowd), block3/seats rows, hero solo, `"all"` for the whole room dancing at the peak | Marea's choreography, from `recipe.dancers.*` or top level: `crowd [[t, stage, count, s]...]`, `moves [[t, move]...]`, `looks [[t, look, glow]...]`, `freeze [[from, to]...]`, `spill {at, speed}`. Each missing one is built from the cues (see dancers.js). One choreography for all dancers. |
| `water` | `kit_tide` | A tide line across the room (everything under it becomes night water with caustics, a foam crest, ducking with the kick); on the hero (or `depth` -1) the hero's own water with rising bubbles. Colours: deep water, caustics, crest. | `depth` 1 (room) / -1 (the vessel) | `on: "all"` (room tide) for long stretches; `on: ["hero"], depth -1` in a hero solo | `recipe.water.*` or top level: `tide [[t, level, waves]...]` (level = share of the height from the bottom, or `"floor"`, `"floor+.03"`: the wall1's floor line), `vessel [[t, level, waves]...]`. Missing tide: each tide/shimmer cue raises the water to the floor over 4 s and drops it at its end. Missing vessel: half full. |
| | `kit_shimmer` | Light thrown up the walls off the water: wavering bands drifting up from the waterline, fading with height, flashing on vocal chops and kicks. Colours: bands, (unused), hot bands. | `reach` px (170), `speed` (1.2), `amount` (1) | wall1, wall2, wall4, ledges (above the tide) | reads `tide` |
| | `kit_glass` | The hero as lit glass: a cold rim, vertical glints, light shafts falling through its water from a bright meniscus. Colours: rim, shafts, glints. | `amount` (1) | `on: ["hero"]` with a vessel `kit_tide` | reads `vessel` |
| | `kit_surge` | One wave of water light rushing out of the source across the room, refracting the room's texture, leaving a wake. Colours: near, far, ring core. | `speed` px/s (700), `width` (26), `fade` s (2.5) | `on: "all"`, `src` defaults to the hero; 4-5 s cues on big moments | none |
| `typed-words` | `kit_typed` | Lowercase monospace words typed key by key on the voice with a blinking block cursor; washed letters sink and blur like ink in water. Colours: ink, glow, fresh key + cursor. | `width` (.78), `x` (.5), `y` (.17) centre in the surface, `type` seconds to type it (0 = auto) | wall1 top (`y .16`); `gate: "vocal"` makes it flash with vocal chops | `typing.text` else `text` else `title`; `typing {keys, wash, slide, cursor}` (Marea's format). Missing keys: each cue types the text on the voice, cursor through the cue, washes away in its last 1.2 s |
| `film` | `kit_leak` | Film light with grain: a sodium streetlamp striking up red and warming to amber (mode 0), a warm light leak burning across the room (1), dust motes drifting in the light (2). Colours: warm, red/strike, hot core. | `mode`; mode 0: `x, y` lamp position in the surface (0..1), `size` cone spread; mode 1: `x` strength, `size` seconds to cross; mode 2: `x` strength, `size` cell px (~36) | mode 0 on the wall1 over a lone dancer (`y .06`); mode 2 on ledges, wall2, wall4; `gate: "energy"` | none |

(Kisses, the slab girl and the lipstick: see "Pink Lips kits" below.)

## Pink Lips kits

Vendored 2026-12-24 01:00 once all three files had been unchanged for 3 minutes (`node effects/kit/vendor.mjs --check`
says whether Pink Lips has changed them since).

| kit | effect | what it does | params (default) | where it looks best | recipe-level fields |
|---|---|---|---|---|---|
| `kisses` | `kit_kiss` | Glossy lipstick kiss prints (cupid's bow, two lobes, creases, gloss), drawn in projector px so one kiss crosses surfaces. Landings and stamps fall on the beats, flashes scale with the kick, gloss glints on the hats. Colours: lipstick, deep rim, gloss. | `mode` (name or number), then `a, b, c` (0 = that mode's default): **`rain`** (0): kisses fall in 4 depth layers and land on the beats as prints fading over ~8 beats; `a` density (.7), `b` width px (90), `c` fall speed (1). **`stamp`** (1): prints pressed onto scattered spots on the beats (squash, smudge, bloom ring), building up over 16 beats; `a` density (.6), `b` width (100), `c` trigger 0 every beat / 1 beats 2+4 / 2 once a bar. **`flight`** (2): ONE kiss blown from `cue.src` along an arc, a full turn, a glitter trail, landing as a print with a bloom at `from + c`; `a, b` target px (1570, 400) or `"target": "<surface>"` (lands on its middle), `c` flight seconds (1.6). **`burst`** (3): a fan of kisses out of `cue.src` landing as prints that fade over ~10 s; `a` count 1-8 (7), `b` width (100), `c` reach px (420) | rain and burst/flight on `"all"`; stamp on wall1, wall3, wall2, wall4. `src: "slab"` for a flight from the slab (chain it with the girl's kiss: start it at the girl cue's `from + at`), `src: "hero"` for a burst. Overlapping kiss cues each add a compiled slot (~0.3 s): rain + one flight is fine | none (its beat length comes from `song.tempo`) |
| `slab-girl` | `kit_slab_girl` | A glam diva in neon line art, head to knees on the slab: poses on the beat grid, dips on the kick, shoulder pops and flying hair on the snare, sequins on the hats, lip-syncs to the vocal, bigger moves with the energy. Colours: neon lines + lips, fill (dress, hair, halo), highlight. | `mode` `dance` (0) / `kiss` (1, blow a kiss) / `pose` (2, still, under a spotlight) / `silhouette` (3, black cut-out with a hot rim: intros, breaks). `move`: in dance `sultry` (0, 2 beats a step, verses) / `groove` (1) / `diva` (2, hair whips) / `vogue` (3, a snap a beat); in pose/silhouette `hand-on-hip` (0) / `hair` (1) / `sky` (2) / `demure` (3) / `hips` (4); in kiss 0 blows right (toward the wall1), 1 left. `at`: kiss = seconds after the cue start when the kiss leaves her lips (camera pushes in from at-2.2 s, pulls back by at+2.3 s; use at >= 2.3 and a cue >= at + 2.5 s); other modes with screen 2 = when the slab switches off (0 never). `screen`: `black` (0) / `halo` (1, default: backlit halo + ring pulsing on the kick) / `switch-on` (2, the slab switches on like an old set; fadeIn .05) | `on: ["slab"]` only (she fills the box of the surface she's on). To change move, abut cues with .15-.3 s fades, one cue per phrase | none |
| `lipstick` | `kit_lipstick` | Lipstick on a mirror: **always "Pink Lips"** (hand-drawn pen paths, not recipe.text) in a confident script, stroke by stroke, signed with a kiss print, over a faint mirror sheen; held, it pulses on the beat and a gleam runs along it once a bar; a wipe smears it away. Colours: lipstick, glow + gloss, mirror tint (#000000 = no mirror). | `size` width share of the surface box (.6): > 0 two lines ("Pink" over "Lips", height 1.14 x width), < 0 one line (height .38 x width); `x, y` centre in the box (.5, .45); `write` > 0 written over that many seconds then held (7.06), 0 held from the start, < 0 wiped away over that many seconds (chain WRITE -> WIPE with the same size/x/y, the wipe starting .2 s before the other ends, fades .2) | wall1 `size .6, y .45` (keep it above y 670 px); slab `size -.85, y .5`; wall3 strip under the slab `size -.4, y .76` | none |

## How the kit is built
- `src/` holds verbatim copies of the shows' effect files (only import paths patched), made by `node effects/kit/vendor.mjs`.
  The kit can't import from `shows/` directly: the live build (`build.js`) only bundles `engine/`, `show/`, `effects/`
  and three, and a show's own imports (`../effects/core.js`) only resolve once it's copied to `show/`. The copies are a
  frozen snapshot: a show that keeps editing its effects doesn't change the kit. `node effects/kit/vendor.mjs --check`
  lists the copies whose show file changed since; re-vendoring updates the kit (then re-check renders).
- Each kit module (`cat.js`, `prism.js`...) imports its copy and renames the GLSL (`fx_nbb_cat` -> `fx_kit_cat`, helpers
  `nbbSeg` -> `kitNbbSeg`, uniforms `mdJ` -> `kitMdJ`, guards `NBB_LIB` -> `KIT_NBB_LIB`); `util.js` fails loudly if an
  expected piece of the source isn't there. Generalisations over the originals: the chrome text is the kit's own
  texture with measured word positions (No Broke Boys had them hard-coded); the laser font covers the whole alphabet;
  the dancers', water's and typing's timelines get defaults from the cues; the kisses' beat length comes from the song.
- Render match (2026-12-24): each original show re-run with its signature cues swapped to the kit effects
  (`.run/kit_match_nbb`, `kit_match_marea`, `kit_match_mtyk`) is pixel-identical to the original at 6 cues each
  (17 of 18 frames 0 pixels differ; one frame has 1 pixel off by 4 levels); the Pink Lips trio played through the kit
  (`.run/kit_match_pl`) matches the vendored originals (`.run/kit_ref_pl`) at 6 cues, 0 pixels differ.
  `.run/kit_pngdiff.mjs` does the diff.

## A kit module: `effects/kit/<family>.js`
```js
export const kit = {
  name: 'cat',                         // the family name, used in recipe.kits
  about: 'one line for directors',
  fx: {kit_cat: {about, suits, params: {four keys}, glsl}},   // GLSL effects, names start with kit_ (same format as modern.js)
  uniforms(ctx) { return {...} },      // optional: extra uniforms its GLSL needs (declare them in the glsl inside #ifndef guards)
  frame(seconds, uniforms, ctx) {},    // optional: per-frame updates (e.g. dancer poses)
  prepare(cue, ctx) { return cue },    // optional: fill scan-dependent params at bundle time (e.g. the cat beside the hero)
}
// ctx = {layout, song, drums, recipe}
```
The wrapped effect must render exactly like the original. Wrap by importing the show's code (via `src/`), not by
rewriting it. `effects/kit/index.js`: `KITS = {cat, strips, ...}` and
`useKits(names, ctx) -> {fx, prepare(cues), uniforms, frame(seconds, uniforms), kits}`.
