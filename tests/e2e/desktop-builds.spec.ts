import { test, expect, type Page } from '@playwright/test'
import { APP_JS } from './app-js'
import { asLinux, asMac, asPhone, asWindows } from './platform'

/**
 * Desktop builds (owner, 2026-11-29): Scribe, Pulse and Traybay each say, in a
 * table and in a line for the visitor's own system, whether the app runs there.
 * "Planned" is not available, and a system with no download gets no download
 * button, only the systems that do have one linked.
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
  scribe: {
    windows: { download: { name: 'Download for Windows', href: '/download/scribe' } },
    mac: { download: { name: 'Download for macOS', href: '/download/scribe-mac' } },
    linux: { download: { name: 'Download for Linux', href: '/download/scribe-linux' } },
  },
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
    ['scribe', 'Scribe is a desktop app for Windows, macOS and Linux.'],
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
    ['scribe', 'Scribe is a desktop app for Windows, macOS and Linux.'],
    ['pulse', 'Pulse is a desktop app for Windows.'],
    ['traybay', 'Traybay is a desktop app for Windows.'],
  ] as const) {
    const header = await visit(page, slug, 'phone')
    await expect(header.locator('[data-os-line]:visible')).toHaveText(line)
    await expect(header.getByRole('link', { name: 'Download for Windows' })).toHaveAttribute('href', `/download/${slug}`)
  }
})

test("Scribe's availability is one line: each system with its mark and a few words", async ({ page }) => {
  await page.goto('/builds/scribe')
  const line = page.locator('main header').getByRole('region', { name: 'Available on' })
  await expect(line.locator('dt')).toHaveText(['Windows', 'macOS', 'Linux'])
  await expect(line.locator('dd')).toHaveText(['Tauri build, native coming', 'Tauri build (beta)', 'Tauri build (beta)'])
  await expect(page.locator('[data-windows-only]')).toHaveCount(0)
})

// Owner, 2026-12-10: "just say windows only", not a row per system.
for (const slug of ['pulse', 'traybay']) {
  test(`${slug} says Windows only, beside Star | GitHub, with no row per system`, async ({ page }) => {
    await page.goto(`/builds/${slug}`)
    const header = page.locator('main header')
    const chip = header.locator('[data-available-on]')
    await expect(chip).toHaveCount(1)
    await expect(chip).toHaveText('Windows only')
    await expect(chip).toHaveAttribute('data-windows-only', '')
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
  await expect(page.locator('[data-build-picture] img')).toHaveAttribute('alt', /^Traybay's hub/)
  await expect(page.locator('[data-built-with] a[href="https://slint.dev"]')).toBeVisible()
})

test('Pulse and Traybay have their own pages, named Traybay, with their real downloads', async ({ page, request }) => {
  await page.goto('/builds/traybay')
  await expect(page.getByRole('heading', { level: 1, name: 'Traybay' })).toBeVisible()
  await expect(page).toHaveTitle(/^Traybay \| n8builds/)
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

test('/builds groups the desktop apps, with what runs on each system', async ({ page }) => {
  await page.goto('/builds')
  const group = page.locator('[data-desktop-builds]')
  // "Desktop builds" until 2026-12-02.
  await expect(group.getByRole('heading', { level: 2, name: "Desktop apps I've built" })).toBeVisible()
  const cards = group.locator('[data-desktop-build]')
  expect(await cards.evaluateAll((els) => els.map((el) => el.getAttribute('data-desktop-build')))).toEqual(['scribe', 'pulse', 'traybay'])
  // Windows-only apps say so in one line (owner, 2026-12-10).
  for (const i of [1, 2]) {
    await expect(cards.nth(i).locator('[data-windows-only]')).toHaveText('Windows only')
    await expect(cards.nth(i).locator('dd')).toHaveCount(0)
  }
  await expect(cards.nth(0).locator('dd')).toHaveText(['Tauri build, native coming', 'Tauri build (beta)', 'Tauri build (beta)'])
  await expect(group.getByRole('link', { name: 'Pulse' })).toHaveAttribute('href', '/builds/pulse')
  await expect(group.getByRole('link', { name: 'Traybay' })).toHaveAttribute('href', '/builds/traybay')
  // The page's back link goes to the group.
  await page.goto('/builds/pulse')
  await expect(page.getByRole('link', { name: "Back to Desktop apps I've built" })).toHaveAttribute('href', '/builds#desktop-builds')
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
