import { test, expect, type APIRequestContext } from '@playwright/test'

/**
 * The unlisted preview of the new post layout (/blog/preview-layout/[slug]):
 * contents rail, subscribe rail, copy-link on headings. Out of search engines,
 * the sitemap and the feed; the real post page is unchanged.
 */

async function postSlugs(request: APIRequestContext): Promise<string[]> {
  const html = await (await request.get('/blog')).text()
  const slugs = [...new Set([...html.matchAll(/href="\/blog\/([a-z0-9-]+)"/g)].map((m) => m[1]))]
  expect(slugs.length, 'blog index links to at least one post').toBeGreaterThan(0)
  return slugs
}

/** The first post whose body has headings, so the contents list is there. */
async function slugWithHeadings(request: APIRequestContext): Promise<string> {
  for (const slug of await postSlugs(request)) {
    const html = await (await request.get(`/blog/preview-layout/${slug}`)).text()
    if (/aria-label="On this page"/.test(html)) return slug
  }
  test.skip(true, 'no post has two or more headings')
  return ''
}

test('the preview stays out of search engines, the sitemap and the feed', async ({ request }) => {
  const [slug] = await postSlugs(request)
  const html = await (await request.get(`/blog/preview-layout/${slug}`)).text()
  expect(html).toMatch(/<meta name="robots" content="noindex, nofollow"/)
  expect(await (await request.get('/sitemap.xml')).text()).not.toContain('preview-layout')
  expect(await (await request.get('/blog/rss.xml')).text()).not.toContain('preview-layout')
  expect(await (await request.get('/blog')).text()).not.toContain('preview-layout')
})

test('the contents list jumps to a section and follows the reader', async ({ page, request }) => {
  const slug = await slugWithHeadings(request)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(`/blog/preview-layout/${slug}`)
  const rail = page.locator('aside nav[aria-label="On this page"]')
  const links = rail.getByRole('link')
  expect(await links.count()).toBeGreaterThanOrEqual(2)

  const last = links.last()
  const id = (await last.getAttribute('href'))!.slice(1)
  await last.click()
  await expect(page).toHaveURL(new RegExp(`#${id}$`))
  await expect(page.locator(`[id="${id}"]`)).toBeInViewport()
  await expect(last).toHaveAttribute('aria-current', 'location')

  // The contents rail sits beside the post, not over it.
  const box = await page.locator('#post-article').boundingBox()
  const railBox = await rail.boundingBox()
  expect(railBox!.x + railBox!.width).toBeLessThanOrEqual(box!.x)
})

test('a heading has a copy-link button that says Copied', async ({ page, request, context, browserName }) => {
  const slug = await slugWithHeadings(request)
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(`/blog/preview-layout/${slug}`)
  const button = page.locator('article h2 button, article h3 button').first()
  await button.scrollIntoViewIfNeeded()
  await button.focus()
  await button.press('Enter')
  await expect(button).toContainText('Copied')
  await expect(button).not.toContainText('Copied', { timeout: 5000 })
})

test('on a phone: no rails, the contents list starts closed, nothing scrolls sideways', async ({ page, request }) => {
  const slug = await slugWithHeadings(request)
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto(`/blog/preview-layout/${slug}`)
  await expect(page.locator('aside nav[aria-label="On this page"]')).toBeHidden()
  const disclosure = page.locator('details', { has: page.getByText('On this page') })
  await expect(disclosure).toBeVisible()
  expect(await disclosure.evaluate((el) => (el as HTMLDetailsElement).open)).toBe(false)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
  // The Follow on X card ends the post, after the subscribe block.
  await expect(page.getByRole('region', { name: 'Follow on X' }).filter({ visible: true })).toHaveCount(1)
})
