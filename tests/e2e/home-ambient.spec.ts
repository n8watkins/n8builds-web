import { test, expect, type Page } from '@playwright/test'

/**
 * The homepage's moving background (owner, 2026-12-23: "some movement in the
 * background in general"; components/DriftingGlows.tsx): soft glows drift and
 * shift color while the page keeps up, a glow off screen holds still, and
 * under reduced motion nothing moves.
 */

const COUNT = 6
const RUNNING = ['running', 'running']
const PAUSED = ['paused', 'paused']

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

/** Has the page see a frame every `ms`, however busy the machine running the test is (lib/keepsUp.ts reads the times). */
const framesEvery = (page: Page, ms: number) =>
  page.addInitScript((gap) => {
    const draw = window.requestAnimationFrame.bind(window)
    let last = 0
    let time = 0
    window.requestAnimationFrame = (callback) =>
      draw((now) => {
        if (now !== last) time += gap
        last = now
        callback(time)
      })
  }, ms)

for (const [name, viewport] of [['desktop', { width: 1440, height: 900 }], ['phone', { width: 390, height: 844 }]] as const) {
  test.describe(`the homepage's moving background, ${name}`, () => {
    test.use({ viewport, contextOptions: { reducedMotion: 'no-preference' } })

    test('moves on screen only, by transform and opacity alone, and never widens the page', async ({ page }) => {
      await framesEvery(page, 16)
      await page.goto('/')
      await expect(page.locator('[data-ambient] > div')).toHaveCount(COUNT)
      // The last glow in the list is the one beside the hero.
      // It takes 30 frames to decide, which a busy machine can draw slowly.
      await expect(page.locator('[data-ambient]')).toHaveAttribute('data-moving', '', { timeout: 20_000 })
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

test('the moving background holds still on a computer that cannot keep up', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await framesEvery(page, 50)
  await page.goto('/')
  await expect(page.locator('[data-ambient] > div')).toHaveCount(COUNT)
  // Past the 30 frames it takes to decide.
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        let left = 45
        const frame = () => (left-- > 0 ? requestAnimationFrame(frame) : resolve())
        frame()
      }),
  )
  await expect(page.locator('[data-ambient]')).not.toHaveAttribute('data-moving')
  for (const glow of await glows(page)) expect(glow.states).toEqual(PAUSED)
  // Away and back: what holds the page's loops off screen must not start them.
  const top = await page.evaluate(() => document.documentElement.scrollHeight)
  for (const y of [top, 0]) {
    await page.evaluate((to) => window.scrollTo({ top: to, behavior: 'instant' }), y)
    await page.waitForTimeout(500)
    for (const glow of await glows(page)) expect(glow.states).toEqual(PAUSED)
  }
})

test('the moving background holds still under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('[data-ambient] > div')).toHaveCount(COUNT)
  for (const glow of await glows(page)) expect(glow.states).toEqual([])
})
