// Press a key in the vision.ai output tab through Chrome DevTools, which Chrome treats
// as real user input (so requestFullscreen works). Needs the output Chrome started with
// --remote-debugging-port=9333 (see tools/open-output.ps1).
// Usage: node fullscreen.mjs [key]     default key: f
import {createRequire} from 'node:module'
const require = createRequire(new URL('../package.json', import.meta.url))
const {chromium} = require('playwright-core')

const key = process.argv[2] ?? 'f'
const browser = await chromium.connectOverCDP('http://127.0.0.1:9333')
const page = browser.contexts().flatMap(c => c.pages()).find(p => p.url().startsWith('http://127.0.0.1:8420/') && !p.url().includes('remote'))
if (!page) { console.error('output tab not found'); process.exit(1) }
await page.bringToFront()
// Leave any stale fullscreen first (e.g. after the window was moved between displays).
await page.evaluate(() => document.fullscreenElement && document.exitFullscreen())
await page.waitForTimeout(800)
// Let Chrome itself move the window onto the projector (Win32 MoveWindow confuses its
// fullscreen state). Projector sits right of the 1920-wide laptop screen.
const cdp = await browser.newBrowserCDPSession()
const {targetInfos} = await cdp.send('Target.getTargets')
const target = targetInfos.find(t => t.type === 'page' && t.url === page.url())
const {windowId} = await cdp.send('Browser.getWindowForTarget', {targetId: target.targetId})
await cdp.send('Browser.setWindowBounds', {windowId, bounds: {windowState: 'normal'}})
await cdp.send('Browser.setWindowBounds', {windowId, bounds: {left: Number(process.env.OUT_X ?? 1920), top: 0, width: 1280, height: 720}})
await page.waitForTimeout(800)
if (key !== 'exit') {
  await page.keyboard.press(key)
  // Page fullscreen alone leaves the app window at its old size on the 150% projector,
  // so also put the window itself in fullscreen (like F11).
  await page.waitForTimeout(500)
  await cdp.send('Browser.setWindowBounds', {windowId, bounds: {windowState: 'fullscreen'}})
}
await page.waitForTimeout(800)
console.log('pressed', key, 'fullscreen =', await page.evaluate(() => !!document.fullscreenElement))
await browser.close() // disconnects only; the window stays open
