import { test, expect, type APIRequestContext } from '@playwright/test'

/**
 * The post page layout: contents rail (1024px and up), subscribe rail (1280px
 * and up), inline contents on a phone, copy-link on headings, and the
 * previous and next pager.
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
    const html = await (await request.get(`/blog/${slug}`)).text()
    if (/aria-label="On this page"/.test(html)) return slug
  }
  test.skip(true, 'no post has two or more headings')
  return ''
}

test('the old preview address is gone and posts are indexable', async ({ request }) => {
  const [slug] = await postSlugs(request)
  expect((await request.get(`/blog/preview-layout/${slug}`)).status()).toBe(404)
  const html = await (await request.get(`/blog/${slug}`)).text()
  expect(html).not.toMatch(/<meta name="robots" content="noindex/)
  expect(html).not.toContain('Layout preview')
})

test('the contents list jumps to a section and follows the reader', async ({ page, request }) => {
  const slug = await slugWithHeadings(request)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(`/blog/${slug}`)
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

test('from 1280px the subscribe rail sits right of the post; at 1024px it is hidden', async ({ page, request }) => {
  const [slug] = await postSlugs(request)
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(`/blog/${slug}`)
  const rail = page.getByRole('complementary', { name: 'Subscribe and follow' })
  await expect(rail).toBeVisible()
  const box = await page.locator('#post-article').boundingBox()
  const railBox = await rail.boundingBox()
  expect(railBox!.x).toBeGreaterThanOrEqual(box!.x + box!.width)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)

  await page.setViewportSize({ width: 1024, height: 800 })
  await expect(rail).toBeHidden()
})

test('the subscribe rail holds the newsletter card only while the newsletter is on', async ({ page, context, baseURL, request }) => {
  const [slug] = await postSlugs(request)
  await page.setViewportSize({ width: 1280, height: 900 })
  const rail = page.getByRole('complementary', { name: 'Subscribe and follow' })
  const follow = rail.getByRole('region', { name: 'Follow on X' })

  // Off (the default): the rail is the Follow on X card alone, with no empty box or gap above it.
  await page.goto(`/blog/${slug}`)
  await expect(rail).toBeVisible()
  await expect(follow).toBeVisible()
  await expect(page.locator('[data-newsletter]')).toHaveCount(0)
  const first = await rail.boundingBox()
  const card = await follow.boundingBox()
  expect(card!.y - first!.y).toBeLessThanOrEqual(8)

  // On: the newsletter card leads the rail, above Follow on X, and ends the post as well.
  await context.addCookies([{ name: 'n8-newsletter-test', value: 'on', url: baseURL! }])
  await page.goto(`/blog/${slug}`)
  const signup = rail.locator('[data-newsletter="rail"]')
  await expect(signup).toBeVisible()
  await expect(page.locator('[data-newsletter="post"]')).toHaveCount(1)
  const s = await signup.boundingBox()
  const f = await follow.boundingBox()
  expect(s!.y + s!.height).toBeLessThanOrEqual(f!.y)
  expect(s!.width).toBeLessThanOrEqual(16 * 16 + 1)
})

test('the pager links to the neighbouring notes under /blog', async ({ page, request }) => {
  const slugs = await postSlugs(request)
  test.skip(slugs.length < 2, 'needs two posts')
  let found = false
  for (const slug of slugs) {
    await page.goto(`/blog/${slug}`)
    const pager = page.getByRole('navigation', { name: 'More notes in order' })
    if (!(await pager.count())) continue
    found = true
    const hrefs = await pager.getByRole('link').evaluateAll((els) => els.map((e) => e.getAttribute('href')))
    expect(hrefs.length).toBeGreaterThan(0)
    for (const href of hrefs) expect(href).toMatch(/^\/blog\/[a-z0-9-]+$/)
    await pager.getByRole('link').first().click()
    await expect(page).toHaveURL(new RegExp(`${hrefs[0]}$`))
    break
  }
  expect(found, 'some post has a previous or next note').toBe(true)
})

test('a heading has a copy-link button that says Copied', async ({ page, request, context, browserName }) => {
  const slug = await slugWithHeadings(request)
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(`/blog/${slug}`)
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
  await page.goto(`/blog/${slug}`)
  await expect(page.locator('aside nav[aria-label="On this page"]')).toBeHidden()
  await expect(page.getByRole('complementary', { name: 'Subscribe and follow' })).toBeHidden()
  const disclosure = page.locator('details', { has: page.getByText('On this page') })
  await expect(disclosure).toBeVisible()
  expect(await disclosure.evaluate((el) => (el as HTMLDetailsElement).open)).toBe(false)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
  // The Follow on X card ends the post, after the subscribe block.
  await expect(page.getByRole('region', { name: 'Follow on X' }).filter({ visible: true })).toHaveCount(1)
})
