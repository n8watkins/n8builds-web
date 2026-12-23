import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { setPageWidth } from './page-width'

// The build log page, live since 2026-12-22 (owner: "yes, put the homepage videos and new build log live") after
// /preview/build-log-5, which shows the same page. The recorded GitHub log and made-up counts
// (BUILD_LOG_FIXTURE=1). The list itself is in build-log.spec.ts, the card in build-log-card.spec.ts.
const URL = '/builds'
const PREVIEW = '/preview/build-log-5'

const box = async (page: Page, selector: string) => (await page.locator(selector).first().boundingBox())!
const number = async (page: Page, selector: string) => Number((await page.locator(selector).innerText()).replace(/\D/g, ''))

// Its parts, top to bottom.
const PARTS = ['h1', '[data-statpill="ring"]', '[data-log-overview]', '[data-activity-card]', '#activity', '[data-log-list]', '#desktop-builds', '#release-kit-ad']

test('the round he approved still answers, unlisted, with the same parts as the live page', async ({ page, request }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(PREVIEW)
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  expect(await (await request.get('/sitemap.xml')).text()).not.toContain(PREVIEW)
  const tops = () => Promise.all(PARTS.map(async (part) => Math.round((await box(page, part)).y)))
  const preview = await tops()
  await page.goto(URL)
  expect(await tops()).toEqual(preview)
  // The recorded copy is the preview's own fallback: nothing on the live page says "sample".
  await expect(page.locator('[data-heatmap-sample]')).toHaveCount(0)
})

test.describe('the build log page', () => {
  test('leads with the pill and both cards, then the list, the apps and release-kit', { tag: '@smoke' }, async ({ page }) => {
    // Still: boxes read while the page fades up are a few pixels off.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(URL)
    const tops = await Promise.all(PARTS.map(async (part) => (await box(page, part)).y))
    expect([...tops].sort((a, b) => a - b)).toEqual(tops)
    // Every figure, for a screen reader, whichever one the pill shows.
    const figures = page.locator('[data-statpill] ul.sr-only li')
    await expect(figures).toHaveCount(8)
    await expect(figures.filter({ hasText: /changes shipped in 12 months, in 24 builds$/ })).toHaveCount(1)
    await expect(figures.filter({ hasText: /releases in 12 months$/ })).toHaveCount(1)
    // One unit: the year's changes hold the card's month (October) and the months before it.
    const year = Number(/^([\d,]+) changes/.exec((await figures.filter({ hasText: 'changes shipped' }).textContent())!)![1].replace(',', ''))
    expect(year).toBeGreaterThanOrEqual(101 + 39 + 217 + 8)
  })

  test('lands on the apps from a link made when they were the desktop apps', async ({ page }) => {
    await page.goto(`${URL}#desktop-builds`)
    await expect(page.getByRole('heading', { level: 2, name: "Apps I've built" })).toBeInViewport()
  })

  for (const width of [390, 768, 1024, 1440, 1920]) {
    test(`at ${width}px both cards are short and in line, with nothing cut off`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      // Still: the page fades up as it loads, and boxes read mid-fade are a few pixels apart.
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.setViewportSize({ width, height: 900 })
      await page.goto(URL)
      await setPageWidth(page, width, 900)
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)

      const log = await box(page, '[data-log-overview]')
      const card = await box(page, '[data-activity-card]')
      // The page's own answer: WebKit's scrollbar leaves a 1024px window on the stacked layout, whose
      // full-width grid has bigger days.
      const beside = await page.evaluate(() => matchMedia('(width >= 64rem)').matches)
      const most = beside || width < 1024 ? 350 : 400
      expect(card.height).toBeLessThan(most)
      expect(log.height).toBeLessThan(most)
      if (beside) {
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
    const paint = (kind: string) => card.locator(`[data-day][data-kind="${kind}"][data-level="3"], [data-legend] [data-kind="${kind}"]`).first().evaluate((el) => {
      // Picked out by name: only Chromium hands a whole computed style back with its values.
      const { backgroundColor, backgroundImage } = getComputedStyle(el)
      return { backgroundColor, backgroundImage }
    })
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

  test('the page passes the accessibility checks', async ({ page }) => {
    // Still, so no text is measured mid-fade.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(URL)
    await expect(page.locator('[data-activity-card]')).toBeVisible()
    expect((await new AxeBuilder({ page }).include('main').analyze()).violations).toEqual([])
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

/** The page's own shifts; the scroll the browser makes to a #part is not one. */
const shifts = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let total = 0
        new PerformanceObserver((list) => {
          for (const e of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!e.hadRecentInput) total += e.value
        }).observe({ type: 'layout-shift', buffered: true })
        setTimeout(() => resolve(total), 1500)
      }),
  )

test('it fades in on load and moves nothing; reduced motion shows it all at once', async ({ page, browserName }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto(URL)
  const fades = () =>
    page.locator('main h1, main [data-log-charts]').evaluateAll((els) => els.map((el) => getComputedStyle(el).animationName))
  expect(await fades()).toEqual(['fade-up', 'fade-up'])
  if (browserName === 'chromium') expect(await shifts(page)).toBeLessThan(0.01)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(URL)
  expect(await fades()).toEqual(['none', 'none'])
  // The list and the release-kit card, below the fold, are not waiting to be scrolled to either.
  for (const part of ['[data-log-list]', '#release-kit-ad'])
    expect(await page.locator(part).evaluate((el) => el.checkVisibility({ opacityProperty: true }))).toBe(true)
})
