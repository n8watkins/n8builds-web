import { test, expect, type Locator, type Page } from '@playwright/test'

/**
 * The slim Featured's detail view on the preview at /preview/sidebar (owner,
 * 2026-12-13: "a detailed modal view of the featured content"): each clip card
 * opens its build's detail in a modal, by its Details button or its clip, at
 * #featured-<slug> for a link; Escape, the close button and the backdrop close
 * it, and focus goes back to the card. The live homepage has none of it.
 */

const BUILDS = {
  openping: { title: 'OpenPing', primary: /^Check it out/, href: 'https://openping.n8builds.dev' },
  solara: { title: 'Solara', primary: /^Find your sun window/, href: 'https://solara-uv.web.app/app/' },
} as const

const dialog = (page: Page) => page.locator('dialog[data-featured-dialog]')

/** The vertical middle of a box. */
async function middle(locator: Locator) {
  const box = (await locator.boundingBox())!
  return box.y + box.height / 2
}

/** Star | GitHub sits on the right, level with the title's line. */
async function expectRepoLevelWithTitle(scope: Locator) {
  const title = scope.locator('[data-title]').first()
  const repo = scope.locator('[data-header-repo]').first()
  await expect(repo.getByRole('group', { name: / on GitHub$/ })).toBeVisible()
  expect(Math.abs((await middle(repo)) - (await middle(title)))).toBeLessThanOrEqual(6)
  const t = (await title.boundingBox())!
  const r = (await repo.boundingBox())!
  expect(r.x).toBeGreaterThan(t.x)
}

