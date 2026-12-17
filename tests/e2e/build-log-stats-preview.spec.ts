import { expect, test } from '@playwright/test'

// The build log's commit heatmap preview (owner, 2026-12-17): unlisted, real numbers from the recorded
// GitHub fixture (BUILD_LOG_FIXTURE=1), a tooltip per day, a text summary, no sideways scroll at 360px.
test.describe('build log stats preview', () => {
  test('is unlisted and kept out of the sitemap', async ({ page, request }) => {
    await page.goto('/preview/build-log-stats')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    const sitemap = await (await request.get('/sitemap.xml')).text()
    expect(sitemap).not.toContain('build-log-stats')
  })

  test('shows the heatmap, the figures and a text summary, with no sideways scroll at 360px', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setViewportSize({ width: 360, height: 740 })
    await page.goto('/preview/build-log-stats')

    const panel = page.locator('[data-commit-activity]')
    await expect(panel).toBeVisible()
    // One mark per day of the window; the summary says the same thing as the picture.
    expect(await panel.locator('[data-day]').count()).toBeGreaterThan(300)
    await expect(panel.locator('[data-commit-summary]')).toContainText(/\d+ commits on \d+ days/)
    await expect(panel.locator('[data-commit-tiles] dt')).toHaveText([
      'Commits',
      'Days with a commit',
      'Current streak',
      'Longest streak',
      'Busiest day',
      'Public repos active',
    ])
    await expect(panel.locator('table tbody tr').first()).toBeAttached()

    const [scrollWidth, windowWidth] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
    expect(scrollWidth).toBeLessThanOrEqual(windowWidth)
    expect(errors).toEqual([])
  })

  test('a tap or the arrow keys show a day in the tooltip', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 })
    await page.goto('/preview/build-log-stats')
    const busy = page.locator('[data-commit-activity] [data-day]:not([data-count="0"])').last()
    await busy.scrollIntoViewIfNeeded()
    const count = await busy.getAttribute('data-count')
    await busy.dispatchEvent('pointerdown', { pointerType: 'touch' })
    const tip = page.locator('[data-heatmap-tooltip]')
    await expect(tip).toBeVisible()
    await expect(tip).toContainText(`${count} commit`)

    const group = page.locator('[data-commit-heatmap] [role="group"]')
    await group.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(tip).toBeVisible()
    await expect(page.locator('[data-heatmap-live]')).not.toBeEmpty()
  })

  test('the tooltip follows the mouse on desktop', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/preview/build-log-stats')
    const day = page.locator('[data-commit-activity] [data-day]:not([data-count="0"])').first()
    await day.scrollIntoViewIfNeeded()
    await day.hover()
    await expect(page.locator('[data-heatmap-tooltip]')).toBeVisible()
  })
})
