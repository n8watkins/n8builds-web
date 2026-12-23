import AxeBuilder from '@axe-core/playwright'
import { test, expect, type Page } from '@playwright/test'
import { APP_JS } from './app-js'
import { asLinux, asMac, asPhone, asWindows } from './platform'

/**
 * Desktop builds (owner, 2026-11-29): Pulse and Traybay each say, in a line for
 * the visitor's own system, whether the app runs there. "Planned" is not
 * available, and a system with no download gets no download button, only the
 * systems that do have one linked. Scribe's own page (2026-12-21) says the same
 * to everyone: for Windows, with Mac and Linux paused (scribe-page.spec.ts).
 *
 * The page renders a version of the block for every system and shows the
 * visitor's from an attribute set before the first paint (lib/platform.ts), so
 * locators here look at what is visible.
 */

test.use({ contextOptions: { reducedMotion: 'reduce' } })

type Os = 'windows' | 'mac' | 'linux'
const AS = { windows: asWindows, mac: asMac, linux: asLinux } as const
const NAME = { windows: 'Windows', mac: 'macOS', linux: 'Linux' } as const

async function visit(page: Page, slug: string, os: Os | 'phone') {
  await page.addInitScript(os === 'phone' ? asPhone : AS[os])
  await page.goto(`/builds/${slug}`)
  const header = page.locator('main header')
  await expect(header.locator('[data-build-platform]:visible')).toHaveAttribute('data-build-platform', os === 'phone' ? 'other' : os)
  return header
}

/**
 * What each app says to a visitor on each system. Where it runs, the download
 * button says so and there is no line (owner, 2026-12-10: "this line seems
 * unnecessary"); where it does not, one short line and no button.
 */
const LINES: Record<string, Record<Os, { line: string } | { download: { name: string; href: string } }>> = {
  pulse: {
    windows: { download: { name: 'Download for Windows', href: '/download/pulse' } },
    mac: { line: "You're on macOS. Pulse is Windows only." },
    linux: { line: "You're on Linux. Pulse is Windows only." },
  },
  traybay: {
    windows: { download: { name: 'Download for Windows', href: '/download/traybay' } },
    mac: { line: "You're on macOS. Traybay is Windows only." },
    linux: { line: "You're on Linux. Traybay is Windows only." },
  },
}

for (const [slug, perOs] of Object.entries(LINES)) {
  for (const [os, expected] of Object.entries(perOs) as [Os, (typeof perOs)[Os]][]) {
    test(`${slug} says plainly whether it runs on ${NAME[os]}`, { tag: '@cross-browser' }, async ({ page }) => {
      const header = await visit(page, slug, os)
      const line = header.locator('[data-os-line]:visible')
      // One version of the block shows, the others are out of the page and the accessibility tree.
      await expect(header.locator('[data-build-platform]:visible')).toHaveCount(1)
      if ('download' in expected) {
        await expect(line).toHaveCount(0)
        const link = header.getByRole('link', { name: expected.download.name })
        await expect(link).toHaveAttribute('href', expected.download.href)
        await expect(header.locator('[data-no-download]:visible')).toHaveCount(0)
      } else {
        await expect(line).toHaveText(expected.line)
        await expect(line).toHaveAttribute('data-os-supported', 'false')
        // Not available: the line says so, and there is no button, disabled or otherwise.
        await expect(line).toHaveAttribute('data-no-download', os)
        await expect(header.getByRole('link', { name: `Download for ${NAME[os]}` })).toHaveCount(0)
        await expect(header.getByRole('button')).toHaveCount(0)
        // Only the system that has a download is linked, under it.
        await expect(header.getByRole('link', { name: 'Download for Windows' })).toHaveAttribute('href', `/download/${slug}`)
        // Pulse (owner, 2026-12-10) and Traybay (owner, 2026-12-07) are Windows only: no request link.
        await expect(header.getByRole('link', { name: /Request a/ })).toHaveCount(0)
      }
    })
  }
}

