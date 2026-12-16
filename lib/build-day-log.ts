import { dayKey, monthLabel, type LogEntry } from '@/lib/build-log'
import { dailyCounts, weight } from '@/lib/log-stats'
import { toLogRow, type LogRowData } from '@/lib/log-row'
import type { LogMonth as CardMonth } from '@/lib/monthFacts'

// One build's log, by month and by day, for the short build log on a desktop
// app's preview page (components/builds/desktop/BuildDayLog.tsx; owner,
// 2026-12-16: "way shorter, closer to the build.log on the n8builds.dev home
// page with the changes of the day you can scroll through"). The months are
// the homepage card's shape (components/build-log/BuildLogCard.tsx), worked
// out with the same figures (lib/log-stats.ts), so the card reads the same.

/** One day of a build's log: what shipped, how much, and its rows. */
export type BuildLogDay = {
  /** `YYYY-MM-DD`. */
  day: string
  /** `YYYY-MM`. */
  month: string
  /** The day's changes, counted the homepage card's way (user-facing commits, plus one for a release). */
  changes: number
  /** The versions released that day, newest first ("v0.10.0"). */
  versions: string[]
  /** The day's entries, newest first, as compact rows. */
  rows: LogRowData[]
}

export type BuildDayLog = {
  /** The months with something shipped, newest first, in the card's shape. */
  months: CardMonth[]
  /** Every day with something shipped, newest first. */
  days: BuildLogDay[]
  /** Totals for the heading line. */
  changes: number
  releases: number
}

/** The last day of a `YYYY-MM` month, as `YYYY-MM-DD`. */
function lastDayOf(month: string): string {
  const [y, m] = month.split('-').map(Number)
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10)
}

/** A build's log by month and day; null when it has nothing. `asOf` decides which days are still to come. */
export function buildDayLog(entries: LogEntry[], asOf: string = new Date().toISOString()): BuildDayLog | null {
  const shown = entries.filter((e) => !e.unnamed)
  if (shown.length === 0) return null
  const today = dayKey(asOf)
  const sorted = [...shown].sort((a, b) => b.date.localeCompare(a.date))

  const byDay = new Map<string, LogEntry[]>()
  for (const e of sorted) byDay.set(e.day, [...(byDay.get(e.day) ?? []), e])
  const days: BuildLogDay[] = [...byDay].map(([day, list]) => ({
    day,
    month: list[0].month,
    changes: list.reduce((n, e) => n + weight(e), 0),
    versions: list.flatMap((e) => (e.kind === 'release' ? (/v\d+(?:\.\d+)*\S*/.exec(e.title)?.[0] ?? []) : [])),
    rows: list.map((e) => toLogRow(e, false)),
  }))

  const monthIds = [...new Set(sorted.map((e) => e.month))]
  const months: CardMonth[] = monthIds.map((m) => {
    const period = sorted.filter((e) => e.month === m)
    return {
      id: m,
      title: monthLabel(m),
      changes: period.reduce((n, e) => n + weight(e), 0),
      days: dailyCounts(period, `${m}-01`, lastDayOf(m), today),
    }
  })

  return {
    months,
    days,
    changes: shown.reduce((n, e) => n + weight(e), 0),
    // The versions the days show, so the heading's count matches the list (a release entry
    // stands for its day's newest version).
    releases: days.reduce((n, d) => n + d.versions.length, 0),
  }
}
