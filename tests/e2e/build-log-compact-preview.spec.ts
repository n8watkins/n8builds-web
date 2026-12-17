import { expect, test } from '@playwright/test'

// The short build log (owner, 2026-12-17): unlisted at /preview/build-log, the recorded GitHub fixture
// (BUILD_LOG_FIXTURE=1). One flap pill of figures, the two charts, and one list with a search, the
// chips and "Show more". /builds itself is unchanged (build-log.spec.ts).
const URL = '/preview/build-log'

test.describe('compact build log preview', () => {
  test('is unlisted and kept out of the sitemap', async ({ page, request }) => {
    await page.goto(URL)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    const sitemap = await (await request.get('/sitemap.xml')).text()
    expect(sitemap).not.toContain('/preview/build-log')
  })

  for (const width of [360, 390]) {
    test(`fits ${width}px with no sideways scroll, and is far shorter than /builds`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.setViewportSize({ width, height: 800 })
      await page.goto(URL)
      await expect(page.locator('[data-flapboard]')).toBeVisible()
      await expect(page.locator('[data-commit-activity] [data-day]').first()).toBeAttached()
      await expect(page.locator('[data-log-overview]')).toBeVisible()
      const [scrollWidth, innerWidth, short] = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        window.innerWidth,
        document.querySelector('main')!.getBoundingClientRect().height,
      ])
      expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
      // The pill stays on one line inside the page.
      const pill = (await page.locator('[data-flapboard]').boundingBox())!
      expect(pill.x + pill.width).toBeLessThanOrEqual(width)
      expect(pill.height).toBeLessThan(50)

      await page.goto('/builds')
      const long = await page.evaluate(() => document.querySelector('main')!.getBoundingClientRect().height)
      expect(short).toBeLessThan(long / 3)
      expect(errors).toEqual([])
    })
  }

  test('lists six one-line entries, newest first, and Show more adds more', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 })
    await page.goto(URL)
    const rows = page.locator('[data-log-list] li[data-entry]')
    await expect(rows).toHaveCount(6)
    const days = await rows.evaluateAll((els) => els.map((el) => el.getAttribute('data-day')!))
    expect([...days].sort().reverse()).toEqual(days)
    // One line each.
    for (const box of await rows.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height))) expect(box).toBeLessThan(56)

    await page.locator('[data-log-more]').click()
    await expect(rows).toHaveCount(16)
    await page.locator('[data-log-more]').click()
    await expect(rows).toHaveCount(26)
  })

  test('the search filters as you type, and a build chip filters to that build', async ({ page }) => {
    await page.goto(URL)
    const rows = page.locator('[data-log-list] li[data-entry]')
    const search = page.locator('[data-log-search]')
    await search.fill('shipped')
    await expect(page.locator('[data-log-count]')).toContainText('found')
    for (const text of await rows.allInnerTexts()) expect(text.toLowerCase()).toContain('shipped')
    await search.fill('zzqx nothing like this')
    await expect(page.locator('[data-log-empty]')).toBeVisible()
    await page.locator('[data-log-empty] button').click()
    await expect(search).toHaveValue('')
    await expect(rows).toHaveCount(6)

    const chip = page.locator('[data-build-chip]').nth(1)
    const name = (await chip.innerText()).split('\n')[0].trim()
    await chip.click()
    await expect(chip).toHaveAttribute('aria-pressed', 'true')
    await expect(page).toHaveURL(/\?build=/)
    for (const text of await rows.allInnerTexts()) expect(text).toContain(name)
  })

  test('the pill flips through the figures, holds on hover, and gives screen readers every figure', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(URL)
    const pill = page.locator('[data-flapboard]')
    await expect(pill.locator('ul.sr-only li')).toHaveCount(9)
    await expect(pill.locator('ul.sr-only li').first()).toContainText(/commits in the last \d+ days/)
    const first = await pill.locator('[data-flapboard-text]').getAttribute('data-flapboard-text')
    await expect(pill).toHaveAttribute('data-view', '1', { timeout: 10_000 })
    await expect(pill).toHaveAttribute('data-settled', '')
    expect(await pill.locator('[data-flapboard-text]').getAttribute('data-flapboard-text')).not.toBe(first)

    // Hovered: it holds still.
    await pill.hover()
    await page.waitForTimeout(6000)
    await expect(pill).toHaveAttribute('data-view', '1')
    // The pause button keeps it still after the pointer leaves.
    await pill.locator('[data-flapboard-pause]').click()
    await expect(pill.locator('[data-flapboard-pause]')).toHaveAttribute('aria-pressed', 'true')
    await page.mouse.move(5, 5)
    await page.waitForTimeout(5000)
    await expect(pill).toHaveAttribute('data-view', '1')
  })

  test('a day clicked on the build log card shows that day in the list', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Phones tap, and a tap only looks (build-log-card.spec.ts).')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(URL)
    const card = page.locator('[data-log-overview] [data-build-log]')
    await expect(card).toHaveAttribute('data-build-log', 'ready')
    await card.getByRole('button', { name: /^Friday, October 23:/ }).click()
    const rows = page.locator('[data-log-list] li[data-entry]')
    await expect(page.locator('[data-log-count]')).toContainText('on Oct 23, 2026')
    expect(await rows.count()).toBeGreaterThan(0)
    for (const day of await rows.evaluateAll((els) => els.map((el) => el.getAttribute('data-day')))) expect(day).toBe('2026-10-23')
    await page.getByRole('button', { name: 'Every day' }).click()
    await expect(rows).toHaveCount(6)
  })

  test('under reduced motion the figures change without flapping', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(URL)
    const pill = page.locator('[data-flapboard]')
    await expect(pill.locator('.flapboard-still')).toBeAttached()
    await expect(pill).toHaveAttribute('data-view', '1', { timeout: 10_000 })
    await expect(pill.locator('.flapboard-flip')).toHaveCount(0)
  })
})
