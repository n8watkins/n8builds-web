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
      // The board stays inside the page, in two rows of tiles big enough to read (owner, 2026-12-20:
      // "the tiles are too small"), one tile a character.
      const pill = (await page.locator('[data-flapboard]').boundingBox())!
      expect(pill.x + pill.width).toBeLessThanOrEqual(width)
      expect(pill.height).toBeLessThan(90)
      const tile = (await page.locator('[data-flapboard] .flapboard-cell').first().boundingBox())!
      expect(tile.height).toBeGreaterThanOrEqual(22)
      expect(tile.width).toBeGreaterThanOrEqual(15)

      await page.goto('/builds')
      const long = await page.evaluate(() => document.querySelector('main')!.getBoundingClientRect().height)
      expect(short).toBeLessThan(long / 3)
      expect(errors).toEqual([])
    })
  }

  test('lists six entries, newest first, with more of what happened, and Show more adds more', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 })
    await page.goto(URL)
    const rows = page.locator('[data-log-list] li[data-entry]')
    await expect(rows).toHaveCount(6)
    const days = await rows.evaluateAll((els) => els.map((el) => el.getAttribute('data-day')!))
    expect([...days].sort().reverse()).toEqual(days)
    // What changed takes up to two lines, not one truncated line (owner, 2026-12-20), and an entry
    // stays compact.
    const lineHeight = await rows.first().locator('[data-entry-title]').evaluate((el) => parseFloat(getComputedStyle(el).lineHeight))
    for (const h of await rows.locator('[data-entry-title]').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height)))
      expect(h).toBeLessThanOrEqual(lineHeight * 2 + 1)
    for (const box of await rows.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height))) expect(box).toBeLessThan(170)
    // Entries with a note or a release's patch notes show a line of it.
    expect(await page.locator('[data-log-list] [data-entry-more]').count()).toBeGreaterThan(0)

    await page.locator('[data-log-more]').click()
    await expect(rows).toHaveCount(16)
    await page.locator('[data-log-more]').click()
    await expect(rows).toHaveCount(26)
  })

  test('on a wide screen the list is one centered column, its search, chips and entries lined up', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(URL)
    const rows = page.locator('[data-log-list] li[data-entry]')
    await expect(rows).toHaveCount(6)
    const lefts = await rows.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().left)))
    expect(new Set(lefts).size).toBe(1)
    const list = (await page.locator('#activity').boundingBox())!
    expect(list.width).toBeLessThanOrEqual(820)
    expect(Math.abs(list.x + list.width / 2 - 640)).toBeLessThan(10)
    const search = (await page.locator('[data-log-search]').boundingBox())!
    const chip = (await page.locator('[data-build-chip]').first().boundingBox())!
    expect(Math.round(search.x)).toBe(lefts[0])
    expect(Math.round(chip.x)).toBe(lefts[0])
  })

  test('the search filters as you type, and a build chip filters to that build', async ({ page }) => {
    await page.goto(URL)
    const rows = page.locator('[data-log-list] li[data-entry]')
    const search = page.locator('[data-log-search]')
    // Typed again until React has hydrated the field: a fill before that is lost (seen on WebKit). Cleared
    // first, so the retry is a real change React hears even when the field already shows the word.
    await expect(async () => {
      await search.fill('')
      await search.fill('shipped')
      await expect(page.locator('[data-log-count]')).toContainText('found', { timeout: 1000 })
    }).toPass()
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

    // Settled, every tile is one seamless piece: no seam or shaded half left showing (the last
    // flap's seam fades out over 320ms after it lands).
    await page.waitForTimeout(500)
    const seams = await pill.locator('.flapboard-cell').evaluateAll((els) =>
      els.flatMap((cell) => {
        const flap = cell.querySelector('.flapboard-flip')
        return [getComputedStyle(cell, '::after').content, flap ? getComputedStyle(flap, '::after').opacity : '0']
      }),
    )
    for (let i = 0; i < seams.length; i += 2) {
      expect(seams[i]).toBe('none')
      expect(seams[i + 1]).toBe('0')
    }
    // On a wide screen the board is one row.
    const rowsTop = await pill.locator('[data-flapboard-half]').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)))
    expect(new Set(rowsTop).size).toBe(1)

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
