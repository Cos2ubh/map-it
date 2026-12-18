# shows

Each folder is a complete show module for map-it: index.js and score.js, plus the music analysis it
was choreographed to. To make one the active show: `node tools/use-show.mjs <name>`. That copies it
into `show/`, which the bench and `npm run build` use.

Some files stay on the machine that made the show and are git-ignored:
- `track.mp3` is the song itself.
- `<name>.html` is an exported standalone show. It embeds the audio and freezes the scan it was
  built on, so it goes stale after a rescan.

**A show is choreography for named objects, not for one scan.** Surfaces are looked up by name
(`hero`, `slab`, `seat1`...) from `scene/layout.json`, which the bench and build inject at load
time. So after a rescan the same show plays on the new outlines; surfaces a room doesn't have are
simply skipped. The room's appearance texture, `show/features.js`, belongs to the scan too:
regenerate it with `tools/features.py` after each scan. `use-show` keeps it when switching shows.

| Show | Length | Music | What happens |
|---|---|---|---|
| `breakout` | 4:00 | Generated in the show (`music.js`) | The first show: neon outlines, object-specific effects, a brick breakout. |
| `sanson-ki-mala` | 3:08 | Local track | The hero is a diya; a mala of beads counts the beat round every outline; liquid gold veins in the wall3; petals; a jali lattice burst. Has a 20 s diya-only solo. |
| `malang` | 4:47 | Local track | An ocean on the wall1; the hero is a lighthouse. Storm, an underwater bridge, sunrise. Has a 20 s ship-in-a-hero solo. |
| `taar-bijli` | 6:53 | Local track (Gangs of Wasseypur) | Electric and gunfight. A marquee slab frame and neon frames on the beat; gunshots leave bullet holes and shake the room. The hero gets shot and later comes back in a 20 s solo. Also a coal train, a WASSEYPUR sign, coal-brick shatter, spotlight solos and a power cut. v10 adds: real kick/snare/hi-hat sync (`drums.json`), a laser-scan wireframe intro, a bullet-time tracer, TAAR BIJLI title slams, the slab levitating on big kicks, laser fans from the hero and block1, heat-haze melt, a machine-gun RGB glitch, and fireworks over the finale. |
| `deewanapan` | 3:35 | **YouTube** (Susheela Raman), synced with `tools/ytsync.mjs` | Two lovers made of light search the room, circle, hide in the lamp (20 s hero solo), burst out while the room sways, orbit the slab, and merge into the lamp. Also henna drawing itself, a jharokha slab frame, ink-in-silk on the wall1, a heartbeat from the seats, vines, fireflies and stained glass. |

`card.json` in each folder is how the launcher shows it: `order`, a `subtitle` (the Devanagari name),
a `glyph` for the tile, a one-line `tagline`, three `colors`, and `music`: `{"source": "track"}`,
`{"source": "generated"}`, or `{"source": "youtube", "url": ..., "by": ...}`. YouTube songs play in the
launcher page through YouTube's player; add `"player": "chrome"` for a video whose owner blocks
embedding (YouTube error 150), like Deewanapan's. The launcher also falls back to that automatically.

All shows were mapped to the same room. Its surfaces are wall1, wall3, slab, wall5, ledge1,
ledge2, block3, ps, seat1, seat2, seat3, hero, wall2, wall4, block2,
glass, top1, top2, slab2 and block4.
