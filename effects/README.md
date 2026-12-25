# effects

A library of reusable projection effects, so a song becomes a show in minutes, and a design language to make each
show personal to its song. Every effect lights surfaces by name from the scan (`hero`, `wall1`, `seat1`...), so it
works in any room and after any rescan, and every effect reacts to the music: energy, bass/mid/treble, the beat, and kick,
snare and hi-hat hits from the song's analysis.

| File | What it is |
|---|---|
| `catalog.js` | The classic effects (36). Each is a GLSL function `vec3 fx_<name>(Px p, int k)` plus a description, the surfaces it suits and its parameters. |
| `modern.js` | The modern effects (13): neon with bloom, a neon `sign` that spells the show's words, holographic chrome, a moving key light, warp tunnel, beams, particle flow, shatter, ribbons, caustics, an LED wall, glitter, and a lips motif. Same contract. |
| `core.js` | Music drivers from `song.json` / `drums.json`, the room texture, surface boxes, and the GLSL every effect shares (`Px`, noise, `pal()`, `F()` for the room's appearance, `realEdge()` so outlines only glow on a surface's true edge, not at scan gaps). |
| `compose.js` | Turns a recipe into a vision.ai show module. Only the effects a recipe uses go into its shader. Draws `recipe.text` into a texture for the `sign` effect and reads the door's `panels` from the layout. |
| `quick.js` | Writes a generic first-draft recipe from a song's analysis. A starting point only. |
| `stage.js` | The shared stage layer every library show wraps around its shader: a laser scan that identifies the objects, 5 s object solos (everything else black), and a door act when there's a door. |

## Recipes

A show built from the library is a `recipe.json` in its folder: a list of cues, each one effect on some surfaces for a
stretch of the song.

```json
{"fx": "lasers", "on": ["all"], "from": 60.3, "to": 92.3, "fadeIn": 1.5, "fadeOut": 1.5,
 "src": "hero", "colors": ["#fb7185", "#fbbf24", "#7c3aed"], "params": {"beams": 6}, "intensity": 0.9}
```

- `on`: surface names or groups (`all`, `walls`, `furniture`, `seats`, `slabs`, `small`). Missing surfaces are skipped; with no
  wall1, `wall1` means the door.
- `src`: where effects with a source (lasers, heartbeat, shock) come from.
- `solo`: dims every other cue while it plays (the hero solos; a solo `lamp` on the hero makes a blackout).
- `gate`: scales the cue by a music driver (`energy`, `low`, `mid`, `high`, `beat`, `kick`, `snare`, `hat`, `vocal`).
- The recipe's `text` is what the `sign` effect spells; `sections` and `solo` give the launcher its chapter names.

## Making a show for a song

1. Analyse it (the launcher does this for playlist songs; see `tools/README.md`) and read its `plot.png`: intro, verses,
   choruses, builds, drops, stops, breakdowns.
2. `node tools/quick-show.mjs <videoId> <id>` creates the folder (index.js, card.json, the analysis).
3. Write `shows/<id>/make-recipe.mjs`: a theme and palette for the song, its own motif and words, cues timed on its real
   structure, blackouts on its stops, a hit on its biggest lift, and the 20 s hero solo. Run it from the repo root.
4. Add the stage layer in `index.js` (see `shows/pink-lips/index.js`), check with `tools/glsl-check.mjs` and look at it with
   `SHOW_DIR=shows/<id> node tools/preview.mjs .run/sheet.png <seconds...>`.

## The effects

### Classic (`catalog.js`)

