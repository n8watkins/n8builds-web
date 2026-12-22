import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// Round 5 of the build log (owner, 2026-12-21): unlisted at /preview/build-log-5. The recorded GitHub log and
// made-up counts (BUILD_LOG_FIXTURE=1). Round 4 is unchanged (build-log-4-preview.spec.ts).
const URL = '/preview/build-log-5'

const box = async (page: Page, selector: string) => (await page.locator(selector).first().boundingBox())!
const number = async (page: Page, selector: string) => Number((await page.locator(selector).innerText()).replace(/\D/g, ''))

test.describe('build log round 5 preview', () => {
  test('is unlisted and kept out of the sitemap', async ({ page, request }) => {
    await page.goto(URL)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    expect(await (await request.get('/sitemap.xml')).text()).not.toContain(URL)
  })

  for (const width of [390, 768, 1024, 1440, 1920]) {
    test(`at ${width}px both cards are short and in line, with nothing cut off`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.setViewportSize({ width, height: 900 })
      await page.goto(URL)
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)

      const log = await box(page, '[data-log-overview]')
      const card = await box(page, '[data-activity-card]')
      expect(card.height).toBeLessThan(350)
      expect(log.height).toBeLessThan(350)
      if (width >= 1024) {
        expect(card.y).toBe(log.y)
        expect(card.height).toBe(log.height)
      } else expect(card.x).toBe(log.x)

      // One row of weeks that runs to the card's inner edge, its labels whole inside it.
      const days = await page.locator('[data-activity-card] [data-day]').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().right))
      expect(days.length).toBeGreaterThan(180)
      expect(card.x + card.width - Math.max(...days)).toBeLessThan(30)
      expect((await box(page, '[data-activity-weekday]')).x).toBeGreaterThan(card.x + 8)
      expect(errors).toEqual([])
    })
  }

  test('green is public, blue is private, and a day with both is split', async ({ page }) => {
    await page.goto(URL)
    const card = page.locator('[data-activity-card]')
    await expect(card).toHaveAttribute('data-activity-counts', 'all')
    const paint = (kind: string) => card.locator(`[data-day][data-kind="${kind}"][data-level="3"], [data-legend] [data-kind="${kind}"]`).first().evaluate((el) => getComputedStyle(el))
    expect((await paint('public')).backgroundColor).toBe('rgb(16, 185, 129)')
    expect((await paint('private')).backgroundColor).toBe('rgb(59, 130, 246)')
    expect((await paint('both')).backgroundImage).toMatch(/16, 185, 129.*59, 130, 246/)

    // The legend, the card's total and the pill agree.
    const total = await number(page, '[data-legend="public"]') + await number(page, '[data-legend="private"]')
    expect(total).toBeGreaterThan(0)
    await expect(card.locator('[data-activity-total]')).toHaveText(`${total.toLocaleString('en-US')} in 6 months`)
    await expect(page.locator('[data-statpill="ring"] .statpill-figure').first()).toContainText(`${total.toLocaleString('en-US')} contributions`)
  })

  test('hover and the arrow keys read both numbers of a day', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto(URL)
    const card = page.locator('[data-activity-card]')
    const tip = card.locator('[data-activity-tooltip]')
    await expect(async () => {
      await page.mouse.move(5, 5)
      await card.locator('[data-day="2026-10-13"]').hover()
      await expect(tip).toContainText('Oct 13, 2026', { timeout: 1000 })
    }).toPass()
    await expect(tip).toContainText('40 public')
    await expect(tip).toContainText('82 private')
    await expect(card.locator('[data-activity-live]')).toHaveText('Oct 13: 122 contributions: 40 public, 82 private')

    await page.mouse.move(5, 5)
    await expect(tip).toHaveCount(0)
    await card.getByRole('group', { name: /Contributions per day/ }).focus()
    await page.keyboard.press('ArrowLeft')
    const first = await card.locator('[data-activity-live]').innerText()
    await page.keyboard.press('ArrowLeft')
    await expect(card.locator('[data-activity-live]')).not.toHaveText(first)
    await page.keyboard.press('Escape')
    await expect(tip).toHaveCount(0)
  })

  test('the card passes the accessibility checks', async ({ page }) => {
    await page.goto(URL)
    await expect(page.locator('[data-activity-card]')).toBeVisible()
    expect((await new AxeBuilder({ page }).include('[data-activity-card]').analyze()).violations).toEqual([])
  })
})

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })
  test('a tap reads a day, its numbers inside the screen', async ({ page }) => {
    await page.goto(URL)
    const card = page.locator('[data-activity-card]')
    const tip = card.locator('[data-activity-tooltip]')
    for (const day of [card.locator('[data-day]').first(), card.locator('[data-day]').last()]) {
      await expect(async () => {
        await day.tap()
        await expect(day).toHaveAttribute('data-picked', '', { timeout: 1000 })
      }).toPass()
      const at = (await tip.boundingBox())!
      expect(at.x).toBeGreaterThanOrEqual(0)
      expect(at.x + at.width).toBeLessThanOrEqual(390)
    }
  })
})

test('under reduced motion the pill steps by a timer and nothing fills', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(URL)
  const pill = page.locator('[data-statpill]')
  await expect(pill).toHaveAttribute('data-still', '')
  expect(await pill.locator('.statpill-arc-fill').first().evaluate((el) => getComputedStyle(el).animationName)).toBe('none')
})
