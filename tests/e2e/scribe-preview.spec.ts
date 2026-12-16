import { test, expect, type Page } from '@playwright/test'

/**
 * Scribe's page in a new direction, on its preview only (/preview/builds/scribe;
 * owner, 2026-12-16), pending his look: a promise and Download beside Play
 * sample, what you said and what Scribe pastes, the live window beside what it
 * does (hover, focus or tap a feature to play it), captioned screens, what
 * ships where, one privacy sentence, a short build log and one closing call to
 * action. /builds/scribe stays as it is.
 */

const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1280) < 1024

test('/builds/scribe keeps its live layout', async ({ page }) => {
  await page.goto('/builds/scribe')
  await expect(page.locator('main#main-content')).toBeVisible()
  await expect(page.locator('[data-scribe-preview]')).toHaveCount(0)
  await expect(page.locator('[data-said-pasted]')).toHaveCount(0)
})

test.describe('Scribe preview', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/preview/builds/scribe')
  })

  test('is unlisted, and leads with a promise, Download and Play sample', async ({ page }) => {
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    const hero = page.locator('[data-scribe-hero]')
    await expect(hero.getByRole('heading', { level: 1, name: 'Scribe' })).toBeVisible()
    await expect(hero.locator('[data-headline]')).toHaveText('Talk in any app. The words land at your cursor.')
    await expect(hero.getByRole('link', { name: 'Download for Windows' })).toHaveAttribute('href', '/download/scribe')
    await expect(hero.getByRole('link', { name: 'Play sample' })).toBeVisible()
    // The version and size come from the release the Download fetches.
    await expect(page.locator('#scribe-download-facts')).toContainText('Windows 10 and 11, 64-bit · v0.8.0 · 12 MB')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
  })

  test('shows what you said and what Scribe pastes, with a labelled sample voice', async ({ page }) => {
    const block = page.locator('[data-said-pasted]')
    await expect(block.getByRole('heading', { name: 'What you said' })).toBeVisible()
    await expect(block.getByRole('heading', { name: 'What Scribe pastes' })).toBeVisible()
    await expect(block.locator('[data-said-words]')).toContainText('Okay, um, note for tomorrow.')
    await expect(block.locator('[data-pasted]')).toHaveText('Okay, note for tomorrow. Email the landlord about the heater and pick up the package before six.')
    await expect(block).toContainText('A sample voice, made with a text-to-speech service: not a real person.')
    await expect(block.locator('audio')).toHaveAttribute('src', '/builds/scribe/sample-note.mp3')
  })

  test('drives the live window from the feature list: hover or focus on a desktop, a tap on a phone', async ({ page }) => {
    const features = page.getByRole('region', { name: 'What Scribe does' })
    const history = features.getByRole('button', { name: /^Searchable history/ })
    await features.scrollIntoViewIfNeeded()
    // No "Show me" buttons: the rows themselves drive the demo.
    await expect(features.getByText('Show me')).toHaveCount(0)
    if (isPhone(page)) {
      await history.tap()
    } else {
      await history.hover()
    }
    await expect(history).toHaveAttribute('aria-pressed', 'true')
    const app = page.getByRole('group', { name: 'Scribe window' })
    await expect(app.getByRole('heading', { level: 1, name: 'History' })).toBeVisible()

    if (!isPhone(page)) {
      // Keyboard focus does the same.
      const notes = features.getByRole('button', { name: /^Notes and export/ })
      await history.focus()
      await page.keyboard.press('Tab')
      await expect(notes).toBeFocused()
      await expect(notes).toHaveAttribute('aria-pressed', 'true')
      await expect(app.getByRole('tab', { name: 'Notes' })).toHaveAttribute('aria-selected', 'true')
      // Beside each other from 1024px: the list on the left, the window on the right.
      const [list, demo] = [await features.boundingBox(), await page.locator('[data-build-picture]').boundingBox()]
      expect(list!.x + list!.width).toBeLessThanOrEqual(demo!.x)
    } else {
      // Stacked on a phone: the window above the list.
      const [list, demo] = [await features.boundingBox(), await page.locator('[data-build-picture]').boundingBox()]
      expect(demo!.y + demo!.height).toBeLessThanOrEqual(list!.y)
    }
  })

  test('captions every screenshot, says what ships, and closes with one call to action', async ({ page }) => {
    const screens = page.getByRole('region', { name: 'Inside the app' })
    await expect(screens.locator('figure')).toHaveCount(4)
    for (const caption of await screens.locator('figcaption').allInnerTexts()) expect(caption.length).toBeGreaterThan(10)

    const platforms = page.locator('[data-platforms] > li')
    await expect(platforms).toHaveCount(3)
    await expect(platforms.nth(0)).toHaveAttribute('data-platform', 'Ships')
    await expect(platforms.nth(1)).toHaveAttribute('data-platform', 'Coming')
    await expect(platforms.nth(2)).toHaveAttribute('data-platform', 'Paused')

    await expect(page.locator('[data-privacy]')).toContainText('Your voice is turned into text on your PC, and the audio never leaves it.')
    const closing = page.locator('[data-closing]')
    await expect(closing.getByRole('heading', { name: 'Stop typing what you can say.' })).toBeVisible()
    await expect(closing.getByRole('link', { name: 'Download for Windows' })).toHaveAttribute('href', '/download/scribe')
  })

  test('keeps the build log short, with a link to the rest', async ({ page }) => {
    const log = page.getByRole('region', { name: 'Build log', exact: true })
    await log.scrollIntoViewIfNeeded()
    const rows = log.locator('li')
    expect(await rows.count()).toBeGreaterThan(0)
    expect(await rows.count()).toBeLessThanOrEqual(5)
    await expect(log.getByRole('link', { name: /^See all/ })).toHaveAttribute('href', '/builds?build=scribe#activity')
  })
})
