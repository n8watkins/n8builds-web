import { test, expect, type Locator, type Page } from '@playwright/test'
import { ALL_SOCIALS, SOCIALS, STREAMING_LABELS, isExternal } from '../../data/socials'

/** A social's accessible name: an outside one also says it opens a new tab (round 7, 2026-11-09). */
const named = (s: { label: string; href: string }) => (isExternal(s.href) ? `${s.label} (opens in a new tab)` : s.label)

/**
 * The social links (data/socials.ts) in the site footer: the owner's order, and
 * only the enabled ones. The homepage's contact card, which listed them too, is
 * now the contact panel (2026-12-16), which keeps the card's words but not the row.
 */

const footerSocials = (page: Page) => page.locator('footer').last().getByRole('navigation', { name: 'Footer social media links' })

const labels = (nav: Locator) => nav.getByRole('link').evaluateAll((as) => as.map((a) => a.getAttribute('aria-label')))

/** The contact panel, opened from its address. */
async function openPanel(page: Page) {
  await page.goto('/#contact')
  const panel = page.getByRole('dialog', { name: /Want to work together/ })
  await expect(panel).toBeVisible({ timeout: 15_000 }) // once the page hydrates and fetches the panel
  return panel
}

test('the footer lists the enabled socials in order', { tag: '@smoke' }, async ({ page }) => {
  await page.goto('/')
  const nav = footerSocials(page)
  await nav.scrollIntoViewIfNeeded()
  expect(await labels(nav)).toEqual(SOCIALS.map(named))
  for (const s of SOCIALS) {
    await expect(nav.getByRole('link', { name: named(s), exact: true })).toHaveAttribute('href', s.href)
  }
  // Hidden links (not enabled, or streaming while it is not shown) are nowhere in the row.
  for (const s of ALL_SOCIALS.filter((x) => !SOCIALS.includes(x))) {
    await expect(nav.getByRole('link', { name: named(s), exact: true })).toHaveCount(0)
  }
})

test('the footer socials are on every page', async ({ page }) => {
  await page.goto('/privacy')
  expect(await labels(footerSocials(page))).toEqual(SOCIALS.map(named))
})

test('the contact panel says it briefly: a message, Tech for Pros, and only the enabled streaming links', async ({ page, isMobile }) => {
  const card = await openPanel(page)
  // Short since 2026-11-08: no "Hiring, have a project..." and no build log line. A phone's sheet
  // leaves the intro out so it fits without scrolling (owner, 2026-12-17, #389).
  await expect(card.getByText('This goes straight to my inbox.', { exact: true })).toBeVisible({ visible: !isMobile })
  await expect(card).not.toContainText('Hiring, have a project')
  await expect(card).not.toContainText('Everything I ship lands in the')
  // The address stays in view, at the form's foot.
  await expect(card.getByRole('link', { name: 'contact@n8builds.dev' }).first()).toHaveAttribute('href', 'mailto:contact@n8builds.dev')
  // A streaming link only once streaming starts.
  for (const s of ALL_SOCIALS.filter((x) => STREAMING_LABELS.includes(x.label))) {
    await expect(card.locator('p').getByRole('link', { name: new RegExp(`^${s.label} \\(opens`) })).toHaveCount(SOCIALS.includes(s) ? 1 : 0)
  }
  if (!SOCIALS.some((s) => STREAMING_LABELS.includes(s.label))) {
    await expect(card).not.toContainText('Watch me build live')
  }
})

for (const width of [375, 320]) {
  test.describe(`at ${width}px`, () => {
    test.use({ viewport: { width, height: 800 } })

    test('nothing in the contact panel is cut off at the right edge', { tag: width === 320 ? '@cross-browser' : [] }, async ({ page }) => {
      const card = await openPanel(page)
      // The panel clips sideways, so a too-wide child would be hidden, not scrolled.
      const overflow = await card.evaluate((panel) => {
        const right = panel.getBoundingClientRect().right
        return [...panel.querySelectorAll('p, h2, h3, a, input, select, textarea, button')]
          .filter((el) => el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().right > right + 0.5)
          .map((el) => el.textContent?.trim().slice(0, 40) || el.tagName)
      })
      expect(overflow).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    })
  })
}
