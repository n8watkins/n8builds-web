import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { downloadSize, isControlFlowException, lookFor, readPack } from '@/components/builds/demos/wasm/pack'
import { builds } from '@/data/builds'
import { DEMOS } from '@/components/builds/demos/registry'

// The stand-in pack the browser tests serve, the same shape as Traybay 0.10.0's real latest.json.
const latest = () => JSON.parse(readFileSync(path.join(process.cwd(), 'tests/fixtures/demo-pack/latest.json'), 'utf8'))

describe('readPack', () => {
  it("reads an app's latest.json into what the page loads", () => {
    const pack = readPack('traybay', latest())!
    expect(pack.version).toBe('0.0.0-test')
    expect(pack.base).toBe('https://demos.n8builds.dev/traybay/0.0.0-test/')
    expect(pack.entry).toBe('pkg/traybay_web_demo.js')
    expect(pack.canvas).toEqual({ id: 'canvas', width: 380, height: 400 })
    expect(pack.events).toEqual({ ready: 'traybay-demo-ready', error: 'traybay-demo-error' })
    expect(pack.poster).toEqual({ light: 'poster-light.png', dark: 'poster-dark.png' })
    expect(pack.looks).toEqual(['system', 'light', 'dark', 'contrast'])
    expect(pack.scenes.map((s) => s.id)).toContain('hub')
    // The module and the wasm, brotli.
    expect(pack.bytes).toBe(12179 + 1597260)
  })

  it("refuses a folder that is not the app's own, or a path that leaves it", () => {
    const with_ = (patch: (j: ReturnType<typeof latest>) => void) => {
      const j = latest()
      patch(j)
      return readPack('traybay', j)
    }
    expect(with_((j) => (j.path = 'pulse/0.1.0/'))).toBeNull()
    expect(with_((j) => (j.path = 'traybay/../pulse/'))).toBeNull()
    expect(with_((j) => (j.path = 'traybay/0.10.0'))).toBeNull()
    expect(with_((j) => (j.path = 'https://evil.example/traybay/0.10.0/'))).toBeNull()
    expect(with_((j) => (j.demo.entry = '../x.js'))).toBeNull()
    expect(with_((j) => (j.demo.entry = '//evil.example/x.js'))).toBeNull()
    expect(with_((j) => (j.demo.entry = 'pkg/x.wasm'))).toBeNull()
    expect(with_((j) => (j.demo.poster.dark = '../poster.png'))).toBeNull()
    expect(with_((j) => delete j.demo.canvas)).toBeNull()
    expect(readPack('traybay', null)).toBeNull()
    expect(readPack('traybay', 'nope')).toBeNull()
    expect(readPack('../x', latest())).toBeNull()
  })

  it('falls back to the <app>-demo-* events when the manifest does not name them', () => {
    const j = latest()
    delete j.demo.events
    expect(readPack('traybay', j)!.events).toEqual({ ready: 'traybay-demo-ready', error: 'traybay-demo-error' })
  })
})

describe('the helpers', () => {
  it('says the download size in words', () => {
    expect(downloadSize(1_609_439)).toBe('about 1.6 MB')
    expect(downloadSize(420_000)).toBe('about 420 kB')
    expect(downloadSize(0)).toBeNull()
  })

  it("takes the site's theme, or High Contrast when the system forces colors", () => {
    const looks = ['system', 'light', 'dark', 'contrast'] as const
    expect(lookFor('dark', false, [...looks])).toBe('dark')
    expect(lookFor(undefined, false, [...looks])).toBe('dark')
    expect(lookFor('light', false, [...looks])).toBe('light')
    expect(lookFor('dark', true, [...looks])).toBe('contrast')
    expect(lookFor('dark', true, ['light', 'dark'])).toBe('dark')
  })

  it("knows winit's control-flow exception is not a failure", () => {
    expect(isControlFlowException(new Error("Using exceptions for control flow, don't mind me. This isn't actually an error!"))).toBe(true)
    expect(isControlFlowException(new Error('WebGL unavailable'))).toBe(false)
  })
})

describe("Traybay's live demo", () => {
  const traybay = builds.find((b) => b.slug === 'traybay')!

  it('is on the live page, with its Slint and Inter notices', () => {
    expect(traybay.previewDemo).toBeUndefined()
    expect(traybay.demo).toMatchObject({ id: 'traybay', width: 380, height: 400 })
    expect(traybay.demo?.notices?.fonts).toEqual([{ name: 'Inter', href: '/third-party/Inter-OFL.txt' }])
  })

  it("plays only scenes the pack knows", () => {
    const ids = latest().demo.scenes.map((s: { id: string }) => s.id)
    const scenes = (traybay.highlights ?? []).flatMap((h) => (h.scene ? [h.scene] : []))
    expect(scenes.length).toBeGreaterThan(0)
    for (const s of scenes) expect(ids).toContain(s)
  })
})

describe("Pulse's live demo", () => {
  const pulse = builds.find((b) => b.slug === 'pulse')!
  // Pulse 0.9.1's scenes (its published latest.json).
  const scenes = ['panel', 'history', 'wsl', 'alerts', 'pins', 'update', 'compact']

  it('is on the live page, with its Slint notice and both of its typefaces', () => {
    expect(pulse.previewDemo).toBeUndefined()
    expect(pulse.demo).toMatchObject({ id: 'pulse', width: 380, height: 620 })
    expect(pulse.demo?.notices?.fonts.map((f) => f.name)).toEqual(['Inter', 'Space Grotesk'])
  })

  it("plays only scenes the pack knows", () => {
    const played = (pulse.highlights ?? []).flatMap((h) => (h.scene ? [h.scene] : []))
    expect(played.length).toBeGreaterThan(0)
    for (const s of played) expect(scenes).toContain(s)
  })

  it('reads a manifest with a width and no canvas height, taking the height the page reserves', () => {
    const json = latest()
    json.path = 'pulse/0.9.1/'
    json.demo.canvas = { id: 'canvas', width: 380 }
    expect(readPack('pulse', json)).toBeNull()
    expect(readPack('pulse', json, undefined, 620)!.canvas).toEqual({ id: 'canvas', width: 380, height: 620 })
  })
})

describe('the demos on the live build pages', () => {
  it('are named by their builds, each with a loader and a still of its own size', () => {
    const withDemo = builds.filter((b) => b.demo)
    expect(withDemo.map((b) => b.slug)).toEqual(['scribe', 'pulse', 'traybay'])
    for (const b of withDemo) {
      expect(DEMOS[b.demo!.id], b.slug).toBeTypeOf('function')
      expect(existsSync(`public${b.demo!.still.src}`), b.slug).toBe(true)
    }
  })

  it('link every typeface credit to a license file that exists, and name it as a credit too', () => {
    const withNotices = builds.filter((b) => b.demo?.notices)
    expect(withNotices.map((b) => b.slug)).toEqual(['pulse', 'traybay'])
    for (const b of withNotices) {
      for (const font of b.demo!.notices!.fonts) {
        expect(font.href.startsWith('/third-party/'), `${b.slug} ${font.name}`).toBe(true)
        const file = `public${font.href}`
        expect(existsSync(file), `${b.slug} ${font.name}: ${file}`).toBe(true)
        expect(readFileSync(file, 'utf8'), file).toContain('SIL OPEN FONT LICENSE')
        // The credits list on the page names the same typeface with the same license file.
        expect(b.credits?.some((c) => c.name === font.name && c.href === font.href), `${b.slug} credits ${font.name}`).toBe(true)
      }
    }
  })
})
