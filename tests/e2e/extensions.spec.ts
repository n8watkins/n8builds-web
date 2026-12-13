import { test, expect, type Page } from '@playwright/test'

/**
 * The homepage's Chrome extensions showcase (components/sections/ExtensionsCarousel.tsx).
 * On desktop: three tabs that auto-cycle, each readable as a real option (no
 * fading or blurring the inactive ones), the active one marked by its border,
 * glow and timer bar. Hover or focus picks a tab and holds the cycle; under
 * reduced motion it never cycles. On phones the three simply stack.
 */

const NAMES = ['VoiceDock', 'TubeVault', 'TL;DW']
const CYCLE_MS = 5000

async function openShowcase(page: Page) {
  await page.goto('/')
  const section = page.locator('#extensions')
  await section.scrollIntoViewIfNeeded()
  const tabs = section.getByRole('tablist', { name: 'Chrome extensions' }).getByRole('tab')
  await expect(tabs).toHaveCount(3)
  return { section, tabs }
}

const activePanelHeading = (page: Page) => page.locator('#extensions [role="tabpanel"]:not([aria-hidden="true"]) h3')

test.describe('desktop', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  test.describe('with reduced motion', () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' } })

    test('the tabs are real, readable options and the active one stands out without dimming the rest', async ({ page }) => {
      const { tabs } = await openShowcase(page)
      for (const [i, name] of NAMES.entries()) await expect(tabs.nth(i)).toContainText(name)
      await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'true')
      await expect(activePanelHeading(page)).toHaveText('VoiceDock')

      for (let i = 0; i < 3; i++) {
        const style = await tabs.nth(i).evaluate((el) => {
          const s = getComputedStyle(el)
          const [name, tagline] = el.querySelectorAll('p')
          const icon = el.querySelector('img')!.getBoundingClientRect()
          return {
            opacity: s.opacity,
            filter: s.filter,
            nameSize: parseFloat(getComputedStyle(name).fontSize),
            taglineSize: parseFloat(getComputedStyle(tagline).fontSize),
            taglineFont: getComputedStyle(tagline).fontFamily,
            iconSize: icon.width,
            height: el.getBoundingClientRect().height,
          }
        })
        expect(style.opacity, `tab ${i} opacity`).toBe('1')
        expect(style.filter, `tab ${i} filter`).toBe('none')
        expect(style.nameSize).toBeGreaterThanOrEqual(18)
        expect(style.taglineSize).toBeGreaterThanOrEqual(14)
        expect(style.taglineFont).not.toMatch(/mono/i)
        expect(style.iconSize).toBe(32)
        expect(style.height).toBeGreaterThanOrEqual(24)
      }

      // The active tab is set apart by its border colour, not by fading the others.
      const borders = await tabs.evaluateAll((els) => els.map((el) => getComputedStyle(el).borderTopColor))
      expect(borders[0]).not.toBe(borders[1])
      expect(borders[1]).toBe(borders[2])
    })

    test('it never cycles, and the timer bar shows full instead of filling', { tag: '@cross-browser' }, async ({ page }) => {
      const { tabs } = await openShowcase(page)
      await page.mouse.move(0, 0)
      await page.waitForTimeout(CYCLE_MS + 1000)
      await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'true')
      await expect(tabs.nth(0).locator('[data-progress]')).toHaveCSS('animation-name', 'none')
    })

    test('the keyboard moves between tabs with the arrow keys, Home and End', { tag: ['@cross-browser', '@smoke'] }, async ({ page }) => {
      const { tabs } = await openShowcase(page)
      // Only the active tab is in the tab order.
      await expect(tabs.nth(0)).toHaveAttribute('tabindex', '0')
      await expect(tabs.nth(1)).toHaveAttribute('tabindex', '-1')
      await tabs.nth(0).focus()
      await page.keyboard.press('ArrowRight')
      await expect(tabs.nth(1)).toBeFocused()
      await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true')
      await expect(activePanelHeading(page)).toHaveText('TubeVault')
      await page.keyboard.press('End')
      await expect(tabs.nth(2)).toBeFocused()
      await expect(activePanelHeading(page)).toHaveText('TL;DW')
      await page.keyboard.press('ArrowRight')
      await expect(tabs.nth(0)).toBeFocused()
      await page.keyboard.press('ArrowLeft')
      await expect(tabs.nth(2)).toBeFocused()
      await page.keyboard.press('Home')
      await expect(tabs.nth(0)).toBeFocused()
      // Tab leaves the tablist for the tabs' star links, then the active panel's links.
      for (const [i, name] of NAMES.entries()) {
        await page.keyboard.press('Tab')
        await expect(page.getByRole('link', { name: `Star ${name} on GitHub (opens in a new tab)` }).first()).toBeFocused()
        // Focusing a tab's star shows that extension.
        await expect(tabs.nth(i)).toHaveAttribute('aria-selected', 'true')
      }
      await tabs.nth(0).focus()
      for (let i = 0; i < NAMES.length + 1; i++) await page.keyboard.press('Tab')
      await expect(page.locator('#extensions [role="tabpanel"]:not([aria-hidden="true"]) a').first()).toBeFocused()
      // Each tab names its panel.
      const panel = page.locator(`#${await tabs.nth(0).getAttribute('aria-controls')}`)
      await expect(panel).toHaveAttribute('role', 'tabpanel')
      await expect(panel).toHaveAttribute('aria-labelledby', (await tabs.nth(0).getAttribute('id'))!)
    })
  })

  test('each tab shows a star control with its repo star count, beside the tab, not inside it', { tag: '@smoke' }, async ({ page }) => {
    const { section, tabs } = await openShowcase(page)
    for (const [i, name] of NAMES.entries()) {
      // No link inside a tab: a link in a button is invalid, and the tab would lose its click target.
      await expect(tabs.nth(i).locator('a')).toHaveCount(0)
      const star = section.locator('[data-tab-star]').nth(i)
      await expect(star).toBeVisible()
      await expect(star).toHaveAccessibleName(`Star ${name} on GitHub (opens in a new tab)`)
      await expect(star).toHaveAttribute('href', /^https:\/\/github\.com\/n8watkins\//)
      await expect(star).toHaveAttribute('target', '_blank')
      // It sits in its own tab's box.
      const [tab, box] = await Promise.all([tabs.nth(i).boundingBox(), star.boundingBox()])
      expect(box!.x).toBeGreaterThan(tab!.x)
      expect(box!.x + box!.width).toBeLessThanOrEqual(tab!.x + tab!.width)
      expect(box!.y + box!.height).toBeLessThanOrEqual(tab!.y + tab!.height)
    }
    // The E2E fixture gives VoiceDock 48 stars and the others none (lib/github-stars.ts): a count, or "Star".
    await expect(section.locator('[data-tab-star="voicedock"] [data-stars]')).toHaveText('48')
    await expect(section.locator('[data-tab-star="tubevault"] [data-stars]')).toHaveCount(0)
    await expect(section.locator('[data-tab-star="tubevault"]')).toContainText(/Star$/)
    // Pointing at a tab's star shows that extension.
    await section.locator('[data-tab-star="tldw"]').hover()
    await expect(tabs.nth(2)).toHaveAttribute('aria-selected', 'true')
  })

  test.describe('with motion', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } })

    test('it auto-advances, and hovering a tab picks it and holds the cycle', { tag: '@cross-browser' }, async ({ page }) => {
      test.setTimeout(90_000)
      const { section, tabs } = await openShowcase(page)
      // A tab with a clip holds for one loop of it (round 7 of 2026-11-09), at least CYCLE_MS.
      const hold = async (i: number) => {
        const clip = section.locator(`#${await tabs.nth(i).getAttribute('aria-controls')} [data-clip-ms]`)
        return Math.max(CYCLE_MS, (await clip.count()) ? Number(await clip.getAttribute('data-clip-ms')) : 0)
      }
      await page.mouse.move(0, 0)
      await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true', { timeout: (await hold(0)) + 2000 })
      await expect(activePanelHeading(page)).toHaveText('TubeVault')

      await tabs.nth(2).hover()
      await expect(tabs.nth(2)).toHaveAttribute('aria-selected', 'true')
      await page.waitForTimeout(CYCLE_MS + 1000)
      await expect(tabs.nth(2)).toHaveAttribute('aria-selected', 'true')

      // Reading the detail panel holds it too.
      await activePanelHeading(page).hover()
      await page.waitForTimeout(CYCLE_MS + 1000)
      await expect(tabs.nth(2)).toHaveAttribute('aria-selected', 'true')

      // Leaving the showcase resumes the cycle.
      await page.mouse.move(0, 0)
      await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'true', { timeout: (await hold(2)) + 2000 })
    })

    test("a clip's tab holds for the whole clip, only the shown clip plays, and it starts over when shown again", async ({ page }) => {
      test.setTimeout(60_000)
      const { section, tabs } = await openShowcase(page)
      await page.mouse.move(0, 0)
      const clipMs = Number(await section.locator('#ext-panel-voicedock [data-clip-ms]').getAttribute('data-clip-ms'))
      expect(clipMs).toBeGreaterThan(CYCLE_MS)
      const video = (slug: string) => section.locator(`#ext-panel-${slug} video`)
      await expect.poll(() => video('voicedock').evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0)).toBe(true)
      // Still on VoiceDock after the old 5s cycle.
      await page.waitForTimeout(CYCLE_MS + 1000)
      await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'true')
      // TL;DW's hidden clip waits, paused.
      expect(await video('tldw').evaluate((v: HTMLVideoElement) => v.paused)).toBe(true)
      // Shown, it plays from the start; VoiceDock's pauses.
      await tabs.nth(2).hover()
      await expect.poll(() => video('tldw').evaluate((v: HTMLVideoElement) => !v.paused)).toBe(true)
      expect(await video('tldw').evaluate((v: HTMLVideoElement) => v.currentTime)).toBeLessThan(2)
      await expect.poll(() => video('voicedock').evaluate((v: HTMLVideoElement) => v.paused)).toBe(true)
      await tabs.nth(0).hover()
      await expect.poll(() => video('voicedock').evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime < 2)).toBe(true)
    })

    test('focus anywhere in the showcase holds the cycle, so a focused link never disappears', { tag: '@cross-browser' }, async ({ page }) => {
      const { tabs } = await openShowcase(page)
      await page.mouse.move(0, 0)
      await tabs.nth(0).focus()
      // Past the three tabs' star links (2026-12-12), the last of which shows TL;DW, to its
      // panel's first control: its clip's pause button (2026-11-09).
      for (let i = 0; i < NAMES.length + 1; i++) await page.keyboard.press('Tab')
      const link = page.locator('#extensions [role="tabpanel"]:not([aria-hidden="true"]) :is(a, button)').first()
      await expect(link).toBeFocused()
      await page.waitForTimeout(CYCLE_MS + 1000)
      await expect(tabs.nth(2)).toHaveAttribute('aria-selected', 'true')
      await expect(link).toBeFocused()
    })
  })
})

