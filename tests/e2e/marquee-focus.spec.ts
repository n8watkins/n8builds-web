import { test, expect, type Page } from '@playwright/test'
import { APP_JS } from './app-js'

/**
 * The marquee pauses while focus is inside it, so a focused tile doesn't slide
 * away (components/magicui/marquee.tsx). A visitor can focus a tile before the
 * page hydrates (the tiles are server-rendered), when React isn't listening for
 * the focus event yet: the marquee must still pause once it hydrates.
 */
test.use({ contextOptions: { reducedMotion: 'no-preference' } })

test('a tile focused before hydration pauses its marquee', { tag: '@cross-browser' }, async ({ page }) => {
  // Hold the page's scripts back until the tile has focus, so the focus always
  // lands before hydration (a fixed delay raced the page on a slow runner).
  let release!: () => void
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route(APP_JS, async (route) => {
    await held
    await route.continue()
  })
  // The homepage's AI kit, the site's marquee.
  await page.goto('/', { waitUntil: 'commit' })
  const tiles = page.locator('[data-dino-panel] figure')
  const tile = tiles.and(page.locator('[tabindex="0"]')).first()
  await tile.waitFor({ state: 'attached' })
  const serverTiles = await tiles.count()
  await tile.focus()
  release()

  // Hydration adds the loop's copies.
  await expect.poll(() => tiles.count(), { timeout: 20_000 }).toBeGreaterThan(serverTiles)
  await expect(tile).toBeFocused()
  const playStates = () =>
    tile.evaluate((el) =>
      [...el.closest('[data-marquee-row]')!.children].map(
        (t) => getComputedStyle(t).animationPlayState
      )
    )
  await expect.poll(playStates).toEqual(['paused', 'paused', 'paused', 'paused'])
})

/** Where the focused tile is in its row's window, and its name. */
const focusedTile = (page: Page) =>
  page.evaluate(() => {
    const tile = document.activeElement?.closest('[data-marquee-row] figure')
    if (!tile) return null
    const r = tile.getBoundingClientRect()
    return { left: Math.round(r.left), right: Math.round(r.right), width: window.innerWidth }
  })

for (const width of [390, 1440]) {
  test(`at ${width}px every tile the keyboard reaches is on screen`, { tag: '@cross-browser' }, async ({ page, browserName }) => {
    // Safari's Tab skips what isn't a form control or a link, unless Option is held.
    const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    const row = page.locator('[data-marquee-row]').first()
    await expect.poll(() => row.locator('> *').count()).toBe(4)
    await row.scrollIntoViewIfNeeded()
    // Far enough on that the first tiles have left the screen.
    await row.evaluate((el) => {
      for (const track of el.children) for (const a of track.getAnimations()) a.currentTime = 30_000
    })
    // From just before the row, the way a visitor tabs into it.
    await row.evaluate((el) => {
      const before = document.createElement('button')
      el.before(before)
      before.focus()
    })
    let seen = 0
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press(tab)
      const tile = await focusedTile(page)
      if (!tile) continue
      seen++
      await expect
        .poll(async () => {
          const at = await focusedTile(page)
          return !!at && at.left >= 0 && at.right <= at.width
        }, `stop ${i + 1}: ${JSON.stringify(tile)}`)
        .toBe(true)
    }
    expect(seen).toBeGreaterThan(10)
  })
}

test('a row still stops under the pointer after a trip off screen', { tag: '@cross-browser' }, async ({ page, isMobile }) => {
  test.skip(!!isMobile, 'no pointer to rest on a row')
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/')
  const row = page.locator('[data-marquee-row]').first()
  const track = row.locator('> *').first()
  await expect(row.locator('> *')).toHaveCount(4)
  // The page opens at the top, so the row has been held off screen; it runs again in view.
  await expect.poll(() => track.evaluate((el) => (el as HTMLElement).style.animationPlayState)).toBe('paused')
  await row.scrollIntoViewIfNeeded()
  await expect.poll(() => track.evaluate((el) => getComputedStyle(el).animationPlayState)).toBe('running')
  await row.hover()
  await expect(row).toHaveAttribute('data-paused', 'true')
  const at = () => track.evaluate((el) => el.getBoundingClientRect().left)
  // Two frames for the pause to take effect, then half a second in which nothing may move.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
  const held = await at()
  await page.waitForTimeout(500)
  expect(Math.abs((await at()) - held)).toBeLessThan(1)
})

for (const width of [390, 1440]) {
  test(`with reduced motion the AI kit has its full height from the server at ${width}px`, async ({ browser, baseURL }) => {
    const height = async (javaScriptEnabled: boolean) => {
      const context = await browser.newContext({ baseURL, javaScriptEnabled, reducedMotion: 'reduce', viewport: { width, height: 900 } })
      const page = await context.newPage()
      await page.goto('/')
      if (javaScriptEnabled) await expect(page.locator('[data-marquee-row][role="region"]').first()).toBeAttached()
      const box = await page.locator('#ai-kit').boundingBox()
      await context.close()
      return Math.round(box!.height)
    }
    expect(Math.abs((await height(true)) - (await height(false)))).toBeLessThanOrEqual(2)
  })
}
