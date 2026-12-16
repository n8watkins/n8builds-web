import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { downloadSize, isControlFlowException, lookFor, readPack } from '@/components/builds/demos/wasm/pack'
import { builds } from '@/data/builds'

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
    expect(traybay.demo).toMatchObject({ id: 'traybay', width: 380, height: 400, notices: true })
  })

  it("plays only scenes the pack knows", () => {
    const ids = latest().demo.scenes.map((s: { id: string }) => s.id)
    const scenes = (traybay.highlights ?? []).flatMap((h) => (h.scene ? [h.scene] : []))
    expect(scenes.length).toBeGreaterThan(0)
    for (const s of scenes) expect(ids).toContain(s)
  })
})
