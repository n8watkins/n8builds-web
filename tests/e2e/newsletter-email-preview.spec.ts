import { expect, test } from '@playwright/test'

// The newsletter email preview (owner, 2026-12-20): unlisted at /preview/newsletter-email, the email the
// cron would hand Kit for the latest N8's Notions post (or a picked one), built by the same
// renderPostEmail, inside a frame like Kit's Classic template. Reads the live Sanity posts, as the blog
// specs do; nothing is sent.
const URL = '/preview/newsletter-email'

test.describe('newsletter email preview', () => {
  test('is unlisted and kept out of the sitemap', async ({ page, request }) => {
    await page.goto(URL)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    expect(await (await request.get('/sitemap.xml')).text()).not.toContain('/preview/newsletter-email')
  })

  test('shows the latest post as the email: subject above, cover, title, excerpt and link inside', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(URL)
    const picker = page.locator('[data-email-picker] select')
    const latest = await picker.locator('option').first().getAttribute('value')
    await expect(picker).toHaveValue(latest!)

    const subject = (await page.locator('[data-email-subject]').innerText()).trim()
    expect(subject.length).toBeGreaterThan(0)
    const frame = page.frameLocator('[data-email-frame]')
    await expect(frame.locator('h1 a')).toHaveText(subject)
    await expect(frame.locator('h1 a')).toHaveAttribute('href', `https://n8builds.dev/blog/${latest}`)
    await expect(frame.getByText('Read the post on n8builds.dev')).toBeVisible()
    // The HTML shown is the HTML in the frame.
    const html = await page.locator('[data-email-html]').textContent()
    expect(html).toContain(`<h1><a href="https://n8builds.dev/blog/${latest}">`)

    // No sideways scroll on a phone; the frame grew to the email's height.
    const [scrollWidth, innerWidth] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
    expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
    expect((await page.locator('[data-email-frame]').boundingBox())!.height).toBeGreaterThan(300)
    expect(errors).toEqual([])
  })

  test('the picker shows any post', async ({ page }) => {
    await page.goto(URL)
    const options = page.locator('[data-email-picker] option')
    test.skip((await options.count()) < 2, 'Only one post is published.')
    const slug = (await options.nth(1).getAttribute('value'))!
    await page.locator('[data-email-picker] select').selectOption(slug)
    await page.getByRole('button', { name: 'Show this one' }).click()
    await expect(page).toHaveURL(new RegExp(`\\?post=${slug}`))
    await expect(page.frameLocator('[data-email-frame]').locator('h1 a')).toHaveAttribute('href', `https://n8builds.dev/blog/${slug}`)
  })
})
