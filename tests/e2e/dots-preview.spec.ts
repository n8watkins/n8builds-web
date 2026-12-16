import { expect, test } from '@playwright/test'

// The homepage printed in dots (owner, 2026-12-16), at its unlisted address.
test.describe('dots preview', () => {
  test('is unlisted, and the home page stays as it was', async ({ page }) => {
    await page.goto('/preview/dots')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    await expect(page.locator('[data-hero-field]')).toHaveCount(1)
    await page.goto('/')
    await expect(page.locator('#home')).toBeVisible()
    await expect(page.locator('[data-hero-field], [data-look], #parts')).toHaveCount(0)
  })

  test('the build loop moves on by itself and goes where it is tapped', async ({ page }) => {
    await page.goto('/preview/dots')
    const step = (name: string) => page.locator('#home').getByRole('button', { name, exact: true })
    await expect(step('build')).toHaveAttribute('aria-current', 'step', { timeout: 15_000 })
    await step('ship').click()
    await expect(step('ship')).toHaveAttribute('aria-current', 'step')
    await expect(step('build')).not.toHaveAttribute('aria-current', 'step')
  })

  test('under reduced motion the loop waits to be tapped', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/preview/dots')
    const step = (name: string) => page.locator('#home').getByRole('button', { name, exact: true })
    // Tapped once the page is live; then it must stay past the 4.6 s a step lasts.
    await expect(async () => {
      await step('build').click()
      await expect(step('build')).toHaveAttribute('aria-current', 'step', { timeout: 500 })
    }).toPass()
    await page.waitForTimeout(5_500)
    await expect(step('build')).toHaveAttribute('aria-current', 'step')
  })

  test('the parts work: patterns switch and an icon copies its SVG', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'reads the clipboard')
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.goto('/preview/dots')
    const parts = page.getByRole('region', { name: 'Take the parts' })
    await parts.scrollIntoViewIfNeeded()
    await parts.getByRole('button', { name: 'Bloom' }).click()
    await expect(parts.getByRole('button', { name: 'Bloom' })).toHaveAttribute('aria-pressed', 'true')
    const stage = await parts.locator('[data-parts-field]').boundingBox()
    expect(stage?.height).toBeGreaterThan(200)
    await parts.getByRole('button', { name: 'Copy the github icon' }).click()
    await expect(parts.getByRole('status')).toHaveText('Copied github.')
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^<svg[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)
  })

  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [667, 375],
  ]) {
    test(`nothing runs off the side at ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.goto('/preview/dots')
      await expect(page.locator('#home h1')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
    })
  }
})
