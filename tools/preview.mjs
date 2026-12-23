// Render a show on the real scan (scene/map.bin) in a hidden Edge and save a contact sheet, without
// the bench, the projector window or show/. What you get is projector space: the light each surface
// would receive, on black.
//   SHOW_DIR=shows/<name> node tools/preview.mjs <sheet.png> <seconds...>      (default SHOW_DIR=show)
import {createRequire} from 'node:module'
import {readFileSync, writeFileSync, existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(path.join(root, 'package.json'))
const {build} = require('esbuild')
const {chromium} = require('playwright-core')

const [out = '.run/preview.png', ...rest] = process.argv.slice(2)
const times = rest.length ? rest.map(Number) : [5, 30, 60, 90, 120]
const showDir = (process.env.SHOW_DIR ?? 'show').replaceAll('\\', '/')
const layout = readFileSync(path.join(root, 'scene/layout.json'), 'utf8')
const packed = readFileSync(path.join(root, 'scene/map.bin')).subarray(32)    // after the layout hash, as build.js does
const roomTexture = {name: 'room-texture', setup(b) {          // library shows borrow the room's show/features.js
  b.onResolve({filter: /^\.\/features\.js$/}, a => existsSync(path.join(a.resolveDir, 'features.js')) ? undefined : {path: path.join(root, 'show', 'features.js')})
  b.onResolve({filter: /^\.\.\/effects\//}, a => ({path: path.join(root, 'effects', a.path.slice('../effects/'.length))}))   // quick shows, from shows/<id>/
}}
const bundle = await build({
  stdin: {contents: `import * as S from './${showDir}/index.js'
import {createRenderer} from './engine/render.js'
window.start = async b64 => {
  const packed = Uint8Array.from(atob(b64), c => c.charCodeAt(0))
  window.draw = await createRenderer(document.getElementById('show'), __LAYOUT__, packed, S)
  return S.title
}`, resolveDir: root, loader: 'js'},
  absWorkingDir: root, bundle: true, write: false, format: 'iife', plugins: [roomTexture],
  define: {__LAYOUT__: layout, __MAP__: '""'},
  loader: {'.mp3': 'empty', '.wav': 'empty', '.ogg': 'empty', '.glsl': 'text'},
})
await (await import('./render-slot.mjs')).renderSlot()          // at most 2 headless renders at once (memory)
const browser = await chromium.launch({executablePath: `${process.env['ProgramFiles(x86)']}\\Microsoft\\Edge\\Application\\msedge.exe`,
  headless: true, args: ['--use-angle=d3d11', '--enable-unsafe-swiftshader']})
const page = await browser.newPage()
page.on('pageerror', e => console.log('pageerror', e.message))
await page.setContent('<canvas id="show"></canvas><canvas id="sheet"></canvas>')
await page.addScriptTag({content: bundle.outputFiles[0].text})
const title = await page.evaluate(b64 => window.start(b64), packed.toString('base64'))
await page.waitForTimeout(1500)                               // the room texture decodes asynchronously
const png = await page.evaluate(times => {
  const gl = document.getElementById('show'), sheet = document.getElementById('sheet'), cols = Math.min(5, times.length)
  const tw = 480, th = 270
  sheet.width = cols * tw; sheet.height = Math.ceil(times.length / cols) * th
  const ctx = sheet.getContext('2d')
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, sheet.width, sheet.height)
  times.forEach((t, i) => {
    window.draw(t, 1)
    ctx.drawImage(gl, (i % cols) * tw, Math.floor(i / cols) * th, tw, th)   // same task as the render
    ctx.fillStyle = '#fff'; ctx.font = '15px sans-serif'; ctx.fillText(t + ' s', (i % cols) * tw + 8, Math.floor(i / cols) * th + 20)
  })
  return sheet.toDataURL('image/png')
}, times)
writeFileSync(path.resolve(root, out), Buffer.from(png.split(',')[1], 'base64'))
console.log(`"${title}": ${times.length} frames -> ${out}`)
await browser.close()
