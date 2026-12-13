import { test, expect, type Page } from '@playwright/test'

/**
 * Search on /blog (owner, 2026-12-13: "N8's Notions should have searching"):
 * filters the cards by title, excerpt, topics and tags as you type, keeps the
 * query in the address, and has a no-results state. Runs against the real
 * Sanity posts, so it reads a title from the page rather than assuming one.
 */

const cards = (page: Page) => page.locator('main a[href^="/blog/"]:has(h3)')
const search = (page: Page) => page.getByRole('searchbox', { name: 'Search notes' })

async function open(page: Page, path = '/blog') {
  await page.goto(path)
  // Hydrated: typing before then would be lost.
  await expect(page.getByRole('search')).toHaveAttribute('data-hydrated', 'true')
}

async function firstTitle(page: Page): Promise<string> {
  return (await cards(page).first().locator('h3').innerText()).trim()
}

test('typing filters the notes to the ones that match, and clearing brings them all back', { tag: '@cross-browser' }, async ({ page }) => {
  await open(page)
  const total = await cards(page).count()
  test.skip(total < 2, 'needs two notes')
  const title = await firstTitle(page)
  // A distinctive word from the first title (the longest one).
  const word = title.split(/[^A-Za-z0-9]+/).sort((a, b) => b.length - a.length)[0]

  await search(page).pressSequentially(word.toLowerCase(), { delay: 20 })
  await expect(cards(page).first().locator('h3')).toHaveText(title)
  await expect.poll(() => cards(page).count()).toBeLessThanOrEqual(total)
  for (const h of await cards(page).locator('h3').allInnerTexts()) expect(h.length).toBeGreaterThan(0)
  await expect(page.getByRole('status').filter({ hasText: 'matching' })).toContainText(`matching “${word.toLowerCase()}”`)
  await expect(page).toHaveURL(new RegExp(`[?&]q=${word.toLowerCase()}`))

  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect(cards(page)).toHaveCount(total)
  await expect(search(page)).toBeFocused()
  await expect(page).not.toHaveURL(/[?&]q=/)
})

test('a search with no match says so and offers every note again', { tag: '@cross-browser' }, async ({ page }) => {
  await open(page)
  const total = await cards(page).count()
  await search(page).fill('zzqx-nothing-matches-this')
  await expect(cards(page)).toHaveCount(0)
  const empty = page.locator('[data-notes-empty]')
  await expect(empty).toContainText('No notes match that.')
  await expect(page.getByRole('status').filter({ hasText: 'matching' })).toContainText('0 notes matching')
  await empty.getByRole('button', { name: 'Show all notes' }).click()
  await expect(cards(page)).toHaveCount(total)
  await expect(search(page)).toHaveValue('')
})

test('?q= in the address filters on load, and Escape clears it', async ({ page }) => {
  await open(page)
  const title = await firstTitle(page)
  const word = title.split(/[^A-Za-z0-9]+/).sort((a, b) => b.length - a.length)[0]
  await open(page, `/blog?q=${encodeURIComponent(word)}`)
  await expect(search(page)).toHaveValue(word)
  await expect(cards(page).locator('h3', { hasText: title })).toHaveCount(1)
  await search(page).press('Escape')
  await expect(search(page)).toHaveValue('')
})

test('?topic= in the address picks that topic chip, as the topic links on a post do', async ({ page, request }) => {
  const html = await (await request.get('/blog')).text()
  const slug = html.match(/href="\/blog\/([a-z0-9-]+)"/)?.[1]
  test.skip(!slug, 'needs a post')
  await page.goto(`/blog/${slug}`)
  const chip = page.locator('header a[href^="/blog?topic="]').first()
  test.skip((await chip.count()) === 0, 'the post has no topics')
  const topic = (await chip.innerText()).trim()
  await chip.click()
  await expect(page).toHaveURL(new RegExp(`/blog\\?topic=`))
  await expect(page.getByRole('button', { name: topic, exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('status').filter({ hasText: 'in ' })).toContainText(`in ${topic}`)
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('the full list shows, and the search box is a plain form', async ({ page, request }) => {
    const html = await (await request.get('/blog')).text()
    const linked = new Set([...html.matchAll(/href="\/blog\/([a-z0-9-]+)"/g)].map((m) => m[1])).size
    await page.goto('/blog?q=zzqx-nothing')
    await expect(cards(page)).toHaveCount(linked)
    const form = page.getByRole('search')
    await expect(form).toHaveAttribute('action', '/blog')
    await expect(form).toHaveAttribute('method', 'get')
  })
})
