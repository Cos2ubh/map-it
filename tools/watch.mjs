// Attach to the output tab and print console messages / page errors for N seconds.
import {createRequire} from 'node:module'
const require = createRequire(new URL('../package.json', import.meta.url))
const {chromium} = require('playwright-core')
const secs = Number(process.argv[2] ?? 40)
const b = await chromium.connectOverCDP('http://127.0.0.1:9333')
const p = b.contexts().flatMap(c => c.pages()).find(p => p.url().startsWith('http://127.0.0.1:8420/'))
if (process.argv.includes('--reload')) {
  await p.context().grantPermissions(['camera'], {origin: 'http://127.0.0.1:8420'})
  await p.reload(); await p.waitForTimeout(1500)
}
p.on('console', m => console.log('console.' + m.type(), m.text()))
p.on('pageerror', e => console.log('pageerror', e.message))
console.log('perm', await p.evaluate(async () => (await navigator.permissions.query({name: 'camera'})).state),
  'hasFocus', await p.evaluate(() => document.hasFocus()), 'hidden', await p.evaluate(() => document.hidden))
await p.waitForTimeout(secs * 1000)
await b.close()
