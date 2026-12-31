import { test, expect, type Page } from '@playwright/test'
import { newestUpdates, SCRIBE_NEWS } from '../../data/updates'

/**
 * "Recent updates" on the homepage (owner, 2026-12-27; components/sections/RecentUpdates.tsx): the newest
 * games and projects between "What I'm working on" and the build log. Since 2026-12-30 the games move, and
 * what is new in Scribe is one low, wide card under them.
 */

const shown = newestUpdates()
const moving = shown.filter((u) => u.clip)
const section = (page: Page) => page.getByRole('region', { name: 'Recent updates' })
/** The games' and projects' cards, without Scribe's. */
const cards = (page: Page) => section(page).getByRole('listitem').getByRole('link')
const scribe = (page: Page) => section(page).getByRole('article', { name: SCRIBE_NEWS.title })
const clips = (page: Page) => section(page).locator('[data-update-clip]')

test.describe('what it says and where it leads', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
  })

  test('lists the newest updates, each one link to the thing itself', async ({ page }) => {
    await page.goto('/')
    await expect(section(page).getByRole('heading', { level: 4 })).toHaveText(['New games', 'New in Scribe'])
    const links = cards(page)
    await expect(links).toHaveCount(shown.length)
    for (const [i, update] of shown.entries()) {
      const link = links.nth(i)
      await expect(link).toHaveAttribute('href', update.href)
      await expect(link.getByRole('heading', { level: 5, name: update.title })).toBeVisible()
      await expect(link.getByText(update.action, { exact: true })).toBeVisible()
      // Another site opens beside this one; a page of this site opens in place.
      if (update.href.startsWith('/')) await expect(link).not.toHaveAttribute('target', '_blank')
      else {
        await expect(link).toHaveAttribute('target', '_blank')
        await expect(link).toHaveAttribute('rel', /noopener/)
      }
    }
  })

  test("Scribe's news says what is new, and a tap anywhere on it opens Scribe's page", async ({ page }) => {
    await page.goto('/')
    const card = scribe(page)
    await card.scrollIntoViewIfNeeded()
    for (const { title, detail } of SCRIBE_NEWS.features) {
      await expect(card.getByText(title, { exact: true })).toBeVisible()
      await expect(card.getByText(detail, { exact: true })).toBeVisible()
    }
    await expect(card.getByRole('link')).toHaveCount(1)
    await expect(card.getByRole('link', { name: SCRIBE_NEWS.action })).toHaveAttribute('href', SCRIBE_NEWS.href)
    // Its top left corner, far from the link's own words.
    await card.click({ position: { x: 8, y: 8 } })
    await expect(page).toHaveURL(new RegExp(`${SCRIBE_NEWS.href}$`))
  })

  test('every picture loads', async ({ page }) => {
    await page.goto('/')
    await section(page).scrollIntoViewIfNeeded()
    const pictures = section(page).locator('img')
    // One for each update, and Scribe's icon.
    await expect(pictures).toHaveCount(shown.length + 1)
    for (let i = 0; i <= shown.length; i++) {
      await pictures.nth(i).scrollIntoViewIfNeeded()
      await expect.poll(() => pictures.nth(i).evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true)
    }
  })

  test('with reduced motion the pictures stay, and no clip is asked for', async ({ page }) => {
    const asked: string[] = []
    page.on('request', (r) => {
      if (moving.some((u) => new RegExp(`/${u.slug}(-phone)?\\.[^/]*(mp4|webm)`).test(r.url()))) asked.push(r.url())
    })
    await page.goto('/')
    await expect(clips(page)).toHaveCount(moving.length)
    for (let i = 0; i < moving.length; i++) {
      await clips(page).nth(i).scrollIntoViewIfNeeded()
      await expect(clips(page).nth(i)).toHaveAttribute('aria-label', moving[i].clip!)
      await expect(clips(page).nth(i).locator('source')).toHaveCount(0)
    }
    expect(asked).toEqual([])
  })
})