test('the first paint already names the right system, before the page hydrates', async ({ page }) => {
  // Held back: the server HTML and the attribute set in the head are all the page has.
  await page.route(APP_JS, (route) => route.abort())
  await page.addInitScript(asMac)
  await page.goto('/builds/pulse')
  const header = page.locator('main header')
  await expect(header.locator('[data-os-line]:visible')).toHaveText(
    "You're on macOS. Pulse is Windows only.",
  )
  await expect(header.getByRole('link', { name: 'Download for Windows' })).toHaveAttribute('href', '/download/pulse')
  await expect(page.getByText("You're on Windows.")).toBeHidden()
})

test('the block hydrates without a mismatch and does not move', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (m) => {
    if (m.type() === 'error' && /hydrat|did not match/i.test(m.text())) errors.push(m.text())
  })
  await page.addInitScript(asLinux)
  await page.goto('/builds/traybay')
  const line = page.locator('main header [data-os-line]:visible')
  const before = await line.boundingBox()
  await page.waitForLoadState('networkidle')
  expect(await line.boundingBox()).toEqual(before)
  expect(errors).toEqual([])
})

test('a crawler, or a browser without script, gets the neutral line and the Windows download', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  for (const [slug, line] of [
    ['pulse', 'Pulse is a desktop app for Windows.'],
    ['traybay', 'Traybay is a desktop app for Windows.'],
  ] as const) {
    await page.goto(`/builds/${slug}`)
    const header = page.locator('main header')
    await expect(header.locator('[data-os-line]:visible')).toHaveText(line)
    await expect(header.getByRole('link', { name: 'Download for Windows' })).toHaveAttribute('href', `/download/${slug}`)
  }
  await context.close()
})

test('a phone is told which systems the app is for, and still gets the Windows download', async ({ page }) => {
  for (const [slug, line] of [
    ['pulse', 'Pulse is a desktop app for Windows.'],
    ['traybay', 'Traybay is a desktop app for Windows.'],
  ] as const) {
    const header = await visit(page, slug, 'phone')
    await expect(header.locator('[data-os-line]:visible')).toHaveText(line)
    await expect(header.getByRole('link', { name: 'Download for Windows' })).toHaveAttribute('href', `/download/${slug}`)
  }
})

// Owner, 2026-12-10: "just say windows only", not a row per system.
for (const slug of ['pulse', 'traybay']) {
  test(`${slug} says Windows only, beside Star | GitHub, with no row per system`, async ({ page }) => {
    await page.goto(`/builds/${slug}`)
    const header = page.locator('main header')
    const chip = header.locator('[data-available-on]')
    await expect(chip).toHaveCount(1)
    await expect(chip).toHaveText('Windows only')
    await expect(chip).toHaveAttribute('data-windows-only')
    await expect(header.locator('dt')).toHaveCount(0)
    const [star, only] = await Promise.all([header.getByRole('link', { name: /GitHub/ }).first().boundingBox(), chip.boundingBox()])
    expect(Math.abs(star!.y + star!.height / 2 - (only!.y + only!.height / 2)), `${slug}: on the Star | GitHub line`).toBeLessThan(4)
  })
}

// Owner, 2026-12-10: Traybay is native (Slint) since 0.7.0, and shows real pictures of its window.
test("Traybay's page shows its native stack and its CI's pictures, with no Tauri as today's app", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/builds/traybay')
  const how = page.getByRole('region', { name: "How it's built" })
  await how.scrollIntoViewIfNeeded()
  await expect(how.getByRole('tabpanel')).toContainText('Slint · Rust')
  for (const tab of await how.getByRole('tab').all()) {
    await tab.click()
    await expect(how.getByRole('tabpanel')).not.toContainText('Tauri')
  }
  await expect(page.getByRole('region', { name: 'Why I built it' })).not.toContainText('Tauri')
  // The live demo's still (its window, before it loads), with Slint's badge right under it.
  await expect(page.locator('[data-build-picture] [data-build-demo] img').first()).toHaveAttribute('alt', /^Traybay's hub/)
  await expect(page.locator('[data-build-picture] [data-demo-notices] img')).toHaveAttribute('alt', 'Made with Slint')
  await expect(page.locator('[data-built-with] a[href="https://slint.dev"]')).toBeVisible()
})

