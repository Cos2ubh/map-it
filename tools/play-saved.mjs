// Play an exported standalone show in the output Edge window on the projector: load it from
// file://, move the window to the projector, fullscreen, press Enter.
// Usage: node play-saved.mjs <file.html | show name>   |   node play-saved.mjs --server  (back to the bench)
// A name is looked up as shows/<name>/<name>.html (exports stay local; they embed the audio).
import {createRequire} from 'node:module'
import {pathToFileURL, fileURLToPath} from 'node:url'
import {existsSync} from 'node:fs'
import path from 'node:path'
const require = createRequire(new URL('../package.json', import.meta.url))
const {chromium} = require('playwright-core')

const arg = process.argv[2] ?? 'Taar Bijli'
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const file = arg.endsWith('.html') ? path.resolve(arg) : path.join(root, 'shows', arg, arg + '.html')
if (arg !== '--server' && !existsSync(file)) { console.error('no export at ' + file); process.exit(1) }
const url = arg === '--server' ? 'http://127.0.0.1:8420/' : pathToFileURL(file).href
const browser = await chromium.connectOverCDP('http://127.0.0.1:9333')
const page = browser.contexts().flatMap(c => c.pages())
  .find(p => (p.url().startsWith('http://127.0.0.1:8420/') && !p.url().includes('remote')) || p.url().startsWith('file:'))
if (!page) { console.error('output tab not found'); process.exit(1) }
page.on('pageerror', e => console.log('pageerror', e.message))
await page.evaluate(() => document.fullscreenElement && document.exitFullscreen()).catch(() => {})
await page.goto(url, {waitUntil: 'load', timeout: 120000})
await page.bringToFront()
await page.waitForTimeout(2500)
const cdp = await browser.newBrowserCDPSession()
const {targetInfos} = await cdp.send('Target.getTargets')
const target = targetInfos.find(t => t.type === 'page' && t.url === page.url())
const {windowId} = await cdp.send('Browser.getWindowForTarget', {targetId: target.targetId})
await cdp.send('Browser.setWindowBounds', {windowId, bounds: {windowState: 'normal'}})
await cdp.send('Browser.setWindowBounds', {windowId, bounds: {left: Number(process.env.OUT_X ?? 1920), top: 0, width: 1280, height: 720}})
await page.waitForTimeout(800)
await page.keyboard.press('KeyF')
await page.waitForTimeout(500)
await cdp.send('Browser.setWindowBounds', {windowId, bounds: {windowState: 'fullscreen'}})
await page.waitForTimeout(1200)
if (arg !== '--server') {
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowUp')  // full brightness (older saves default to .6)
  await page.keyboard.press('Enter')
}
await page.waitForTimeout(3000)
console.log('loaded', decodeURIComponent(url), '| fullscreen =', await page.evaluate(() => !!document.fullscreenElement),
  '| window', await page.evaluate(() => [innerWidth, innerHeight, devicePixelRatio].join('x')))
await browser.close() // disconnects only; the window stays open
