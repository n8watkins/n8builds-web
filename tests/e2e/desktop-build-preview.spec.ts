import { test, expect, type Page } from '@playwright/test'
import { stubDemoPack } from './demo-pack'

/**
 * A desktop app's new page layout (owner, 2026-12-16), on its preview page only
 * (/preview/builds/<slug>) until he has looked at it: the app's identity (icon,
 * name, Download) and basics in a sticky sidebar, or a sticky bar on a phone; a
 * short why and build; a short build log by day, the homepage's build log card
 * beside it. The live pages (/builds/traybay, /builds/pulse) stay as they were.
 *
 * Scribe's preview has its own direction since 2026-12-16 (scribe-preview.spec.ts).
 */

const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1280) < 1024

for (const slug of ['traybay', 'pulse']) {
  test(`/builds/${slug} keeps its live layout`, async ({ page }) => {
    await stubDemoPack(page)
    await page.goto(`/builds/${slug}`)
    await expect(page.locator('main#main-content')).toBeVisible()
    await expect(page.locator('[data-desktop-layout]')).toHaveCount(0)
    await expect(page.locator('[data-app-identity]')).toHaveCount(0)
    await expect(page.locator('[data-sticky-app-bar]')).toHaveCount(0)
    await expect(page.locator('[data-build-pitch]')).toHaveCount(0)
    await expect(page.locator('[data-build-day-log]')).toHaveCount(0)
    // The header still carries the name and the per-OS download.
    await expect(page.locator('[data-build-hero] header h1')).toHaveText(slug === 'traybay' ? 'Traybay' : 'Pulse')
    await expect(page.locator('#story')).toContainText(slug === 'traybay' ? 'Every local tool brings its own tray icon' : 'I run coding agents all day')
  })
}

test.describe('Traybay preview', () => {
  test.beforeEach(async ({ page }) => {
    await stubDemoPack(page)
    await page.goto('/preview/builds/traybay')
  })

  test('is unlisted', async ({ page }) => {
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  })

  test('keeps the identity and Download in view while scrolling', async ({ page }) => {
    const identity = page.locator(`[data-app-identity="${isPhone(page) ? 'phone' : 'sidebar'}"]`)
    await expect(identity.getByRole('heading', { level: 1, name: 'Traybay' })).toBeVisible()
    await expect(identity.locator('[data-app-download]')).toHaveAttribute('href', '/download/traybay')
    await expect(identity.locator('[data-windows-only]')).toBeVisible()
    // The header no longer repeats it: one name, in the identity.
    await expect(page.locator('[data-build-hero] h1')).toHaveCount(0)

    if (isPhone(page)) {
      const bar = page.locator('[data-sticky-app-bar]')
      await expect(bar).toHaveAttribute('data-sticky-app-bar', 'hidden')
      await page.locator('[data-build-pitch]').scrollIntoViewIfNeeded()
      await expect(bar).toHaveAttribute('data-sticky-app-bar', 'shown')
      await expect(bar.getByRole('link', { name: /Download/ })).toHaveAttribute('href', '/download/traybay')
      await expect(bar.getByRole('link', { name: /Download/ })).toBeInViewport()
      // Back at the top, the bar goes away again.
      await page.evaluate(() => window.scrollTo(0, 0))
      await expect(bar).toHaveAttribute('data-sticky-app-bar', 'hidden')
    } else {
      await expect(page.locator('[data-sticky-app-bar]')).toBeHidden()
      await expect(page.getByTestId('build-sidebar').getByText('Stack', { exact: true })).toBeVisible()
      await expect(page.getByTestId('build-sidebar').getByRole('link', { name: /n8watkins\/traybay/ })).toBeVisible()
      await page.locator('#more').scrollIntoViewIfNeeded()
      await expect(identity.locator('[data-app-download]')).toBeInViewport()
    }
  })

  test('shows the short why and build, and the demo with its notices', async ({ page }) => {
    const pitch = page.locator('[data-build-pitch]')
    await expect(pitch.locator('[data-pitch-why]')).toContainText('Chrome extensions')
    await expect(pitch.locator('[data-pitch-lead]')).toHaveText('One lean, native tray for all of them.')
    await expect(pitch.locator('[data-pitch-facts] li')).toHaveCount(6)
    await expect(pitch).toContainText('4.0-4.3 MB')
    // Short: the why is a couple of sentences, not a paragraph of patch notes.
    expect((await pitch.locator('[data-pitch-why]').innerText()).length).toBeLessThan(260)
    const notices = page.locator('[data-build-picture] [data-demo-notices]')
    await expect(notices.getByRole('img', { name: 'Made with Slint' })).toBeVisible()
    await expect(notices.getByRole('link', { name: /Inter/ })).toBeVisible()
    await expect(page.getByText('Built with', { exact: true })).toBeVisible()
  })
})

test('Pulse preview has the same layout', async ({ page }) => {
  await stubDemoPack(page)
  await page.goto('/preview/builds/pulse')
  const identity = page.locator(`[data-app-identity="${isPhone(page) ? 'phone' : 'sidebar'}"]`)
  await expect(identity.getByRole('heading', { level: 1, name: 'Pulse' })).toBeVisible()
  await expect(identity.locator('[data-app-download]')).toHaveAttribute('href', '/download/pulse')
  await expect(page.locator('[data-pitch-facts]')).toContainText('~12 MB')
})

// Scribe's preview now tries its own direction (tests/e2e/scribe-preview.spec.ts), and Traybay
// and Pulse have no build log in the test fixture, so no page in the suite draws the day log:
// this runs only where one does (lib/build-day-log.ts keeps its unit tests).
test("the preview's build log is short, by day, and follows the card", async ({ page }) => {
  await stubDemoPack(page)
  await page.goto('/preview/builds/traybay')
  const log = page.locator('[data-build-day-log]')
  test.skip((await log.count()) === 0, 'No desktop preview with a build log in the fixture')
  await log.scrollIntoViewIfNeeded()
  await expect(log.getByRole('heading', { name: 'Build log' })).toBeVisible()
  const list = log.locator('[data-day-list]')
  const days = list.locator(':scope > li')
  // Only the month on the card: a handful of days, each with its change count.
  expect(await days.count()).toBeGreaterThan(0)
  expect(await days.count()).toBeLessThanOrEqual(31)
  await expect(days.first()).toContainText(/\d+ changes?/)

  // Picking a day with something shipped on the card lights it in the list.
  const day = await days.last().getAttribute('data-day')
  const bar = log.locator(`[data-log-card] button[data-day="${day}"]`)
  if (isPhone(page)) await bar.tap()
  else await bar.hover()
  await expect(list.locator(`[data-day="${day}"]`)).toHaveAttribute('data-picked', 'true')
  // ...and scrolls the list (not the page) to it.
  await expect(async () => {
    const [item, box] = [await list.locator(`[data-day="${day}"]`).boundingBox(), await list.boundingBox()]
    expect(item!.y).toBeGreaterThanOrEqual(box!.y - 1)
    expect(item!.y).toBeLessThan(box!.y + box!.height)
  }).toPass()

  // The card's month arrows change the month for both.
  const title = await log.locator('[data-day-list]').getAttribute('aria-label')
  await log.getByRole('button', { name: 'Older month' }).click()
  await expect(log.locator('[data-day-list]')).not.toHaveAttribute('aria-label', title ?? '')
})