test('Pulse and Traybay have their own pages, named Traybay, with their real downloads', async ({ page, request }) => {
  await page.goto('/builds/traybay')
  await expect(page.getByRole('heading', { level: 1, name: 'Traybay' })).toBeVisible()
  await expect(page).toHaveTitle(/^Traybay: One tray for your local apps \| n8builds/)
  await page.goto('/builds/pulse')
  await expect(page.getByRole('heading', { level: 1, name: 'Pulse' })).toBeVisible()

  // Real release files (a fixed release in tests), never a dead link.
  const pulse = await request.get('/download/pulse', { maxRedirects: 0 })
  expect(pulse.status()).toBe(307)
  expect(pulse.headers().location).toBe('https://github.com/n8watkins/pulse/releases/download/v0.5.0/Pulse-0.5.0-setup.exe')
  const traybay = await request.get('/download/traybay', { maxRedirects: 0 })
  expect(traybay.status()).toBe(307)
  expect(traybay.headers().location).toBe('https://github.com/n8watkins/traybay/releases/download/v0.9.0/Traybay_0.9.0_x64-setup.exe')
})

test('Pulse and Traybay pass the Windows facts under their download', async ({ page }) => {
  const traybay = await visit(page, 'traybay', 'windows')
  await expect(traybay.getByRole('link', { name: 'Download for Windows' })).toHaveAccessibleDescription(
    'Windows 10 and 11, x64 · v0.9.0 · 8.1 MB Not code signed: if SmartScreen says "Windows protected your PC", choose More info, then Run anyway.',
  )
  const pulse = await visit(page, 'pulse', 'windows')
  await expect(pulse.getByRole('link', { name: 'Download for Windows' })).toHaveAccessibleDescription(
    'Windows 10 and 11, x64 · v0.5.0 · 6.7 MB Not code signed: if SmartScreen says "Windows protected your PC", choose More info, then Run anyway.',
  )
})

// Owner, 2026-12-23: the desktop apps group at the foot of /builds became "Apps I've built", a
// carousel through every build but the websites (components/builds/AppsBuilt.tsx, AppsCarousel.tsx).
const APPS = ['scribe', 'pulse', 'traybay', 'openping', 'solara', 'n8games', 'voicedock', 'tubevault', 'tldw', 'release-kit', 'portfolio-rank']

const carousel = (page: Page) => page.getByRole('group', { name: "Apps I've built", exact: true })
const appCard = (page: Page, slug: string) => page.locator(`[data-app-card="${slug}"]`)
const position = (page: Page) => page.locator('[data-carousel-position]')
/** The cards a visitor can reach: the rest are inert. */
const reachable = (page: Page) => page.locator('[data-app-card]:not([inert])').evaluateAll((els) => els.map((el) => el.getAttribute('data-app-card')))

/** /builds with the carousel on screen, measured. */
async function toCarousel(page: Page, width = 1280) {
  await page.setViewportSize({ width, height: 900 })
  await page.goto('/builds')
  await carousel(page).scrollIntoViewIfNeeded()
  await expect(position(page)).toHaveText(/^1 of \d+$/)
}

