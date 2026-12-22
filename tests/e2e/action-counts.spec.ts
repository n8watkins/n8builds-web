import { test, expect, type Page } from '@playwright/test'

/**
 * The anonymous daily counts of the actions that matter (lib/actionCounts.ts): clicks out to
 * GitHub and LinkedIn, and which page a newsletter sign-up came from. What the server does with
 * them is tests/unit/actionCounts.test.ts. No link is really followed.
 */

test.use({ contextOptions: { reducedMotion: 'reduce' } })

const socials = (page: Page) => page.getByRole('navigation', { name: 'Footer social media links' })

/** Every body sent to /api/count, kept here so nothing is counted. */
async function counts(page: Page): Promise<unknown[]> {
  const sent: unknown[] = []
  // The page's own call is recorded: WebKit hides a beacon's body from the test.
  await page.exposeFunction('recordCount', (body: string) => {
    sent.push(JSON.parse(body))
  })
  await page.addInitScript(() => {
    navigator.sendBeacon = (url, body) => {
      if (String(url) === '/api/count') void (window as unknown as { recordCount: (b: string) => void }).recordCount(String(body))
      return true
    }
    // The links open other sites: hold them here, after the page's own listeners.
    window.addEventListener('click', (e) => e.preventDefault())
  })
  return sent
}

test('a click out to GitHub or LinkedIn is counted by site and page, and other links are not', { tag: '@cross-browser' }, async ({ page }) => {
  const sent = await counts(page)
  await page.goto('/privacy')
  await socials(page).scrollIntoViewIfNeeded()
  // The listener comes with the page's scripts, so the first click may be a moment early.
  await expect(async () => {
    await socials(page).getByRole('link', { name: /GitHub/ }).click()
    expect(sent.length).toBeGreaterThan(0)
  }).toPass()
  expect(sent.at(-1)).toEqual({ to: 'github', page: '/privacy' })
  await socials(page).getByRole('link', { name: /LinkedIn/ }).click()
  await expect.poll(() => sent.at(-1)).toEqual({ to: 'linkedin', page: '/privacy' })
  const before = sent.length
  await socials(page).getByRole('link', { name: /Twitter/ }).click()
  await page.waitForTimeout(200)
  expect(sent).toHaveLength(before)
})

test('a click still works where beacons are broken', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    const seen = window as unknown as { tried?: boolean; stopped?: boolean }
    navigator.sendBeacon = () => {
      seen.tried = true
      throw new Error('blocked')
    }
    window.addEventListener('click', (e) => {
      seen.stopped = e.defaultPrevented
      e.preventDefault()
    })
  })
  await page.goto('/privacy')
  await expect(async () => {
    await socials(page).getByRole('link', { name: /GitHub/ }).click()
    expect(await page.evaluate(() => (window as unknown as { tried?: boolean }).tried)).toBe(true)
  }).toPass()
  // Nothing on the page stopped the link, and nothing broke.
  expect(await page.evaluate(() => (window as unknown as { stopped?: boolean }).stopped)).toBe(false)
  expect(errors).toEqual([])
})

test('a newsletter sign-up says which page it came from', { tag: '@cross-browser' }, async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'n8-newsletter-test', value: 'on', url: baseURL! }])
  const bodies: Record<string, unknown>[] = []
  await page.route('/api/newsletter', async (route) => {
    bodies.push(route.request().postDataJSON())
    await route.fulfill({ json: { message: 'ok' } })
  })
  await page.goto('/blog')
  const section = page.locator('[data-newsletter]:visible')
  await expect(section.getByRole('button', { name: 'Subscribe' })).toBeEnabled()
  await section.getByLabel(/email/i).first().fill('reader@example.com')
  await section.getByRole('button', { name: 'Subscribe' }).click()
  await expect.poll(() => bodies[0]?.page, { timeout: 20_000 }).toBe('/blog')
})
