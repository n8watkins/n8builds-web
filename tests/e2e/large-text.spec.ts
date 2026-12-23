import { test, expect } from '@playwright/test'

/**
 * No page scrolls sideways with larger text on a small phone, or zoomed in far (a 1280px window at
 * 400% is 320px wide). The footer's labels and What's cookin's cards were wider than the screen.
 */

test.use({ contextOptions: { reducedMotion: 'reduce' } })

const SIZES = [
  { width: 360, text: 130 },
  { width: 390, text: 130 },
  { width: 320, text: 100 },
]

for (const path of ['/', '/upcoming', '/builds', '/privacy']) {
  test(`${path} fits a small screen with larger text`, async ({ page }) => {
    for (const { width, text } of SIZES) {
      await page.setViewportSize({ width, height: 800 })
      await page.goto(path)
      await page.addStyleTag({ content: `html { font-size: ${text}% !important }` })
      const extra = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      await expect.poll(extra, `${width}px at ${text}%`).toBeLessThanOrEqual(0)
    }
  })
}

// Their card grids took a column's width from the longest content, past a small phone's edge.
for (const path of ['/games', '/live']) {
  test(`${path} fits the narrowest phone, with larger text too`, async ({ page }) => {
    for (const { width, text } of [...SIZES, { width: 320, text: 130 }]) {
      await page.setViewportSize({ width, height: 800 })
      await page.goto(path)
      await page.addStyleTag({ content: `html { font-size: ${text}% !important }` })
      const extra = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      await expect.poll(extra, `${width}px at ${text}%`).toBeLessThanOrEqual(0)
    }
  })
}
