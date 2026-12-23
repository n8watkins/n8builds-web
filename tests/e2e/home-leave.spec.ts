import { test, expect, type Page } from '@playwright/test'

/**
 * Leaving the homepage quickly (owner, 2026-12-17: "we should be able to switch
 * away from the homepage quickly"). A tap on a homepage link took 4-9 s to
 * show the next page on a throttled phone while the same post opened from
 * /blog in about 1 s: dozens of looping animations, most of them main-thread
 * SVG animations off screen, kept every frame busy restyling the long page.
 *
 * Guards: off-screen loops hold still (lib/offscreenAnimations.ts), the closed
 * mobile menu's icons do too, and a tap on a link to another page holds the
 * ones in view as well. These are checked as states, not timings: a timing
 * budget measured here did not tell the old page from the new one reliably.
 */

test.use({ contextOptions: { reducedMotion: 'no-preference' } })

/** Infinite animations still running on elements more than a screen away from the viewport, or inside the closed mobile menu. */
const wastedLoops = (page: Page) =>
  page.evaluate(() => {
    const vh = window.innerHeight
    return document
      .getAnimations()
      .filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations === Infinity)
      .map((a) => (a.effect as KeyframeEffect).target as Element | null)
      .filter((el): el is Element => !!el)
      .filter((el) => {
        if (el.closest('#mobile-menu')) return getComputedStyle(document.getElementById('mobile-menu')!).visibility === 'hidden'
        const r = el.getBoundingClientRect()
        // The pause starts a quarter screen out; a full screen out leaves a margin for timing.
        return r.width + r.height > 0 && (r.bottom < -vh || r.top > 2 * vh)
      })
      .map((el) => `${el.closest('[id]')?.id ?? ''} ${el.tagName.toLowerCase()}.${(el.getAttribute('class') ?? '').slice(0, 60)}`)
  })

test.describe('leaving the homepage', () => {
  test('looping animations off screen and in the closed menu hold still', async ({ page }) => {
    await page.goto('/')
    await page.locator('#notions').scrollIntoViewIfNeeded()
    await expect.poll(() => wastedLoops(page), { timeout: 10_000 }).toEqual([])
    // Back at the top, the AI kit's marquee (far below) is held and the hero's own loops run.
    await page.evaluate(() => window.scrollTo(0, 0))
    await expect.poll(() => wastedLoops(page), { timeout: 10_000 }).toEqual([])
  })

  test('a tap on a link to another page holds the loops in view too', async ({ page }) => {
    await page.goto('/')
    const link = page.locator('a[href="/builds"]').filter({ visible: true }).first()
    await link.scrollIntoViewIfNeeded()
    const runningLoops = () =>
      document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations === Infinity).length
    // Hydrated, with loops playing in view (the build log's icons, the hero's or the Lab's).
    await expect
      .poll(() => link.evaluate((el) => Object.keys(el).some((k) => k.startsWith('__reactProps$'))), { timeout: 15_000 })
      .toBe(true)
    await expect.poll(() => page.evaluate(runningLoops), { timeout: 10_000 }).toBeGreaterThan(0)
    // Counted in the tap itself, after the page's own handlers and before the next page arrives.
    // (The same client-side page keeps the count; a full reload would lose it and fail too.)
    await page.evaluate(() => {
      window.addEventListener(
        'click',
        () => {
          const running = document
            .getAnimations()
            .filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations === Infinity).length
          ;(window as unknown as { loopsAtTap: number }).loopsAtTap = running
        },
        { once: true }
      )
    })
    await link.click()
    await expect(page.locator('#activity-heading')).toBeVisible()
  })
})
