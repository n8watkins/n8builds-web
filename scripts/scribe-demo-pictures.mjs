/**
 * Pictures of the Scribe demo on /builds/scribe, for comparing with the app's
 * own pictures (native/tests/*-goldens in the Scribe repo): desktop, tablet and
 * two phone widths, in the dark Midnight theme and the light Pewter theme
 * (the demo's own Appearance), each page plus a dictation in progress and
 * landed. Headless and muted.
 *
 *   node scripts/scribe-demo-pictures.mjs [base URL] [output folder] [still]
 *
 * With `still`, it writes only demo-home.webp, the picture the page shows until
 * the demo has loaded (public/builds/scribe/demo-home.webp: pass that folder).
 */
import { mkdirSync } from 'node:fs'
import { chromium } from '@playwright/test'
import sharp from 'sharp'

const base = process.argv[2] ?? 'http://localhost:3742'
const out = process.argv[3] ?? 'scribe-demo-pictures'
const stillOnly = process.argv[4] === 'still'
mkdirSync(out, { recursive: true })

const browser = await chromium.launch({ args: ['--mute-audio'] })
const errors = []

async function open(vw, vh, scale = 2) {
  const page = await browser.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: scale, reducedMotion: 'reduce' })
  page.on('console', (m) => m.type() === 'error' && errors.push(`${vw}: ${m.text()}`))
  page.on('pageerror', (e) => errors.push(`${vw}: ${e.message}`))
  await page.goto(`${base}/builds/scribe`, { waitUntil: 'networkidle' })
  const frame = page.locator('[data-build-demo="scribe"]')
  await frame.scrollIntoViewIfNeeded()
  const app = frame.getByRole('group', { name: 'Scribe window' })
  await app.waitFor()
  return { page, frame, app }
}

async function goTo(app, label) {
  await app.getByRole('navigation', { name: 'Scribe pages' }).getByRole('button', { name: label, exact: true }).click()
}

if (stillOnly) {
  // The demo unscaled (900px wide: one column, wider than its 800px), at 2x, as webp.
  const { page, app } = await open(900, 1000, 2)
  await page.waitForTimeout(300)
  const png = await app.screenshot()
  await sharp(png).webp({ quality: 86 }).toFile(`${out}/demo-home.webp`)
  await page.close()
} else {
  for (const [vw, vh] of [
    [1440, 900],
    [768, 1024],
    [390, 844],
    [360, 780],
  ]) {
    if (vw < 640) {
      // A phone watches the window: played from the button and the features under it, and opened larger.
      const { page, frame, app } = await open(vw, vh)
      const whole = async (name) => {
        await page.waitForTimeout(300)
        await page.screenshot({ path: `${out}/${vw}-${name}.png` })
      }
      await whole('page')
      await frame.getByRole('button', { name: 'Play a dictation' }).click()
      await page.waitForTimeout(2600)
      await whole('page-dictating')
      await page.getByRole('region', { name: 'What Scribe does' }).getByRole('button', { name: /^11 Whisper models/ }).click()
      await page.waitForTimeout(900)
      await whole('page-models')
      await frame.getByRole('button', { name: 'Open larger' }).click()
      await whole('larger')
      await app.waitFor()
      await page.close()
      continue
    }
    for (const theme of ['Midnight', 'Pewter']) {
      const { page, frame, app } = await open(vw, vh)
      const shot = async (name) => {
        await page.waitForTimeout(200)
        await frame.screenshot({ path: `${out}/${vw}-${theme.toLowerCase()}-${name}.png` })
      }
      await goTo(app, 'Appearance')
      await app.getByRole('radio', { name: new RegExp(`^${theme}`) }).click()
      await shot('appearance')
      await goTo(app, 'Home')
      await shot('home')
      await app.getByRole('button', { name: 'Start' }).click()
      await page.waitForTimeout(2600)
      await shot('dictating')
      await page.waitForTimeout(3400)
      await shot('transcribed')
      await page.waitForTimeout(3000)
      for (const [name, label] of [
        ['history', 'History'],
        ['words', 'Words'],
        ['models', 'Models & language'],
        ['hotkeys', 'Hotkeys'],
        ['general', 'General'],
      ]) {
        await goTo(app, label)
        await shot(name)
      }
      await page.close()
    }
  }
}
await browser.close()
console.log(errors.length ? errors.join('\n') : 'no console errors')
