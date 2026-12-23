# effects/looks: the auto-director's looks

A **look** turns a song's analysis into a complete, beat-synced show recipe in well under a second. `tools/direct.mjs`
runs a look and writes a whole show folder; personalising and signature agents then refine it in `parts/`.

```
node tools/direct.mjs <videoId> --id <show-id> --look <look> [--title ...] [--text ...] [--artist ...] [--colors a,b,c]
                      [--kits cat,card,...] [--dir <folder>] [--force]
```
- Reads `.run/inbox/<videoId>/` (song.json, drums.json, info.json or the YouTube title in load.log). Without `--title` the
  YouTube title is cleaned ("(Official Music Video)", "(Lyrics)", "Official Audio", "Full Video Song", hashtags, "|" channel
  noise, "feat." credits; "Artist - Song" splits; a Bollywood "Song - Movie | Actors" keeps the song). Without `--text` the
  sign spells the title without a bracketed subtitle.
- Writes `shows/<id>/` (or `--dir`, e.g. `.run/direct_test/<id>`, which the launcher doesn't list): song.json (beats trimmed where
  the music ends), drums.json, card.json (YouTube url, player "chrome", the next free order), index.js, recipe.base.json, parts/
  (windows.json, s1-3 stubs, sig stubs), merge-parts.mjs, and recipe.json (merged at once, so the show plays immediately).
- An existing show folder is never overwritten without `--force`; existing parts/ files are always kept.
- Takes 0.2-0.4 s. Check it with `SHOW_DIR=<folder> node tools/glsl-check.mjs <seconds>` and `node .run/studio.mjs <folder> ...`.

## The look contract

A look is a file `effects/looks/<look>.mjs` whose **default export** is a function

```js
export default function look(song, drums, opts) -> recipe
// song  = song.json (duration, tempo, beats, sections, rate, energy, flux, bands, vocal)
// drums = drums.json (kicks, snares, hats: [[t, strength], ...])
// opts  = {title, text, artist, colors: ['#a', '#b', '#c'] (optional overrides of the look's 3 main colours),
//          kitFx: [names of the kit effects that exist right now, e.g. 'kit_cat'] (from effects/kit/index.js)}
```

It returns the recipe (recipe.base.json), at least these fields:

| field | what |
|---|---|
| `title`, `text` | the show's title; `text` is what the `sign` effect spells (the look decides the case) |
| `look` | the look's name |
| `duration` | `song.duration` (the video's length) |
| `colors` | the look's 3 main colours (the card and the default cue colours) |
| `kits` | the kit families the cues use (e.g. `['cat', 'strips']`); index.js loads them with `useKits(recipe.kits, ctx)` |
| `cues` | the choreography: compose.js cues `{fx, on, from, to, fadeIn, fadeOut, colors[3], params{}, intensity, src, solo, gate}` |
| `stage` | `{top4: {style, lightAt}, solos: [{at, identify: 0, beats, solos: [object names]}], colors: [3]}` for effects/stage.js |
| `quiet` | `[[from, to], ...]` windows where the top4 go dark (stops, the hero solo, the silent tail) |
| `solo` | `[from, to]` the 20 s hero-only solo |
| `sections` | `[{name, from, to}]` chapter names for the launcher |
| `signatureSlots` | `[[from, to, 'what kind of moment'], ...]`: 2-3 slots in the FIRST HALF where a signature agent puts its new animation |
| `callback` | `[from, to, 'the final peak: a callback of the signature']` |
| `windows` | the parts windows (direct.mjs writes them to parts/windows.json) |
| `structure`, `slots` | for humans: the detected sections, drops and stops; the most cues of each effect playing at once |

**The easy way** (all six looks do this): describe the look as a spec and let `runLook` do the bookkeeping.

```js
import {runLook, ROOM} from './common.mjs'
const SPEC = {name, palette, roles, text, top4, solos, stageColors, hero, heroSolo, scenes, hit, stop, callback, ending, fill, names}
export default (song, drums, opts) => runLook(song, drums, opts, SPEC)
```

### The spec (read `chrome-club.mjs` as the worked example)
- `name`: the look's name. `palette`: `{role: '#hex', ...}`. `roles`: the 3 palette keys `--colors a,b,c` replaces, in order
  (the first is the accent). `text: s => s.toUpperCase()` (the sign's case). `top4`: a stage.js top4 style (glow, diya,
  spark, beacon, lovers, neon, glitter, arcade). `solos`: the object-solo pool, best first (stage.js names: wall1, slab,
  block2, ps, wall5, wall3, wall4, wall2, block3, seats, ledges, top1, top4, glass, top2). `stageColors: P => [3]`.
- `scenes: {intro, verse, build, drop, peak, breakdown, outro}`: each is `(ctx, sec) => void` and adds cues for one section.
  Missing kinds fall back (peak -> drop, outro -> breakdown, build/breakdown/intro -> verse).
  `sec` = `{kind, from, to, len, energy, rel (0..1 within this song), head, tail, kicks, vocal, n (1st, 2nd... of its kind), i,
  ph (8-bar phrases [[from, to], ...]), prev, next, last}`.
- `hit(ctx, t, sec)`: the hit at each drop's first beat. `stop(ctx, from, to)`: the dead air just before a drop (default: a
  hero-only blackout). `hero(ctx, from, to)`: the hero all night (called for each stretch between its solo and the stops, so those may reuse
  the same effect without a second slot).
  `heroSolo(ctx, from, to)`: **the 20 s hero-only solo**: every cue `solo: true`, `on: ['hero']`.
  `callback(ctx, from, to)`: the signature moment again at the final peak. `ending(ctx, from, to)`: after the music ends.
