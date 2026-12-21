import { expect, test, type Page } from '@playwright/test'

// The redesigned per-post emails (owner, 2026-12-21): unlisted at /preview/newsletter-email-2 (the
// recommended one) and /a, /b, /c. Reads the live Sanity posts, as the blog specs do; nothing is sent.
const URL = '/preview/newsletter-email-2'

/** The frame is exactly as tall as the email in it, and the email no wider than the frame. */
async function expectFitted(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const frame = document.querySelector<HTMLIFrameElement>('[data-email-frame]')!
        const doc = frame.contentDocument!
        return {
          tall: doc.body.getBoundingClientRect().height > 400,
          gap: Math.abs(frame.clientHeight - doc.body.getBoundingClientRect().height) < 2,
          sideways: doc.documentElement.scrollWidth > frame.clientWidth || document.documentElement.scrollWidth > window.innerWidth,
        }
      })
    )
    .toEqual({ tall: true, gap: true, sideways: false })
}

test.describe('newsletter email designs', () => {
  test('are unlisted, kept out of the sitemap, and only three', async ({ page, request }) => {
    await page.goto(URL)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    expect(await (await request.get('/sitemap.xml')).text()).not.toContain('/preview/')
    expect((await request.get(`${URL}/d`)).status()).toBe(404)
  })

  for (const letter of ['a', 'b', 'c']) {
    test(`${letter} shows the latest post, fitted at phone and desktop widths`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto(`${URL}/${letter}`)
      const slug = await page.locator('[data-email-picker]').inputValue()
      const subject = (await page.locator('[data-email-subject]').innerText()).trim()
      const email = page.frameLocator('[data-email-frame]')
      await expect(email.locator('h1')).toHaveText(subject)
      await expect(email.locator('[data-email-button]')).toHaveCount(1)
      await expect(email.locator('[data-email-button]')).toHaveAttribute('href', `https://n8builds.dev/blog/${slug}`)
      await expect(email.getByRole('link', { name: 'Unsubscribe' })).toBeVisible()
      await expectFitted(page)
      await page.setViewportSize({ width: 1280, height: 900 })
      await expectFitted(page)
      expect(errors).toEqual([])
    })
  }

  test('colors, width, images, the post and the design can be changed, and the address keeps them', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(`${URL}/b`)
    const email = page.frameLocator('[data-email-frame]')
    const title = email.locator('h1 a')
    const color = () => title.evaluate((el) => getComputedStyle(el).color)
    expect(await color()).toBe('rgb(11, 18, 32)')
    await page.getByRole('button', { name: 'Dark', exact: true }).click()
    await expect.poll(color).toBe('rgb(248, 250, 252)')
    await page.getByRole('button', { name: 'Phone' }).click()
    await expect.poll(async () => (await page.locator('[data-email-frame]').boundingBox())!.width).toBe(390)
    await page.getByRole('button', { name: 'Images' }).click()
    await expect(email.locator('img').first()).toHaveAttribute('src', /^data:/)
    await expectFitted(page)
    await expect(page).toHaveURL(/width=phone&mode=dark&images=off/)

    const options = page.locator('[data-email-picker] option')
    test.skip((await options.count()) < 2, 'Only one post is published.')
    const slug = (await options.nth(1).getAttribute('value'))!
    await page.locator('[data-email-picker]').selectOption(slug)
    await expect(title).toHaveAttribute('href', `https://n8builds.dev/blog/${slug}`)
    await page.getByRole('link', { name: 'C. Digest' }).click()
    await expect(page).toHaveURL(new RegExp(`/c\\?post=${slug}&width=phone&mode=dark&images=off`))
    await expect(title).toHaveAttribute('href', `https://n8builds.dev/blog/${slug}`)
  })
})
