import { test, expect } from '@playwright/test'

/**
 * The slimmer Lab on the preview at /preview/sidebar (owner, 2026-12-13): Featured
 * as half-height cards with the same three actions, and What's cookin' as three
 * rows with "Join the waitlist" and "See all" to /upcoming. The live homepage
 * keeps the full Lab (lab.spec.ts).
 */

test.use({ contextOptions: { reducedMotion: 'reduce' } })

const PRIMARY: Record<string, [RegExp, string]> = {
  OpenPing: [/^Check it out/, 'https://openping.n8builds.dev'],
  Solara: [/^Find your sun window/, 'https://solara-uv.web.app/app/'],
}

test.beforeEach(async ({ page }) => {
  await page.goto('/preview/sidebar')
})

test('keeps the Lab part ids the sidebar spies on', async ({ page }) => {
  for (const id of ['lab', 'featured', 'extensions', 'upcoming']) {
    await expect(page.locator(`#${id}`)).toHaveCount(1)
  }
  await expect(page.locator('#featured[data-lab-slim]')).toHaveCount(1)
  await expect(page.locator('#upcoming[data-lab-slim]')).toHaveCount(1)
})

test('each featured card keeps its primary action, Full story and Star | GitHub', async ({ page }) => {
  for (const [title, [label, href]] of Object.entries(PRIMARY)) {
    const card = page.locator('#featured').getByRole('article', { name: title })
    await expect(card).toBeVisible()
    await expect(card.getByRole('link', { name: label })).toHaveAttribute('href', href)
    await expect(card.getByRole('link', { name: `Full story of ${title}` })).toHaveAttribute('href', new RegExp(`^/builds/`))
    await expect(card.getByRole('group', { name: `${title} on GitHub` })).toBeVisible()
    // A still, not a clip.
    await expect(card.locator('video')).toHaveCount(0)
    await expect(card.locator('[data-featured-still] img')).toBeVisible()
  }
})

test("What's cookin' shows three rows, the waitlist and See all", async ({ page }) => {
  const part = page.locator('#upcoming')
  const rows = part.locator('[data-upcoming-slim-row]')
  await expect(rows).toHaveCount(3)
  for (const row of await rows.all()) await expect(row).toHaveAttribute('href', /^https:\/\//)
  await expect(part.getByRole('button', { name: 'Join the waitlist' })).toBeVisible()
  const seeAll = part.getByRole('link', { name: /^See all/ })
  await expect(seeAll).toHaveAttribute('href', '/upcoming')
  await seeAll.click()
  await expect(page).toHaveURL(/\/upcoming$/)
})

test('the live homepage keeps the full Lab', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#featured[data-lab-slim]')).toHaveCount(0)
  await expect(page.locator('#upcoming[data-lab-slim]')).toHaveCount(0)
  await expect(page.locator('#upcoming [data-group]').first()).toBeVisible()
})