- `fill: P => ({block1: {fx, params, colors, intensity}, block2: {...}})`: the safety net; `finish` fills any gap where the block1
  or the block2 would be dark (outside stops, solos and the silent tail). Cues that start from black or only flash
  (riser, fill, vines, pulse, strobe, shock, heartbeat, fireworks, shatter) don't count as lighting them, so a build that's
  only a riser still gets the fill. Scenes should still light them on purpose.
- `names`: chapter names per kind (e.g. `{drop: 'chorus'}`). `init(ctx)`: set up the look's own state on ctx before the scenes.
  `extra(ctx)`: recipe-level fields a kit reads (e.g. `{tide, vessel}` for the water kit), called last.

### ctx (what scenes get)
- `ctx.cue(fx, on, from, to, extra)` adds a cue (defaults fadeIn/fadeOut .3); `ctx.hit(t, on, fx = 'pulse', extra)` a short flash.
- `ctx.P` the palette (with --colors applied); `ctx.text` the sign's words; `ctx.S` the structure (below); `ctx.seen` counts.
- `ctx.beat(t, n)` the beat n beats after the beat nearest t; `ctx.bar(t, n)` n bars after; `ctx.every(from, to, bars)` the
  start of every `bars`-bar block in a stretch.
- `ctx.clear(a, b, [[from, to]...])` the pieces of [a, b] outside the hero solo (and the given windows).
- `ctx.wants(family, fxName)`: a signature kit (cat, card, dancers, prism, kisses...), true only when asked for with `--kits`.
- `ctx.kit(family, fxName)` is true (and records the family in `kits`) only if that kit effect exists; otherwise play a
  library fallback. Kit names and params are in `effects/kit/README.md`.

