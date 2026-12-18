# shows

Each folder is a complete show module for map-it: index.js and score.js, plus the music analysis it
was choreographed to. To make one the active show: `node tools/use-show.mjs <name>`. That copies it
into `show/`, which the bench and `npm run build` use.

Some files stay on the machine that made the show and are git-ignored:
- `track.mp3` is the song itself.
- `features.js` is a per-pixel texture of the room, generated from that room's scan.
- `<name>.html` is the exported standalone show, which embeds the audio.

Surfaces are looked up by name from the scanned layout. So a show runs in any room that has
surfaces with the same names; surfaces a room doesn't have are simply skipped.

| Show | Length | Music | What happens |
|---|---|---|---|
| `breakout` | 4:00 | Generated in the show (`music.js`) | The first show: neon outlines, object-specific effects, a brick breakout. |
| `sanson-ki-mala` | 3:08 | Local track | The hero is a diya; a mala of beads counts the beat round every outline; liquid gold veins in the wall3; petals; a jali lattice burst. Has a 20 s diya-only solo. |
| `malang` | 4:47 | Local track | An ocean on the wall1; the hero is a lighthouse. Storm, an underwater bridge, sunrise. Has a 20 s ship-in-a-hero solo. |
| `taar-bijli` | 6:53 | Local track (Gangs of Wasseypur) | Electric and gunfight. A marquee slab frame and neon frames on the beat; gunshots leave bullet holes and shake the room. The hero gets shot and later comes back in a 20 s solo. Also a coal train, a WASSEYPUR sign, coal-brick shatter, spotlight solos and a power cut. v10 adds: real kick/snare/hi-hat sync (`drums.json`), a laser-scan wireframe intro, a bullet-time tracer, TAAR BIJLI title slams, the slab levitating on big kicks, laser fans from the hero and block1, heat-haze melt, a machine-gun RGB glitch, and fireworks over the finale. |
| `deewanapan` | 3:35 | **YouTube** (Susheela Raman), synced with `tools/ytsync.mjs` | Two lovers made of light search the room, circle, hide in the lamp (20 s hero solo), burst out while the room sways, orbit the slab, and merge into the lamp. Also henna drawing itself, a jharokha slab frame, ink-in-silk on the wall1, a heartbeat from the seats, vines, fireflies and stained glass. |

All shows were mapped to the same room. Its surfaces are wall1, wall3, slab, wall5, ledge1,
ledge2, block3, ps, seat1, seat2, seat3, hero, wall2, wall4, block2,
glass, top1, top2, slab2 and block4.
