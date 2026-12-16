import { describe, expect, it } from 'vitest'
import type { LogEntry } from '@/lib/build-log'
import { buildDayLog } from '@/lib/build-day-log'

const entry = (day: string, kind: LogEntry['kind'] = 'change', extra: Partial<LogEntry> = {}): LogEntry => ({
  id: `traybay-${day}-${kind}`,
  build: 'traybay',
  kind,
  date: `${day}T18:00:00Z`,
  day,
  month: day.slice(0, 7),
  dayLabel: day,
  title: kind === 'release' ? 'Shipped v0.10.0' : 'A change',
  more: 0,
  ...extra,
})

const asOf = '2026-12-16T18:00:00Z'

describe('buildDayLog', () => {
  it('is null for a build with nothing shipped', () => {
    expect(buildDayLog([], asOf)).toBeNull()
    expect(buildDayLog([entry('2026-12-01', 'change', { unnamed: true })], asOf)).toBeNull()
  })

  it('groups by day, newest first, with the day’s changes and versions', () => {
    const log = buildDayLog(
      [
        entry('2026-12-14', 'change', { more: 2 }),
        entry('2026-12-14', 'release', { count: 4, date: '2026-12-14T20:00:00Z' }),
        entry('2026-11-30', 'change'),
      ],
      asOf,
    )!
    expect(log.days.map((d) => d.day)).toEqual(['2026-12-14', '2026-11-30'])
    expect(log.days[0].changes).toBe(3 + 4)
    expect(log.days[0].versions).toEqual(['v0.10.0'])
    expect(log.days[0].rows[0].kind).toBe('release')
    expect(log.releases).toBe(1)
    expect(log.changes).toBe(8)
  })

  it('gives the card one month per month shipped, every day of it, the rest of this month still to come', () => {
    const log = buildDayLog([entry('2026-12-14'), entry('2026-11-30')], asOf)!
    expect(log.months.map((m) => [m.id, m.title, m.changes])).toEqual([
      ['2026-12', 'December 2026', 1],
      ['2026-11', 'November 2026', 1],
    ])
    expect(log.months[0].days).toHaveLength(31)
    expect(log.months[0].days.find((d) => d.day === '2026-12-14')?.count).toBe(1)
    expect(log.months[0].days.find((d) => d.day === '2026-12-20')?.future).toBe(true)
    expect(log.months[1].days).toHaveLength(30)
  })
})
