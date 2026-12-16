import { describe, expect, it } from 'vitest'
import { notesLine, toLogRow } from '@/lib/log-row'
import type { LogEntry } from '@/lib/build-log'

const release = (extra: Partial<LogEntry> = {}): LogEntry => ({
  id: 'scribe:2026-12-07:release',
  build: 'scribe',
  kind: 'release',
  date: '2026-12-08T06:10:19Z',
  day: '2026-12-07',
  month: '2026-12',
  dayLabel: 'Dec 7',
  title: 'Shipped v0.19.0',
  more: 0,
  ...extra,
})

describe('a log row', () => {
  it('joins patch notes that are already sentences with one full stop, never two', () => {
    expect(notesLine([{ text: 'You can choose how long the model stays loaded.' }, { text: 'No error sound when a dictation hears nothing' }])).toBe(
      'You can choose how long the model stays loaded. No error sound when a dictation hears nothing',
    )
    const row = toLogRow(release({ notes: [{ section: 'new', text: 'One.' }, { section: 'fixed', text: 'Two..' }] }), false)
    expect(row.line).toBe('One. Two')
  })

  it("carries a release's aside, and leaves the key out when there is none", () => {
    expect(toLogRow(release({ aside: 'The Mac and Linux builds are paused.' }), false).aside).toBe('The Mac and Linux builds are paused.')
    expect('aside' in toLogRow(release(), false)).toBe(false)
  })
})
