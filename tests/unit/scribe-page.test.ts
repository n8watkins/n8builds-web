import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { getBuild } from '@/data/builds'
import { SCRIBE_MORE, SCRIBE_SAMPLE, SCRIBE_TODAY, SCRIBE_VOICE, SCRIBE_WITH_VOICE } from '@/data/scribe-page'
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
        release('v0.19.0', '2026-12-07','### Fixed\n- The pill no longer flickers'),
      ],
      commits: [],
    })
    expect(ours).toMatchObject({ title: 'Shipped v0.21.2', detail: scribe.logReleases!['v0.21.2'].line })
    expect(other).toMatchObject({ title: 'Shipped v0.19.0', notes: [{ section: 'fixed', text: 'The pill no longer flickers' }] })
    expect(other.detail).toBeUndefined()
  })

  it('describes the stack truthfully: the installer is not code signed, and dictations are kept 30 days by default', () => {
    const details = scribe.stack.map((s) => s.detail).join('\n')
    expect(details).toMatch(/not code signed/i)
    expect(details).toContain('30 days')
    expect(details).not.toMatch(/built and signed|as long as you choose/i)
  })

  it('names the sample recording as Scribe would', () => {
    // Scribe's voice_files.rs: the text's first six words, as many as fit in 40 characters, without the punctuation at the ends.
    let name = ''
    for (const word of SCRIBE_SAMPLE.pasted.split(/\s+/).slice(0, 6)) {
      if (`${name} ${word}`.trim().length > 40) break
      name = `${name} ${word}`.trim()
    }
    expect(SCRIBE_SAMPLE.file).toBe(`${name.replace(/^[\s.,;!'\-_~`]+|[\s.,;!'\-_~`]+$/g, '')}.wav`)
  })

  it('promises no voice until voice paste ships, and then nothing it does not do', () => {
    expect(SCRIBE_TODAY.headline.accent).toBe('It types for you.')
    expect(SCRIBE_TODAY.coming.map((f) => f.title)).toEqual(['Voice paste'])
    expect(SCRIBE_WITH_VOICE.coming).toEqual([])
    // Pasting a recording sends it to the app it is pasted into, so "never leaves" is no longer true.
    expect(SCRIBE_WITH_VOICE.privacy.sentence).not.toMatch(/never/i)
    const words = JSON.stringify([SCRIBE_WITH_VOICE, SCRIBE_VOICE])
    // Anthropic's help page lists no audio files, and no maker promises better answers.
    expect(words).not.toMatch(/claude|better|accura/i)
    expect(words).toContain('A terminal always gets the words.')
  })

  it('leads every other build with a picture that exists', () => {
    for (const more of SCRIBE_MORE) {
      expect(getBuild(more.slug)).toBeDefined()
      for (const file of [more.still, more.clip?.webm, more.clip?.mp4]) if (file) expect(existsSync(`public${file}`), file).toBe(true)
    }
  })
})
