# shows

Each folder is a complete show module for vision.ai, plus the music analysis it was choreographed to. To make one the
active show: `node tools/use-show.mjs <name>` (the launcher does this when you press Play). That copies it into
`show/`, which the bench and `npm run build` use.

Two kinds of show:
- **Hand-made:** `index.js` + `score.js` with their own shader (breakout, sanson-ki-mala, malang, taar-bijli, deewanapan).
- **Built from the effects library** (`../effects/`): `index.js` is a thin wrapper around `compose()` and the choreography is
  `recipe.json`, timed cues of library effects on named surfaces. Each song gets its own design: its `make-recipe.mjs`
  (run from the repo root) writes the recipe from the song's sections, stops and drops (animals, pink-lips).
  `tools/quick-show.mjs` can write a generic first draft (heroine), but songs should get their own design.

Every show has a **20 s hero-only solo** (everything else black) and wraps the shared **stage layer**
(`../effects/stage.js`): a laser scan that identifies the room's objects and **5 s object solos**. The door act plays
when the room has a door.

Some files stay on the machine that made the show and are git-ignored:
- `track.mp3` is the song itself (YouTube shows have none: the launcher plays the video in a signed-in Chrome and syncs the show to it).
- `<name>.html` is an exported standalone show. It embeds the audio and freezes the scan it was built on, so it goes stale after a rescan.

**A show is choreography for named objects, not for one scan.** Surfaces are looked up by name (`hero`, `slab`,
`seat1`...) from `scene/layout.json`, which the bench and build inject at load time. After a rescan the same show plays
on the new outlines; surfaces a room doesn't have are skipped, and some stand in for others (`wall1` → `door`,
`seat2/2` → `seat1`). The room's appearance texture, `show/features.js`, belongs to the scan too: regenerate it with
`tools/features.py` after each scan. `use-show` keeps it when switching shows.

| Show | Length | Music | What happens |
|---|---|---|---|
| `breakout` | 4:00 | Generated in the show (`music.js`) | The first show: neon outlines, object-specific effects, a brick breakout. |
| `sanson-ki-mala` | 3:08 | Local track | The hero is a diya; a mala of beads counts the beat round every outline; liquid gold veins in the wall3; petals and, in the breakdown, fire on the big canvas (the wall1, or the door). 20 s diya-only solo. |
| `malang` | 4:47 | Local track | An ocean on the wall1; the hero is a lighthouse. Storm, an underwater bridge, sunrise. 20 s ship-in-a-hero solo. |
| `taar-bijli` | 6:53 | Local track (Gangs of Wasseypur) | Electric and gunfight: marquee slab frame, gunshots leave bullet holes, the hero gets shot and comes back in a 20 s solo, coal train, laser fans, the slab levitating on big kicks, a machine-gun glitch, fireworks, a power cut. Kick/snare/hi-hat sync (`drums.json`). |
| `deewanapan` | 3:35 | **YouTube** (Susheela Raman) | Two lovers made of light search the room, circle, hide in the lamp (20 s hero solo), burst out while the room sways, orbit the slab and merge into the lamp. Henna, a jharokha slab frame, ink-in-silk, a Devanagari title. |
| `animals` | 5:05 | **YouTube** (Martin Garrix) | EDM, hand-timed recipe: a laser-scan intro, risers climbing every object on both builds, blackouts with only the hero lit before each drop, shockwave and strobe drops with laser fans and an EQ on the wall1, the hero carrying every stop, a 20 s hero fill solo, a fireworks finale. |
| `heroine` | 3:38 | **YouTube** (Neelkamal Singh) | A generated first draft from the library (rose palette) with object solos and a 20 s hero solo. |
| `pink-lips` | 4:30 | **YouTube** (Meet Bros Anjjan ft. Khushboo Grewal) | A glam neon club, all modern effects: a PINK LIPS neon sign that buzzes on and relights every chorus, glossy lips floating on the walls, holographic pink chrome, concert beams, a warp tunnel, the room shattering into chorus 2, caustics and a sculpting key light in the break, and a light-hero solo that fills with glittering pink before the last chorus bursts out of it. |

`card.json` in each folder is how the launcher shows it: `order`, a `subtitle` (the Devanagari name or the artist), a
`glyph` for the tile, a one-line `tagline`, three `colors`, and `music`: `{"source": "track"}`, `{"source": "generated"}`, or
`{"source": "youtube", "url": ..., "by": ..., "player": "chrome"}`. Without `"player": "chrome"` a YouTube song plays inside
the launcher page through YouTube's IFrame player; most label uploads block that (YouTube error 150), so all of these use
the separate signed-in Chrome profile, and the launcher falls back to it automatically anyway.

All shows were mapped to the same room (scan s08): wall1, wall3, slab, wall5, ledge1, ledge2, block3, ps, seat1,
seat2, seat3, hero, wall2, wall4, block2, glass, top1, top2, slab2 and block4.
