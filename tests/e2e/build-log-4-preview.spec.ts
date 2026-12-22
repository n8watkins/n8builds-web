import { expect, test, type Page } from '@playwright/test'

// Round 4 of the build log (owner, 2026-12-21): unlisted at /preview/build-log-4, with its three stat pills
// at /a, /b and /c. The recorded GitHub log and made-up commit counts (BUILD_LOG_FIXTURE=1). Round 3 at
// /preview/build-log is unchanged (build-log-compact-preview.spec.ts).
const URL = '/preview/build-log-4'

const box = async (page: Page, selector: string) => (await page.locator(selector).first().boundingBox())!

test.describe('build log round 4 preview', () => {
  test('is unlisted and kept out of the sitemap', async ({ page, request }) => {
    for (const path of [URL, `${URL}/a`, `${URL}/b`, `${URL}/c`]) {
      await page.goto(path)
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    }
    expect(await (await request.get('/sitemap.xml')).text()).not.toContain(URL)
    expect((await request.get(`${URL}/d`)).status()).toBe(404)
  })

  for (const width of [390, 768, 1024, 1440]) {
    test(`fills ${width}px, its list and grid as wide as the page, with nothing cut off`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.setViewportSize({ width, height: 900 })
      await page.goto(URL)
      await expect(page.locator('[data-log-list] li[data-entry]')).toHaveCount(6)
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)

      // The list shares both edges with the charts above it.
      const charts = await box(page, '[data-log-charts]')
      const list = await box(page, '[data-log-list] ul[aria-label="Build log entries"]')
      expect(Math.abs(list.x - charts.x)).toBeLessThanOrEqual(1)
      expect(Math.abs(list.x + list.width - charts.x - charts.width)).toBeLessThanOrEqual(1)

      // The days run to the card's inner edge, and the weekday names sit whole inside it.
      const card = await box(page, '[data-commit-activity]')
      const grid = await box(page, '[data-heatmap-block]')
      const lastDay = await page.locator('[data-heatmap-block]').first().locator('[data-day]').evaluateAll((els) => Math.max(...els.map((el) => el.getBoundingClientRect().right)))
      expect(card.x + card.width - lastDay).toBeLessThan(30)
      const label = await box(page, '[data-heatmap-weekday]')
      expect(label.x).toBeGreaterThanOrEqual(grid.x)
      expect(label.x).toBeGreaterThan(card.x + 8)
      expect(errors).toEqual([])
    })
  }

  test('on a wide screen an entry reads across in columns, on a phone it stacks', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(URL)
    const entry = page.locator('[data-log-list] li[data-entry]').filter({ has: page.locator('[data-entry-more]') }).first()
    const parts = async () => {
      const title = (await entry.locator('[data-entry-title]').boundingBox())!
      const more = (await entry.locator('[data-entry-more]').first().boundingBox())!
      const date = (await entry.locator('time').boundingBox())!
      return { title, more, date }
    }
    const wide = await parts()
    expect(wide.more.x).toBeGreaterThanOrEqual(wide.title.x + wide.title.width)
    expect(wide.date.x).toBeGreaterThanOrEqual(wide.more.x + wide.more.width)
    expect(Math.abs(wide.more.y - wide.title.y)).toBeLessThan(8)
    // The chips take two rows at most until every build is asked for.
    const tops = () => page.locator('[data-build-chip]:visible').evaluateAll((els) => new Set(els.map((el) => Math.round(el.getBoundingClientRect().top))).size)
    expect(await tops()).toBe(1)
    const shown = await page.locator('[data-build-chip]:visible').count()
    await expect(async () => {
      await page.locator('[data-all-builds]').click()
      await expect(page.locator('[data-all-builds]')).toHaveAttribute('aria-expanded', 'true', { timeout: 1000 })
    }).toPass()
    expect(await page.locator('[data-build-chip]:visible').count()).toBeGreaterThan(shown)

    await page.setViewportSize({ width: 390, height: 844 })
    const phone = await parts()
    expect(phone.more.y).toBeGreaterThanOrEqual(phone.title.y + phone.title.height)
  })

  test('the commit grid tells private from public, in the legend, the days and the tooltip', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto(URL)
    const card = page.locator('[data-commit-activity]')
    await expect(card).toHaveAttribute('data-commit-scope', 'all')
    await expect(card.locator('[data-legend="public"]')).toContainText(/[\d,]+ public/)
    await expect(card.locator('[data-legend="private"]')).toContainText(/[\d,]+ private/)
    // A public commit is a mark of its own, not only a color.
    await expect(card.locator('[data-day]:not([data-public="0"]) i').first()).toBeVisible()
    await expect(card.locator('[data-day][data-public="0"] i')).toHaveCount(0)

    const day = card.locator('[data-day="2026-10-13"]')
    await expect(async () => {
      await page.mouse.move(5, 5)
      await day.hover()
      await expect(card.locator('[data-heatmap-tooltip]')).toContainText('40 public, 82 private', { timeout: 1000 })
    }).toPass()
    await expect(card.locator('[data-heatmap-tooltip]')).toContainText('Oct 13, 2026')
    await expect(card.locator('[data-heatmap-live]')).toHaveText('Oct 13: 40 public, 82 private')

    // Arrow keys walk the days, a week at a time sideways, across the two rows.
    await page.mouse.move(5, 5)
    await card.getByRole('group', { name: /Commits per day/ }).focus()
    await page.keyboard.press('ArrowLeft')
    const first = await card.locator('[data-heatmap-live]').innerText()
    await page.keyboard.press('ArrowLeft')
    await expect(card.locator('[data-heatmap-live]')).not.toHaveText(first)
  })

  for (const [path, look] of [['a', 'ring'], ['b', 'story'], ['c', 'rail']] as const) {
    test(`pill ${path} moves through the figures without changing size, and holds`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto(`${URL}/${path}`)
      const pill = page.locator('[data-statpill]')
      await expect(pill).toHaveAttribute('data-statpill', look)
      await expect(pill.locator('ul.sr-only li')).toHaveCount(8)
      const size = await pill.boundingBox()
      expect(size!.x + size!.width).toBeLessThanOrEqual(390)
      // Every figure fits the pill whole.
      for (const spill of await pill.locator('.statpill-figure').evaluateAll((els) => els.map((el) => el.scrollWidth - el.clientWidth))) expect(spill).toBeLessThanOrEqual(0)

      await expect(pill).toHaveAttribute('data-view', '1', { timeout: 10_000 })
      expect(await pill.boundingBox()).toEqual(size)

      const fill = pill.locator('.statpill-fill[data-at="now"], .statpill-arc-fill[data-at="now"]')
      const state = () => fill.evaluate((el) => getComputedStyle(el).animationPlayState)
      expect(await state()).toBe('running')
      const pause = pill.locator('[data-statpill-pause]')
      await pause.click()
      await expect(pause).toHaveAttribute('aria-pressed', 'true')
      await page.mouse.move(5, 5)
      expect(await state()).toBe('paused')
      const view = await pill.getAttribute('data-view')
      await page.waitForTimeout(5500)
      await expect(pill).toHaveAttribute('data-view', view!)
    })
  }

  test('the rail shows the figure whose icon is picked', async ({ page }) => {
    await page.goto(`${URL}/c`)
    const pill = page.locator('[data-statpill]')
    await expect(async () => {
      await pill.getByRole('button', { name: 'Peak day' }).click()
      await expect(pill).toHaveAttribute('data-figure', 'peak', { timeout: 1000 })
    }).toPass()
  })

  test('under reduced motion the figures change by a timer and nothing fills', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(URL)
    const pill = page.locator('[data-statpill]')
    await expect(pill).toHaveAttribute('data-still', '')
    await expect(pill).toHaveAttribute('data-view', '0')
    expect(await pill.locator('.statpill-arc-fill').first().evaluate((el) => getComputedStyle(el).animationName)).toBe('none')
    await page.waitForTimeout(2000)
    await expect(pill).toHaveAttribute('data-view', '0')
    await expect(pill).toHaveAttribute('data-view', '1', { timeout: 8000 })
  })
})