### common.mjs (shared helpers; the looks import, nobody else edits)
- `analyse(song, drums)` -> `S`: `D` (video length), `end` (where the music really ends), `period`, `tempo`, `beats`,
  `beat(i)`, `beatIdx(t)`, `snap(t)`, `e(t)` (energy 0..1), `mean(a, b)`, `vocalAt(t)`, `kicks/snares/hats`,
  `sections` (kinds: intro, verse, build, drop, peak, breakdown, outro), `drops`, `firstDrop`, `lastDrop`, `biggest`,
  `stops` (`[[from, to]]` dead air before drops), `solo` (the hero solo: the calmest 20 s that runs into a peak, 25-85 % of the
  song, clear of drops), `soloBeats` (~5 s), `blocks` (2-3 object-solo blocks `{at, n, len}` in calm stretches clear of drops,
  the hero solo, stops and the signature slots; a song that's loud nearly all the way still gets 2, in the middle of its
  loud sections clear of each drop's first 8 bars), `windows`, `signatureSlots`, `callback`.
- `phrases(S, from, to, bars = 8)`, `builder(S)` (cue / hit / finish / slots), `runLook(song, drums, opts, spec)`, `ROOM` (name groups),
  `dim(hex, k)` (a colour toward black, k < 1, or toward white, k > 1).
- Keeping a show compilable (the shader holds 6 uniform vectors per cue and stops compiling at about 140 cues):
  `CAP` (130); `compact(cues, drop = [predicates], {cap, clocked, keep, cuts})` merges back-to-back identical cues of
  clock-free effects, then drops cues matching the predicates (latest first) until under the cap; `clearSolo(cues, solo)` cuts
  the room's cues of the effects the hero solo uses out of its window; `serial(cues, fx, rank)` makes one effect play one cue
  at a time (higher rank keeps its time); `CLOCKED` / `CLOCKED_ALL` (effects whose picture depends on the cue's own clock:
  never merged). `capCues(cues, S)` is runLook's last pass for EVERY look: only when a show is over 130 cues, it merges (never
  across a parts window) and then drops phrase hits, strobes, cues under 1.2 s and wall/wood decoration, never solo cues, the
  block1/block2 safety net, the drop hits or the heroes. The looks stay under 130 on their own (checked on 285 and 305 s
  songs); merge-parts warns when parts push a show over 130.

### fx.js: the looks' own effects (every direct.mjs show loads them)
- **`look_type`**: the show's words as premium type. **Use it instead of the library `sign`** (whose glow saturates into a
  solid pill). params `{width, y, x, mode}` (width = fraction of the surface, y = centre, 0 top). Modes: 0 chrome (a mirror
  gradient in the letters, C1 sky / C2 ground, a gliding glint, a thin C0 rim and glow), 1 neon (white-hot C0 core, C0/C1
  bloom, the odd buzz), 2 punch (neon that kicks bigger and brighter), 3 outline (hollow C0 letters). The letters buzz on
  one by one when the cue starts. On the wall1 keep y <= .6 (the seats back hides its lower right).

## Rules every look keeps (the owner's)
- **The 20 s hero-only solo** (everything else black) and **2-3 blocks of 5 s object solos** (the stage layer): runLook places
  both from the analysis; the look only styles them.
- **The block1 and the block2 are always animated** (except in solos, stops and the silent tail): light them in every scene;
  `fill` is only the safety net.
- **The wall1 and the slab are the heroes**: each scene gives both their own strong effect. The slab is black glossy: use bright,
  saturated, high-contrast light on it.
- Its own words as a `sign`; personal and modern; mostly black space and line light, one accent. Never "dance video" or "baraat"
  lights (no rainbow washes, no everything-flashing). White in a palette blows out big fills.
- Compile budget: about 12-14 distinct effects per look and at most 2 cues of one effect playing at once (`slots`), so a
  show compiles in under 10 s. Use the room's names, never coordinates (shows must survive a rescan).

## The first half is personal, the second half is the look's
The personalising and signature agents work mainly in the FIRST half of the song:
- `parts/windows.json`: **s1** = the opening through the first drop's arrival (its first 8 bars), **s2** = from there to the
  song's midpoint (a section start near the middle), **s3** = the whole second half.
- The look's base carries the second half on its own, varied and beat-synced, with a **callback** of the signature moment at
  the final peak (`recipe.callback`).
- `recipe.signatureSlots` marks 2-3 moments in the first half: the intro reveal, the first drop, and the first breakdown
  after it (or the build into the first drop). A signature agent puts its new animation there (`parts/sig.mjs` may add cues
  anywhere, but the brief says first half), and may reprise it in `recipe.callback`.

