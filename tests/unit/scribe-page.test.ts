import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { getBuild } from '@/data/builds'
import { SCRIBE_MORE } from '@/data/scribe-page'
import { entriesForBuild, normalizeRelease } from '@/lib/build-log'

const release = (tag: string, day: string, body: string) =>
  normalizeRelease({
    tag_name: tag,
    name: tag,
    published_at: `${day}T18:00:00Z`,
    html_url: `https://github.com/n8watkins/scribe/releases/tag/${tag}`,
    draft: false,
    prerelease: false,
    body,
  })

describe("Scribe's page data", () => {
  const scribe = getBuild('scribe')!

  it('gives v0.21.2 its own line in the build log, and leaves other releases their notes', () => {
    const [ours, other] = entriesForBuild(scribe, {
      repo: 'n8watkins/scribe',
      pushedAt: null,
      releases: [
        release('v0.21.2', '2026-12-16', '_Maintenance release: no user-facing changes._'),
        release('v0.20.0', '2026-12-10', '### Fixed\n- The pill no longer flickers'),
      ],
      commits: [],
    })
    expect(ours).toMatchObject({ title: 'Shipped v0.21.2', detail: scribe.logReleases!['v0.21.2'].line })
    expect(other).toMatchObject({ title: 'Shipped v0.20.0', notes: [{ section: 'fixed', text: 'The pill no longer flickers' }] })
    expect(other.detail).toBeUndefined()
  })

  it('describes the stack truthfully: the installer is not code signed, and dictations are kept 30 days by default', () => {
    const details = scribe.stack.map((s) => s.detail).join('\n')
    expect(details).toMatch(/not code signed/i)
    expect(details).toContain('30 days')
    expect(details).not.toMatch(/built and signed|as long as you choose/i)
  })

  it('leads every other build with a picture that exists', () => {
    for (const more of SCRIBE_MORE) {
      expect(getBuild(more.slug)).toBeDefined()
      for (const file of [more.still, more.clip?.webm, more.clip?.mp4]) if (file) expect(existsSync(`public${file}`), file).toBe(true)
    }
  })
})
