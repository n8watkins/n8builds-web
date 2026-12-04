import { test, expect, type APIRequestContext } from '@playwright/test'

/**
 * The "Share this note" bar at the end of every blog post.
 */

async function firstBlogPostPath(request: APIRequestContext): Promise<string> {
  const html = await (await request.get('/blog')).text()
  const href = html.match(/href="(\/blog\/[a-z0-9-]+)"/)?.[1]
  expect(href, 'blog index links to at least one post').toBeTruthy()
  return href!
}

test('Share on X opens X compose with the post filled in, in a new tab', { tag: '@smoke' }, async ({ page, request }) => {
  const path = await firstBlogPostPath(request)
  await page.goto(path)
  const title = (await page.locator('h1').first().textContent())!.trim()
  const share = page.getByRole('region', { name: 'Share this note' }).getByRole('link', { name: 'Share on X' })
  await expect(share).toHaveAttribute('target', '_blank')
  const href = new URL((await share.getAttribute('href'))!)
  expect(href.origin + href.pathname).toBe('https://x.com/intent/post')
  expect(href.searchParams.get('text')).toBe(title)
  // The canonical URL, not whatever host the test server runs on.
  expect(href.searchParams.get('url')).toBe(`https://n8builds.dev${path}`)
})

test('Copy link copies the canonical URL and says so', { tag: ['@cross-browser', '@smoke'] }, async ({ page, request, browserName, context }) => {
  const path = await firstBlogPostPath(request)
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto(path)
  const bar = page.getByRole('region', { name: 'Share this note' })
  await bar.getByRole('button', { name: 'Copy link' }).click()
  await expect(bar.getByRole('button', { name: 'Link copied' })).toBeVisible()
  if (browserName === 'chromium') {
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`https://n8builds.dev${path}`)
  }
  // It resets, so a second copy confirms again.
  await expect(bar.getByRole('button', { name: 'Copy link' })).toBeVisible({ timeout: 5000 })
})

test("Copy link says so when the browser won't copy, instead of claiming it did", { tag: '@cross-browser' }, async ({ page, request }) => {
  const path = await firstBlogPostPath(request)
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: () => Promise.reject(new Error('denied')) },
      configurable: true,
    })
    document.execCommand = () => false
    // Every label the button shows: its message lasts 2.5 seconds, which a busy
    // CI browser can miss between polls (WebKit on #24).
    const seen: string[] = ((window as unknown as { __labels: string[] }).__labels = [])
    new MutationObserver(() => {
      const label = document.querySelector('[aria-label="Share this note"] button')?.textContent?.trim()
      if (label && seen.at(-1) !== label) seen.push(label)
    }).observe(document, { subtree: true, childList: true, characterData: true })
  })
  await page.goto(path)
  const bar = page.getByRole('region', { name: 'Share this note' })
  await bar.getByRole('button', { name: 'Copy link' }).click()
  const labels = () => page.evaluate(() => (window as unknown as { __labels: string[] }).__labels)
  await expect.poll(labels).toContain("Couldn't copy")
  expect(await labels()).not.toContain('Link copied')
  // It resets, so another try is possible.
  await expect(bar.getByRole('button', { name: 'Copy link' })).toBeVisible({ timeout: 5000 })
})

test('LinkedIn and Email open with the canonical link filled in', { tag: '@smoke' }, async ({ page, request }) => {
  const path = await firstBlogPostPath(request)
  await page.goto(path)
  const title = (await page.locator('h1').first().textContent())!.trim()
  const bar = page.getByRole('region', { name: 'Share this note' })
  const url = `https://n8builds.dev${path}`

  const linkedin = bar.getByRole('link', { name: 'LinkedIn' })
  await expect(linkedin).toHaveAttribute('target', '_blank')
  await expect(linkedin).toHaveAttribute('rel', /noopener/)
  await expect(linkedin).toContainText('(opens in a new tab)')
  const li = new URL((await linkedin.getAttribute('href'))!)
  expect(li.origin + li.pathname).toBe('https://www.linkedin.com/sharing/share-offsite/')
  expect(li.searchParams.get('url')).toBe(url)

  const mail = new URL((await bar.getByRole('link', { name: 'Email' }).getAttribute('href'))!)
  expect(mail.protocol).toBe('mailto:')
  expect(mail.searchParams.get('subject')).toBe(title)
  expect(mail.searchParams.get('body')).toBe(`${title}\n${url}`)
})

test('the share buttons come in order and are 44px targets', async ({ page, request }) => {
  const path = await firstBlogPostPath(request)
  await page.goto(path)
  const bar = page.getByRole('region', { name: 'Share this note' })
  const items = bar.locator('a, button')
  await expect(items).toHaveCount(5)
  const labels = (await items.allTextContents()).map((t) => t.replace(/\(opens in a new tab\)/, '').trim())
  expect(labels).toEqual(['Share on X', 'LinkedIn', 'Email', 'Copy link', 'Copy Markdown'])
  for (const box of await items.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))) {
    expect(box).toBeGreaterThanOrEqual(44)
  }
})

test('Copy Markdown copies the whole post as Markdown and says so', { tag: ['@cross-browser', '@smoke'] }, async ({ page, request, browserName, context }) => {
  const path = await firstBlogPostPath(request)
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto(path)
  const title = (await page.locator('h1').first().textContent())!.trim()
  const bar = page.getByRole('region', { name: 'Share this note' })
  // The page itself does not carry the Markdown: it is fetched on the click.
  expect(await page.content()).not.toContain(`# ${title}\n`)
  const fetched = page.waitForResponse((r) => r.url().endsWith(`${path}/markdown`))
  await bar.getByRole('button', { name: 'Copy Markdown' }).click()
  expect((await fetched).headers()['content-type']).toContain('text/markdown')
  await expect(bar.getByRole('button', { name: 'Markdown copied' })).toBeVisible()
  if (browserName === 'chromium') {
    const copied = await page.evaluate(() => navigator.clipboard.readText())
    expect(copied.startsWith(`# ${title}\n`)).toBe(true)
    expect(copied).toContain(`https://n8builds.dev${path}`)
  }
  await expect(bar.getByRole('button', { name: 'Copy Markdown' })).toBeVisible({ timeout: 5000 })
})

test("Copy Markdown says so when the copy fails", { tag: '@cross-browser' }, async ({ page, request }) => {
  const path = await firstBlogPostPath(request)
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: () => Promise.reject(new Error('denied')) },
      configurable: true,
    })
    document.execCommand = () => false
  })
  await page.goto(path)
  const bar = page.getByRole('region', { name: 'Share this note' })
  await bar.getByRole('button', { name: 'Copy Markdown' }).click()
  await expect(bar.getByRole('button', { name: "Couldn't copy" })).toBeVisible()
})

test('a post is served as Markdown at /blog/<slug>/markdown, and an unknown one is a 404', async ({ request }) => {
  const path = await firstBlogPostPath(request)
  const res = await request.get(`${path}/markdown`)
  expect(res.status()).toBe(200)
  expect(res.headers()['content-type']).toContain('text/markdown')
  expect(await res.text()).toMatch(/^# .+\n/)
  expect((await request.get('/blog/no-such-post-here/markdown')).status()).toBe(404)
})
