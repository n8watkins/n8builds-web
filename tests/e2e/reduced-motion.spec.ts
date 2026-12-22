import { test, expect, type Page } from '@playwright/test'

/**
 * prefers-reduced-motion is honored: no endless animation, no auto-advancing
 * carousels, and marquees show their items once instead of a frozen track.
 * The no-preference cases guard against the opposite regression.
 */

const runningInfiniteAnimations = (page: Page) =>
  page.evaluate(
    () =>
      document
        .getAnimations()
        .filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations === Infinity).length
  )

const htmlScrollBehavior = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)

const scrollYNextFrame = (page: Page) =>
  page.evaluate(() => new Promise<number>((resolve) => requestAnimationFrame(() => resolve(window.scrollY))))

test.describe('reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } })

  for (const path of ['/', '/loadout']) {
    test(`${path} runs no infinite animations`, { tag: '@cross-browser' }, async ({ page }) => {
      await page.goto(path)
      await expect(page.locator('h1').first()).toBeVisible()
      expect(await runningInfiniteAnimations(page)).toBe(0)
    })
  }

  test('marquees list each item once', { tag: '@cross-browser' }, async ({ page }) => {
    // The homepage's AI kit (the only marquee since /loadout dropped its own).
    await page.goto('/')
    await expect(page.locator('[data-dino-panel]').getByText('Claude Code', { exact: true })).toHaveCount(1)
  })

  test('scrolling jumps instead of animating', { tag: ['@cross-browser', '@smoke'] }, async ({ page }) => {
    // Landing mid-page (as from a /#featured link) shows the button without
    // any further scrolling.
    await page.goto('/#featured')
    expect(await htmlScrollBehavior(page)).toBe('auto')

    await page.getByRole('button', { name: 'Scroll to top of page' }).click()
    // A smooth scroll would still be on its way up a frame later.
    expect(await scrollYNextFrame(page)).toBe(0)
  })
})

test.describe('motion allowed', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } })

  test('anchor scrolling is smooth', { tag: '@cross-browser' }, async ({ page }) => {
    await page.goto('/')
    expect(await htmlScrollBehavior(page)).toBe('smooth')
  })

  test('marquees scroll a repeated track', { tag: '@cross-browser' }, async ({ page }) => {
    await page.goto('/')
    // The server sends one copy of the items; hydration adds the loop's copies.
    await expect
      .poll(() => page.locator('[data-dino-panel]').getByText('Claude Code', { exact: true }).count())
      .toBeGreaterThan(1)
    // Check the marquee tracks themselves, not just "some infinite animation":
    // pulses elsewhere kept a page-wide count passing while every marquee had
    // an invalid animation (animation-name: none) and stood still.
    // In view: loops off screen hold still on purpose (lib/offscreenAnimations.ts).
    await page.locator('[data-dino-panel]').first().scrollIntoViewIfNeeded()
    const tracks = () =>
      page.locator('.animate-marquee').evaluateAll((els) =>
        els
          .filter((el) => {
            const r = el.getBoundingClientRect()
            return r.bottom > 0 && r.top < window.innerHeight && r.width > 0
          })
          .map((el) => ({
            name: getComputedStyle(el).animationName,
            running: el.getAnimations().some((a) => a.playState === 'running'),
          }))
      )
    await expect.poll(async () => (await tracks()).length).toBeGreaterThan(0)
    await expect.poll(tracks).toEqual((await tracks()).map(() => ({ name: 'marquee', running: true })))
  })
})

/**
 * Reduced motion must not leave a freshly shown subtree `hidden` for a few frames.
 * `visibility` is inherited, and the old global rule gave every element a near-instant transition
 * of every property, so showing a container hidden with `invisible` ran a visibility transition
 * down each level of it. On a slow device its links and buttons stayed hidden for up to a second,
 * and WebKit dropped keyboard focus from them (the build log's card, 2026-12-02). Measured with no
 * load needed: the frame the container's class changes and the three after it, every control in it
 * must already compute `visibility: visible` (the old rule left some hidden on every engine).
 */
