import { expect, test } from '@playwright/test'

// The tighter phone home page (owner, 2026-12-16): unlisted, the home page's sections, no sideways scroll on a 360px phone.
test.describe('tight preview', () => {
  test('is unlisted, has every home section and no sideways scroll at 360px', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setViewportSize({ width: 360, height: 740 })
    await page.goto('/preview/tight')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    await expect(page.locator('main[data-tight]')).toHaveCount(1)
    for (const id of ['home', 'build-log', 'lab', 'notions', 'people', 'loadout']) {
      await expect(page.locator(`main #${id}`)).toHaveCount(1)
    }
    // Scroll through, so every reveal and lazy block is laid out as a visitor would see it.
    const height = await page.evaluate(() => document.documentElement.scrollHeight)
    for (let y = 0; y < height; y += 700) await page.evaluate((top) => window.scrollTo(0, top), y)
    // Nothing wider than the window (scrollWidth can read a scrollbar's width under it on desktop Chrome).
    const [scrollWidth, windowWidth] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
    expect(scrollWidth).toBeLessThanOrEqual(windowWidth)
    expect(errors).toEqual([])
  })
})
