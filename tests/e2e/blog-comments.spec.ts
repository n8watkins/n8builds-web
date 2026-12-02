import { test, expect, type Page } from '@playwright/test'

/**
 * Comments under a post (giscus, stored as GitHub Discussions). They are on for
 * every post (owner, 2026-12-01), and giscus is not requested until the reader scrolls
 * near them. giscus.app is stubbed here, so the tests never depend on it answering.
 */
const WITH_COMMENTS = '/blog/why-i-build-my-desktop-apps-native-first'
const ANOTHER_POST = '/blog/speed-beats-mastery'

/** Record every request to giscus and answer with an empty script. */
async function stubGiscus(page: Page): Promise<string[]> {
  const urls: string[] = []
  await page.route('https://giscus.app/**', (route) => {
    urls.push(route.request().url())
    return route.fulfill({ status: 200, contentType: 'text/javascript', body: '' })
  })
  return urls
}

test('every post has the comments section', async ({ page }) => {
  await stubGiscus(page)
  for (const path of [WITH_COMMENTS, ANOTHER_POST]) {
    await page.goto(path)
    const section = page.locator('article section#comments')
    await expect(section, path).toHaveCount(1)
    await expect(section.getByRole('heading', { level: 2, name: 'Comments' })).toBeVisible()
  }
})

test('giscus is not requested until the reader scrolls to the comments', async ({ page }) => {
  const urls = await stubGiscus(page)
  await page.goto(WITH_COMMENTS)
  await page.waitForLoadState('networkidle')
  expect(urls, 'no giscus request on page load').toEqual([])

  await page.locator('#comments').scrollIntoViewIfNeeded()
  await expect.poll(() => urls.length).toBeGreaterThan(0)
  expect(urls[0]).toBe('https://giscus.app/client.js')
  const script = page.locator('#comments script[src="https://giscus.app/client.js"]')
  await expect(script).toHaveAttribute('data-repo', 'n8watkins/n8builds-comments')
  await expect(script).toHaveAttribute('data-mapping', 'pathname')
  await expect(script).toHaveAttribute('data-strict', '1')
})

test('the comments section reserves its height and does not overflow a phone', async ({ page }) => {
  await stubGiscus(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(WITH_COMMENTS)
  const host = page.locator('#comments [data-comments]')
  const before = (await host.boundingBox())!.height
  expect(before).toBeGreaterThanOrEqual(280)
  await page.locator('#comments').scrollIntoViewIfNeeded()
  await expect(page.locator('#comments script')).toHaveCount(1)
  expect((await host.boundingBox())!.height).toBeGreaterThanOrEqual(before)
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow, "no horizontal overflow").toBeLessThanOrEqual(0)
})
