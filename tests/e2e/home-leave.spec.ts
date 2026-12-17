import { test, expect, type Page } from '@playwright/test'

/**
 * Leaving the homepage quickly (owner, 2026-12-17: "we should be able to switch
 * away from the homepage quickly"). A tap on a homepage link took 4-9 s to
 * show the next page on a throttled phone while the same post opened from
 * /blog in about 1 s: dozens of looping animations, most of them main-thread
 * SVG animations off screen, kept every frame busy restyling the long page.
 *
 * Guards: off-screen loops hold still (lib/offscreenAnimations.ts), the closed
 * mobile menu's icons do too, and a tap on a N8's Notions post under a 4x
 * slower CPU shows the post well inside a budget with plenty of headroom.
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

  test('a N8\'s Notions post opens quickly on a slow phone CPU', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'CPU throttling needs the Chrome DevTools protocol')
    const cdp = await page.context().newCDPSession(page)
    await page.goto('/')
    const link = page.locator('#notions a[href^="/blog/"]').filter({ visible: true }).first()
    await link.scrollIntoViewIfNeeded()
    // Hydrated, and a moment for the viewport's prefetches, as a reader would take before tapping.
    await expect
      .poll(() => link.evaluate((el) => Object.keys(el).some((k) => k.startsWith('__reactProps$'))), { timeout: 15_000 })
      .toBe(true)
    await page.waitForTimeout(2_000)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    const started = Date.now()
    await link.click()
    // Measured on a Worker build, Pixel 7, 4x CPU and slow 4G: about 2 s after this change.
    // Here (no network throttling) it is faster still; 10 s fails only on the old busy page or worse.
    await expect(page.locator('#post-title')).toBeVisible({ timeout: 10_000 })
    const took = Date.now() - started
    test.info().annotations.push({ type: 'tap to post (ms)', description: String(took) })
    expect(took).toBeLessThan(10_000)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
  })
})
