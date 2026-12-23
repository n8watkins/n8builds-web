import { test, expect } from '@playwright/test'

/**
 * A blog post's layout holds still while its lazy images load: each body image
 * carries its own size, so the browser reserves its space before it arrives.
 * Without that, reaching the end of a post pushed the share bar down under the
 * reader's pointer (a WebKit click on "Copy link" landed on the page instead).
 * X post cards (figure.post-tweet) size their own images with CSS, so they are skipped.
 */
test('body images reserve their space, so the end of a post does not move as they load', { tag: '@cross-browser' }, async ({ page, request }) => {
  const html = await (await request.get('/blog')).text()
  const path = html.match(/href="(\/blog\/[a-z0-9-]+)"/)?.[1]
  expect(path, 'blog index links to at least one post').toBeTruthy()
  await page.goto(path!)

  const images = page.locator('article figure:not(.post-tweet) img')
  expect(await images.count(), 'the post has body images').toBeGreaterThan(0)
  for (const img of await images.all()) {
    expect(Number(await img.getAttribute('width'))).toBeGreaterThan(0)
    expect(Number(await img.getAttribute('height'))).toBeGreaterThan(0)
  }

  // Jump to the end before any image has loaded, then let them all load.
  const bar = page.getByRole('region', { name: 'Share this note' })
  await bar.scrollIntoViewIfNeeded()
  const before = await bar.evaluate((el) => el.getBoundingClientRect().top + window.scrollY)
  await page.evaluate(() => {
    for (const img of document.querySelectorAll('article figure:not(.post-tweet) img')) (img as HTMLImageElement).loading = 'eager'
  })
  await expect
    .poll(() => page.evaluate(() => [...document.querySelectorAll<HTMLImageElement>('article figure:not(.post-tweet) img')].every((img) => img.complete)))
    .toBe(true)
  const after = await bar.evaluate((el) => el.getBoundingClientRect().top + window.scrollY)
  expect(Math.abs(after - before)).toBeLessThan(1)
})

test("N8's Notions offers its RSS feed as a button you can't miss", async ({ page }) => {
  await page.goto('/blog')
  const rss = page.getByRole('link', { name: 'Subscribe with RSS' })
  await expect(rss).toBeVisible()
  await expect(rss).toHaveAttribute('href', '/blog/rss.xml')
  // Round 8 of 2026-11-09: a bordered button, above the fold, not a small grey mono link.
  await expect(rss).toBeInViewport()
  expect(await rss.evaluate((el) => getComputedStyle(el).borderTopWidth)).toBe('1px')
  // Feed readers find it too.
  await expect(page.locator('link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute('href', /\/blog\/rss\.xml$/)
})

/**
 * The cover is the largest paint on a post and on the blog index. Next 16's
 * `priority` preloaded it at low priority, behind the scripts; the preload
 * must ask for it at high priority.
 */
test('the cover is preloaded at high priority on a post and on the blog index', async ({ request }) => {
  const index = await (await request.get('/blog')).text()
  const path = index.match(/href="(\/blog\/[a-z0-9-]+)"/)?.[1]
  expect(path, 'blog index links to at least one post').toBeTruthy()
  for (const html of [index, await (await request.get(path!)).text()]) {
    const preloads = html.match(/<link rel="preload" as="image"[^>]*>/g) ?? []
    expect(preloads.length, 'the page preloads its cover').toBeGreaterThan(0)
    expect(preloads[0]).toMatch(/fetchpriority="high"/i)
  }
})

/**
 * X posts are drawn from saved copies (data/x-posts.json). They were bare links on the live site
 * for days when X refused the endpoint they used to come from, so X's hosts are blocked here:
 * the cards must be whole without them.
 */
for (const { slug, shows } of [
  { slug: 'beyond-prompting', shows: ['@BlendiByl', 'wizard sandbox game', 'Nov 14, 2026'] },
  { slug: 'claude-artifacts-arent-going-to-kill-the-app-store', shows: ['@levelsio', 'they will eat everything', 'Aakash Gupta', 'a spinning…'] },
]) {
  test(`X posts in ${slug} show with X out of reach`, { tag: '@cross-browser' }, async ({ page }) => {
    await page.route(/twimg\.com|twitter\.com|\/\/x\.com/, (route) => route.abort())
    await page.goto(`/blog/${slug}`)
    const card = page.locator('#post-article .post-tweet').first()
    await card.scrollIntoViewIfNeeded()
    for (const text of shows) await expect(card).toContainText(text)
    await expect(card).not.toContainText(/Read the (post|comment) on X/)
    const images = card.locator('img')
    expect(await images.count()).toBeGreaterThan(1)
    for (const img of await images.all()) {
      await img.scrollIntoViewIfNeeded()
      await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0)
      expect(await img.evaluate((el: HTMLImageElement) => new URL(el.currentSrc).origin === location.origin)).toBe(true)
    }
    // Nothing in the card is wider than it.
    expect(await card.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0)
  })
}
