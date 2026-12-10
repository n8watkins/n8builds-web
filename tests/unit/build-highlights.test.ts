import { describe, expect, it } from 'vitest'
import { builds } from '@/data/builds'
import { HIGHLIGHT_ICONS } from '@/lib/highlight-icons'

/**
 * A build's highlights (owner, 2026-12-10: "more icons and tighter
 * descriptions instead of the checkmarks"): a mark, a label of a few words
 * and at most one short line each.
 */
describe('build highlights', () => {
  const all = builds.flatMap((b) => (b.highlights ?? []).map((h) => ({ build: b, h })))

  it('each have a known mark', () => {
    for (const { build, h } of all) expect(HIGHLIGHT_ICONS[h.icon], `${build.slug}: ${h.title}`).toBeDefined()
  })

  it('are tight: a label of a few words and a short line', () => {
    for (const { build, h } of all) {
      expect(h.title.split(/\s+/).length, `${build.slug}: ${h.title}`).toBeLessThanOrEqual(5)
      expect(h.title.length, `${build.slug}: ${h.title}`).toBeLessThanOrEqual(30)
      if (h.detail) expect(h.detail.length, `${build.slug}: ${h.detail}`).toBeLessThanOrEqual(70)
    }
  })

  it('are unique within a build, and point at screenshots the build has', () => {
    for (const build of builds) {
      const titles = (build.highlights ?? []).map((h) => h.title)
      expect(new Set(titles).size, build.slug).toBe(titles.length)
      for (const h of build.highlights ?? []) {
        if (h.shot) expect(build.images.map((i) => i.src), `${build.slug}: ${h.title}`).toContain(h.shot)
      }
    }
  })

  it("keep the Pulse page's why short, in the owner's own reason", () => {
    const pulse = builds.find((b) => b.slug === 'pulse')!
    expect(pulse.problem).toMatch(/^I run coding agents all day/)
    expect(pulse.problem).toContain('100 MB')
    for (const b of builds) {
      if (b.problem) expect(b.problem.length, b.slug).toBeLessThanOrEqual(200)
    }
  })
})
