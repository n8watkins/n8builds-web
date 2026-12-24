import { expect, test, type Page } from '@playwright/test'

// Round three of the per-post email (owner, 2026-12-21): unlisted at /preview/newsletter-email-3, the
// digest with a light that runs along the wire in its header. Reads the live Sanity posts, as the blog
// specs do; nothing is sent.
const URL = '/preview/newsletter-email-3'

const frameOf = (page: Page) => page.frameLocator('[data-email-frame]')
const wire = (page: Page) => frameOf(page).locator('img[src*="notions-wire"]')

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

test.describe('newsletter email, round three', () => {
  test('opens on the animated email for the latest post, fitted from a small phone to a desktop', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(URL)
    await expect(page.getByRole('button', { name: 'Animated' })).toHaveAttribute('aria-pressed', 'true')
    const slug = await page.locator('[data-email-picker]').inputValue()
    const subject = (await page.locator('[data-email-subject]').innerText()).trim()
    const email = frameOf(page)
    await expect(email.locator('h1')).toHaveText(subject)
    await expect(email.locator('[data-email-button]')).toHaveText('Read the full post')
    await expect(email.locator('[data-email-button]')).toHaveAttribute('href', `https://n8builds.dev/blog/${slug}`)
    await expect(email.getByRole('link', { name: 'Unsubscribe' })).toBeVisible()
    await expect(wire(page)).toHaveAttribute('src', '/email/notions-wire.gif')
    await expect.poll(() => wire(page).evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(1104)
    await expectFitted(page)

    // The cover fills the phone from edge to edge.
    const cover = email.locator('.e-cover img')
    if (await cover.count()) {
      const [picture, frame] = [await cover.boundingBox(), await page.locator('[data-email-frame]').boundingBox()]
      expect(Math.abs(picture!.width - frame!.width)).toBeLessThan(1)
    }
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      await expectFitted(page)
    }
    expect(errors).toEqual([])
  })

  test('the Kit template copies with one tap', async ({ page }) => {
    // Clipboard permissions differ per browser, so the write is caught on its way.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text: string) => void ((window as unknown as { copied: string }).copied = text) } })
    })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(URL)
    await page.getByText('The Kit template for this design').click()
    await expect(page.getByText('n8 Notions', { exact: true })).toBeVisible()
    const button = page.locator('[data-copy-template]')
    await button.click()
    await expect(button).toHaveText('Copied')
    const copied = await page.evaluate(() => (window as unknown as { copied: string }).copied)
    expect(copied).toBe(await page.locator('[data-email-template]').textContent())
    for (const needed of ['{{ message_content }}', '{{ unsubscribe_url }}', '{{ address }}']) expect(copied).toContain(needed)
  })

  test('the header can be still, and is still for those who ask for less motion', async ({ page }) => {
    await page.goto(URL)
    await page.getByRole('button', { name: 'Still' }).click()
    await expect(wire(page)).toHaveAttribute('src', '/email/notions-wire.png')
    await expect(page).toHaveURL(/motion=still/)
    await page.reload()
    await expect(wire(page)).toHaveAttribute('src', '/email/notions-wire.png')
    await page.getByRole('button', { name: 'Animated' }).click()
    await expect(page).not.toHaveURL(/motion=/)

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.reload()
    await expect.poll(() => wire(page).evaluate((el: HTMLImageElement) => el.currentSrc)).toMatch(/notions-wire\.png$/)
  })

  test('width, colors, images and the post can be changed, and the address keeps them', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(`${URL}?motion=still`)
    const email = frameOf(page)
    await page.getByRole('button', { name: 'Phone' }).click()
    await expect.poll(async () => (await page.locator('[data-email-frame]').boundingBox())!.width).toBe(390)
    await page.getByRole('button', { name: 'Gmail dark' }).click()
    await expect.poll(() => email.locator('html').evaluate((el) => getComputedStyle(el).filter)).toContain('invert(1)')
    await page.getByRole('button', { name: 'Images' }).click()
    await expect(email.locator('img').first()).toHaveAttribute('src', /^data:/)
    await expectFitted(page)
    await expect(page).toHaveURL(/motion=still&width=phone&mode=inverted&images=off/)

    const options = page.locator('[data-email-picker] option')
    test.skip((await options.count()) < 2, 'Only one post is published.')
    const slug = (await options.nth(1).getAttribute('value'))!
    await page.locator('[data-email-picker]').selectOption(slug)
    await expect(email.locator('h1 a')).toHaveAttribute('href', `https://n8builds.dev/blog/${slug}`)
    await expect(page).toHaveURL(new RegExp(`post=${slug}&motion=still&width=phone&mode=inverted&images=off`))
  })

  test('the button glows under a pointer', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(URL)
    const cell = frameOf(page).locator('.e-btn')
    const shadow = () => cell.evaluate((el) => getComputedStyle(el).boxShadow)
    expect(await shadow()).toBe('none')
    await cell.hover()
    await expect.poll(shadow).toContain('28px')
  })
})
