// A machine-wide limit on headless renders. Every preview / compile check opens its own hidden Edge (0.5-1 GB);
// many at once ran a 16 GB laptop out of memory. Call `await renderSlot()` before launching the browser: it takes
// one of RENDER_SLOTS (default 2) lock files in .run/render-slots/ and waits while all are taken. Locks of dead
// processes are cleared; the slot is released when the process exits.
import {openSync, closeSync, writeSync, readFileSync, unlinkSync, mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.run', 'render-slots')
const alive = pid => { try { process.kill(pid, 0); return true } catch (e) { return e.code === 'EPERM' } }

export async function renderSlot(max = Number(process.env.RENDER_SLOTS ?? 2)) {
  mkdirSync(DIR, {recursive: true})
  let waited = false
  for (;;) {
    for (let i = 0; i < max; i++) {
      const f = path.join(DIR, 'slot' + i)
      try {
        const fd = openSync(f, 'wx'); writeSync(fd, String(process.pid)); closeSync(fd)
        const release = () => { try { if (readFileSync(f, 'utf8') === String(process.pid)) unlinkSync(f) } catch {} }
        process.on('exit', release)
        for (const s of ['SIGINT', 'SIGTERM', 'SIGBREAK']) process.on(s, () => { release(); process.exit(1) })
        return release
      } catch {
        try { const pid = Number(readFileSync(f, 'utf8')); if (!pid || !alive(pid)) unlinkSync(f) } catch {}
      }
    }
    if (!waited) { console.log('(waiting for a free render slot: at most ' + max + ' renders run at once to save memory)'); waited = true }
    await new Promise(r => setTimeout(r, 1500))
  }
}
