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

/**
 * A stand-in for giscus's client.js that does what the real one does to the page:
 * a div.giscus after the script, holding an iframe with the class
 * giscus-frame--loading (and opacity 0) until the frame has loaded. The test says
 * when it has loaded, with window.__giscusLoaded().
 */
const FAKE_GISCUS = `(() => {
  const script = document.currentScript
  const box = document.createElement('div')
  box.className = 'giscus'
  const frame = document.createElement('iframe')
  frame.className = 'giscus-frame giscus-frame--loading'
  frame.title = 'Comments'
  frame.style.cssText = 'width:100%;min-height:150px;border:none;opacity:0'
  box.appendChild(frame)
  script.insertAdjacentElement('afterend', box)
  window.__giscusLoaded = () => {
    frame.style.removeProperty('opacity')
    frame.classList.remove('giscus-frame--loading')
  }
})()`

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
  // Within half a pixel: Firefox lays the loaded frame out at 287.99997px in the 288px it reserved.
  expect((await host.boundingBox())!.height).toBeGreaterThanOrEqual(before - 0.5)
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow, "no horizontal overflow").toBeLessThanOrEqual(0)
})

for (const viewport of [
  { width: 390, height: 844 },
  { width: 1280, height: 900 },
]) {
  test(`a placeholder fills the space until giscus has loaded, and nothing moves (${viewport.width}px)`, async ({ page }) => {
    await page.route('https://giscus.app/**', (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: FAKE_GISCUS }))
    await page.setViewportSize(viewport)
    await page.goto(WITH_COMMENTS)
    const host = page.locator('#comments [data-comments]')
    const placeholder = host.locator('[data-comments-placeholder="loading"]')
    await expect(placeholder).toBeVisible()
    await expect(placeholder.getByText('Loading comments…', { exact: true }).last()).toBeVisible()
    const placeholderBox = (await placeholder.boundingBox())!
    const hostBox = (await host.boundingBox())!
    expect(placeholderBox.height, 'the placeholder fits the reserved space').toBeLessThanOrEqual(hostBox.height)
    expect(placeholderBox.x + placeholderBox.width).toBeLessThanOrEqual(hostBox.x + hostBox.width + 0.5)

    // The frame is on the page but still loading: the placeholder stays.
    await page.locator('#comments').scrollIntoViewIfNeeded()
    await expect(host.locator('iframe.giscus-frame--loading')).toHaveCount(1)
    await expect(placeholder).toBeVisible()
    const nextTop = () => page.locator('#comments').evaluate((el) => (el.nextElementSibling ?? el.parentElement!.nextElementSibling)?.getBoundingClientRect().top ?? 0)
    const before = { host: (await host.boundingBox())!.height, next: await nextTop() }

    await page.evaluate(() => (window as unknown as { __giscusLoaded: () => void }).__giscusLoaded())
    await expect(placeholder).toBeHidden()
    expect((await host.boundingBox())!.height, 'the reserved space keeps its height').toBe(before.host)
    expect(await nextTop(), 'what follows the comments does not move').toBe(before.next)
  })
}

test('says so when giscus cannot load', async ({ page }) => {
  await page.route('https://giscus.app/**', (route) => route.abort())
  await page.goto(WITH_COMMENTS)
  await page.locator('#comments').scrollIntoViewIfNeeded()
  await expect(page.locator('#comments [data-comments-placeholder="failed"]')).toHaveText("Comments couldn't load right now. Try again later.")
})