test.describe('phones', () => {
  test.use({ viewport: { width: 375, height: 800 }, contextOptions: { reducedMotion: 'reduce' } })

  test('the three extensions stack, each with its readable subtitle, and no tabs show', { tag: '@cross-browser' }, async ({ page }) => {
    await page.goto('/')
    const section = page.locator('#extensions')
    await section.scrollIntoViewIfNeeded()
    await expect(section.getByRole('tablist')).toBeHidden()
    const headings = section.locator('h3:visible')
    await expect(headings).toHaveText(['Chrome Extensions', ...NAMES])
    const first = headings.nth(1)
    const tagline = first.locator('xpath=following-sibling::p[1]')
    await expect(tagline).toHaveCSS('font-size', '14px')
    // Nothing spills sideways.
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  })
})

test("an extension's screenshot opens its own page, not GitHub a second time", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/')
  const section = page.locator('#extensions')
  // Only TubeVault still has a screenshot (VoiceDock and TL;DW have clips since 2026-11-09).
  for (const name of NAMES.filter((n) => n === 'TubeVault')) {
    // By attribute: the showcase shows one extension at a time, so the others are out of the role tree.
    const link = section.locator(`a[aria-label="${name}: full story"]`).first()
    await expect(link).toBeAttached()
    await expect(link).toHaveAttribute('href', /^\/builds\//)
    await expect(link).not.toHaveAttribute('target', '_blank')
  }
  await expect(section.locator('a[href^="https://github.com"]:has(img)')).toHaveCount(0)
})

test('VoiceDock and TL;DW show a short muted clip of themselves in use, not a still (2026-11-09)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/')
  const section = page.locator('#extensions')
  for (const name of ['VoiceDock', 'TL;DW']) {
    const clip = section.locator(`[data-tour] video[aria-label^="A short clip of ${name} in use"]`)
    await expect(clip.first()).toBeAttached()
    await expect(clip.first()).toHaveAttribute('loop', '')
    await expect(section.locator(`a[aria-label="${name}: full story"]`)).toHaveCount(0)
  }
})
