// In the output tab: open the webcam into an off-DOM <video> (like vision.ai does) and report
// whether play() resolves and requestVideoFrameCallback fires. Doesn't reload the page.
import {createRequire} from 'node:module'
const require = createRequire(new URL('../package.json', import.meta.url))
const {chromium} = require('playwright-core')
const b = await chromium.connectOverCDP('http://127.0.0.1:9333')
const p = b.contexts().flatMap(c => c.pages()).find(p => p.url().startsWith('http://127.0.0.1:8420/'))
console.log(await p.evaluate(async () => {
  const log = ['fullscreen=' + !!document.fullscreenElement + ' visibility=' + document.visibilityState]
  const t0 = performance.now(), ms = () => Math.round(performance.now() - t0) + 'ms'
  const d = (await navigator.mediaDevices.enumerateDevices()).find(d => d.label.startsWith('Brio'))
  const s = await navigator.mediaDevices.getUserMedia({video: {deviceId: {exact: d.deviceId}, width: {ideal: 1920}, height: {ideal: 1080}}})
  log.push('gUM ' + ms())
  const v = document.createElement('video'); v.muted = v.playsInline = true; v.srcObject = s
  const race = (pr, n) => Promise.race([pr.then(() => 'ok'), new Promise(r => setTimeout(() => r('TIMEOUT'), n))])
  log.push('play ' + await race(v.play(), 8000) + ' ' + ms())
  log.push('frame ' + await race(new Promise(r => v.requestVideoFrameCallback(r)), 4000) + ' ' + ms())
  s.getTracks().forEach(t => t.stop())
  return log.join(' | ')
}))
await b.close()