test.describe('the games move', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } })

  test('each clip loads and plays only once it is on screen, muted, and rests when it leaves', { tag: '@cross-browser' }, async ({ page }) => {
    await page.goto('/')
    await expect(clips(page)).toHaveCount(moving.length)
    for (let i = 0; i < moving.length; i++) {
      // Nothing is asked for before it is seen.
      if (i === 0) await expect(clips(page).nth(i).locator('source')).toHaveCount(0)
      await clips(page).nth(i).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await expect
        .poll(() => clips(page).nth(i).evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0), { timeout: 20_000 })
        .toBe(true)
      expect(await clips(page).nth(i).evaluate((v: HTMLVideoElement) => [v.muted, v.loop, v.controls])).toEqual([true, true, false])
    }
    await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
    for (let i = 0; i < moving.length; i++) await expect.poll(() => clips(page).nth(i).evaluate((v: HTMLVideoElement) => v.paused)).toBe(true)
  })
})

for (const { width, height, columns } of [
  { width: 320, height: 640, columns: 1 },
  { width: 390, height: 844, columns: 1 },
  { width: 768, height: 1024, columns: 3 },
  { width: 1440, height: 900, columns: 3 },
]) {
  test(`${width}px: ${columns === 1 ? 'the newest a whole card, the others rows under it' : 'cards side by side, their last lines level'}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width, height })
    await page.goto('/')
    const boxes = await cards(page).evaluateAll((els) =>
      els.map((el) => el.getBoundingClientRect()).map((r) => ({ x: r.x, y: r.y + scrollY, right: r.right, bottom: r.bottom + scrollY })),
    )
    expect(new Set(boxes.map((b) => Math.round(b.y))).size).toBe(columns === 1 ? boxes.length : 1)
    for (const b of boxes) {
      expect(b.x).toBeGreaterThanOrEqual(0)
      expect(b.right).toBeLessThanOrEqual(width)
    }
    if (columns === 1) {
      // The newest leads: its clip spans the card, the others' are small, beside their words.
      const pictures = await clips(page).evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width))
      expect(pictures[0]).toBeGreaterThan(width * 0.8)
      for (const w of pictures.slice(1)) expect(w).toBeLessThan(width * 0.45)
      // On an everyday phone all three fit about one screen; the smallest needs more.
      expect(boxes.at(-1)!.bottom - boxes[0].y).toBeLessThanOrEqual(width < 360 ? height * 1.3 : height)
    } else {
      const actions = await Promise.all(shown.map((u) => section(page).getByText(u.action, { exact: true }).boundingBox()))
      const feet = actions.map((b) => Math.round(b!.y + b!.height))
      expect(Math.max(...feet) - Math.min(...feet)).toBeLessThanOrEqual(1)
    }

    // Scribe's card is under them, as wide as all of them, and low: no picture of its own.
    const news = await scribe(page).evaluate((el) => {
      const r = el.getBoundingClientRect()
      return { x: r.x, y: r.y + scrollY, right: r.right, height: r.height }
    })
    expect(news.y).toBeGreaterThan(Math.max(...boxes.map((b) => b.bottom)))
    expect(Math.abs(news.x - boxes[0].x)).toBeLessThanOrEqual(1)
    expect(Math.abs(news.right - boxes.at(-1)!.right)).toBeLessThanOrEqual(1)
    // On the smallest phone its words wrap onto more lines.
    expect(news.height).toBeLessThanOrEqual(width >= 1024 ? 230 : height * (width < 360 ? 0.9 : 0.6))
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  })
}

test('it sits between what I am working on and the build log, in the page and in the sidebar', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the sidebar is for desktop widths')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1920, height: 1000 })
  await page.goto('/')
  const order = await page.evaluate(() => [...document.querySelectorAll('#now, #updates, #build-log')].map((el) => el.id))
  expect(order).toEqual(['now', 'updates', 'build-log'])

  const sidebar = page.getByTestId('home-sidebar')
  await expect(sidebar).toHaveAttribute('data-ready', '', { timeout: 20_000 })
  const row = sidebar.getByRole('link', { name: 'Recent updates' })
  await row.click()
  await expect(row).toHaveAttribute('aria-current', 'location')
  await expect(page.locator('#updates')).toBeInViewport()
})
