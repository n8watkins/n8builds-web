import { test, expect, type Page } from '@playwright/test'
import { asLinux, asMac, asPhone, asWindows } from './platform'

/**
 * Desktop builds (owner, 2026-11-29): Scribe, Pulse and Traybay each say, in a
 * table and in a line for the visitor's own system, whether the app runs there.
 * "Planned" is not available, and a system with no download gets no download
 * button, only the systems that do have one linked.
 */

test.use({ contextOptions: { reducedMotion: 'reduce' } })

type Os = 'windows' | 'mac' | 'linux'
const AS = { windows: asWindows, mac: asMac, linux: asLinux } as const
const NAME = { windows: 'Windows', mac: 'macOS', linux: 'Linux' } as const

async function visit(page: Page, slug: string, os: Os | 'phone') {
  await page.addInitScript(os === 'phone' ? asPhone : AS[os])
  await page.goto(`/builds/${slug}`)
  // The line is client-side: wait for it to settle on the simulated system.
  await expect(page.locator('main header [data-os-line]')).toHaveAttribute('data-os-line', os === 'phone' ? 'other' : os)
  return page.locator('main header')
}

/** What each app says to a visitor on each system: whether it runs there, the exact line, and the download link if any. */
const LINES: Record<string, Record<Os, { works: boolean; line: string; download?: { name: string; href: string } }>> = {
  scribe: {
    windows: {
      works: true,
      line: "You're on Windows. Scribe works here. The native Windows app is coming; today's app until then.",
      download: { name: 'Download for Windows', href: '/download/scribe' },
    },
    mac: {
      works: true,
      line: "You're on macOS. Scribe works here, as a beta that is not notarized by Apple.",
      download: { name: 'Download for macOS', href: '/download/scribe-mac' },
    },
    linux: {
      works: true,
      line: "You're on Linux. Scribe works here, as a beta (AppImage and .deb).",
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
      line: "You're on Windows. Traybay works here. Downloads currently install as N8 Tray; the next release renames it Traybay.",
      download: { name: 'Download for Windows', href: '/download/traybay' },
    },
    mac: { works: false, line: "You're on macOS. Traybay is not available on macOS yet. A Mac version is planned." },
    linux: { works: false, line: "You're on Linux. Traybay is not available on Linux yet. A Linux version is planned." },
  },
}

for (const [slug, perOs] of Object.entries(LINES)) {
  for (const [os, expected] of Object.entries(perOs) as [Os, (typeof perOs)[Os]][]) {
    test(`${slug} says plainly whether it runs on ${NAME[os]}`, { tag: '@cross-browser' }, async ({ page }) => {
      const header = await visit(page, slug, os)
      const line = header.locator('[data-os-line]')
      await expect(line).toHaveText(expected.line)
      await expect(line).toHaveAttribute('data-os-supported', String(expected.works))
      if (expected.download) {
        const link = header.getByRole('link', { name: expected.download.name })
        await expect(link).toHaveAttribute('href', expected.download.href)
        await expect(header.locator('[data-no-download]')).toHaveCount(0)
      } else {
        // Not available: a mark, never a download button for a file that doesn't run here.
        await expect(header.locator(`[data-no-download="${os}"]`)).toHaveText(`Not available on ${NAME[os]}`)
        await expect(header.getByRole('link', { name: `Download for ${NAME[os]}` })).toHaveCount(0)
        // Only the system that has a download is linked, under it.
        await expect(header.getByRole('link', { name: 'Download for Windows' })).toHaveAttribute('href', `/download/${slug}`)
        // No request form yet (owner, 2026-11-29): nothing links to one.
        await expect(header.getByRole('link', { name: /Request a/ })).toHaveCount(0)
      }
    })
  }
}

test('a phone is told these are desktop apps, and still gets the Windows download where there is one', async ({ page }) => {
  for (const slug of ['scribe', 'pulse', 'traybay']) {
    const header = await visit(page, slug, 'phone')
    const name = { scribe: 'Scribe', pulse: 'Pulse', traybay: 'Traybay' }[slug]
    await expect(header.locator('[data-os-line]')).toHaveText(
      `${name} is a desktop app. Open this page on a Windows, Mac or Linux computer, and the table below says whether it runs there.`,
    )
    await expect(header.getByRole('link', { name: 'Download for Windows' })).toHaveAttribute('href', `/download/${slug}`)
  }
})

const TABLES: Record<string, string[]> = {
  scribe: ["Native app coming (built with Slint); today's app until then", "Today's app (Tauri), works now", "Today's app (Tauri), works now"],
  pulse: ['Native app, works now', 'Not available. Mac and Linux versions are made on request.', 'Not available. Mac and Linux versions are made on request.'],
  traybay: [
    'Works today (downloads install as N8 Tray until the next release); native app coming (built with Slint)',
    'Planned (Tauri), not available yet',
    'Planned (Tauri), not available yet',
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
    'Windows, 64-bit · v0.6.0 · 4.9 MB Downloads currently install as N8 Tray; the next release renames it Traybay.',
  )
  const pulse = await visit(page, 'pulse', 'windows')
  await expect(pulse.getByRole('link', { name: 'Download for Windows' })).toHaveAccessibleDescription(
    'Windows, 64-bit · v0.5.0 · 6.7 MB Not code signed: if SmartScreen says "Windows protected your PC", choose More info, then Run anyway.',
  )
})

test('/builds groups the desktop builds, with what runs on each system', async ({ page }) => {
  await page.goto('/builds')
  const group = page.locator('[data-desktop-builds]')
  await expect(group.getByRole('heading', { level: 2, name: 'Desktop builds' })).toBeVisible()
  const cards = group.locator('[data-desktop-build]')
  expect(await cards.evaluateAll((els) => els.map((el) => el.getAttribute('data-desktop-build')))).toEqual(['scribe', 'pulse', 'traybay'])
  await expect(cards.nth(1).locator('dd')).toHaveText(['Works now', 'Not available', 'Not available'])
  await expect(cards.nth(2).locator('dd')).toHaveText(['Works now', 'Planned, not available yet', 'Planned, not available yet'])
  await expect(cards.nth(0).locator('dd')).toHaveText(['Works now', 'Works now (beta)', 'Works now (beta)'])
  await expect(group.getByRole('link', { name: 'Pulse' })).toHaveAttribute('href', '/builds/pulse')
  await expect(group.getByRole('link', { name: 'Traybay' })).toHaveAttribute('href', '/builds/traybay')
  // The page's back link goes to the group.
  await page.goto('/builds/pulse')
  await expect(page.getByRole('link', { name: 'Back to Desktop builds' })).toHaveAttribute('href', '/builds#desktop-builds')
})
