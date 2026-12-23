import { expect, test, type Page } from '@playwright/test'

/**
 * The two moving backgrounds the owner is choosing between (2026-12-23):
 * /preview/background (calm) and /preview/background-2 (stronger). Each is the
 * live home page with its glows moving; the live page's stay still
 * (home-ambient.spec.ts).
 */

const PREVIEWS = [
  { path: '/preview/background', strength: 'calm', animations: 2, count: 5 },
  { path: '/preview/background-2', strength: 'strong', animations: 3, count: 6 },
]

/** Each glow's animations, its second color's included, top to bottom. */
const glows = (page: Page) =>
  page.locator('[data-ambient] > div').evaluateAll((all) =>
    all.map((glow) => ({
      states: glow.getAnimations({ subtree: true }).map((a) => a.playState),
      moves: glow
        .getAnimations({ subtree: true })
        .flatMap((a) => (a.effect as KeyframeEffect).getKeyframes().flatMap((k) => Object.keys(k)))
        .filter((p) => !['offset', 'computedOffset', 'easing', 'composite'].includes(p)),
    })),
  )

test.use({ viewport: { width: 1440, height: 900 }, hasTouch: false })

for (const { path, strength, animations, count } of PREVIEWS) {
  test.describe(path, () => {
    test.describe('with motion', () => {
      test.use({ contextOptions: { reducedMotion: 'no-preference' } })

      test('is the home page, unlisted, its glows moving on screen only and by transform and opacity alone', async ({ page }) => {
        await page.goto(path)
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
        await expect(page.locator('#tools-i-built')).toBeAttached()
        await expect(page.locator(`[data-ambient="${strength}"] > div`)).toHaveCount(count)
        const running = Array(animations).fill('running')
        const paused = Array(animations).fill('paused')
        await expect.poll(async () => (await glows(page))[0].states).toEqual(running)
        await expect.poll(async () => (await glows(page))[4].states).toEqual(paused)
        expect(new Set((await glows(page)).flatMap((g) => g.moves))).toEqual(new Set(['translate', 'opacity']))
        // To the last glow itself: the page scrolls, not the clipped layer it sits in.
        await page.locator('[data-ambient] > div').nth(4).evaluate((glow) => window.scrollBy({ top: glow.getBoundingClientRect().top, behavior: 'instant' }))
        await expect.poll(async () => (await glows(page))[4].states).toEqual(running)
        await expect.poll(async () => (await glows(page))[0].states).toEqual(paused)
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1440)
      })
    })

    test('holds still under reduced motion', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(path)
      await expect(page.locator('[data-ambient] > div')).toHaveCount(count)
      for (const glow of await glows(page)) expect(glow.states).toEqual([])
    })
  })
}
