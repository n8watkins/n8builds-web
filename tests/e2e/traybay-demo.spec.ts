import { test, expect, type Page } from '@playwright/test'
import { stubDemoPack } from './demo-pack'

/**
 * Traybay's live demo (owner, 2026-12-12: a desktop app's demo is its real
 * window built for the browser at each release, components/builds/demos/wasm/).
 * Live on /builds/traybay since the owner settled the Slint license question
 * (2026-12-16), with Slint's badge and the Inter credit right under it. The pack
 * is a stand-in (tests/e2e/demo-pack.ts), so nothing here reaches demos.n8builds.dev.
 */

function trackErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  page.on('console', (m) => {
    // A missing module is the failure under test, and the browser logs it.
    if (m.type() === 'error' && !/Failed to load resource|Failed to fetch dynamically imported module/.test(m.text())) errors.push(`console: ${m.text()}`)
  })
  return errors
}

const demo = (page: Page) => page.locator('[data-build-demo="traybay"]')
const canvas = (page: Page) => demo(page).locator('canvas#canvas')

/** On a phone the visitor starts it; on a large screen with a mouse it starts by itself. */
async function startIfAsked(page: Page) {
  const root = demo(page).locator('[data-wasm-demo]')
  await expect(root).toHaveAttribute('data-auto', /^(true|false)$/)
  if ((await root.getAttribute('data-auto')) === 'false') {
    await demo(page).getByRole('button', { name: /Start the live demo/ }).click()
  }
}

test.describe("Traybay's live demo", () => {
  test("carries Slint's badge and the Inter credit right under the demo", async ({ page }) => {
    await stubDemoPack(page)
    await page.goto('/builds/traybay')
    await expect(page.getByRole('heading', { level: 1, name: 'Traybay' })).toBeVisible()
    const notices = page.locator('[data-build-picture] [data-demo-notices]')
    await expect(notices.getByRole('img', { name: 'Made with Slint' })).toBeVisible()
    await expect(notices.getByRole('link', { name: /Made with Slint/ })).toHaveAttribute('href', 'https://slint.dev')
    await expect(notices.getByRole('link', { name: /Inter, SIL Open Font License/ })).toHaveAttribute('href', '/third-party/Inter-OFL.txt')
    const res = await page.request.get('/third-party/Inter-OFL.txt')
    expect(res.ok()).toBe(true)
    expect(await res.text()).toContain('SIL Open Font License')
  })

  test('shows the poster first, then loads the window', async ({ page }) => {
    const errors = trackErrors(page)
    const pack = await stubDemoPack(page, 'traybay', { hold: true })
    await page.goto('/builds/traybay')
    await demo(page).scrollIntoViewIfNeeded()
    // The release's own poster, from its versioned folder, before any of its code.
    const poster = demo(page).locator('[data-wasm-poster]')
    await expect(poster).toBeVisible()
    await expect(poster).toHaveAttribute('src', 'https://demos.n8builds.dev/traybay/0.0.0-test/poster-dark.png')
    await startIfAsked(page)
    await expect(demo(page).getByRole('status')).toContainText('Loading the live demo (about 1.6 MB)')
    pack.release()
    await expect(canvas(page)).toHaveAttribute('data-ready', 'true')
    await expect(demo(page).locator('[data-wasm-demo]')).toHaveAttribute('data-state', 'live')
    // The site is dark, so the window is too.
    await expect(canvas(page)).toHaveAttribute('data-look', 'dark')
    await expect(canvas(page)).toBeVisible()
    await expect(demo(page).getByRole('status')).toHaveCount(0)
    // At its real size on a wide screen, scaled to fit on a phone.
    const box = (await canvas(page).boundingBox())!
    const vw = page.viewportSize()!.width
    if (vw >= 1024) expect(Math.round(box.width)).toBe(380)
    else expect(box.width).toBeLessThanOrEqual(vw - 32)
    expect(errors).toEqual([])
  })

  test("a feature plays its scene in the window, and Reset takes it back to the hub", async ({ page }) => {
    const errors = trackErrors(page)
    await stubDemoPack(page)
    await page.goto('/builds/traybay')
    // Tapping a feature is asking for the demo: it starts it if it has not started.
    await page.locator('[data-feature-scenes] button[data-scene="update"]').click()
    await expect(canvas(page)).toHaveAttribute('data-ready', 'true')
    await expect(canvas(page)).toHaveAttribute('data-scene', 'update')
    await page.locator('[data-feature-scenes] button[data-scene="panel"]').click()
    await expect(canvas(page)).toHaveAttribute('data-scene', 'panel')
    await expect(page.locator('[data-feature-scenes] button[data-scene="panel"]')).toHaveAttribute('aria-pressed', 'true')
    // Reset keeps the same running window (a pack starts once per page) and puts it back on its first scene.
    await demo(page).getByRole('button', { name: /^Reset/ }).click()
    await expect(canvas(page)).toHaveCount(1)
    await expect(canvas(page)).toHaveAttribute('data-scene', 'hub')
    await expect(canvas(page)).toBeVisible()
    expect(errors).toEqual([])
  })

  test('a window that cannot load leaves its poster, with a note', async ({ page }) => {
    trackErrors(page)
    await stubDemoPack(page, 'traybay', { entry: 'missing' })
    await page.goto('/builds/traybay')
    await demo(page).scrollIntoViewIfNeeded()
    await startIfAsked(page)
    await expect(demo(page).locator('[data-wasm-demo]')).toHaveAttribute('data-state', 'failed')
    await expect(demo(page).locator('[data-wasm-poster]')).toBeVisible()
    await expect(demo(page).locator('[data-wasm-failed]')).toContainText('could not load here, so this is a picture of it')
    await expect(canvas(page)).toBeHidden()
  })

  test('a window that fails as it starts leaves its poster too', async ({ page }) => {
    const errors = trackErrors(page)
    await stubDemoPack(page, 'traybay', { entry: 'fails' })
    await page.goto('/builds/traybay')
    await demo(page).scrollIntoViewIfNeeded()
    await startIfAsked(page)
    await expect(demo(page).locator('[data-wasm-demo]')).toHaveAttribute('data-state', 'failed')
    await expect(demo(page).locator('[data-wasm-poster]')).toBeVisible()
    await expect(demo(page).locator('[data-wasm-failed]')).toBeVisible()
    expect(errors).toEqual([])
  })
})
