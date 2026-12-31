import { test, expect, type Locator } from '@playwright/test'
import { UPCOMING_LISTED } from '../../data/upcoming'

/** `right` sits right of `title`, level with its line (their middles within 6px). */
async function expectLevel(title: Locator, right: Locator) {
  const t = (await title.boundingBox())!
  const r = (await right.boundingBox())!
  expect(Math.abs(r.y + r.height / 2 - (t.y + t.height / 2))).toBeLessThanOrEqual(6)
  expect(r.x).toBeGreaterThan(t.x)
}

/**
 * The slimmer Lab on the preview at /preview/sidebar (owner, 2026-12-13): Featured
 * as clip cards that open a detail modal (featured-detail.spec.ts), and What's cookin' as a
 * row per upcoming project with "Join the waitlist" and "More on each" to /upcoming. The live homepage
 * keeps the full Lab (lab.spec.ts).
 */

test.use({ contextOptions: { reducedMotion: 'reduce' } })

const PRIMARY: Record<string, [RegExp, string]> = {
  OpenPing: [/^Host your own/, 'https://openping.n8builds.dev/install'],
  'Portfolio Rank': [/^Vote in a face-off/, 'https://portfoliorank.dev/play'],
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

test('each featured card keeps its primary action and Star | GitHub, and opens its details', async ({ page }) => {
  for (const [title, [label, href]] of Object.entries(PRIMARY)) {
    const card = page.locator('#featured').getByRole('article', { name: title })
    await expect(card).toBeVisible()
    await expect(card.getByRole('link', { name: label })).toHaveAttribute('href', href)
    await expect(card.getByRole('group', { name: `${title} on GitHub` })).toBeVisible()
    await expect(card.getByRole('button', { name: `Details of ${title}` })).toHaveAttribute('aria-haspopup', 'dialog')
    // Its clip (owner, 2026-12-13), on its poster under reduced motion; featured-detail.spec.ts has the rest.
    await expect(card.locator('video')).toHaveCount(1)
    await expect(card.locator('[data-tour-poster]')).toBeVisible()
  }
})

test('the slim Featured is clearly shorter than the full one on /', async ({ page }) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('/preview/sidebar')
    const slim = (await page.locator('#featured').boundingBox())!.height
    await page.goto('/')
    const full = (await page.locator('#featured').boundingBox())!.height
    // 603 against 783 at 1440, 854 against 1250 at 390 (2026-12-13).
    expect(slim).toBeLessThan(full * 0.8)
  }
})

test("What's cookin' shows every upcoming project, the waitlist and a link to /upcoming", async ({ page }) => {
  const part = page.locator('#upcoming')
  const rows = part.locator('[data-upcoming-slim-row]')
  // Every project the live part and /upcoming list (owner, 2026-12-13: "display all of what we're working on"), in order.
  await expect(rows).toHaveCount(UPCOMING_LISTED.length)
  expect(await rows.evaluateAll((els) => els.map((el) => el.getAttribute('href')))).toEqual(UPCOMING_LISTED.map((p) => p.landing))
  for (const row of await rows.all()) await expect(row).toBeVisible()
  // Still slim: one panel, a row high per line, three lines at most from 1024px (two across from 640px, one on a phone).
  const width = page.viewportSize()!.width
  const perLine = width >= 1024 ? 3 : width >= 640 ? 2 : 1
  const tops = new Set(await rows.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top))))
  expect(tops.size).toBe(Math.ceil(UPCOMING_LISTED.length / perLine))
  // No taller than its lines of rows (a row's words may take two lines on a phone), the small gaps and its padding.
  const rowHeight = Math.max(...(await rows.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height))))
  expect((await part.locator('ul').first().boundingBox())!.height).toBeLessThan(tops.size * (rowHeight + 8) + 16)
  // Every name and line whole (owner's review, 2026-12-13: no ellipsis), and the rows on a line one height.
  const cut = await rows.evaluateAll((els) =>
    els.flatMap((row) => [...row.querySelectorAll('span:not(.sr-only)')]).filter((s) => getComputedStyle(s).textOverflow === 'ellipsis' || s.scrollWidth > s.clientWidth + 1).length,
  )
  expect(cut).toBe(0)
  const lines = await rows.evaluateAll((els) => {
    const byTop = new Map<number, number[]>()
    for (const el of els) {
      const { top, height } = el.getBoundingClientRect()
      byTop.set(Math.round(top), [...(byTop.get(Math.round(top)) ?? []), height])
    }
    return [...byTop.values()]
  })
  for (const heights of lines) expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(1)
  await expect(part.getByRole('button', { name: 'Join the waitlist' })).toBeVisible()
  const seeAll = part.getByRole('link', { name: /^More on each/ })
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
    await expectLevel(card.locator('[data-title]'), card.locator('[data-header-repo]'))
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
    // On the right of the tab's name line (owner, 2026-12-13), not in its foot.
    await expectLevel(part.locator(`#ext-tab-${slug} [data-tab-name]`), part.locator(`[data-tab-star="${slug}"]`))
  }
  // The detail panel's Star | GitHub too, on the right of its name's line, and not again by Read more.
  const panel = part.locator('#ext-panel-voicedock')
  await expectLevel(panel.locator('[data-title]'), panel.locator('[data-header-repo]'))
  await expect(panel.getByRole('group', { name: 'VoiceDock on GitHub' })).toHaveCount(1)
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('/')
    await expect(page.locator('#extensions[data-ext-slim]')).toHaveCount(0)
    await expect(page.locator('#extensions [data-ext-slim-row]')).toHaveCount(0)
  }
})
