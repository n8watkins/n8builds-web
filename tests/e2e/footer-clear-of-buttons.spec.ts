import { test, expect } from '@playwright/test'

/**
 * At the very bottom of a page, nothing in the footer sits under the floating buttons:
 * back to top (bottom right, every page) and the homepage's Sections button (bottom left).
 * Owner report, 2026-12-17, on a phone.
 */

test.use({ viewport: { width: 390, height: 844 }, contextOptions: { reducedMotion: 'reduce' } })

for (const path of ['/', '/blog']) {
  test(`${path}: the footer's last link and copyright are clear of the floating buttons at the bottom`, { tag: '@smoke' }, async ({ page }) => {
    await page.goto(path)
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
    // The back-to-top and Sections buttons are the homepage's; /blog has none, and must stay clear all the same.
    const top = page.locator('button[aria-label="Scroll to top of page"]')
    if (path === '/') await expect(top).toBeVisible()
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 400)))

    const footer = page.locator('footer[data-site-footer]')
    const targets = [
      footer.getByText('© 2026 n8builds.dev. All rights reserved.'),
      footer.getByRole('link', { name: 'GitHub' }).last(),
      footer.locator('nav[aria-label="Sitemap"] a, nav[aria-label="Sitemap"] button').last(),
      footer.locator('span', { hasText: /^n8builds$/ }),
    ]
    const buttons = path === '/' ? [top, page.getByTestId('home-sidebar-button')] : []

    for (const button of buttons) {
      const b = await button.boundingBox()
      expect(b).not.toBeNull()
      for (const target of targets) {
        const t = await target.boundingBox()
        expect(t, 'footer item is rendered').not.toBeNull()
        const overlaps = t!.x < b!.x + b!.width && t!.x + t!.width > b!.x && t!.y < b!.y + b!.height && t!.y + t!.height > b!.y
        expect(overlaps, `${await target.innerText()} overlaps a floating button`).toBe(false)
      }
    }
  })
}

test('the back-to-top button uses the dark navy surface with the cyan accent and a 44px target', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => window.scrollTo({ top: 1200, behavior: 'instant' }))
  const top = page.locator('button[aria-label="Scroll to top of page"]')
  await expect(top).toBeVisible()
  const box = await top.boundingBox()
  expect(box!.width).toBeGreaterThanOrEqual(44)
  expect(box!.height).toBeGreaterThanOrEqual(44)
  // Same surface as the Sections button (#0a1122); the cyan accent is Tailwind's cyan-300.
  await expect(top).toHaveCSS('background-color', 'rgb(10, 17, 34)')
  await expect(top).toHaveClass(/\btext-cyan-300\b/)
})

for (const size of [
  { width: 390, height: 844 },
  { width: 320, height: 568 },
]) {
  test(`${size.width}px: every footer link and the home page's two stand-alone links are at least 44px tall, and nothing scrolls sideways`, async ({
    page,
  }) => {
    await page.setViewportSize(size)
    await page.goto('/')
    const footerLinks = page.locator('footer[data-site-footer] nav[aria-label="Sitemap"] a, footer[data-site-footer] nav[aria-label="Sitemap"] button')
    const standAlone = [page.getByRole('link', { name: /^See all upcoming/ }), page.getByRole('link', { name: /^See my dev setup/ })]
    const count = await footerLinks.count()
    expect(count).toBeGreaterThanOrEqual(15)
    const targets = [...(await footerLinks.all()), ...standAlone]
    for (const target of targets) {
      await target.scrollIntoViewIfNeeded()
      const box = await target.boundingBox()
      expect(box, 'rendered').not.toBeNull()
      // To a hundredth of a pixel: far down the page Firefox measures a 44px box as 43.99997px.
      expect(Math.round(box!.height * 100) / 100, `${(await target.innerText()).trim()} is tall enough to tap`).toBeGreaterThanOrEqual(44)
    }
    // Neighbouring links in a column do not overlap.
    const boxes = await Promise.all((await footerLinks.all()).map((l) => l.boundingBox()))
    for (let i = 1; i < boxes.length; i++) {
      const a = boxes[i - 1]!
      const b = boxes[i]!
      if (Math.abs(a.x - b.x) < 2) expect(b.y, 'next link starts below the previous one').toBeGreaterThanOrEqual(a.y + a.height - 0.5)
    }
    // The email address, the widest line, stays inside its own column.
    const email = (await page.locator('footer[data-site-footer] nav[aria-label="Sitemap"] a[href^="mailto:"]').boundingBox())!
    const nextColumn = (await page.locator('footer[data-site-footer] nav[aria-label="Sitemap"] > div').nth(3).boundingBox())!
    expect(email.x + email.width, 'the email address clears the next column').toBeLessThanOrEqual(nextColumn.x - 8)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  })
}
