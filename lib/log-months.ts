import { cache } from 'react'
import { allBuilds, dayKey, getBuildLog, isWholeMonth, monthLabel, type LogEntry } from '@/lib/build-log'
import { dailyCounts, shippedStats, type DayCount, type ShippedStat } from '@/lib/log-stats'
import { toLogRow, type LogRowData } from '@/lib/log-row'

// The build log card's months (the homepage's build log, /builds, and the
// public /builds/months.json), and each month's rows. Split in two
// (2026-12-01): the months themselves are small (a title, figures and a bar
// per day) and every page that shows the card gets all of them, but the rows
// are most of the weight (the whole year's, rendered, was about 650 KB of the
// homepage's 921 KB component payload), so a page carries only the first
// month's rows and an earlier month's come from /api/build-log/[month] when
// the visitor goes back to it.

/** A quiet month's card covers this many days back instead. */
export const QUIET_DAYS = 30

/** A month this busy gets a "This month" strip; a quieter one shows the latest from every build. */
const MONTH_MIN = 3

/** One month of the build log card, without its rows. */
export type LogMonth = {
  /** `YYYY-MM`, or `recent` for a quiet month's last 30 days. */
  id: string
  /** On the card: "November 2026", or "Last 30 days". */
  period: string
  /** In full, for the arrows' names and the announcement: "October 2026". */
  name: string
  stats: ShippedStat[]
  days: DayCount[]
  /** The rows' name: "Latest this month", "Latest in October 2026". */
  listLabel: string
}

const names = Object.fromEntries(allBuilds.map((b) => [b.slug, b.name]))

/** The rows, newest first: with `latestOnly`, each build's newest entry (the latest from every build). */
function pickRows(entries: LogEntry[], latestOnly = false): LogEntry[] {
  const seen = new Set<string>()
  const rows: LogEntry[] = []
  for (const e of [...entries].sort((a, b) => b.date.localeCompare(a.date))) {
    if (latestOnly && seen.has(e.build)) continue
    seen.add(e.build)
    rows.push(e)
  }
  return rows
}

/** `YYYY-MM-DD`, `days` days before `day`. */
function daysBefore(day: string, days: number): string {
  const d = new Date(`${day}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() - days)
  return d.toISOString().slice(0, 10)
}

/** The last day of a `YYYY-MM` month, as `YYYY-MM-DD`. */
function lastDayOf(month: string): string {
  const [y, m] = month.split('-').map(Number)
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10)
}

/**
 * Every month with its rows: this month (or a quiet month's last 30 days),
 * then each month before it with something shipped, back to the feed's
 * 12-month window. Null when the log can't be read or is empty. Worked out
 * once per request.
 */
const loadMonths = cache(async (): Promise<{ month: LogMonth; rows: LogEntry[] }[] | null> => {
  // `entries` is everything the totals count, unlisted projects' unnamed work included
  // (`counted`); the rows shown are picked from the named ones only (`shown`).
  let entries: LogEntry[]
  let asOf: string
  let recentFrom: string | null
  let incompleteBefore: string | null
  try {
    ;({ counted: entries, asOf, recentFrom, incompleteBefore } = await getBuildLog())
  } catch {
    // GitHub unreachable with nothing cached: leave the card out.
    return null
  }
  if (entries.length === 0) return null

  const current = dayKey(asOf).slice(0, 7)
  const thisMonth = entries.filter((e) => e.month === current)
  const isThisMonth = thisMonth.length >= MONTH_MIN
  const today = dayKey(asOf)
  const shown = (list: LogEntry[]) => list.filter((e) => !e.unnamed)

  // The first view: this month, or in a quiet one the last 30 days (the latest from every build).
  const cutoff = daysBefore(today, QUIET_DAYS - 1)
  const firstPeriod = isThisMonth ? thisMonth : entries.filter((e) => e.day >= cutoff)
  const first = {
    month: {
      id: isThisMonth ? current : 'recent',
      // With its year, so the arrows' wrap from the oldest month to the newest is plain (round 4 of 2026-11-08).
      period: isThisMonth ? monthLabel(current) : `Last ${QUIET_DAYS} days`,
      name: isThisMonth ? monthLabel(current) : `the last ${QUIET_DAYS} days`,
      stats: shippedStats(firstPeriod, entries, asOf, names),
      // Every day of the month (the days still to come as empty slots), or a quiet month's last 30 days.
      days: isThisMonth
        ? dailyCounts(firstPeriod, `${current}-01`, lastDayOf(current), today)
        : dailyCounts(firstPeriod, cutoff, today, today),
      listLabel: isThisMonth ? 'Latest this month' : 'Latest updates',
    },
    rows: isThisMonth ? pickRows(shown(thisMonth)) : pickRows(shown(entries), true),
  }
  // Then each month before it with something shipped, back to the /builds feed's 12-month window
  // (round 5 of 2026-11-02): the same card and rows, for that whole month. Never a month the
  // log could not read whole (2026-11-26): the month a repo's reading stopped in, and older.
  const earlier = [...new Set(entries.map((e) => e.month))]
    .filter((m) => m < current && (!recentFrom || m >= recentFrom) && isWholeMonth(m, incompleteBefore))
    .sort((x, y) => y.localeCompare(x))
    .map((m) => {
      const period = entries.filter((e) => e.month === m)
      return {
        month: {
          id: m,
          period: monthLabel(m),
          name: monthLabel(m),
          stats: shippedStats(period, entries, asOf, names, { streak: false }),
          days: dailyCounts(period, `${m}-01`, lastDayOf(m), today),
          listLabel: `Latest in ${monthLabel(m)}`,
        },
        rows: pickRows(shown(period)),
      }
    })

  return [first, ...earlier]
})

/**
 * The build log card's months, newest first, without their rows: what the
 * card itself shows. Null when the log can't be read or is empty. Shared by
 * the homepage, /builds and /builds/months.json.
 */
export async function getLogMonths(): Promise<LogMonth[] | null> {
  return (await loadMonths())?.map((m) => m.month) ?? null
}

/**
 * One month's rows, newest first, as compact data (lib/log-row.ts). `null`
 * when the log can't be read; `undefined` when it has no such month.
 */
export async function getLogMonthRows(id: string): Promise<LogRowData[] | null | undefined> {
  const months = await loadMonths()
  if (!months) return null
  const found = months.find((m) => m.month.id === id)
  return found?.rows.map((entry) => toLogRow(entry))
}
