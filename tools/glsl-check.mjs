// Compile the current show's shader in a hidden Edge (WebGL2) without the projector or an approved
// map: bundles show/index.js with the current scene/layout.json, wraps shade() the way
// engine/render.js does, and prints the compile log. Also runs frame() at the given times.
// Usage: node glsl-check.mjs [seconds...]
//   SHOW_DIR=shows/<name> checks a library show without touching show/ (it borrows show/features.js)
//   LAYOUT=<file> checks against another layout (e.g. a test room)
import {createRequire} from 'node:module'
import {readFileSync, existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(path.join(root, 'package.json'))
const {build} = require('esbuild')
const {chromium} = require('playwright-core')

const layout = readFileSync(path.resolve(root, process.env.LAYOUT ?? 'scene/layout.json'), 'utf8')
const showDir = (process.env.SHOW_DIR ?? 'show').replaceAll('\\', '/')
const roomTexture = {name: 'room-texture', setup(b) {        // shows/<name> has no features.js of its own
  b.onResolve({filter: /^\.\/features\.js$/}, a => existsSync(path.join(a.resolveDir, 'features.js')) ? undefined : {path: path.join(root, 'show', 'features.js')})
  b.onResolve({filter: /^\.\.\/effects\//}, a => ({path: path.join(root, 'effects', a.path.slice('../effects/'.length))}))   // quick shows, from shows/<id>/
}}
const times = process.argv.slice(2).map(Number)
const out = await build({
  stdin: {contents: `import * as S from './${showDir}/index.js'; window.S = S`, resolveDir: root, loader: 'js'}, plugins: [roomTexture],
  absWorkingDir: root, bundle: true, write: false, format: 'iife',
  define: {__LAYOUT__: layout, __MAP__: '""'},
  loader: {'.mp3': 'empty', '.wav': 'empty', '.ogg': 'empty', '.glsl': 'text'},
})
const js = out.outputFiles[0].text
await (await import('./render-slot.mjs')).renderSlot()          // at most 2 headless renders at once (memory)
const browser = await chromium.launch({executablePath: `${process.env['ProgramFiles(x86)']}\\Microsoft\\Edge\\Application\\msedge.exe`, headless: true,
  args: ['--use-angle=d3d11', '--enable-unsafe-swiftshader']})
const page = await browser.newPage()
page.on('pageerror', e => console.log('pageerror', e.message))
await page.setContent('<canvas id=c width=64 height=64></canvas>')
await page.addScriptTag({content: js})
const res = await page.evaluate(times => {
  const S = window.S, gl = document.getElementById('c').getContext('webgl2')
  if (!gl) return {err: 'no webgl2'}
  const decl = Object.entries(S.uniforms).length
  const fs = `#version 300 es
precision highp float; precision highp int;
uniform highp usampler2D surfaceMap;
uniform float showTime, brightness;
out vec4 pixel;
${S.shader}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  uvec4 data = texelFetch(surfaceMap, p, 0);
  vec3 light = vec3(0.);
  if (data.r != 0u) light = shade(int(data.r), vec2(data.ba)/65535., float(data.g), showTime);
  pixel = vec4(clamp(light, 0., 1.) * brightness, 1.);
}`
  const sh = gl.createShader(gl.FRAGMENT_SHADER); gl.shaderSource(sh, fs); gl.compileShader(sh)
  const ok = gl.getShaderParameter(sh, gl.COMPILE_STATUS)
  const frames = []
  for (const t of times) {
    try { S.frame({seconds: t, uniforms: S.uniforms}); const u = S.uniforms
      frames.push([t, ['soloActive', 'bsoloT', 'bsoloB', 'shardT', 'heroAlive'].filter(k => u[k]).map(k => k + '=' + (+u[k].value).toFixed(2)).join(' ')]) }
    catch (e) { frames.push([t, 'frame error ' + e.message]) }
  }
  return {title: S.title, duration: S.duration, uniforms: decl, ok, log: gl.getShaderInfoLog(sh), frames}
}, times)
console.log(JSON.stringify(res, null, 1))
await browser.close()
