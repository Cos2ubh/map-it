// Try the webcam inside the output tab (grants permission, reloads, times getUserMedia).
// Usage: node camtest.mjs [width] [height]
import {createRequire} from 'node:module'
const require = createRequire(new URL('../package.json', import.meta.url))
const {chromium} = require('playwright-core')
const [w, h] = [Number(process.argv[2] ?? 1920), Number(process.argv[3] ?? 1080)]
const b = await chromium.connectOverCDP('http://127.0.0.1:9333')
const p = b.contexts().flatMap(c => c.pages()).find(p => p.url().startsWith('http://127.0.0.1:8420/'))
await p.context().grantPermissions(['camera'], {origin: 'http://127.0.0.1:8420'})
await p.reload(); await p.waitForTimeout(1500)
console.log(await p.evaluate(async ([w, h]) => {
  const ds = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput')
  const d = ds.find(d => d.label.startsWith('Brio')); const t0 = performance.now()
  const tail = ' | devices: ' + ds.map(x => x.label).join(', ')
  try {
    const s = await Promise.race([navigator.mediaDevices.getUserMedia({video: {deviceId: {exact: d.deviceId}, width: {ideal: w}, height: {ideal: h}}}),
      new Promise((_, r) => setTimeout(() => r(Error('timeout 25s')), 25000))])
    const st = s.getVideoTracks()[0].getSettings(); s.getTracks().forEach(x => x.stop())
    return `OK id=${d.deviceId} ${st.width}x${st.height}@${st.frameRate} in ${Math.round(performance.now() - t0)}ms` + tail
  } catch (e) { return `ERR ${e.name} ${e.message} after ${Math.round(performance.now() - t0)}ms` + tail }
}, [w, h]))
await b.close()
