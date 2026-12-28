import { test, expect, type Page } from '@playwright/test'
import { newestUpdates } from '../../data/updates'

/**
 * "Recent updates" (owner, 2026-12-27; components/sections/RecentUpdates.tsx), on its preview,
 * /preview/updates: the newest games and projects between "What I'm working on" and the build log.
 * / doesn't have it until the owner has looked.
 */

const shown = newestUpdates()
const section = (page: Page) => page.getByRole('region', { name: 'Recent updates' })

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
})

test('lists the newest updates, each one link to the thing itself', async ({ page }) => {
  await page.goto('/preview/updates')
  const links = section(page).getByRole('link')
  await expect(links).toHaveCount(shown.length)
  for (const [i, update] of shown.entries()) {
    const link = links.nth(i)
    await expect(link).toHaveAttribute('href', update.href)
    await expect(link.getByRole('heading', { level: 4, name: update.title })).toBeVisible()
    await expect(link.getByText(update.action, { exact: true })).toBeVisible()
    // Another site opens beside this one; a page of this site opens in place.
    if (update.href.startsWith('/')) await expect(link).not.toHaveAttribute('target', '_blank')
    else {
      await expect(link).toHaveAttribute('target', '_blank')
      await expect(link).toHaveAttribute('rel', /noopener/)
    }
  }
})

test('every picture loads', async ({ page }) => {
  await page.goto('/preview/updates')
  await section(page).scrollIntoViewIfNeeded()
  const pictures = section(page).locator('img')
  await expect(pictures).toHaveCount(shown.length)
  for (let i = 0; i < shown.length; i++) {
    await pictures.nth(i).scrollIntoViewIfNeeded()
    await expect.poll(() => pictures.nth(i).evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true)
  }
})

for (const { width, height, columns } of [
  { width: 320, height: 640, columns: 1 },
  { width: 390, height: 844, columns: 1 },
  { width: 768, height: 1024, columns: 3 },
  { width: 1440, height: 900, columns: 3 },
]) {
  test(`${width}px: ${columns === 1 ? 'rows' : 'cards side by side, their last lines level'}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/preview/updates')
    const boxes = await section(page)
      .getByRole('link')
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect()).map((r) => ({ x: r.x, y: r.y + scrollY, right: r.right, bottom: r.bottom + scrollY })))
    expect(new Set(boxes.map((b) => Math.round(b.y))).size).toBe(columns === 1 ? boxes.length : 1)
    for (const b of boxes) {
      expect(b.x).toBeGreaterThanOrEqual(0)
      expect(b.right).toBeLessThanOrEqual(width)
    }
    // On an everyday phone all three fit one screen; the smallest needs a little more.
    if (columns === 1) expect(boxes.at(-1)!.bottom - boxes[0].y).toBeLessThanOrEqual(width < 360 ? height * 1.1 : height * 0.7)
    else {
      const actions = await Promise.all(shown.map((u) => section(page).getByText(u.action, { exact: true }).boundingBox()))
      const feet = actions.map((b) => Math.round(b!.y + b!.height))
      expect(Math.max(...feet) - Math.min(...feet)).toBeLessThanOrEqual(1)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  })
}

test('it sits between what I am working on and the build log, in the page and in the sidebar', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the sidebar is for desktop widths')
  await page.setViewportSize({ width: 1920, height: 1000 })
  await page.goto('/preview/updates')
  const order = await page.evaluate(() => [...document.querySelectorAll('#now, #updates, #build-log')].map((el) => el.id))
  expect(order).toEqual(['now', 'updates', 'build-log'])

  const sidebar = page.getByTestId('home-sidebar')
  await expect(sidebar).toHaveAttribute('data-ready', '', { timeout: 20_000 })
  const row = sidebar.getByRole('link', { name: 'Recent updates' })
  await row.click()
  await expect(row).toHaveAttribute('aria-current', 'location')
  await expect(page.locator('#updates')).toBeInViewport()
})

test('the live home page does not have it yet', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#build-log')).toBeAttached()
  await expect(page.locator('#updates')).toHaveCount(0)
  await expect(page.locator('a[href="#updates"]')).toHaveCount(0)
})
