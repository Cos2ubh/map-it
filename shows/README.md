# shows

Each folder is a complete show module for map-it: index.js and score.js, plus the music analysis it
was choreographed to. To make one the active show: `node tools/use-show.mjs <name>`. That copies it
into `show/`, which the bench and `npm run build` use.

Some files stay on the machine that made the show and are git-ignored:
- `track.mp3` is the song itself.
- `<name>.html` is an exported standalone show. It embeds the audio and freezes the scan it was
  built on, so it goes stale after a rescan.

**A show is choreography for named objects, not for one scan.** Surfaces are looked up by name
(`bottle`, `tv`, `sofaseat`...) from `scene/layout.json`, which the bench and build inject at load
time. So after a rescan the same show plays on the new outlines; surfaces a room doesn't have are
simply skipped. The room's appearance texture, `show/features.js`, belongs to the scan too:
regenerate it with `tools/features.py` after each scan. `use-show` keeps it when switching shows.

| Show | Length | Music | What happens |
|---|---|---|---|
| `breakout` | 4:00 | Generated in the show (`music.js`) | The first show: neon outlines, object-specific effects, a brick breakout. |
| `sanson-ki-mala` | 3:08 | Local track | The bottle is a diya; a mala of beads counts the beat round every outline; liquid gold veins in the marble; petals; a jali lattice burst. Has a 20 s diya-only solo. |
| `malang` | 4:47 | Local track | An ocean on the curtain; the bottle is a lighthouse. Storm, an underwater bridge, sunrise. Has a 20 s ship-in-a-bottle solo. |
| `taar-bijli` | 6:53 | Local track (Gangs of Wasseypur) | Electric and gunfight. A marquee TV frame and neon frames on the beat; gunshots leave bullet holes and shake the room. The bottle gets shot and later comes back in a 20 s solo. Also a coal train, a WASSEYPUR sign, coal-brick shatter, spotlight solos and a power cut. v10 adds: real kick/snare/hi-hat sync (`drums.json`), a laser-scan wireframe intro, a bullet-time tracer, TAAR BIJLI title slams, the TV levitating on big kicks, laser fans from the bottle and PS5, heat-haze melt, a machine-gun RGB glitch, and fireworks over the finale. |
| `deewanapan` | 3:35 | **YouTube** (Susheela Raman), synced with `tools/ytsync.mjs` | Two lovers made of light search the room, circle, hide in the lamp (20 s bottle solo), burst out while the room sways, orbit the TV, and merge into the lamp. Also henna drawing itself, a jharokha TV frame, ink-in-silk on the curtain, a heartbeat from the sofa, vines, fireflies and stained glass. |

`card.json` in each folder is how the launcher shows it: `order`, a `subtitle` (the Devanagari name),
a `glyph` for the tile, a one-line `tagline`, three `colors`, and `music`: `{"source": "track"}`,
`{"source": "generated"}`, or `{"source": "youtube", "url": ..., "by": ...}`. YouTube songs play in the
launcher page through YouTube's player; add `"player": "chrome"` for a video whose owner blocks
embedding (YouTube error 150), like Deewanapan's. The launcher also falls back to that automatically.

All shows were mapped to the same room. Its surfaces are curtain, marble, tv, slats, shelf1,
shelf2, cabinet, ps, sofaseat, sofaback1, sofaback2, bottle, leftwall, pillar, subwoofer,
glass, flowers, vase, mac and controller.
