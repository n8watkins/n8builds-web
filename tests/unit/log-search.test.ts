import { describe, expect, it } from 'vitest'
import type { LogEntry } from '@/lib/build-log'
import { queryWords, searchEntries } from '@/lib/log-search'

const entry = (id: string, build: string, title: string, extra: Partial<LogEntry> = {}): LogEntry => ({
  id,
  build,
  kind: 'change',
  date: '2026-12-10T20:00:00Z',
  day: '2026-12-10',
  month: '2026-12',
  dayLabel: 'Dec 10',
  title,
  more: 0,
  ...extra,
})

const names: Record<string, string> = { scribe: 'Scribe', pulse: 'Pulse' }
const entries = [
  entry('1', 'scribe', 'Shipped v0.20.0', { kind: 'release', notes: [{ section: 'fixed', text: 'Clipboard comes back after a paste' }] }),
  entry('2', 'pulse', 'Tray icon shows the CPU load'),
  entry('3', 'scribe', 'Faster first phrase', { month: '2026-11', day: '2026-11-03', dayLabel: 'Nov 3' }),
]
const find = (q: string) => searchEntries(entries, q, (e) => names[e.build], (e) => (e.month === '2026-11' ? 'November 2026' : 'December 2026')).map((e) => e.id)

describe('searchEntries', () => {
  it('keeps every entry, in order, for an empty query', () => {
    expect(find('')).toEqual(['1', '2', '3'])
    expect(find('   ')).toEqual(['1', '2', '3'])
  })
  it('matches the build name, the title and release notes, case ignored', () => {
    expect(find('scribe')).toEqual(['1', '3'])
    expect(find('TRAY')).toEqual(['2'])
    expect(find('clipboard')).toEqual(['1'])
  })
  it('needs every word, in any order', () => {
    expect(find('phrase scribe')).toEqual(['3'])
    expect(find('pulse clipboard')).toEqual([])
  })
  it('finds a month or a day by name', () => {
    expect(find('november')).toEqual(['3'])
    expect(find('dec 10')).toEqual(['1', '2'])
  })
  it('ignores accents', () => {
    expect(queryWords('Café  NOTES')).toEqual(['cafe', 'notes'])
  })
})
