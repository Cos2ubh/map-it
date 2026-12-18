# tools

Helpers added on top of the map-it workflow. Run them from the repo root. Node scripts talk to the
output browser over DevTools on port 9333 (start it with `open-output.ps1`). Python scripts use
the repo's `.venv`.

## Music analysis
| Tool | What it does |
|---|---|
| `decode.mjs <audio> <out>` | Decodes a local audio file with the browser's decoder to mono float32 at 11025 Hz. |
| `analyze.py <pcm> <dur> <song.json> <plot.png>` | Tempo, beats, accents, sections, and 20 Hz energy / 24-band / flux curves for a show. |
| `drums.py <pcm> <drums.json> <sheet.png>` | Splits the track into kick, snare and hi-hat hits, each with a strength. |
| `gunshots.py <pcm> <shots.json> <sheet.png>` | Finds loud broadband transients (gunshots) for hit effects. |
| `analyze_features.py <features.json> <song.json> <drums.json> <plot.png>` | Same outputs as `analyze.py` and `drums.py`, plus a vocal curve, but built from a YouTube feature capture (below) instead of audio. |

## Shows from YouTube (no audio is downloaded or recorded)
YouTube runs in its own Google Chrome profile (`.run/chrome-youtube-profile`, DevTools on port 9334),
which the tools start when needed. Sign in to YouTube in that window once with a YouTube Premium
account and it stays signed in, so shows start without ads. Chrome won't allow DevTools on your
everyday profile, so this is a separate one. `YT_CDP` points the tools at another browser.

| Tool | What it does |
|---|---|
| `yt.mjs account` / `yt.mjs signin` | Reports whether the YouTube window is signed in (and Premium); `signin` shows it on Google's sign-in page. |
| `yt.mjs search "<query>"` | Lists YouTube results in the YouTube window on the laptop screen. |
| `yt.mjs load <url>` | Opens the video and pauses at 0. Without Premium, ads are muted, skipped with a real click when allowed, and kept playing so they can't stall. |
| `yt.mjs analyze <features.json>` | One silent pass through the video. Web Audio reroutes the sound away from the speakers, and only music features (loudness and 32 log-band levels, about 58 per second) are kept. |
| `ytsync.mjs [startAt] [offset] [mute] [stopAfter]` | (`YT_VOLUME=0..1` sets the player level.) Plays a silent show in sync with the video. YouTube supplies the sound and the show follows the video's clock, re-seeking only on real jumps or stalls. Ads are muted and skipped, and the show holds during them. |

## Playlist and quick shows
| Tool | What it does |
|---|---|
| `playlist.mjs [name]` | Reads a playlist (default "Claude") from the signed-in YouTube profile into `.run/playlist.json`, with no window opening. `--all` lists your playlists. The launcher runs it every few minutes and analyses new songs into `.run/inbox/<videoId>/`. |
| `quick-show.mjs <videoId> [id] [palette]` | Builds a show for an analysed song from the effects library (`effects/`): scenes, a drop, a bottle solo. Writes `shows/<id>/` with an editable `recipe.json`. |

## Bench and checks
| Tool | What it does |
|---|---|
| `glsl-check.mjs [seconds...]` | Compiles the current show's shader in a hidden Edge and runs `frame()` at the given times. Needs neither the projector nor an approved map. |
| `shots.sh <prefix> <t1> <t2> ...` | Seeks the bench to each time and takes one webcam photo per time, into `.run/`. |
| `fullscreen.mjs [key]` | Moves the output window to the projector, sends a trusted key press (default `f`), and makes the window fullscreen. |
| `watch.mjs <seconds> [--reload]` | Prints the output tab's console and page errors; `--reload` reloads it first. |
| `play-saved.mjs <file.html or name>` | Plays an exported show from file:// on the projector; `--server` goes back to the bench. |
| `camtest.mjs`, `vidtest.mjs` | Camera diagnostics in the output tab. |
| `diffs.py`, `segment.py`, `features.py` | Scan helpers: frame differences, seeded watershed tracing of objects, and the per-pixel feature texture (`show/features.js`, kept local). |

## Windows helpers
| Tool | What it does |
|---|---|
| `open-output.ps1`, `place-output.ps1` | Start the output in a dedicated Edge profile with DevTools on 9333, and place it on the projector. |
| `allow-camera.py <profile>` | Writes a persistent camera allow for the bench origin into that profile. |
| `set-default-audio.ps1 -Name <part of name>`, `set-volume.ps1 -Percent <n>` | Pick the playback device and set the master volume. |
| `bt-reconnect.ps1 -Name <part of name>` | Reconnects a paired Bluetooth speaker without admin rights. It sends the same reconnect request as the Connect button in Settings. |
