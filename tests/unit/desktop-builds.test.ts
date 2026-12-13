import { existsSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { builds, getBuild, isWindowsOnly } from '@/data/builds'
import { getShelf } from '@/data/shelves'
import { BUILD_ICONS } from '@/lib/build-meta'
import { desktopDownloads, isDesktopApp } from '@/lib/downloads'

/**
 * The desktop builds (owner, 2026-11-29): Scribe, Pulse and Traybay, and the
 * wording of what runs on which system. "Planned" means not available.
 */
const desktop = ['scribe', 'pulse', 'traybay']

describe('the desktop builds', () => {
  it('are three, each saying what runs on Windows, macOS and Linux', () => {
    expect(builds.filter((b) => b.category === 'Desktop app').map((b) => b.slug)).toEqual(desktop)
    for (const slug of desktop) {
      const a = getBuild(slug)!.availableOn!
      for (const os of [a.windows, a.mac, a.linux]) {
        expect(os.short.length, slug).toBeGreaterThan(0)
        // Only a system it does not run on gets a sentence; elsewhere the download button says it.
        if (!os.works) expect(os.here, slug).toMatch(/^[A-Z]/)
        else expect('here' in os, slug).toBe(false)
      }
    }
  })

  it('never calls something available that is only planned', () => {
    for (const slug of desktop) {
      const a = getBuild(slug)!.availableOn!
      for (const os of [a.windows, a.mac, a.linux]) {
        if (/planned|not available/i.test(os.short)) expect(os.works, `${slug}: ${os.short}`).toBe(false)
        if (os.works) expect(os.short, slug).not.toMatch(/^(planned|not available)/i)
      }
    }
  })

  it('says Pulse is Windows only, with no Mac or Linux version planned and no request link', () => {
    const a = getBuild('pulse')!.availableOn!
    // Owner, 2026-12-10: one "Windows only", derived from the data, in place of a row per system.
    expect(isWindowsOnly(a)).toBe(true)
    expect(a.mac).toMatchObject({ works: false, here: 'Pulse is Windows only.' })
    expect(a.linux).toMatchObject({ works: false, here: 'Pulse is Windows only.' })
    // Owner, 2026-12-10: Pulse stays Windows only; there is no request link.
    expect('request' in a).toBe(false)
  })

  it('says Traybay works on Windows, and is Windows only, with no Mac or Linux version planned and no request link', () => {
    const a = getBuild('traybay')!.availableOn!
    expect(isWindowsOnly(a)).toBe(true)
    expect(a.mac).toMatchObject({ works: false, here: 'Traybay is Windows only.' })
    expect(a.linux).toMatchObject({ works: false, here: 'Traybay is Windows only.' })
    // Owner, 2026-12-07: Traybay stays Windows only; there is no request link.
    expect('request' in a).toBe(false)
  })

  it('says Scribe is Windows only, with no request link, and never calls the Windows app native before it ships', () => {
    const a = getBuild('scribe')!.availableOn!
    // Owner, 2026-12-13: Scribe is Windows only now.
    expect(isWindowsOnly(a)).toBe(true)
    expect(a.mac).toMatchObject({ works: false, here: 'Scribe is Windows only.' })
    expect(a.linux).toMatchObject({ works: false, here: 'Scribe is Windows only.' })
    expect('request' in a).toBe(false)
    // v0.20.0 (2026-12-10) still installs the Tauri app on Windows; the native one is coming.
    expect(a.windows.short).toBe('Tauri build, native coming')
    expect(getBuild('scribe')!.tagline).toBe('Speech-to-text for Windows')
  })

  it('keep their copy free of em dashes, and call the app Traybay', () => {
    for (const slug of desktop) {
      const text = JSON.stringify(getBuild(slug))
      expect(text, slug).not.toContain('—')
    }
    expect(getBuild('traybay')!.name).toBe('Traybay')
  })

  it("have an icon, and Traybay's is one file", () => {
    for (const slug of desktop) expect(existsSync(`public${BUILD_ICONS[slug]}`), slug).toBe(true)
    expect(BUILD_ICONS.traybay).toBe('/builds/traybay/icon.svg')
  })

  it('shelve Pulse and Traybay under Desktop builds', () => {
    expect(getShelf(getBuild('pulse')!)).toBe('desktop')
    expect(getShelf(getBuild('traybay')!)).toBe('desktop')
  })
})

describe('the desktop downloads', () => {
  const before = process.env.BUILD_LOG_FIXTURE
  beforeEach(() => {
    process.env.BUILD_LOG_FIXTURE = '1'
  })
  afterEach(() => {
    if (before === undefined) delete process.env.BUILD_LOG_FIXTURE
    else process.env.BUILD_LOG_FIXTURE = before
  })

  it('knows which apps have a per-system block', () => {
    expect(desktop.every((s) => isDesktopApp(s))).toBe(true)
    expect(isDesktopApp('openping')).toBe(false)
    expect(isDesktopApp(undefined)).toBe(false)
  })

  it("gives Pulse a Windows download only, from its real release", async () => {
    const all = await desktopDownloads('pulse')
    expect(all.windows).toMatchObject({ href: '/download/pulse', facts: 'Windows 10 and 11, x64 · v0.5.0 · 6.7 MB', beta: false })
    expect(all.mac).toBeNull()
    expect(all.linux).toBeNull()
  })

  it("gives Traybay a Windows download only, with no old-name line", async () => {
    const all = await desktopDownloads('traybay')
    expect(all.windows).toMatchObject({
      href: '/download/traybay',
      facts: 'Windows 10 and 11, x64 · v0.9.0 · 8.1 MB',
    })
    expect(all.mac).toBeNull()
    expect(all.linux).toBeNull()
  })
})