## Parts (written by direct.mjs)
- `parts/s1.mjs`, `s2.mjs`, `s3.mjs` (+ `s<k>-fx.js`): the window agents, as in `.run/brief_sections.md`.
- `parts/sig-fx.js` + `parts/sig.mjs`: the song's signature animation. `sig.mjs` exports
  `default function sig(recipe, {song, drums, slots, callback}) -> {cues: [new cues], kits?: [families], edit?: cue => cue | null}`;
  it runs after the windows (its cues may start anywhere), `edit` may change or drop (return null) any existing cue, `kits`
  are added to recipe.kits. Window parts may also return `kits`. Its effects go in sig-fx.js, named `sig_*`.
- Rebuild after editing parts: `node <show folder>/merge-parts.mjs` (recipe.base.json + parts -> recipe.json).
- Under the hero solo nothing else plays: runLook cuts every non-solo cue around it (compose would duck it to black anyway),
  which keeps the effects' slot counts down. Parts that add cues there should make them `solo: true` hero cues.
- `parts/objects.mjs` (optional, last): may extend any cue and returns the full cue list.

## The looks

Every look: `--colors a,b,c` replaces its three `roles` (accent first); the words' case is the look's; `--kits` turns on
the signature kits it has a place for. Measured 2026-12-24 (headless D3D11, cold, while other renders ran): direct.mjs
0.2-0.4 s per show; compile+load chrome-club 7.3 s, water-cinema 7.2 s, stadium-laser 7.4-9.5 s, neon-noir 8.4 s, sunlit
10.5 s, glam-pink 15.1 s (its slab-girl and kisses kits are heavy). A --kits signature kit adds 3-8 s (13-17 s in all). The
launcher's warm-up caches compiled shows, so Play is 1-2 s either way.

| look | for | palette (roles) | kits (language / --kits) | top4 |
|---|---|---|---|---|
| `chrome-club` | club, house, pop-EDM with swagger, rap hooks | lime #c6ff00, chrome #c9d2dc, steel #5b6b7d (+ gun) | strips, chrome-type, chrome-hero / cat, card | spark |
| `water-cinema` | melodic house, emotional EDM, cinematic pop, a voice and a long build | amber #ffa53a, sea #3d8bff, rose #ff6f61 (+ deep, sky, paper, ember, red) | water, film, typed-words / dancers | beacon |
| `stadium-laser` | big-room / progressive house, festival anthems, a huge drop | blue #5cc8ff, ice #eaf6ff, amber #ffb347 (+ deep, wire, tungsten, ember) | blinder, laser-type, prism (the hall) / prism (the prism + burst) | beacon |
| `glam-pink` | glam pop, dance-pop | hot #ff1f8e, rose #ff6fae, blush #ffc2dc (+ berry, plum, gold, gloss) | slab-girl, kisses, lipstick (only for "Pink Lips") | glitter |
| `neon-noir` | moody dark-pop, trap, night drives | red #ff1f3d, cyan #18d8ff, steel #2c4d7c (+ blood, ice, rain) | strips | spark |
| `sunlit` | slow, romantic, acoustic | gold #ffb341, rose #ff8f73, honey #ffd98a (+ amber, ember, cream) | film | glow |

### chrome-club (No Broke Boys' language)
Black space, chrome type, one acid accent.
- **intro**: a laser sweep finds the room and leaves its wireframe; the words surface in sliced chrome; marquee bulbs on the
  slab bezel and the block1; the block2 a level meter. (--kits cat: the cat draws itself on beside the hero.)
- **verse**: the words as a chrome ticker, then sliced on the snare (alternate 8-bar phrases); the slab an LED wall of slow
  dots; marquee round the slab wall and the block1; the wall5 a meter; LED strips scanning the side walls and the block2.
- **build**: light climbs every wall and object; the LED wall runs hot; the words stamp in; a strobe on the last bar.
- **drop**: a lime hit on the architecture and the wall1 breaks like dark glass; LED strips stacking on the kick; the slab
  a lime LED wall of the bands; marquee racing; lime edges on the ledges and block3; every 8 bars the wall1 changes
  (one huge word a beat / an LED wall of dots under a small headline / the words stamped over a snare strobe).
