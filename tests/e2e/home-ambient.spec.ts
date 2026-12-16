import { test, expect, type Page } from '@playwright/test'

/**
 * The ambient movement preview (owner, 2026-12-13: "some general, more
 * ambient movement in the page"): on /preview/sidebar the page's soft glows
 * (components/HomeEffects.tsx) drift slowly, a glow off screen holds still,
 * and under reduced motion nothing moves. The live home page keeps them still.
 */

/** Each glow's drift animations and whether they run, top to bottom. */
const glowStates = (page: Page) =>
  page.locator('[data-ambient] > div').evaluateAll((glows) =>
    glows.map((glow) => ({
      offscreen: glow.hasAttribute('data-offscreen'),
      states: glow.getAnimations().map((a) => a.playState),
    })),
  )

test.describe('the ambient glows', () => {
  test.use({ viewport: { width: 1440, height: 900 }, hasTouch: false })

  test.describe('with motion', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } })

    test('drift on the preview, and hold still off screen', async ({ page }) => {
      await page.goto('/preview/sidebar')
      await expect(page.locator('[data-ambient] > div')).toHaveCount(5)
      // The glow beside the hero is in view and moving; the one at the foot of the page is not.
      await expect.poll(async () => (await glowStates(page))[0]).toEqual({ offscreen: false, states: ['running', 'running'] })
      await expect.poll(async () => (await glowStates(page))[4]).toEqual({ offscreen: true, states: ['paused', 'paused'] })
      // Only translate and opacity move: nothing that makes the page lay out again.
      const properties = await page.locator('[data-ambient] > div').first().evaluate((glow) =>
        glow.getAnimations().flatMap((a) => (a.effect as KeyframeEffect).getKeyframes().flatMap((k) => Object.keys(k))),
      )
      expect(new Set(properties.filter((p) => !['offset', 'computedOffset', 'easing', 'composite'].includes(p)))).toEqual(new Set(['translate', 'opacity']))
      // Scrolled to the foot, that glow wakes and the first one rests.
      await page.locator('#get-in-touch').scrollIntoViewIfNeeded()
      await expect.poll(async () => (await glowStates(page))[4].states).toEqual(['running', 'running'])
      await expect.poll(async () => (await glowStates(page))[0].states).toEqual(['paused', 'paused'])
    })

    test('stay still on the live home page', async ({ page }) => {
      await page.goto('/')
      await expect(page.locator('main > div[aria-hidden] > div')).toHaveCount(5)
      await expect(page.locator('[data-ambient]')).toHaveCount(0)
      const animated = await page.locator('main > div[aria-hidden] > div').evaluateAll((glows) => glows.filter((g) => g.getAnimations().length).length)
      expect(animated).toBe(0)
    })
  })

  test.describe('with reduced motion', () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' } })

    test('do not move on the preview', async ({ page }) => {
      await page.goto('/preview/sidebar')
      await expect(page.locator('[data-ambient] > div')).toHaveCount(5)
      for (const glow of await glowStates(page)) expect(glow.states).toEqual([])
    })
  })
})
