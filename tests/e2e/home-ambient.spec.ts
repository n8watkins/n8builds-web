import { test, expect, type Page } from '@playwright/test'

/**
 * The homepage's moving background (owner, 2026-12-23: "some movement in the
 * background in general"; components/DriftingGlows.tsx): soft glows drift and
 * shift color, a glow off screen holds still, and under reduced motion
 * nothing moves.
 */

const COUNT = 6
const RUNNING = ['running', 'running', 'running']
const PAUSED = ['paused', 'paused', 'paused']

/** Each glow's animations, its second color's included. */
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

for (const [name, viewport] of [['desktop', { width: 1440, height: 900 }], ['phone', { width: 390, height: 844 }]] as const) {
  test.describe(`the homepage's moving background, ${name}`, () => {
    test.use({ viewport, contextOptions: { reducedMotion: 'no-preference' } })

    test('moves on screen only, by transform and opacity alone, and never widens the page', async ({ page }) => {
      await page.goto('/')
      await expect(page.locator('[data-ambient] > div')).toHaveCount(COUNT)
      // The last glow in the list is the one beside the hero.
      await expect.poll(async () => (await glows(page))[COUNT - 1].states).toEqual(RUNNING)
      await expect.poll(async () => (await glows(page))[4].states).toEqual(PAUSED)
      expect(new Set((await glows(page)).flatMap((g) => g.moves))).toEqual(new Set(['translate', 'opacity']))
      // To the glow itself: the page scrolls, not the clipped layer it sits in.
      await page.locator('[data-ambient] > div').nth(4).evaluate((glow) => window.scrollBy({ top: glow.getBoundingClientRect().top, behavior: 'instant' }))
      await expect.poll(async () => (await glows(page))[4].states).toEqual(RUNNING)
      await expect.poll(async () => (await glows(page))[COUNT - 1].states).toEqual(PAUSED)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width)
    })
  })
}

test('the moving background holds still under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('[data-ambient] > div')).toHaveCount(COUNT)
  for (const glow of await glows(page)) expect(glow.states).toEqual([])
})
