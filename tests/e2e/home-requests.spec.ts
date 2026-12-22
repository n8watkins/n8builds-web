import { test, expect, type Page } from '@playwright/test'

/**
 * What the homepage asks for on its own. Every link that scrolled into view preloaded its page, 40
 * requests in one calm scroll, and each counts toward the site's flood limit. Now a card or a row
 * preloads when a visitor reaches for it (components/ui/IntentLink.tsx); the navbar and the
 * sections' own buttons still do in view.
 */

test.use({ contextOptions: { reducedMotion: 'reduce' } })

function preloads(page: Page): string[] {
  const seen: string[] = []
  page.on('request', (r) => {
    const url = new URL(r.url())
    if (url.searchParams.has('_rsc')) seen.push(url.pathname)
  })
  return seen
}

async function readToTheEnd(page: Page) {
  for (;;) {
    const end = await page.evaluate(() => {
      const last = scrollY + innerHeight >= document.documentElement.scrollHeight - 2
      scrollBy({ top: 600, behavior: 'instant' })
      return last
    })
    await page.waitForTimeout(120)
    if (end) break
  }
  await page.waitForTimeout(800)
}

test('reading the homepage preloads the section buttons, not every card', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const seen = preloads(page)
  await page.goto('/')
  await readToTheEnd(page)
  const pages = [...new Set(seen)]
  expect(pages).toContain('/builds')
  expect(pages).toContain('/blog')
  // No single post, build or footer page.
  expect(pages.filter((p) => p.startsWith('/blog/') || p.startsWith('/builds/') || p === '/privacy')).toEqual([])
  expect(seen.length).toBeLessThanOrEqual(16)
})

test('pointing at a card preloads its page, and so does tabbing to a link', async ({ page, isMobile }) => {
  test.skip(!!isMobile, 'no pointer')
  const seen = preloads(page)
  await page.goto('/')
  await expect(page.getByTestId('home-sidebar')).toHaveAttribute('data-ready', '', { timeout: 20_000 })
  const card = page.locator('#lab a[href^="/builds/"]:visible').first()
  await card.scrollIntoViewIfNeeded()
  await card.hover()
  await expect.poll(() => seen).toContain(await card.getAttribute('href'))
  expect(seen).not.toContain('/privacy')
  await page.locator('footer a[href="/privacy"]').first().focus()
  await expect.poll(() => seen).toContain('/privacy')
})

test("the homepage loads none of the previews' own parts", async ({ request }) => {
  const html = await (await request.get('/')).text()
  const files = [...new Set(html.match(/\/_next\/static\/[^"'\\ ]+\.(?:js|css)/g))]
  expect(files.length).toBeGreaterThan(5)
  const code = (await Promise.all(files.map(async (f) => (await request.get(f)).text()))).join('\n')
  // The detail dialog, the setup picker, the playing tabs and the drifting glows.
  for (const part of ['data-featured-dialog', 'data-setup-picker', 'data-play-tabs', '_drift']) expect((code + html).includes(part), part).toBe(false)
})