- **breakdown**: a key light circles the room and the wall1's folds catch it like a product shot (--kits card: the black
  card turns slowly instead); slow marquee; the strips scan.
- **hero**: chrome all night; the solo: a laser scans it, then it charges with lime a notch a beat and boils on the kicks.
  Stops: a laser line runs down the hero alone. Callback: the reveal's laser sweep again, at speed.

### water-cinema (Marea's language)
Night water and sodium light, shot like a film. A tide timeline (`recipe.tide`, `recipe.vessel`) rises and falls with the song.
- **intro**: a sodium streetlamp strikes up red and warms to amber over the wall1; a thin line of water on the floor; the slab
  a window onto a calm night sea; the words typed on the voice.
- **verse**: the water creeps up; caustics on the low wood, the block1 and the block2; the words typed again every other
  phrase; dust drifting in the light up the side walls. (--kits dancers: one dancer of light on the wall1.)
- **build**: rain on the window wall and the wall1; the tide rises toward the floor line; the sea gets up; light climbs.
- **drop**: a wave of light rushes out of the hero and a warm leak burns across the room; the water at the floor line (a
  surge every 8 bars); light thrown up every wall; dust; the slab a rough sea; the wall1 alternates the words flashing on
  the vocal chops and a rose aurora. Peaks: the same (--kits dancers: the whole room dances).
- **breakdown** (low tide): the water drains back; rain on the window wall; the streetlamp alone over the words.
- **hero**: lit glass with its own water all night; the solo: the tide in a hero, filling from empty to the brim with
  light shafts and bubbles (--kits dancers: a dancer inside). Stops: only the hero's water glows. Callback: the highest tide.

### stadium-laser (More Than You Know's language)
Ice white and blue, amber only at the peaks.
- **intro**: a laser scans the room and leaves its wireframe; the words are laser-written along the ledge above the slab (sized
  to their length); the slab an LED screen; ice outlines on the block1 and the block2. (--kits prism: the prism appears.)
- **verse**: thin cold outlines on the architecture; the wall1 alternates the hall of arches drifting toward you and a cold
  key light raking its folds; the words on the ledge; the LED screen.
- **build**: light climbs every wall, blue turning amber; moving heads speed up; the words are rewritten; the hall rushes.
  (--kits prism: the hero's laser draws the prism edge by edge.)
- **drop**: a shockwave out of the wall1 and the blinders slam; then every 8 bars a new picture: moving heads over the
  hall / the laser fan out of the hero with the hall flying round the slab too / the warm peak, amber arches and the
  blinders chasing up the towers. (--kits prism: the prism shatters into a laser fan.)
- **breakdown**: the singalong: the words big on the wall1, the blinders glowing warm with the voice, a warm key light.
- **hero**: a thin ice outline all night; the solo: a laser scan, its outline, a spinning ice helix (--kits prism: a tiny
  prism inside it), a cold key light, then it fills cold to amber into the peak. Stops: the hero's outline alone.
  Callback: the laser sweep again, in amber.

### glam-pink, neon-noir, sunlit
Per-section notes are at the top of each file (`glam-pink.mjs`, `neon-noir.mjs`, `sunlit.mjs`), written by their author:
- **glam-pink** (Pink Lips' world): the glam girl on the slab, lipstick kisses stamping and raining over the room, the words in
  pink chrome, holographic gloss on the wood, pink moving heads, gold glitter; the solo is a glossy light hero filling
  with pink light; callback: she blows the kiss again.
- **neon-noir**: a night city through a wet window: rain on the glass, a red neon sign behind it, searchlights in haze, a
  tail-light tunnel on the slab, glitch only as punctuation, lightning on every drop; the solo: rain inside the hero, its red
  neon outline, red light filling it; callback: the sign dies and buzzes back on.
- **sunlit**: one day of sunlight in one song: a band of sun crossing the room, leaf dapples, dust in the beams, the wall1
  backlit, the sea on the slab; dawn, daylight, golden-hour choruses, sunset and dusk breakdowns, moonlight after the music;
  the solo: the last sunbeam caught in the hero; callback: the sun breaks through once more.
