// Decode an audio file with the browser's decoder (via the running Edge on CDP 9333) in a blank tab.
// Writes mono float32 PCM at 11025 Hz to <out>.f32 and prints duration / sample rate / channels.
import {createRequire} from 'node:module'
import {readFileSync, writeFileSync} from 'node:fs'
const require = createRequire(new URL('../package.json', import.meta.url))
const {chromium} = require('playwright-core')
const [inp, out] = process.argv.slice(2)
const b64 = readFileSync(inp).toString('base64')
const browser = await chromium.connectOverCDP('http://127.0.0.1:9333')
const page = await browser.contexts()[0].newPage()
await page.goto('about:blank')
const res = await page.evaluate(async b64 => {
  const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0))
  const ctx = new OfflineAudioContext(1, 1, 44100)
  const buf = await ctx.decodeAudioData(bin.buffer)
  const rate = 11025, n = Math.floor(buf.duration * rate)
  const off = new OfflineAudioContext(1, n, rate)
  const src = off.createBufferSource(); src.buffer = buf; src.connect(off.destination); src.start()
  const mono = (await off.startRendering()).getChannelData(0)
  let s = ''; const u8 = new Uint8Array(mono.buffer)
  for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768))
  return {duration: buf.duration, rate: buf.sampleRate, channels: buf.numberOfChannels, pcm: btoa(s)}
}, b64)
writeFileSync(out + '.f32', Buffer.from(res.pcm, 'base64'))
console.log(JSON.stringify({duration: res.duration, rate: res.rate, channels: res.channels}))
await page.close(); await browser.close()
