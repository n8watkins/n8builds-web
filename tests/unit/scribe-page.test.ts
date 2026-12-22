import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { getBuild } from '@/data/builds'
import { SCRIBE_LOG_LINES, SCRIBE_MORE, SCRIBE_STACK_DETAILS, withScribeLogLines } from '@/data/scribe-page'
import type { LogEntry } from '@/lib/build-log'

const release = (version: string): LogEntry => ({
  build: 'scribe',
  id: version,
  kind: 'release',
  title: `Shipped ${version}`,
  detail: 'Maintenance release: no user-facing changes.',
  date: '2026-12-16T21:23:02Z',
  day: '2026-12-16',
  month: '2026-12',
  dayLabel: 'Dec 16',
  more: 0,
  count: 1,
})

describe("Scribe's preview page data", () => {
  it('gives v0.21.2 its own line in the build log, and leaves other releases alone', () => {
    const [ours, other] = withScribeLogLines([release('v0.21.2'), release('v0.20.0')])
    expect(ours.detail).toBe(SCRIBE_LOG_LINES['v0.21.2'])
    expect(other).toEqual(release('v0.20.0'))
  })

  it('rewords only parts of the stack that exist', () => {
    const names = getBuild('scribe')!.stack.map((s) => s.name)
    for (const name of Object.keys(SCRIBE_STACK_DETAILS)) expect(names).toContain(name)
  })

  it('leads every other build with a picture that exists', () => {
    for (const more of SCRIBE_MORE) {
      expect(getBuild(more.slug)).toBeDefined()
      for (const file of [more.still, more.clip?.webm, more.clip?.mp4]) if (file) expect(existsSync(`public${file}`), file).toBe(true)
    }
  })
})
