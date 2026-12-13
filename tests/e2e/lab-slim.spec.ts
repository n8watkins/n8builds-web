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

/**
 * The slim Chrome extensions on a phone (owner, 2026-12-13: the part was long on a phone):
 * each extension as a compact card, a still beside its name, its blurb, Star | GitHub and
 * Read more, with no clip and no tags. The live homepage and the preview on desktop keep
 * the full part.
 */
const EXTENSIONS = { voicedock: 'VoiceDock', tubevault: 'TubeVault', tldw: 'TL;DW' }

test('on a phone, the Chrome extensions are three slim cards, each with Star | GitHub and Read more', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/preview/sidebar')
  const part = page.locator('#extensions[data-ext-slim]')
  await expect(part.locator('[data-ext-slim-row]')).toHaveCount(3)
  for (const [slug, name] of Object.entries(EXTENSIONS)) {
    const card = part.getByRole('article', { name })
    await expect(card).toBeVisible()
    await expect(card.getByRole('group', { name: `${name} on GitHub` })).toBeVisible()
    await expect(card.getByRole('link', { name: `Star ${name} on GitHub (opens in a new tab)` })).toHaveAttribute('href', /^https:\/\/github\.com\/n8watkins\//)
    await expect(card.getByRole('link', { name: `Read more about ${name}` })).toHaveAttribute('href', `/builds/${slug}`)
    await expect(card.getByRole('link', { name: `${name}: full story` })).toHaveAttribute('href', `/builds/${slug}`)
    await expect(card.locator('video')).toHaveCount(0)
  }
  // Slim: well under the full part's height (1600px at this size on 2026-12-13).
  const box = (await part.boundingBox())!
  expect(box.height).toBeLessThan(1000)
  // Every card fits the phone's width.
  for (const card of await part.locator('[data-ext-slim-row]').all()) {
    const r = (await card.boundingBox())!
    expect(r.x).toBeGreaterThanOrEqual(0)
    expect(r.x + r.width).toBeLessThanOrEqual(390)
  }
  const read = part.getByRole('article', { name: 'TubeVault' }).getByRole('link', { name: 'Read more about TubeVault' })
  await read.click()
  await expect(page).toHaveURL(/\/builds\/tubevault$/)
})

test('the slim extensions are the preview phone layout only: desktop keeps its tabs and their stars, / keeps the full cards', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/preview/sidebar')
  const part = page.locator('#extensions')
  await expect(part.locator('[data-ext-slim-row]').first()).toBeHidden()
  await expect(part.getByRole('tab')).toHaveCount(3)
  for (const slug of Object.keys(EXTENSIONS)) {
    await expect(part.locator(`[data-tab-star="${slug}"]`)).toBeVisible()
    await expect(part.locator(`[data-tab-star="${slug}"]`)).toHaveAttribute('href', /^https:\/\/github\.com\/n8watkins\//)
  }
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('/')
    await expect(page.locator('#extensions[data-ext-slim]')).toHaveCount(0)
    await expect(page.locator('#extensions [data-ext-slim-row]')).toHaveCount(0)
  }
})
