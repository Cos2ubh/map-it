# show (the active show)

The bench (`npm start`) and `npm run build` play whatever is in this folder. It is a working copy,
filled from the library in `shows/` and not tracked in git:

- pressing Play in the launcher (`npm run shows`) copies that show here, or
- `node tools/use-show.mjs <name>` does the same from the command line.

`features.js` here is the room's appearance texture from the latest scan (`tools/features.py`), so
it stays when the show changes. Edit shows in `shows/<name>/`; anything unsaved here is backed up to
`.run/` before a switch.
