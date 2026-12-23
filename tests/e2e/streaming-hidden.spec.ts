import { expect, test } from '@playwright/test'
import { STREAMING_SHOWN } from '../../lib/streaming'
import { E2E_BASE_URL } from '../e2e-env'

// While streaming is not shown (owner, 2026-12-23; lib/streaming.ts), nothing on the site offers it, even while a
// stream is live. The channels and /live stay. With it shown again, live.spec.ts covers the player instead.

test.skip(STREAMING_SHOWN, 'streaming is shown: live.spec.ts covers it')

test.use({ viewport: { width: 1440, height: 900 } })

test('live or not, no page asks for the stream, opens a player or shows a Twitch link', { tag: '@smoke' }, async ({ page, context }) => {
  await context.addCookies([{ name: 'n8-live-test', value: 'both', url: E2E_BASE_URL }])
  const asked: string[] = []
  page.on('request', (r) => {
    if (/\/api\/live|twitch\.tv|youtube-nocookie/.test(r.url())) asked.push(r.url())
  })
  await page.goto('/')
  // The poll would start once the page has loaded and gone idle.
  await page.waitForLoadState('load')
  await page.waitForTimeout(3000)
  expect(asked).toEqual([])
  await expect(page.locator('[data-live-player], [data-nav-live-dot]')).toHaveCount(0)
  await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: /Twitch/ })).toHaveCount(0)
})

test('no link to the channels or to /live in the footer, the contact panel, the build page or the privacy page', async ({ page }) => {
  await page.goto('/#contact')
  const panel = page.getByRole('dialog', { name: /Want to work together/ })
  await expect(panel).toBeVisible({ timeout: 15_000 })
  await expect(panel).not.toContainText('Watch me build live')
  const footer = page.locator('footer').last()
  await expect(footer.getByRole('link', { name: 'Live', exact: true })).toHaveCount(0)
  await expect(footer.getByRole('link', { name: /Twitch|YouTube/ })).toHaveCount(0)

  await page.goto('/builds/n8builds')
  await expect(page.locator('main')).not.toContainText(/live-stream corner player|Twitch/)

  await page.goto('/privacy')
  await expect(page.getByRole('heading', { name: 'Videos in notes' })).toBeAttached()
  await expect(page.getByRole('heading', { name: 'Live streams' })).toHaveCount(0)
  await expect(page.locator('main')).not.toContainText('Twitch')
})

test('/live still answers, but search engines and agents are not sent to it', async ({ page, request }) => {
  const response = await page.goto('/live')
  expect(response?.status()).toBe(200)
  await expect(page.getByRole('heading', { level: 1, name: 'Not live right now' })).toBeVisible()
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  expect(await (await request.get('/sitemap.xml')).text()).not.toMatch(/\/live</)
  expect(await (await request.get('/llms.txt')).text()).not.toMatch(/\/live\b|twitch/i)
  await page.goto('/')
  expect((await page.locator('script[type="application/ld+json"]').allTextContents()).join('')).not.toMatch(/twitch/i)
})