test("/builds ends with every app I've built, three at a time, under the old anchor", async ({ page }) => {
  await toCarousel(page)
  const section = page.locator('#desktop-builds')
  await expect(section.getByRole('heading', { level: 2, name: "Apps I've built" })).toBeVisible()
  const cards = section.locator('[data-app-card]')
  expect(await cards.evaluateAll((els) => els.map((el) => el.getAttribute('data-app-card')))).toEqual(APPS)
  for (const slug of APPS) await expect(appCard(page, slug).locator('a')).toHaveAttribute('href', `/builds/${slug}`)
  // Windows-only apps say so in one line (owner, 2026-12-10).
  await expect(cards.locator('[data-windows-only]')).toHaveText(['Windows only', 'Windows only', 'Windows only'])
  await expect(position(page)).toHaveText('1 of 4')
  expect(await reachable(page)).toEqual(APPS.slice(0, 3))
  // Three whole cards in the row, every card one height.
  const track = (await page.locator('[data-carousel-track]').boundingBox())!
  const boxes = await cards.evaluateAll((els) => els.map((el) => el.firstElementChild!.getBoundingClientRect().toJSON() as DOMRect))
  expect(Math.abs(boxes[0].x - track.x)).toBeLessThan(1)
  expect(Math.abs(boxes[2].right - (track.x + track.width))).toBeLessThan(1)
  expect(new Set(boxes.map((b) => Math.round(b.height))).size).toBe(1)
  // The page's back link goes to it, by its name.
  await page.goto('/builds/pulse')
  await expect(page.getByRole('link', { name: "Back to Apps I've built" })).toHaveAttribute('href', '/builds#desktop-builds')
})

test('the carousel passes the accessibility checks', async ({ page }) => {
  await toCarousel(page)
  expect((await new AxeBuilder({ page }).include('#desktop-builds').analyze()).violations).toEqual([])
})

test('under reduced motion it never moves by itself and has no pause button; the arrows step and wrap', async ({ page }) => {
  await page.clock.install()
  await toCarousel(page)
  await expect(carousel(page).getByRole('button', { name: /(Pause|Play) the carousel/ })).toHaveCount(0)
  await page.mouse.move(0, 0)
  await page.clock.runFor(30_000)
  await expect(position(page)).toHaveText('1 of 4')
  await expect(carousel(page)).not.toHaveAttribute('data-playing')
  await carousel(page).getByRole('button', { name: 'Previous apps' }).click()
  await page.clock.runFor(500)
  await expect(position(page)).toHaveText('4 of 4')
  expect(await reachable(page)).toEqual(APPS.slice(8))
  await carousel(page).getByRole('button', { name: 'Next apps' }).click()
  await page.clock.runFor(500)
  await expect(position(page)).toHaveText('1 of 4')
})

test('the arrow keys move a page and the focus goes with it; only visible cards are tab stops', async ({ page }) => {
  await toCarousel(page)
  await appCard(page, 'scribe').getByRole('link').focus()
  await page.keyboard.press('ArrowRight')
  await expect(position(page)).toHaveText('2 of 4')
  await expect(appCard(page, 'openping').getByRole('link')).toBeFocused()
  await expect(appCard(page, 'openping')).toBeInViewport()
  await expect(carousel(page).locator('[aria-live]')).toHaveText('Page 2 of 4')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(appCard(page, 'n8games').getByRole('link')).toBeFocused()
  // Past the last card in view comes the previous button, not a card out of sight.
  await page.keyboard.press('Tab')
  await expect(carousel(page).getByRole('button', { name: 'Previous apps' })).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(position(page)).toHaveText('1 of 4')
  await expect(carousel(page).getByRole('button', { name: 'Previous apps' })).toBeFocused()
})

test('two at a time on a tablet', async ({ page }) => {
  await toCarousel(page, 768)
  await expect(position(page)).toHaveText('1 of 6')
  expect(await reachable(page)).toEqual(APPS.slice(0, 2))
})

