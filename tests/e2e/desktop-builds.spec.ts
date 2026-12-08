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
  await expect(header.locator('[data-os-line]:visible')).toHaveAttribute('data-os-line', os === 'phone' ? 'other' : os)
  return header
}

/** What each app says to a visitor on each system: whether it runs there, the exact line, and the download link if any. */
const LINES: Record<string, Record<Os, { works: boolean; line: string; download?: { name: string; href: string } }>> = {
  scribe: {
    windows: {
      works: true,
      line: "You're on Windows. Scribe works here. A native Windows app is coming; until then you get the current app.",
      download: { name: 'Download for Windows', href: '/download/scribe' },
    },
    mac: {
      works: true,
      line: "You're on macOS. Scribe works here, as a beta that is not notarized by Apple.",
      download: { name: 'Download for macOS', href: '/download/scribe-mac' },
    },
    linux: {
      works: true,
      line: "You're on Linux. Scribe works here, as a beta (AppImage and .deb) for 64-bit Intel and AMD (x64) PCs, not Arm (such as a Raspberry Pi).",
      download: { name: 'Download for Linux', href: '/download/scribe-linux' },
    },
  },
  pulse: {
    windows: { works: true, line: "You're on Windows. Pulse works here.", download: { name: 'Download for Windows', href: '/download/pulse' } },
    mac: { works: false, line: "You're on macOS. Pulse is not available on macOS. Mac and Linux versions are made on request." },
    linux: { works: false, line: "You're on Linux. Pulse is not available on Linux. Mac and Linux versions are made on request." },
  },
  traybay: {
    windows: {
      works: true,
      line: "You're on Windows. Traybay works here.",
      download: { name: 'Download for Windows', href: '/download/traybay' },
    },
    mac: { works: false, line: "You're on macOS. Traybay is a Windows app. There is no macOS version, and none is planned." },
    linux: { works: false, line: "You're on Linux. Traybay is a Windows app. There is no Linux version, and none is planned." },
  },
}

for (const [slug, perOs] of Object.entries(LINES)) {
  for (const [os, expected] of Object.entries(perOs) as [Os, (typeof perOs)[Os]][]) {
    test(`${slug} says plainly whether it runs on ${NAME[os]}`, { tag: '@cross-browser' }, async ({ page }) => {
      const header = await visit(page, slug, os)
      const line = header.locator('[data-os-line]:visible')
      await expect(line).toHaveText(expected.line)
      await expect(line).toHaveAttribute('data-os-supported', String(expected.works))
      // One version of the block shows, the others are out of the page and the accessibility tree.
      await expect(header.locator('[data-build-platform]:visible')).toHaveCount(1)
      if (expected.download) {
        const link = header.getByRole('link', { name: expected.download.name })
        await expect(link).toHaveAttribute('href', expected.download.href)
        await expect(header.locator('[data-no-download]:visible')).toHaveCount(0)
      } else {
        // Not available: the line says so, and there is no button, disabled or otherwise.
        await expect(line).toHaveAttribute('data-no-download', os)
        await expect(header.getByRole('link', { name: `Download for ${NAME[os]}` })).toHaveCount(0)
        await expect(header.getByRole('button')).toHaveCount(0)
        // Only the system that has a download is linked, under it.
        await expect(header.getByRole('link', { name: 'Download for Windows' })).toHaveAttribute('href', `/download/${slug}`)
        // Pulse's request goes to a new GitHub issue (owner, 2026-11-30); Traybay has none (owner, 2026-12-07).
        const request = header.getByRole('link', { name: /Request a/ })
        if (slug === 'pulse') {
          await expect(request).toHaveText('Request a Mac or Linux version on GitHub (opens in a new tab)')
          await expect(request).toHaveAttribute('href', /^https:\/\/github\.com\/n8watkins\/pulse\/issues\/new\?title=/)
        } else {
          await expect(request).toHaveCount(0)
        }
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
    "You're on macOS. Pulse is not available on macOS. Mac and Linux versions are made on request.",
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

const TABLES: Record<string, string[]> = {
  scribe: ["Native app coming (built with Slint); today's app until then", "Today's app (Tauri), works now", "Today's app (Tauri), works now"],
  pulse: ['Native app, works now', 'Not available. Mac and Linux versions are made on request.', 'Not available. Mac and Linux versions are made on request.'],
  traybay: [
    'Works now (installs as N8 Tray until the rename); native app coming (built with Slint)',
    'Not available. Traybay is a Windows app, and no version for this system is planned.',
    'Not available. Traybay is a Windows app, and no version for this system is planned.',
  ],
}

for (const [slug, rows] of Object.entries(TABLES)) {
  test(`${slug}'s Available on table lists Windows, macOS and Linux`, async ({ page }) => {
    await page.goto(`/builds/${slug}`)
    const table = page.locator('[data-available-on]')
    await expect(table.getByRole('heading', { name: 'Available on' })).toBeVisible()
    await expect(table.locator('dt')).toHaveText(['Windows', 'macOS', 'Linux'])
    await expect(table.locator('dd')).toHaveText(rows)
  })
}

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
  expect(traybay.headers().location).toBe('https://github.com/n8watkins/n8tray/releases/download/v0.6.0/N8Tray_0.6.0_x64-setup.exe')
})

test('Pulse and Traybay pass the Windows facts under their download', async ({ page }) => {
  const traybay = await visit(page, 'traybay', 'windows')
  await expect(traybay.getByRole('link', { name: 'Download for Windows' })).toHaveAccessibleDescription(
    'Windows 10 and 11, x64 · v0.6.0 · 4.9 MB It still installs as N8 Tray until the rename to Traybay.',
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
  await expect(cards.nth(1).locator('dd')).toHaveText(['Works now', 'Not available', 'Not available'])
  await expect(cards.nth(2).locator('dd')).toHaveText(['Works now', 'Not available', 'Not available'])
  await expect(cards.nth(0).locator('dd')).toHaveText(['Works now', 'Works now (beta)', 'Works now (beta)'])
  await expect(group.getByRole('link', { name: 'Pulse' })).toHaveAttribute('href', '/builds/pulse')
  await expect(group.getByRole('link', { name: 'Traybay' })).toHaveAttribute('href', '/builds/traybay')
  // The page's back link goes to the group.
  await page.goto('/builds/pulse')
  await expect(page.getByRole('link', { name: "Back to Desktop apps I've built" })).toHaveAttribute('href', '/builds#desktop-builds')
})

// Slint's royalty-free license asks for its badge on a public page of each app built with it.
for (const slug of ['pulse', 'traybay']) {
  test(`${slug} shows the Made with Slint badge, linked to slint.dev`, async ({ page }) => {
    await page.goto(`/builds/${slug}`)
    const link = page.locator('[data-built-with] a[href="https://slint.dev"]')
    await expect(link).toBeVisible()
    const badge = link.getByRole('img', { name: 'Made with Slint' })
    await expect(badge).toBeVisible()
    await expect(badge).toHaveJSProperty('complete', true)
    expect(await badge.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  })
}

test('Scribe has no Slint badge yet', async ({ page }) => {
  await page.goto('/builds/scribe')
  await expect(page.locator('[data-built-with]')).toHaveCount(0)
})
