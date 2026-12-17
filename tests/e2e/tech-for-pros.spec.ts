import { test, expect } from '@playwright/test'

/**
 * Tech for Pros (the owner's SaaS for service businesses) took over from
 * Appturnity on 2026-11-01: "What I'm working on" is its ad (with the quote
 * request since 2026-11-08) and the contact card names it. The site links to it everywhere
 * (2026-11-01): the navbar, the cards, the contact card and the footer, each
 * through the counted n8builds.dev/techforpros short link, and nothing links
 * to Appturnity any more (n8builds.dev/appturnity still redirects).
 */

test.use({ contextOptions: { reducedMotion: 'reduce' } })

test("Tech for Pros' buttons take Appturnity's place, and nothing links to Appturnity", async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('nav[aria-label="Primary"]').getByRole('link', { name: /^techforpros\.com/ })).toHaveAttribute(
    'href',
    '/techforpros?from=navbar'
  )
  // Every link to it is counted: none goes straight to techforpros.com.
  await expect(page.locator('a[href*="techforpros.com"]')).toHaveCount(0)
  // The navbar, the ad (its heading and "Don't see yours?", to its templates) and the footer
  // (the contact panel's link, checked below, loads with the panel).
  expect(await page.locator('a[href^="/techforpros"]').count()).toBeGreaterThanOrEqual(4)
  await expect(page.locator('a[href*="appturnity"]')).toHaveCount(0)
  // Live: nothing says it is on its way (only more templates are, round 3 of 2026-11-02).
  for (const part of ['#now', '#get-in-touch'])
    await expect(page.locator(part), part).not.toContainText(/(?<!templates )coming soon|launching soon|will soon/i)
})

test('"What I\'m working on" advertises Tech for Pros for service businesses', async ({ page }) => {
  await page.goto('/')
  const now = page.locator('#now')
  await expect(now.getByRole('heading', { level: 3, name: 'techforpros.com' })).toBeVisible()
  // About the service for a business (its tagline left with the What's new dialog, 2026-11-02).
  await expect(now).toContainText('your business')
  await expect(now).not.toContainText('local service')
  await expect(page.getByRole('link', { name: 'Check out the lab' })).toHaveCount(0)
})

test('the Work with me section is gone, and the contact panel offers Tech for Pros to any business', async ({ page }) => {
  // TEMP-TRACE: the address over time, to find what drops #contact in CI.
  await page.addInitScript(() => {
    const log: string[] = ((window as unknown as { __log: string[] }).__log = [])
    const t0 = performance.now()
    const d = document.documentElement
    const stamp = (s: string) => log.push(`${Math.round(performance.now() - t0)}ms ${s} ready=${d.hasAttribute('data-contact-ready')} tap=${d.hasAttribute('data-contact-tap')}`)
    stamp('start')
    let last = ''
    setInterval(() => {
      const now = location.pathname + location.hash
      if (now !== last) stamp(`address ${now}`)
      last = now
    }, 5)
    addEventListener('hashchange', () => stamp(`hashchange ${location.hash}`))
    addEventListener('popstate', () => stamp(`popstate ${location.hash}`))
    addEventListener('pageshow', () => stamp('pageshow'))
    addEventListener('error', (e) => stamp(`error ${e.message}`))
  })
  page.on('console', (m) => console.log('CONSOLE', m.type(), m.text().slice(0, 200)))
  page.on('framenavigated', (f) => f === page.mainFrame() && console.log('NAV', f.url()))
  test.info().annotations.push({ type: 'temp-trace', description: 'on' })
  try {
    await runContactCheck(page)
  } finally {
    const log = await page.evaluate(() => (window as unknown as { __log?: string[] }).__log ?? ['no log'])
    console.log('TRACE ' + page.url() + '\n' + log.join('\n'))
  }
})

async function runContactCheck(page: import('@playwright/test').Page) {
  await page.goto('/')
  await expect(page.locator('#work-with-me')).toHaveCount(0)
  await expect(page.getByText('Two ways to put me to work')).toHaveCount(0)
  // The panel's intro, above the contact form.
  await page.goto('/#contact')
  const intro = page.locator('#contact-panel p', { hasText: 'Need technical help with your business?' })
  await expect(intro).toBeVisible({ timeout: 15_000 }) // once the page hydrates and fetches the panel
  await expect(intro).not.toContainText(/consulting|service business/i)
  await expect(intro).toContainText(/Tech for Pros( \(opens in a new tab\))? can help\./)
  await expect(intro.getByRole('link', { name: /Tech for Pros/ })).toHaveAttribute('href', '/techforpros?from=footer')
}

test('the footer has a sitemap and the public contact address', { tag: '@smoke' }, async ({ page }) => {
  await page.goto('/')
  const footer = page.locator('footer').last()
  await footer.scrollIntoViewIfNeeded()
  await expect(footer).not.toContainText('The Consulting Studio')
  await expect(footer.locator('#apt-grad')).toHaveCount(0)
  const sitemap = footer.getByRole('navigation', { name: 'Sitemap' })
  for (const name of ['Featured builds', 'Full build log', 'Notions', 'Developer portfolio', 'Privacy']) {
    await expect(sitemap.getByRole('link', { name: new RegExp(name) }), name).toBeAttached()
  }
  await expect(sitemap.getByRole('link', { name: /Appturnity/ })).toHaveCount(0)
  // Tech for Pros, with its icon, under Work with me (2026-11-01).
  const tfp = sitemap.getByRole('link', { name: /^techforpros\.com/ })
  await expect(tfp).toHaveAttribute('href', '/techforpros?from=footer')
  await expect(tfp.locator('img[src*="techforpros"]')).toBeAttached()
  await expect(footer.locator('a[href^="mailto:"]').first()).toHaveAttribute('href', 'mailto:contact@n8builds.dev')
  await expect(sitemap.getByRole('link', { name: 'contact@n8builds.dev' })).toHaveAttribute('href', 'mailto:contact@n8builds.dev')
  await expect(sitemap.getByRole('link', { name: 'Contact form' })).toHaveAttribute('href', '/#contact')
  await expect(footer.locator('a[href*="gmail"]')).toHaveCount(0)
  await expect(footer).toContainText('© 2026 n8builds.dev. All rights reserved.')
})

test('the contact form labels and placeholders do not repeat each other', async ({ page }) => {
  await page.goto('/#contact')
  const form = page.locator('#contact-panel form')
  await expect(form).toBeVisible({ timeout: 15_000 })
  for (const [label, placeholder] of [
    ['Name', 'Jane Smith'],
    ['Email', 'jane@company.com'],
    ['Message', 'What are you building, and where can I help?'],
  ]) {
    await expect(form.getByLabel(label)).toHaveAttribute('placeholder', placeholder)
  }
})
