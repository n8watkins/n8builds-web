import { test, expect, type Page } from '@playwright/test'

/**
 * The preview's desktop apps (owner, 2026-12-13: "We can just have Scribe,
 * Pulse and Traybay all kind of being there together"): in the homepage
 * Loadout's "Apps and tools I've built" on /preview/sidebar, the three apps
 * are equal cards (DesktopAppsEven), three across at 1440 and stacked on a
 * phone, each with its download, Full story and Star | GitHub. The live
 * homepage keeps Scribe's row over Pulse's and Traybay's cards
 * (loadout-dev-tools.spec.ts, loadout-tools-i-built.spec.ts).
 */

test.use({ contextOptions: { reducedMotion: 'reduce' } })

const APPS = ['scribe', 'pulse', 'traybay'] as const
const NAMES = { scribe: 'Scribe', pulse: 'Pulse', traybay: 'Traybay' } as const

async function appsGroup(page: Page) {
  await page.goto('/preview/sidebar')
  // The newsletter strip above gives its room back once it hears the switch is off: measure after that.
  await expect(page.locator('[data-newsletter="strip"]')).toHaveCount(0, { timeout: 20_000 })
  const group = page.locator('#tools-i-built').getByRole('group', { name: "Desktop apps I've built" })
  await group.scrollIntoViewIfNeeded()
  return group
}

const box = async (page: Page, slug: string) => (await page.locator(`[data-desktop-app-card="${slug}"]`).boundingBox())!

test('the three desktop apps are one set of equal cards, Scribe first', async ({ page }) => {
  const group = await appsGroup(page)
  const cards = group.locator('[data-desktop-app-card]')
  expect(await cards.evaluateAll((els) => els.map((el) => el.getAttribute('data-desktop-app-card')))).toEqual([...APPS])
  // No bigger Scribe row and no smaller cards beside it.
  await expect(group.locator('[data-desktop-build]')).toHaveCount(0)
  await expect(group.getByRole('article').getByRole('heading', { level: 5 })).toHaveText(['Scribe', 'Pulse', 'Traybay'])
  for (const slug of APPS) {
    const card = group.getByRole('article', { name: NAMES[slug] })
    await expect(card.locator('[data-windows-only]')).toHaveText('Windows only')
    await expect(card.getByRole('img').first()).toBeVisible()
  }
})

test('at 1440 the cards sit side by side, the same width and height', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await appsGroup(page)
  // Scribe's buttons swap once the page learns the visitor's system; measure after that.
  await expect(page.locator('[data-desktop-app-card="scribe"] [data-scribe-platform]')).toHaveAttribute('data-scribe-platform', /\w+/)
  const [scribe, pulse, traybay] = await Promise.all(APPS.map((slug) => box(page, slug)))
  for (const other of [pulse, traybay]) {
    expect(Math.abs(other.width - scribe.width)).toBeLessThanOrEqual(2)
    expect(Math.abs(other.height - scribe.height)).toBeLessThanOrEqual(2)
    expect(Math.abs(other.y - scribe.y)).toBeLessThanOrEqual(2)
  }
  // Each part starts level across the three cards, however many lines a tagline or line takes.
  for (const part of ['[data-app-row="line"]', '[data-windows-only]', '[data-app-row="actions"]']) {
    const tops = await Promise.all(APPS.map(async (slug) => (await page.locator(`[data-desktop-app-card="${slug}"] ${part}`).boundingBox())!.y))
    expect(Math.max(...tops) - Math.min(...tops), part).toBeLessThanOrEqual(2)
  }
  expect(pulse.x).toBeGreaterThan(scribe.x + scribe.width)
  expect(traybay.x).toBeGreaterThan(pulse.x + pulse.width)
  // Scribe is smaller than its old row, which spanned the whole column.
  expect(scribe.width).toBeLessThan(450)
})

test('on a phone the cards stack, one under another at the same width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await appsGroup(page)
  const [scribe, pulse, traybay] = await Promise.all(APPS.map((slug) => box(page, slug)))
  for (const [above, below] of [[scribe, pulse], [pulse, traybay]]) {
    expect(below.y).toBeGreaterThanOrEqual(above.y + above.height)
    expect(Math.abs(below.x - above.x)).toBeLessThanOrEqual(2)
    expect(Math.abs(below.width - above.width)).toBeLessThanOrEqual(2)
  }
  // Nothing spills past the page.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})

test("each card keeps its app's own actions: download, Full story and Star | GitHub", async ({ page }) => {
  const group = await appsGroup(page)
  const scribe = group.getByRole('article', { name: 'Scribe' })
  // Scribe's download knows the visitor's system (ScribeActions): wait for it to settle before reading.
  await expect(scribe.locator('[data-scribe-platform]')).toHaveAttribute('data-scribe-platform', /\w+/)
  await expect(scribe.getByRole('link', { name: 'Download for Windows', exact: true })).toHaveAttribute('href', '/download/scribe')
  await expect(scribe.getByRole('link', { name: 'Full story of Scribe', exact: true })).toHaveAttribute('href', '/builds/scribe')
  for (const slug of ['pulse', 'traybay'] as const) {
    const card = group.getByRole('article', { name: NAMES[slug] })
    const download = card.getByRole('link', { name: 'Download for Windows', exact: true })
    await expect(download).toHaveAttribute('href', `/download/${slug}`)
    // What it fetches, under the buttons, as Scribe's does.
    await expect(card.locator(`#${slug}-download-note`)).toContainText('Windows 10 and 11')
    await expect(card.getByRole('link', { name: `Full story of ${NAMES[slug]}`, exact: true })).toHaveAttribute('href', `/builds/${slug}`)
  }
  for (const slug of APPS) {
    const card = group.getByRole('article', { name: NAMES[slug] })
    for (const name of [`Star ${NAMES[slug]} on GitHub`, `${NAMES[slug]} on GitHub`]) {
      await expect(card.getByRole('link', { name: new RegExp(`^${name}`) })).toHaveAttribute('href', `https://github.com/n8watkins/${slug}`)
    }
    // Never a bare star: its count, or "Star" while the repo has none.
    await expect(card.getByRole('link', { name: new RegExp(`^Star ${NAMES[slug]} on GitHub`) }).locator('span[aria-hidden="true"]')).toHaveText(/^(\d[\d.]*k?|Star)$/)
  }
})

test('the live homepage shows the three as videos instead', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[data-desktop-apps-even]')).toHaveCount(0)
  await expect(page.locator('#tools-i-built [data-app-clip]')).toHaveCount(3)
})
