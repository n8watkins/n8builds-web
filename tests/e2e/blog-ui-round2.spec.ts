import { test, expect, type APIRequestContext } from '@playwright/test'
import { X_PROFILE } from '../../lib/x-profile'

/**
 * Blog interface, round 2 (owner, 2026-12-01): the sticky title bar, the
 * breadcrumb, the X profile card, the byline avatar, topics off the cover
 * images, link icons and tall images. Runs against the live Sanity dataset.
 */

async function firstSlug(request: APIRequestContext): Promise<string> {
  const html = await (await request.get('/blog')).text()
  const slug = html.match(/href="\/blog\/([a-z0-9-]+)"/)?.[1]
  expect(slug, 'blog index links to at least one post').toBeTruthy()
  return slug!
}

test('the title bar is hidden at the top, shows the title once the heading has scrolled away, and goes back up', async ({ page, request }) => {
  const slug = await firstSlug(request)
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto(`/blog/${slug}`)
  const title = (await page.locator('article h1').innerText()).trim()
  const bar = page.locator('[data-post-title-bar]')
  await expect(bar).toHaveAttribute('data-shown', 'false')
  await expect(bar).toBeHidden()

  await page.evaluate(() => window.scrollTo({ top: 1400, behavior: 'instant' }))
  await expect(bar).toHaveAttribute('data-shown', 'true')
  await expect(bar).toBeVisible()
  const button = bar.getByRole('button', { name: `${title}, back to top` })
  await expect(button).toHaveText(title)
  // Slim, and right under the navbar.
  await expect.poll(async () => Math.round((await bar.boundingBox())!.y)).toBe(68)
  const box = (await bar.boundingBox())!
  expect(box.height).toBeLessThanOrEqual(46)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)

  await button.click()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(5)
  await expect(bar).toHaveAttribute('data-shown', 'false')
})

test('the title bar does not cover a heading reached from the contents list', async ({ page, request }) => {
  const slug = await firstSlug(request)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(`/blog/${slug}`)
  const links = page.locator('aside nav[aria-label="On this page"]').getByRole('link')
  test.skip((await links.count()) < 2, 'no contents list')
  const href = (await links.last().getAttribute('href'))!
  await links.last().click()
  await expect(page.locator('[data-post-title-bar]')).toHaveAttribute('data-shown', 'true')
  await expect.poll(async () => (await page.locator(`[id="${href.slice(1)}"]`).boundingBox())!.y).toBeGreaterThan(112)
})

test('the title bar has no transition under reduced motion', async ({ page, request }) => {
  const slug = await firstSlug(request)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`/blog/${slug}`)
  expect(await page.locator('[data-post-title-bar]').evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration))).toBeLessThan(0.001)
})

test("the breadcrumb says N8's Notions and links to the index with a 44px target", async ({ page, request }) => {
  const slug = await firstSlug(request)
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto(`/blog/${slug}`)
  await expect(page.getByText('All notes', { exact: true })).toHaveCount(0)
  const crumb = page.getByRole('navigation', { name: 'Breadcrumb' })
  const link = crumb.getByRole('link', { name: "N8's Notions" })
  await expect(link).toHaveAttribute('href', '/blog')
  expect((await link.boundingBox())!.height).toBeGreaterThan(43.9)
})

test('the byline shows the author avatar', async ({ page, request }) => {
  const slug = await firstSlug(request)
  await page.goto(`/blog/${slug}`)
  const byline = page.locator('article header span', { hasText: /^By / }).first()
  await expect(byline.locator('xpath=..').locator('img')).toHaveCount(1)
})

test('the Follow on X card mirrors the X profile', async ({ page, request }) => {
  const slug = await firstSlug(request)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(`/blog/${slug}`)
  const card = page.getByRole('region', { name: 'Follow on X' }).filter({ visible: true })
  await expect(card).toHaveCount(1)
  await expect(card).toContainText('n8')
  await expect(card).toContainText('@n8watkins')
  await expect(card).toContainText('using AI to making things I wish existed')
  await expect(card).toContainText('308 Following')
  await expect(card).toContainText('105 Followers')
  await expect(card.getByRole('link', { name: /Follow on X/ })).toHaveAttribute('href', 'https://x.com/n8watkins')
  // The button reads "Follow on" with X's logo in place of the letter. The verified
  // check shows only while lib/x-profile.ts says the account is verified.
  await expect(card.getByRole('link', { name: /Follow on X/ })).toContainText('Follow on')
  await expect(card.getByText('Verified account')).toHaveCount(X_PROFILE.verified ? 1 : 0)
})

test('no topic chip sits on a card cover; the topic is in the text beside the date', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 })
  await page.goto('/blog')
  const card = page.locator('a[href^="/blog/"]', { has: page.locator('time') }).first()
  const topic = card.locator('time').locator('xpath=../following-sibling::span').first()
  await expect(topic).toBeVisible()
  const cover = card.locator('> div').first()
  await expect(cover).not.toContainText((await topic.innerText()).trim())
})

test('links to known sources get a decorative icon', async ({ page, request }) => {
  const slug = await firstSlug(request)
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto(`/blog/${slug}`)
  const withIcon = page.locator('article a:has(svg[aria-hidden="true"]), article a:has(img[aria-hidden="true"])')
  test.skip((await withIcon.count()) === 0, 'this post links to no known source')
  const icon = withIcon.first().locator('svg, img').first()
  await expect(icon).toHaveAttribute('aria-hidden', 'true')
})

test('a portrait image is capped in height; a landscape one is not', async ({ page, request }) => {
  const slug = await firstSlug(request)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(`/blog/${slug}`)
  const sizes = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLImageElement>('article figure:not(.post-tweet) img')].map((img) => ({
      portrait: Number(img.getAttribute('height')) > Number(img.getAttribute('width')),
      h: img.getBoundingClientRect().height,
    })),
  )
  for (const s of sizes.filter((s) => s.portrait)) expect(s.h).toBeLessThanOrEqual(Math.min(0.7 * 900, 640) + 1)
})

for (const width of [390, 700, 1024, 1440, 1920]) {
  test(`the X card avatar is a true circle at ${width}px`, async ({ page, request }) => {
    const slug = await firstSlug(request)
    await page.setViewportSize({ width, height: 900 })
    await page.goto(`/blog/${slug}`)
    const avatar = page.locator('[data-x-avatar]:visible').first()
    await avatar.scrollIntoViewIfNeeded()
    const box = (await avatar.boundingBox())!
    expect(Math.abs(box.width - box.height)).toBeLessThan(0.5)
    expect(box.width).toBeGreaterThan(44)
  })
}

test('blog cards in a row line up, whatever the length of the topic', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/blog')
  // The cards fade up on load, staggered: measure once they have settled.
  await expect
    .poll(async () => {
      // Two across at 1440px, beside the newsletter column (2026-12-13).
      const tops = await page.locator('main a[href^="/blog/"] h3').evaluateAll((els) => els.slice(0, 2).map((el) => Math.round(el.getBoundingClientRect().top)))
      return tops.length === 2 ? new Set(tops).size : -1
    })
    .toBe(1)
})
