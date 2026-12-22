import { expect, test } from '@playwright/test'

// The homepage with the hero's light on its section headings and dots in the footer (owner, 2026-12-16), at its unlisted address.
test.describe('wire preview', () => {
  test('is unlisted, and the home page stays as it was', async ({ page }) => {
    await page.goto('/preview/wire')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    await expect(page.locator('[data-site-footer] [data-footer-currents]')).toHaveCount(1)
    await page.goto('/')
    await expect(page.locator('#home')).toBeVisible()
    await expect(page.locator('[data-wires], [data-wire], [data-footer-currents]')).toHaveCount(0)
  })

  test("a heading's light runs when it is scrolled to, not before", async ({ page }) => {
    await page.goto('/preview/wire')
    const row = page.locator('main div:has(> h2)', { hasText: 'My Loadout' }).first()
    await expect(row).not.toHaveAttribute('data-wire')
    await row.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await expect(row).toHaveAttribute('data-wire', 'run')
    // It is seen on the wire, then nothing of it stays: it used to leave a bright spot under the icon, and in
    // Firefox and Safari the whole wire lit (owner, 2026-12-21).
    const light = () => row.evaluate((el) => Number(getComputedStyle(el, '::after').opacity))
    const at = (ms: number) =>
      row.evaluate((el, t) => {
        for (const a of el.getAnimations({ subtree: true })) {
          a.pause()
          a.currentTime = t
        }
      }, ms)
    await at(1700)
    expect(await light()).toBe(1)
    await at(6000)
    expect(await light()).toBe(0)
  })

  test('only the four main sections have the wire, not their sub headers', async ({ page }) => {
    await page.goto('/preview/wire')
    const titles = page.locator('main h2, main h3')
    const wired = await titles.evaluateAll((all) =>
      all.filter((h) => h.parentElement && getComputedStyle(h.parentElement, '::before').borderBottomLeftRadius === '7px').map((h) => h.textContent?.trim()),
    )
    expect(wired).toEqual(['The Lab', "N8's Notions", 'People I follow', 'My Loadout'])
  })

  test('under reduced motion no light runs', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/preview/wire')
    const row = page.locator('main div:has(> h2)', { hasText: 'My Loadout' }).first()
    await row.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await expect(row).toHaveAttribute('data-wire', 'run')
    expect(await row.evaluate((el) => getComputedStyle(el, '::after').animationName)).toBe('none')
    expect(await row.evaluate((el) => getComputedStyle(el, '::after').opacity)).toBe('0')
  })

  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [667, 375],
  ]) {
    test(`nothing runs off the side at ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.goto('/preview/wire')
      await expect(page.locator('#home h1')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
    })
  }
})
