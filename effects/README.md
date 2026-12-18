# effects

A library of reusable projection effects, so a new song can become a show in minutes. Every effect
lights surfaces by name from the scan (`bottle`, `curtain`, `sofaseat`...), so it works in any room
and after any rescan, and every effect reacts to the music: energy, bass/mid/treble, the beat, and
kick, snare and hi-hat hits from the song's analysis.

| File | What it is |
|---|---|
| `catalog.js` | The effects. Each is a GLSL function `vec3 fx_<name>(Px p, int k)` plus a description, the surfaces it suits and its parameters. |
| `core.js` | Music drivers from `song.json` / `drums.json`, the room texture, and the GLSL helpers every effect shares. |
| `compose.js` | Turns a recipe into a map-it show module. Only the effects a recipe uses go into its shader. |
| `quick.js` | Writes a whole recipe from a song's analysis (see below). |

## Recipes

A show built from the library is a `recipe.json` in its folder: a list of cues, each one effect on some
surfaces for a stretch of the song.

```json
{"fx": "lasers", "on": ["all"], "from": 60.3, "to": 92.3, "fadeIn": 1.5, "fadeOut": 1.5,
 "src": "bottle", "colors": ["#fb7185", "#fbbf24", "#7c3aed"], "params": {"beams": 6}, "intensity": 0.9}
```

- `on`: surface names or groups (`all`, `walls`, `furniture`, `sofa`, `screens`, `small`). Missing surfaces are skipped.
- `src`: where effects with a source (lasers, heartbeat, shock) come from.
- `solo`: dims every other cue while it plays (the bottle solos).
- `gate`: scales the cue by a music driver (`energy`, `low`, `mid`, `high`, `beat`, `kick`, `snare`, `hat`, `vocal`).

The show's `index.js` is three lines around `compose()`; see any quick show.

## Quick shows

`node tools/quick-show.mjs <videoId>` builds a show for a song the launcher has analysed (songs from
the Claude playlist land in `.run/inbox/`). `quick.js` splits the song into scenes at the analysis'
section boundaries, gives each scene an effect set picked for its energy (calm, flow, peak, rotating
so scenes don't repeat), adds a laser-scan opening, a shockwave on the biggest lift, a 20 s bottle
solo in the calmest stretch mid-song, and keeps the bottle lit as a lamp throughout. The recipe it
writes is plain JSON, so it can be refined by hand afterwards.

## The effects

| Effect | What it does | Suits | Parameters |
|---|---|---|---|
| `glow` | A soft colour wash that breathes with the music. | all | speed, react, spread |
| `relight` | Re-lights the surface with its own real texture, tinted. | all | amount |
| `ink` | Ink blooming in silk: slow domain-warped clouds. | curtain, leftwall, marble | scale, speed |
| `plasma` | Classic flowing plasma across the room. | all | scale, speed |
| `aurora` | Northern lights: ribbons rising up a wall. | curtain, leftwall, pillar | speed |
| `waves` | A sea with a rolling waterline and foam crests. | curtain | scale, speed, level |
| `kaleido` | A turning kaleidoscope. | curtain, tv, marble | mirrors, speed |
| `glass` | Stained glass: lead lines and cells that flash on the snare. | all | cell |
| `jali` | A carved jali lattice whose stars glow in turn. | cabinet, ps, shelf1, shelf2 | cell, speed |
| `veins` | Liquid gold running through the real texture (marble veins). | marble, cabinet | speed, amount |
| `melt` | Heat haze: the room's own image wobbles. | all | amount |
| `outline` | A neon line along every edge, pulsing on the beat. | all | width, kick |
| `chase` | Marquee bulbs chasing around the outlines. | tv, all | bulbs, speed |
| `scan` | A laser line sweeps down and leaves a wireframe of the room (an opening). | all | seconds, grid |
| `pulse` | The surface flashes its colour on each kick (or snare with "onSnare"). | all | amount, onSnare |
| `strobe` | White strobe on snare hits. Use sparingly. | all | amount, tint |
| `ripples` | Rings rippling out from the middle of the surface, kicked by the drum. | sofaseat, marble, curtain | speed, rings |
| `heartbeat` | A heartbeat ring travelling across the room from a source on each kick. | all | speed |
| `eq` | Equaliser bars, one per frequency band. | curtain, tv |  |
| `shock` | One big shockwave ring from a source when the cue starts (for drops). | all | speed |
| `glitch` | Machine-gun glitch: RGB-split slices of the room on the snare. | all | amount |
| `stars` | Twinkling stars, brighter on hi-hats. | curtain, leftwall, all | cell, density |
| `fireflies` | Fireflies drifting across the whole room. | all | count, amount |
| `petals` | Petals tumbling down. | all | speed, density |
| `rain` | Rain streaks falling, thicker on hi-hats. | all | speed, density |
| `fireworks` | Fireworks launched on the big kicks. | all | amount |
| `lasers` | Laser fans sweeping up out of a source object. | all | beams, speed |
| `spotlight` | A spotlight roaming the room. | all | speed, radius |
| `vines` | Vines growing up the surface over the length of the cue. | pillar, leftwall, curtain | seconds |
| `lamp` | The object becomes a lamp: a warm core that flickers and breathes. | bottle, vase | amount |
| `flame` | A flame burning inside the object (a diya in the bottle). | bottle | amount |
| `fill` | The object fills up like a glass, one notch per beat. | bottle, vase | beats |
| `helix` | A spinning double helix inside the object. | bottle, pillar | turns, speed |
The hand-made shows in `shows/` are where many of these came from; new effects get added here as
new shows need them.
