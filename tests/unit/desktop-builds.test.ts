import { existsSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { builds, getBuild } from '@/data/builds'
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
        expect(os.text.length, slug).toBeGreaterThan(0)
        expect(os.short.length, slug).toBeGreaterThan(0)
        expect(os.here, slug).toMatch(/^[A-Z]/)
      }
    }
  })

  it('never calls something available that is only planned', () => {
    for (const slug of desktop) {
      const a = getBuild(slug)!.availableOn!
      for (const os of [a.windows, a.mac, a.linux]) {
        if (/planned|not available/i.test(os.text)) expect(os.works, `${slug}: ${os.text}`).toBe(false)
        if (os.works) expect(os.text, slug).not.toMatch(/^(planned|not available)/i)
      }
    }
  })

  it("says Pulse is Windows only, made for Mac and Linux on request, with the request going to a new GitHub issue", () => {
    const a = getBuild('pulse')!.availableOn!
    expect(a.windows.works).toBe(true)
    for (const os of [a.mac, a.linux]) {
      expect(os.works).toBe(false)
      expect(os.text).toBe('Not available. Mac and Linux versions are made on request.')
    }
    // Owner, 2026-11-30: requests are GitHub issues.
    expect(a.request?.text).toBe('Request a Mac or Linux version on GitHub')
    expect(a.request?.href).toBe('https://github.com/n8watkins/pulse/issues/new?title=Request%3A%20Pulse%20for%20macOS%2FLinux')
  })

  it('says Traybay works on Windows under its old name, and is Windows only, with no Mac or Linux version planned and no request link', () => {
    const a = getBuild('traybay')!.availableOn!
    expect(a.windows.works).toBe(true)
    expect(a.windows.text).toContain('installs as N8 Tray until the rename')
    expect(a.mac.works).toBe(false)
    expect(a.linux.works).toBe(false)
    expect(a.mac.text).toBe('Not available. Traybay is a Windows app, and no version for this system is planned.')
    expect(a.linux.text).toBe('Not available. Traybay is a Windows app, and no version for this system is planned.')
    expect(a.mac.here).toBe('Traybay is a Windows app. There is no macOS version, and none is planned.')
    expect(a.linux.here).toBe('Traybay is a Windows app. There is no Linux version, and none is planned.')
    // Owner, 2026-12-07: Traybay stays Windows only; there is no request link.
    expect(a.request).toBeUndefined()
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

  it("gives Traybay a Windows download only, with the old-name line", async () => {
    const all = await desktopDownloads('traybay')
    expect(all.windows).toMatchObject({
      href: '/download/traybay',
      facts: 'Windows 10 and 11, x64 · v0.6.0 · 4.9 MB',
      note: 'It still installs as N8 Tray until the rename to Traybay.',
    })
    expect(all.mac).toBeNull()
    expect(all.linux).toBeNull()
  })
})