| Effect | What it does | Suits | Parameters |
|---|---|---|---|
| `glow` | A soft colour wash that breathes with the music. | all | speed, react, spread |
| `relight` | Re-lights the surface with its own real texture, tinted. | all | amount |
| `ink` | Ink blooming in silk: slow domain-warped clouds. | wall1, wall2, wall3 | scale, speed |
| `plasma` | Classic flowing plasma across the room. | all | scale, speed |
| `aurora` | Northern lights: ribbons rising up a wall. | wall1, wall2, wall4 | speed |
| `waves` | A sea with a rolling waterline and foam crests. | wall1 | scale, speed, level |
| `kaleido` | A turning kaleidoscope. | wall1, slab, wall3 | mirrors, speed |
| `glass` | Stained glass: lead lines and cells that flash on the snare. | all | cell |
| `jali` | A carved jali lattice whose stars glow in turn. | block3, block1, ledge1, ledge2 | cell, speed |
| `veins` | Liquid gold running through the real texture (wall3 veins). | wall3, block3 | speed, amount |
| `melt` | Heat haze: the room's own image wobbles. | all | amount |
| `outline` | A neon line along every edge, pulsing on the beat. | all | width, kick |
| `chase` | Marquee bulbs chasing around the outlines. | slab, all | bulbs, speed |
| `scan` | A laser line sweeps down and leaves a wireframe of the room (an opening). | all | seconds, grid |
| `pulse` | The surface flashes its colour on each kick (or snare with "onSnare"). | all | amount, onSnare |
| `strobe` | White strobe on snare hits. Use sparingly. | all | amount, tint |
| `ripples` | Rings rippling out from the middle of the surface, kicked by the drum. | seat1, wall3, wall1 | speed, rings |
| `heartbeat` | A heartbeat ring travelling across the room from a source on each kick. | all | speed |
| `eq` | Equaliser bars, one per frequency band. | wall1, slab |  |
| `shock` | One big shockwave ring from a source when the cue starts (for drops). | all | speed |
| `glitch` | Machine-gun glitch: RGB-split slices of the room on the snare. | all | amount |
| `riser` | An EDM build-up: light climbs every surface from the bottom, faster and faster, stuttering into the drop. | all | seconds |
| `stars` | Twinkling stars, brighter on hi-hats. | wall1, wall2, all | cell, density |
| `fireflies` | Fireflies drifting across the whole room. | all | count, amount |
| `petals` | Petals tumbling down. | all | speed, density |
| `rain` | Rain streaks falling, thicker on hi-hats. | all | speed, density |
| `fireworks` | Fireworks launched on the big kicks. | all | amount |
| `lasers` | Laser fans sweeping up out of a source object. | all | beams, speed |
| `spotlight` | A spotlight roaming the room. | all | speed, radius |
| `vines` | Vines growing up the surface over the length of the cue. | wall4, wall2, wall1 | seconds |
| `lamp` | The object becomes a lamp: a warm core that flickers and breathes. | hero, top2 | amount |
| `flame` | A flame burning inside the object (a diya in the hero). | hero | amount |
| `fill` | The object fills up like a glass, one notch per beat. | hero, top2 | beats |
| `helix` | A spinning double helix inside the object. | hero, wall4 | turns, speed |
| `top4` | The top4 glowing from within, each flame flickering on its own. | top4 | amount, count |
| `panels` | The door panels light up one by one on the beat (or at random), each with a glowing bevel. | door | perBeat, random, bevel |

### Modern (`modern.js`)

| Effect | What it does | Suits | Parameters |
|---|---|---|---|
| `neon` | Neon tubes along every edge: a white-hot core, a saturated bloom, and the odd buzz. | all | radius, buzz, drift |
| `sign` | A neon sign spelling the show's own words (recipe.text) on a surface; the letters buzz on one by one. | wall1, door, wall2 | width, y, x |
| `sheen` | Holographic chrome: oil-slick colours flowing over every surface, a specular band gliding across. | all | scale, tint, speed |
| `keylight` | A virtual key light circling the room: the real folds and textures catch it like sculpture. | all | relief, speed, height |
| `tunnel` | A warp tunnel rushing toward you: rings and ribs flying out of a vanishing point. | wall1, door, slab | speed, sides |
| `beams` | Moving-head beams sweeping down through haze from the top of the room. | all | fixtures, speed |
| `flow` | Streams of light particles riding a swirling flow field across the room. | all | cell, speed |
| `shatter` | The surface breaks into shards that fly apart and fall back (its own image, displaced). | all | seconds, shard |
| `ribbons` | Silk ribbons twisting across the room, catching the light as they turn. | all | speed |
| `caustics` | Water caustics: rippling light as if the room were at the bottom of a pool. | all | scale, speed |
| `led` | An LED wall: the music drawn in glowing dots, band levels rising over a slow plasma. | wall1, wall3, door | cell, plasma |
| `glitter` | Glam glitter: sparkles with four-point flares twinkling over the surfaces, more on the hi-hats. | all | cell, density |
| `lips` | Glossy lips floating over the surfaces, pulsing on the beat (made for "Pink Lips"). | wall1, all | cell, speed |

Many of the classic effects came from the hand-made shows in `shows/`; new effects get added as new shows need them.
