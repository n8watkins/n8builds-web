import { expect, test } from '@playwright/test'

// The N8's Notions band redone as a newsletter teaser (owner, 2026-12-17), at the unlisted
// /preview/notions: it says how many notes there are, reads like a blog, and offers the sign-up.
// Against the live Sanity dataset; the band hides when Sanity is unreachable. The test server turns
// the newsletter on per browser with the `n8-newsletter-test=on` cookie (lib/newsletter/server.ts).

test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([{ name: 'n8-newsletter-test', value: 'on', url: baseURL! }])
})

for (const width of [360, 390]) {
  test(`is unlisted, shows the count, the notes and the sign-up, with no sideways scroll at ${width}px`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/preview/notions')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    const band = page.locator('[data-notions-newsletter]')
    test.skip((await band.count()) === 0, 'Sanity unreachable: the band is hidden')

    await expect(band.locator('[data-notions-count]')).toHaveText(/\d+ notes? so far/)
    await expect(band.locator('[data-notion-latest]')).toBeVisible()
    await expect(band.getByText('Read all notes')).toHaveCount(0)
    await expect(band.locator('[data-notions-archive]')).toHaveText(/Browse all \d+ notes?/)
    // On a phone the sign-up comes right after the newest note.
    await expect(band.locator('[data-newsletter="strip"]')).toBeVisible()

    const height = await page.evaluate(() => document.documentElement.scrollHeight)
    for (let y = 0; y < height; y += 600) await page.evaluate((top) => window.scrollTo(0, top), y)
    const [scrollWidth, windowWidth] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
    expect(scrollWidth).toBeLessThanOrEqual(windowWidth)
    expect(errors).toEqual([])
  })
}

test('on a desktop the sign-up sits beside the notes, with RSS under it', async ({ page, isMobile }) => {
  test.skip(isMobile, 'desktop layout')
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/preview/notions')
  const band = page.locator('[data-notions-newsletter]')
  test.skip((await band.count()) === 0, 'Sanity unreachable: the band is hidden')
  const rail = band.locator('[data-newsletter="rail"]')
  await expect(rail).toBeVisible()
  await expect(band.locator('[data-newsletter="strip"]')).toBeHidden()
  await expect(band.getByRole('link', { name: 'Or follow with RSS' })).toBeVisible()
  const [notes, signup] = await Promise.all([band.locator('[data-notion-latest]').boundingBox(), rail.boundingBox()])
  expect(signup!.x).toBeGreaterThan(notes!.x + notes!.width)
})

test('is left out of the sitemap', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text()
  expect(sitemap).not.toContain('/preview/notions')
})
