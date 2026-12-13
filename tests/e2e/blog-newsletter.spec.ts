import { test, expect, type BrowserContext, type Page, type APIRequestContext } from '@playwright/test'

/**
 * Where the newsletter shows on the blog (owner, 2026-12-13: "I don't really
 * see the newsletter on the side, I have to go to the bottom to see the
 * newsletter. And I'm not really seeing any call to actions to join the
 * newsletter."). The test server turns the newsletter on per browser with the
 * `n8-newsletter-test=on` cookie (lib/newsletter/server.ts).
 */

async function turnOn(context: BrowserContext, baseURL: string | undefined) {
  await context.addCookies([{ name: 'n8-newsletter-test', value: 'on', url: baseURL! }])
}

async function firstSlug(request: APIRequestContext): Promise<string> {
  const html = await (await request.get('/blog')).text()
  const slug = html.match(/href="\/blog\/([a-z0-9-]+)"/)?.[1]
  expect(slug).toBeTruthy()
  return slug!
}

/** The element's box against the viewport. */
const box = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((el) => {
    const r = el.getBoundingClientRect()
    return { top: r.top, bottom: r.bottom, height: r.height, width: r.width }
  })

test.describe('desktop', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop layout')

  test('/blog has the sign-up in a side column, on screen at load and still there at the bottom', async ({ page, context, baseURL }) => {
    await turnOn(context, baseURL)
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/blog')
    const aside = page.getByRole('complementary', { name: 'Newsletter' })
    const rail = aside.locator('[data-newsletter="rail"]')
    await expect(rail).toBeVisible()
    await expect(rail.getByRole('heading', { name: 'Get new posts by email' })).toBeVisible()
    // The end-of-page copy and the one-line call to action are for narrower screens.
    await expect(page.locator('[data-newsletter="index"]')).toBeHidden()
    await expect(page.locator('[data-newsletter-cta]:visible')).toHaveCount(0)

    const atLoad = await box(page, '[data-newsletter="rail"]')
    expect(atLoad.bottom).toBeLessThanOrEqual(800)
    // Beside the notes, not under them.
    const firstCard = await box(page, 'main a[href^="/blog/"]:has(h3)')
    expect(atLoad.top).toBeLessThan(firstCard.bottom)

    // Sticky: scrolled down to the last row of notes, it is still fully on screen
    // (past the list it scrolls away with the column, as sticky does).
    await page.evaluate(() => {
      const cards = document.querySelectorAll('main a[href^="/blog/"]:has(h3)')
      const last = cards[cards.length - 1].getBoundingClientRect()
      window.scrollTo({ top: last.top + window.scrollY - 500, behavior: 'instant' })
    })
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(800)
    await expect
      .poll(async () => {
        const b = await box(page, '[data-newsletter="rail"]')
        return b.top >= 0 && b.bottom <= 800
      })
      .toBe(true)
  })

  test('between 1024 and 1279px a post has the invitation under its contents, and it stays in view', async ({ page, context, baseURL, request }) => {
    await turnOn(context, baseURL)
    const slug = await firstSlug(request)
    await page.setViewportSize({ width: 1100, height: 800 })
    await page.goto(`/blog/${slug}`)
    const cta = page.getByRole('complementary', { name: 'Table of contents' }).locator('[data-newsletter-cta]')
    await expect(cta).toBeVisible()
    await expect(page.locator('[data-newsletter-cta]:visible')).toHaveCount(1)
    await page.evaluate(() => window.scrollTo({ top: 1500, behavior: 'instant' }))
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1000)
    await expect(cta).toBeInViewport()
    await cta.click()
    await expect(page.locator('#newsletter-post-email')).toBeFocused()
  })

  test("a post's subscribe rail stays in view while reading", async ({ page, context, baseURL, request }) => {
    await turnOn(context, baseURL)
    const slug = await firstSlug(request)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(`/blog/${slug}`)
    await expect(page.locator('[data-newsletter="rail"]')).toBeVisible()
    await expect(page.locator('[data-newsletter-cta]:visible')).toHaveCount(0)
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight / 2, behavior: 'instant' }))
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1000)
    await expect
      .poll(async () => {
        const b = await box(page, '[data-newsletter="rail"]')
        return b.top >= 0 && b.bottom <= 900
      })
      .toBe(true)
  })
})

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('/blog invites people on the first screen, and the invitation goes to the sign-up', async ({ page, context, baseURL }) => {
    await turnOn(context, baseURL)
    await page.goto('/blog')
    const cta = page.locator('[data-newsletter-cta]')
    await expect(cta).toBeVisible()
    expect((await box(page, '[data-newsletter-cta]')).bottom).toBeLessThanOrEqual(844)
    await expect(page.locator('[data-newsletter="rail"]')).toBeHidden()
    await cta.click()
    await expect(page.locator('#newsletter-index-email')).toBeFocused()
    await expect(page.locator('[data-newsletter="index"]')).toBeInViewport()
  })

  test("a post invites people early and ends with the sign-up", async ({ page, context, baseURL, request }) => {
    await turnOn(context, baseURL)
    const slug = await firstSlug(request)
    await page.goto(`/blog/${slug}`)
    const cta = page.locator('[data-newsletter-cta]:visible')
    await expect(cta).toBeVisible()
    // Early: under the cover and summary, within the first few screens, long before the end.
    const ctaTop = await cta.evaluate((el) => el.getBoundingClientRect().top + window.scrollY)
    const endTop = await page.locator('[data-newsletter="post"]').evaluate((el) => el.getBoundingClientRect().top + window.scrollY)
    expect(ctaTop).toBeLessThan(3 * 844)
    expect(ctaTop).toBeLessThan(endTop / 2)
    await cta.click()
    await expect(page.locator('#newsletter-post-email')).toBeFocused()
    await expect(page.locator('[data-newsletter="post"]')).toBeInViewport()
  })

  test('with the newsletter off there is no invitation either', async ({ page, request }) => {
    const slug = await firstSlug(request)
    for (const path of ['/blog', `/blog/${slug}`]) {
      const status = page.waitForResponse('/api/newsletter/status')
      await page.goto(path)
      await status
      await expect(page.locator('[data-newsletter-cta]')).toHaveCount(0)
    }
  })
})

test('the home page preview ends the N8\'s Notions band with a one-line sign-up; the live home page does not yet', async ({ page, context, baseURL }) => {
  await turnOn(context, baseURL)
  await page.goto('/preview/sidebar')
  const band = page.locator('#notions')
  const strip = band.locator('[data-newsletter="strip"]')
  await expect(strip).toBeVisible()
  await expect(strip.getByRole('heading', { name: "Get N8's Notions by email" })).toBeVisible()
  await expect(strip.getByRole('textbox', { name: 'Email' })).toBeVisible()
  // One line: no topic choice (it signs up for Everything).
  await expect(strip.getByRole('checkbox')).toHaveCount(0)

  const status = page.waitForResponse('/api/newsletter/status')
  await page.goto('/')
  await status
  await expect(page.locator('#notions [data-newsletter]')).toHaveCount(0)
})
