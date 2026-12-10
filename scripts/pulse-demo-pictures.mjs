/**
 * Pictures of the Pulse demo on /builds/pulse, for comparing with the app's own
 * CI pictures: 1440x900 and 390x844, light and dark (the demo's own
 * Appearance), idle and with each card open, plus Settings, the alert list and
 * the compact panel. Headless and muted.
 *
 *   node scripts/pulse-demo-pictures.mjs [base URL] [output folder]
 */
import { mkdirSync } from 'node:fs'
import { chromium } from '@playwright/test'

process.env.PULSE_SERVER = 'unix:/nonexistent'
const base = process.argv[2] ?? 'http://localhost:3742'
const out = process.argv[3] ?? 'pulse-demo-pictures'
mkdirSync(out, { recursive: true })

const browser = await chromium.launch({ args: ['--mute-audio'] })
const errors = []
for (const [vw, vh] of [
  [1440, 900],
  [390, 844],
]) {
  for (const theme of ['light', 'dark']) {
    const page = await browser.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 2, reducedMotion: 'reduce' })
    page.on('console', (m) => m.type() === 'error' && errors.push(`${vw} ${theme}: ${m.text()}`))
    page.on('pageerror', (e) => errors.push(`${vw} ${theme}: ${e.message}`))
    await page.goto(`${base}/builds/pulse`, { waitUntil: 'networkidle' })
    const demo = page.locator('[data-build-demo="pulse"]')
    await demo.scrollIntoViewIfNeeded()
    const panel = demo.getByRole('region', { name: 'Pulse panel' })
    await panel.waitFor()
    const shot = async (name) => {
      await page.waitForTimeout(150)
      await demo.screenshot({ path: `${out}/${vw}-${theme}-${name}.png` })
    }
    // Appearance first, so every picture is in this theme.
    await panel.getByRole('button', { name: 'Settings' }).click()
    await panel.getByRole('group', { name: 'Appearance' }).getByRole('button', { name: theme === 'light' ? 'Light' : 'Dark' }).click()
    await shot('settings-top')
    await panel.locator('.sbody').evaluate((el) => (el.scrollTop = el.scrollHeight))
    await shot('settings-end')
    await panel.getByRole('button', { name: 'Done' }).click()
    if (vw === 1440 && theme === 'light') await page.screenshot({ path: `${out}/${vw}-${theme}-page.png` })
    await shot('idle')
    for (const [name, label] of [
      ['processor', /^Processor/],
      ['memory', /^Memory/],
      ['wsl', /^WSL \(Linux\)/],
      ['graphics', /^RX 7800 XT|^Graphics/],
      ['drives', /^Drive C: free/],
      ['network', /^Network/],
    ]) {
      const tile = panel.getByRole('button', { name: label }).first()
      await tile.click()
      await page.waitForTimeout(300)
      await shot(name)
      if (name === 'memory' || name === 'wsl') {
        await panel.getByRole('button', { name: /^More/ }).click()
        await page.waitForTimeout(300)
        await shot(`${name}-more`)
      }
      await tile.click()
    }
    await panel.getByRole('button', { name: /problems/ }).click()
    await shot('alerts')
    await page.keyboard.press('Escape')
    await panel.getByRole('button', { name: 'Switch to the compact view' }).click()
    await shot('compact')
    await panel.getByRole('button', { name: /^Memory \d/ }).click()
    await page.waitForTimeout(300)
    await shot('compact-memory')
    await panel.getByRole('button', { name: /^Memory \d/ }).click()
    await panel.getByRole('button', { name: /free/ }).click()
    await page.waitForTimeout(300)
    await shot('compact-drives')
    await panel.getByRole('button', { name: /free/ }).click()
    await panel.getByRole('button', { name: /^WSL \(Linux\)/ }).click()
    await page.waitForTimeout(300)
    await shot('compact-wsl')
    await page.close()
  }
}
await browser.close()
console.log(errors.length ? errors.join('\n') : 'no console errors')