test.describe('the carousel moving by itself', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } })

  const playing = (page: Page) => expect(carousel(page)).toHaveAttribute('data-playing', '')
  const held = (page: Page) => expect(carousel(page)).not.toHaveAttribute('data-playing')

  test('a page every seven seconds, held by the pointer, focus, the pause button, scrolling away and a hidden tab', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Hover is a desktop pointer; touch is below.')
    await page.clock.install()
    await toCarousel(page)
    await page.mouse.move(0, 0)
    await playing(page)
    // A second at a time: the page's timer may be set a moment after the carousel says it is playing.
    await expect(async () => {
      await page.clock.runFor(1_000)
      expect(await position(page).textContent()).toBe('2 of 4')
    }).toPass({ timeout: 20_000 })
    // The row has arrived: a hover during the glide would cut it short (Playwright scrolls to what it hovers).
    await expect(appCard(page, 'openping')).toBeInViewport({ ratio: 0.99 })
    await expect.poll(() => page.locator('[data-carousel-track]').evaluate((el) => Math.round(Math.abs(el.scrollLeft - (el.children[3] as HTMLElement).offsetLeft)))).toBe(0)
    // Moving by itself says nothing to a screen reader.
    await expect(carousel(page).locator('[aria-live]')).toHaveText('')

    await appCard(page, 'openping').hover()
    await held(page)
    await page.clock.runFor(30_000)
    await expect(position(page)).toHaveText('2 of 4')
    await page.mouse.move(0, 0)
    await playing(page)

    await appCard(page, 'openping').getByRole('link').focus()
    await held(page)
    await appCard(page, 'openping').getByRole('link').blur()
    await playing(page)

    await carousel(page).getByRole('button', { name: 'Pause the carousel' }).click()
    await page.mouse.move(0, 0)
    await page.locator('body').click({ position: { x: 1, y: 300 } })
    await held(page)
    // Play means play, with the pointer and the focus still on the button.
    await carousel(page).getByRole('button', { name: 'Play the carousel' }).click()
    await playing(page)
    await page.mouse.move(0, 0)

    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await held(page)
    await carousel(page).scrollIntoViewIfNeeded()
    await playing(page)

    const tab = (state: string) =>
      page.evaluate((s) => {
        Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => s })
        document.dispatchEvent(new Event('visibilitychange'))
      }, state)
    await tab('hidden')
    await held(page)
    await tab('visible')
    await playing(page)
  })

  test.describe('on a touch screen', () => {
    test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })

    test('one card with the next peeking in; a swipe moves it, and a touch stops it until Play', async ({ page, browserName }) => {
      await toCarousel(page, 390)
      await expect(position(page)).toHaveText('1 of 11')
      expect(await reachable(page)).toEqual(['scribe'])
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
      const first = (await appCard(page, 'scribe').boundingBox())!
      const next = (await appCard(page, 'pulse').boundingBox())!
      expect(next.x).toBeGreaterThan(first.x + first.width)
      expect(390 - next.x).toBeGreaterThan(20)
      await playing(page)

      test.skip(browserName !== 'chromium', 'A real finger swipe needs the Chrome DevTools protocol.')
      const at = (await appCard(page, 'scribe').boundingBox())!
      const y = Math.round(at.y + at.height / 2)
      const cdp = await page.context().newCDPSession(page)
      const finger = (type: 'touchStart' | 'touchMove' | 'touchEnd', x?: number) =>
        cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y }] })
      await finger('touchStart', 280)
      for (let x = 260; x >= 60; x -= 20) await finger('touchMove', x)
      await finger('touchEnd')
      await expect(position(page)).toHaveText('2 of 11')
      await held(page)
      await carousel(page).getByRole('button', { name: 'Play the carousel' }).tap()
      await playing(page)
      await carousel(page).getByRole('button', { name: 'Pause the carousel' }).tap()
      await held(page)
    })
  })
})

// Slint's royalty-free license asks for its badge on a public page of each app built with it.
for (const slug of ['scribe', 'pulse', 'traybay']) {
  test(`${slug} shows the Made with Slint badge, linked to slint.dev`, async ({ page }) => {
    await page.goto(`/builds/${slug}`)
    const link = page.locator('[data-built-with] a[href="https://slint.dev"]')
    await expect(link).toBeVisible()
    const badge = link.getByRole('img', { name: 'Made with Slint' })
    await expect(badge).toBeVisible()
    // The image loads lazily and Scribe's page is long, so bring it into view before checking it loaded.
    await badge.scrollIntoViewIfNeeded()
    await expect(badge).toHaveJSProperty('complete', true)
    expect(await badge.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  })
}