test.describe('reduced motion: shown means focusable at once', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } })

  /** Arm a watcher on `container`; it records, in each of the first frames after its `class` changes, how many controls inside compute a visibility other than visible. */
  const arm = (page: Page, container: string, selector = 'a[href], button') =>
    page.locator(container).evaluate((el, selector) => {
      const seen = { frames: 0, hidden: 0, controls: 0 }
      ;(window as unknown as { __shown: typeof seen }).__shown = seen
      const look = () => {
        const controls = [...el.querySelectorAll<HTMLElement>(selector)]
        seen.controls = Math.max(seen.controls, controls.length)
        seen.hidden = Math.max(
          seen.hidden,
          controls.filter((c) => getComputedStyle(c).visibility !== 'visible').length
        )
        seen.frames += 1
      }
      let started = false
      new MutationObserver(() => {
        if (started) return
        started = true
        look()
        let left = 3
        requestAnimationFrame(function frame() {
          look()
          if (--left > 0) requestAnimationFrame(frame)
        })
      }).observe(el, { attributes: true, attributeFilter: ['class'] })
    }, selector)

  const result = async (page: Page) => {
    await expect
      .poll(() =>
        page.evaluate(() => (window as unknown as { __shown: { frames: number } }).__shown.frames)
      )
      .toBe(4)
    return page.evaluate(
      () => (window as unknown as { __shown: { hidden: number; controls: number } }).__shown
    )
  }

  test(
    "the navbar's phone menu is focusable the frame it opens",
    { tag: '@cross-browser' },
    async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 800 })
      await page.goto('/')
      await expect(page.getByRole('button', { name: 'Menu' })).toBeVisible()
      await arm(page, '#mobile-menu')
      await page.getByRole('button', { name: 'Menu' }).click()
      const seen = await result(page)
      expect(seen.controls).toBeGreaterThan(3)
      expect(seen.hidden).toBe(0)
      // And a control in it takes focus, and keeps it.
      const link = page.locator('#mobile-menu a[href]').first()
      await link.focus()
      await expect(link).toBeFocused()
    }
  )

  test(
    "the navbar's Lab menu is focusable the frame it opens",
    { tag: '@cross-browser' },
    async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 })
      await page.goto('/')
      const lab = page
        .getByRole('navigation', { name: 'Primary' })
        .getByRole('link', { name: /^Lab/ })
      await expect(lab).toBeVisible()
      await arm(page, 'nav[aria-label="Primary"] a[aria-haspopup] + div')
      // Focusing the link opens the menu (components/layout/Navbar.tsx).
      await lab.focus()
      const seen = await result(page)
      expect(seen.controls).toBeGreaterThan(1)
      expect(seen.hidden).toBe(0)
    }
  )

  test(
    "a build page's stack tab is focusable the frame it is picked",
    { tag: '@cross-browser' },
    async ({ page }) => {
      await page.goto('/builds/openping')
      const tabs = page.getByRole('tablist', { name: 'Layers' }).getByRole('tab')
      await expect(tabs.nth(1)).toBeVisible()
      const second = await tabs.nth(1).getAttribute('aria-controls')
      // The panels hold cards, not always links, so look at every element in it.
      await arm(page, `[id="${second}"]`, '*')
      await tabs.nth(1).click()
      const seen = await result(page)
      expect(seen.controls).toBeGreaterThan(5)
      expect(seen.hidden).toBe(0)
    }
  )

  test(
    "the build log's feed is focusable the frame a shared filter shows it",
    { tag: '@cross-browser' },
    async ({ page }) => {
      // A shared filtered link hides the prerendered feed (`invisible`, through <html data-log-filtered>)
      // until the filter applies; the frame the mark goes, every link and button in it must be visible.
      await page.addInitScript(() => {
        const seen = { frames: 0, hidden: 0, controls: 0 }
        ;(window as unknown as { __shown: typeof seen }).__shown = seen
        const look = () => {
          const feed = document.querySelector('[class*="data-log-filtered"]')
          const controls = [...(feed?.querySelectorAll<HTMLElement>('a[href], button') ?? [])]
          seen.controls = Math.max(seen.controls, controls.length)
          seen.hidden = Math.max(
            seen.hidden,
            controls.filter((c) => getComputedStyle(c).visibility !== 'visible').length
          )
          seen.frames += 1
        }
        let started = false
        new MutationObserver(() => {
          if (started || document.documentElement.hasAttribute('data-log-filtered')) return
          started = true
          look()
          let left = 3
          requestAnimationFrame(function frame() {
            look()
            if (--left > 0) requestAnimationFrame(frame)
          })
          // The script runs before <html> exists, so watch the document.
        }).observe(document, {
          attributes: true,
          subtree: true,
          attributeFilter: ['data-log-filtered'],
        })
      })
      await page.goto('/builds?kind=extensions')
      const seen = await result(page)
      expect(seen.controls).toBeGreaterThan(3)
      expect(seen.hidden).toBe(0)
    }
  )
})