test.describe('reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } })

  test('each card shows its clip poster, Star | GitHub level with its name, and its two actions', async ({ page }) => {
    const clipRequests: string[] = []
    page.on('request', (r) => {
      if (/\/builds\/(openping|solara)\/clip(-phone)?\.(webm|mp4)/.test(r.url())) clipRequests.push(r.url())
    })
    await page.goto('/preview/sidebar')
    for (const [slug, b] of Object.entries(BUILDS)) {
      const card = page.locator('#featured').getByRole('article', { name: b.title })
      await card.scrollIntoViewIfNeeded()
      await expect(card).toHaveAttribute('id', `featured-${slug}`)
      await expect(card.locator('[data-tour-poster]')).toBeVisible()
      await expect(card.locator('video')).toHaveCount(1)
      await expect(card.getByRole('link', { name: b.primary })).toHaveAttribute('href', b.href)
      await expect(card.getByRole('button', { name: `Details of ${b.title}` })).toBeEnabled()
      await expectRepoLevelWithTitle(card)
    }
    // Under reduced motion no clip loads, in the cards or in an open detail.
    await page.getByRole('button', { name: 'Details of OpenPing' }).click()
    await expect(dialog(page)).toBeVisible()
    await expect(dialog(page).locator('[data-tour-poster]')).toBeVisible()
    await expect(page.locator('video source')).toHaveCount(0)
    expect(clipRequests).toEqual([])
  })

  test('Details opens the detail by mouse, the close button closes it and focus goes back', async ({ page }) => {
    await page.goto('/preview/sidebar')
    for (const [slug, b] of Object.entries(BUILDS)) {
      const open = page.getByRole('button', { name: `Details of ${b.title}` })
      await open.click()
      const d = dialog(page)
      await expect(d).toBeVisible()
      await expect(d).toHaveAttribute('data-featured-dialog', slug)
      await expect(page.getByRole('dialog', { name: b.title })).toBeVisible()
      await expect(page).toHaveURL(new RegExp(`#featured-${slug}$`))
      // The page behind does not scroll.
      await expect(page.locator('html')).toHaveClass(/modal-open/)
      // What it shows: the clip, its sentence, what it does, its tags and every way in.
      await expect(d.locator('[data-tour]')).toHaveCount(1)
      await expect(d.getByRole('list', { name: `What ${b.title} does` }).getByRole('listitem')).not.toHaveCount(0)
      await expect(d.locator('[data-detail-tags] span')).not.toHaveCount(0)
      await expect(d.getByRole('link', { name: b.primary })).toHaveAttribute('href', b.href)
      await expect(d.getByRole('link', { name: `Full story of ${b.title}` })).toHaveAttribute('href', `/builds/${slug}`)
      await expect(d.getByRole('link', { name: `Star ${b.title} on GitHub (opens in a new tab)` })).toHaveAttribute('href', /^https:\/\/github\.com\/n8watkins\//)
      await expectRepoLevelWithTitle(d)

      await d.getByRole('button', { name: `Close the ${b.title} details` }).click()
      await expect(d).toBeHidden()
      await expect(page).not.toHaveURL(/#featured-/)
      await expect(page.locator('html')).not.toHaveClass(/modal-open/)
      await expect(open).toBeFocused()
    }
  })

  test('a click on the card clip opens it, and a click on the backdrop closes it', async ({ page }) => {
    await page.goto('/preview/sidebar')
    const card = page.locator('#featured').getByRole('article', { name: 'Solara' })
    await card.scrollIntoViewIfNeeded()
    await card.locator('[data-detail-cover]').click()
    await expect(dialog(page)).toHaveAttribute('data-featured-dialog', 'solara')
    await expect(dialog(page)).toBeVisible()
    // The backdrop: the corner of the viewport, outside the dialog's box.
    await page.mouse.click(3, 3)
    await expect(dialog(page)).toBeHidden()
    // The clip is not a keyboard stop, so focus lands on the card's Details button.
    await expect(card.getByRole('button', { name: 'Details of Solara' })).toBeFocused()
  })

  test('by keyboard: Enter opens it, Tab stays inside it, Escape closes it and focus goes back', async ({ page }) => {
    await page.goto('/preview/sidebar')
    const open = page.getByRole('button', { name: 'Details of OpenPing' })
    // Disabled until the page hydrates.
    await expect(open).toBeEnabled()
    await open.focus()
    await expect(open).toBeFocused()
    await page.keyboard.press('Enter')
    const d = dialog(page)
    await expect(d).toBeVisible()
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab')
      expect(await page.evaluate(() => !!document.activeElement?.closest('dialog[open]') || document.activeElement === document.body)).toBe(true)
    }
    await page.keyboard.press('Escape')
    await expect(d).toBeHidden()
    await expect(open).toBeFocused()
    await expect(page).not.toHaveURL(/#featured-/)
  })

  test('a link to #featured-<slug> opens that detail', async ({ page }) => {
    await page.goto('/preview/sidebar#featured-solara')
    await expect(dialog(page)).toBeVisible()
    await expect(page.getByRole('dialog', { name: 'Solara' })).toBeVisible()
    await expect(page.locator('html')).toHaveClass(/modal-open/)
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toBeHidden()
    // Closed, focus (and the page) is at the card's Details button.
    await expect(page.getByRole('button', { name: 'Details of Solara' })).toBeFocused()
    await expect(page.getByRole('button', { name: 'Details of Solara' })).toBeInViewport()
    // A hash change opens one too.
    await page.evaluate(() => (window.location.hash = '#featured-openping'))
    await expect(dialog(page)).toHaveAttribute('data-featured-dialog', 'openping')
    await expect(dialog(page)).toBeVisible()
  })

  test('the live homepage has no detail view', async ({ page }) => {
    await page.goto('/#featured-openping')
    await expect(page.locator('#featured')).toBeVisible()
    await expect(page.locator('dialog[data-featured-dialog]')).toHaveCount(0)
    await expect(page.locator('[data-detail-open], [data-detail-cover], [data-featured-slim]')).toHaveCount(0)
    await expect(page.locator('#extensions [data-header-repo]')).toHaveCount(0)
  })
})

test.describe('with motion', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } })

  test('a card clip loads only once in view; an open detail plays its own and the cards rest', async ({ page }) => {
    await page.goto('/preview/sidebar')
    const card = page.locator('#featured').getByRole('article', { name: 'OpenPing' })
    // Far above the Lab, nothing has loaded.
    await expect(card.locator('video source')).toHaveCount(0)
    await card.scrollIntoViewIfNeeded()
    // OpenPing has the first turn: its clip loads and plays.
    await expect(card.locator('video source')).not.toHaveCount(0)
    await expect.poll(() => card.locator('video').evaluate((v: HTMLVideoElement) => !v.paused)).toBe(true)
    await page.getByRole('button', { name: 'Details of OpenPing' }).click()
    const d = dialog(page)
    await expect(d).toBeVisible()
    await expect.poll(() => d.locator('video').evaluate((v: HTMLVideoElement) => !v.paused && v.loop)).toBe(true)
    // Behind the modal, no card clip plays.
    for (const v of await page.locator('[data-featured-slim] video').all()) {
      await expect.poll(() => v.evaluate((el: HTMLVideoElement) => el.paused)).toBe(true)
    }
    await page.keyboard.press('Escape')
    await expect(d).toBeHidden()
    // Its card's clip has the turn again.
    await expect.poll(() => card.locator('video').evaluate((v: HTMLVideoElement) => !v.paused)).toBe(true)
  })
})
