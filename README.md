# vision.ai

**vision.ai is projection mapping for your own room.** It gives your agent tools to measure the room and a workflow for building a show around the objects it finds. Tell it what you want to change, from the way a drawer slides out to the music that sets the pace. The code is yours to adapt.

## What's inside

- **A show launcher.** Double-click `Shows.cmd` (or `npm run shows`) for a page that lists the shows, with Play and Pause. Play starts the server and projector window if needed, loads the show on the newest approved scan, goes fullscreen on the projector and starts it. The list follows `shows/` live. It opens in Google Chrome (the profile named in `.run/launcher.json`), and YouTube shows play right in the page through YouTube's IFrame Player API, so your signed-in account (e.g. Premium) applies. Videos that block embedding fall back to a separate Chrome profile.
- **A library of eight shows** in [`shows/`](shows/): Breakout, Sanson Ki Mala, Malang, Taar Bijli, Deewanapan, Animals, Heroine and Pink Lips. They light surfaces by name and skip any name your scan doesn't have. Each has a long solo on one hero surface and short solos for the others. `node tools/use-show.mjs <name>` makes one the active show.
- **An effects library** in [`effects/`](effects/README.md): 36 classic and 13 modern effects (neon with bloom, a neon sign that spells the song, holographic chrome, a moving key light that sculpts the room's real texture, warp tunnel, concert beams, particle streams, shattering surfaces…), all lighting surfaces by name. A show can be a `recipe.json` of timed cues, written per song by its own `make-recipe.mjs`. A shared stage layer adds a room scan and object solos.
- **A playlist pipeline.** Songs added to a YouTube playlist (default "Claude") show up in the launcher and are analysed in the background, ready to become shows (`tools/playlist.mjs`, `tools/quick-show.mjs`).
- **Shows that play against a YouTube video.** A silent pass stores only music features (loudness and band levels), never audio. `tools/ytsync.mjs` then keeps the show on the video's own clock, holding through buffering and ads. YouTube runs in its own signed-in Chrome profile; a lock (`.run/yt-busy.json`) keeps an analysis from taking the tab while a show plays.
- **Music analysis.** Beats, sections, kick/snare/hi-hat hits, gunshots and a vocal curve, which drive object-specific effects.
- **Mapping-check options.** Glass, glossy, dark or specular surfaces can skip the grid test with a recorded reason (`gridExempt`), or trust a traced outline (`fillSupport`). Each is then confirmed with a lit-only photo.
- **Bench and Windows helpers.** A headless shader check and a headless preview that renders any show on the real map into a contact sheet, webcam photo tours, output-window placement, and audio device and Bluetooth reconnect. See [`tools/`](tools/README.md).

Song audio, room scans and exported shows stay on the machine (see `.gitignore`).

## Get started

Copy this prompt into a coding agent that can run commands, open a browser and inspect images on your computer.

```text
Clone https://github.com/Cos2ubh/vision.ai and follow AGENTS.md.
Use my webcam and projector to create, test and export a projection mapping show for my room.
```

## What you need

- **A projector** connected to your computer as a second display. Extend the desktop and focus the image on the objects you want to light.
- **A webcam** near the main viewing spot. A built-in laptop camera works if it can see the whole projection with a little room around the edges.
- **An internet connection** to download the project and install dependencies.

Set the lighting as you want it during the show. Clear anything private from the camera view. You may need to approve installation, grant camera access or help move the browser window onto the projector.

## What happens next

**The agent checks the setup.** The projector shows black, then alternating light and dark fields. The agent compares webcam images to make sure it can see the changes. It will tell you when you can step away. Leave the laptop open and keep the equipment, objects and lighting still.

**Stripes and outlines appear.** The agent projects patterns to measure where light lands, identifies surfaces and checks their edges through the webcam. Dark or reflective areas may need another scan.

**The show takes shape.** The agent tries a short illusion on a real object, checks it through the camera and builds the performance around what works. A surface might appear to bend, change material or move in time with sound. Come back to watch from your seat and from the side.

## Stop or replay

To interrupt a scan, tell the agent to stop and press **X** in the projector window or close it. Check that the webcam light goes out.

After verification, the agent turns off the camera and saves `dist/show.html`. To replay, keep the same objects, projector position and resolution. Open the file in Chrome on the projector and press **Enter**. Press **Space** to stop and black out the output.

## Privacy

The tools save captures in `.run/` on your computer. Your agent may send images it inspects to its provider, depending on your settings. Camera frames and device settings are excluded from the exported player. Review your show assets before sharing.

## License

[MIT](LICENSE)
