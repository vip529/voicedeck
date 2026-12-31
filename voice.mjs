import { chromium } from 'playwright'
import { readConfig } from '/home/sprite/voicedeck/src/platform/config.ts'
import { createDeepgram } from '/home/sprite/voicedeck/src/platform/speech/deepgram.ts'
import { mkdirSync } from 'node:fs'
const said = process.argv.slice(2)
mkdirSync('/tmp/shots', { recursive: true })
const speech = await createDeepgram(readConfig())
const clips = await Promise.all(said.map(async (t) => Buffer.from(await speech.speak(t, /[ऀ-ॿ]/.test(t) ? 'hi' : 'en')).toString('base64')))
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] })
const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
const t0 = Date.now(); const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1), ...a)
p.on('console', (m) => log(m.type(), m.text().slice(0, 200))); p.on('pageerror', (e) => log('PAGEERR', e.message))
p.on('response', (r) => { if (r.status() >= 400) log('HTTP', r.status(), r.url()) })
await p.addInitScript(() => {
  let ctx, out
  navigator.mediaDevices.getUserMedia = async () => { ctx = new AudioContext(); out = ctx.createMediaStreamDestination(); const o = ctx.createOscillator(); const g = ctx.createGain(); g.gain.value = 0.0005; o.connect(g).connect(out); o.start(); return out.stream }
  window.__say = async (b64) => { const d = await ctx.decodeAudioData(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer); const s = ctx.createBufferSource(); s.buffer = d; s.connect(out); s.start(); return d.duration }
})
await p.goto('http://localhost:8080'); await p.waitForTimeout(1500)
await p.locator('footer button').first().click(); await p.waitForTimeout(3000)
const foot = () => p.evaluate(() => document.querySelector('footer').innerText.replace(/\s+/g, ' '))
let last = ''
const watch = async (ms, until) => { const end = Date.now() + ms; while (Date.now() < end) { const f = await foot(); if (f !== last) { last = f; log(f) } if (until?.(f)) return; await p.waitForTimeout(150) } }
await watch(500)
for (const [i, c] of clips.entries()) {
  log('SAY', said[i]); const d = await p.evaluate((x) => window.__say(x), c); log('clip', d.toFixed(1))
  const listening = (f) => /Listening/i.test(f)
  await watch(d * 1000 + 3500)
  await watch(60000, listening); await p.screenshot({ path: `/tmp/shots/v${i}.png` })
}
await b.close(); process.exit()
