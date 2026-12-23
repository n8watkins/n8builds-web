import { expect, test } from '@playwright/test'

// Round 3 of the app videos in turn, at /preview/app-turns-3 (owner, 2026-12-22: shorter copy, better buttons and a
// GitHub star button for each app). The rows, turns and landings are round 2's (app-turns-2-preview.spec.ts); this
// covers the words and the three buttons.

const PATH = '/preview/app-turns-3'
const APPS = { scribe: 'Scribe', pulse: 'Pulse', traybay: 'Traybay' } as const

test('each app has short words, then the demo, the download and a star on GitHub', { tag: '@cross-browser' }, async ({ page }) => {
  const early: string[] = []
  page.on('request', (r) => {
    if (r.url().includes('/download/')) early.push(r.url())
  })
  await page.goto(PATH)
  const group = page.getByRole('group', { name: "Desktop apps I've built" })
  for (const [slug, name] of Object.entries(APPS)) {
    const app = group.getByRole('article', { name })
    await app.scrollIntoViewIfNeeded()
    const words = await app.locator('[data-app-words] p:not(.sr-only)').allTextContents()
    expect(words).toHaveLength(2)
    expect(words.join(' ').split(/\s+/).length, `${name}'s words`).toBeLessThanOrEqual(40)

    const links = app.getByRole('link')
    await expect(links).toHaveCount(3)
    await expect(links.nth(0)).toHaveAccessibleName(`Try it in your browser: ${name}`)
    await expect(links.nth(0)).toHaveAttribute('href', `/builds/${slug}#live-demo`)
    await expect(links.nth(0)).toHaveAttribute('data-kind', 'primary')
    // The light goes round the demo's button alone.
    await expect(links.nth(0).locator('[data-light]')).toBeAttached()
    await expect(app.locator('[data-light]')).toHaveCount(1)
    await expect(links.nth(1)).toHaveAccessibleName(`Download ${name} for Windows`)
    await expect(links.nth(1)).toHaveAccessibleDescription(/Windows/)
    await expect(links.nth(1)).toHaveAttribute('href', `/download/${slug}`)
    await expect(links.nth(2)).toHaveAccessibleName(`Star ${name} on GitHub (opens in a new tab)`)
    await expect(links.nth(2)).toHaveAttribute('href', `https://github.com/n8watkins/${slug}`)
    await expect(links.nth(2)).toHaveAttribute('target', '_blank')
  }
  // The tests' star counts: Scribe has one, the other two have none to show.
  await expect(group.getByRole('link', { name: /^Star Scribe/ })).toHaveText('Star 1.2k')
  await expect(group.getByRole('link', { name: /^Star Pulse/ })).toHaveText('Star')
  // A preload of a download would count as one.
  expect(early).toEqual([])
})

test('the demo button opens the demo', async ({ page }) => {
  await page.goto(PATH)
  const button = page.getByRole('link', { name: 'Try it in your browser: Scribe' })
  await button.scrollIntoViewIfNeeded()
  await expect.poll(() => button.evaluate((el) => getComputedStyle(el.closest('.reveal') ?? el).transform)).toBe('none')
  await button.click()
  await expect(page).toHaveURL(/\/builds\/scribe#live-demo$/, { timeout: 20_000 })
})

for (const width of [320, 390, 768, 1024, 1440, 1920]) {
  test.describe(`app buttons at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 }, contextOptions: { reducedMotion: 'reduce' } })

    test('the buttons line up, fit, and are easy to press', async ({ page }) => {
      await page.goto(PATH)
      // The newsletter strip above gives its room back once it hears the switch is off: measure after that.
      await expect(page.locator('[data-newsletter="strip"]')).toHaveCount(0)
      for (const slug of Object.keys(APPS)) {
        const row = page.locator(`#tools-i-built [data-turn-app="${slug}"] [data-app-actions]`)
        const room = (await row.boundingBox())!
        const [demo, download, star] = await row.locator('a').evaluateAll((els) =>
          els.map((el) => {
            const { x, y, width: w, height } = el.getBoundingClientRect()
            const label = el.querySelector('[data-shown]')!.getBoundingClientRect()
            return { x, y, right: x + w, height, inside: label.left >= x + 8 && label.right <= x + w - 8 }
          }),
        )
        for (const b of [demo, download, star]) {
          expect(b.height, slug).toBeGreaterThanOrEqual(44)
          expect(b.inside, `${slug}: the label fits its button`).toBe(true)
          expect(b.right).toBeLessThanOrEqual(room.x + room.width + 0.5)
        }
        expect(Math.abs(download.y - star.y)).toBeLessThan(1)
        // On its own line, the demo's button is as wide as the two under it.
        if (Math.abs(demo.y - download.y) > 1) {
          expect(Math.abs(demo.x - download.x)).toBeLessThan(1)
          expect(Math.abs(demo.right - star.right)).toBeLessThan(1)
        }
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    })
  })
}
