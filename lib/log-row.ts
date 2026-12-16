import { allBuilds, type LogEntry } from '@/lib/build-log'
import { BUILD_ICONS } from '@/lib/build-meta'

/**
 * One compact row of the build log, as plain data: what LogRowView
 * (components/log/LogRowView.tsx) draws. Worked out on the server from a log
 * entry, so a row can travel as JSON (the homepage's earlier months load from
 * /api/build-log/[month] when they are asked for) and be drawn the same in the
 * browser as on the server.
 */
export type LogRowData = {
  id: string
  build: string
  /** The build's name, as the row shows it. */
  name: string
  /** The build's app icon, if it has one. */
  icon?: string
  kind: LogEntry['kind']
  /** ISO timestamp, and the day (`YYYY-MM-DD`) and its label ("Oct 24"). */
  date: string
  day: string
  dayLabel: string
  title: string
  /** The line of what's in it: a release's note, a highlight's, or the day's other changes. */
  line?: string
  /** A short note of the site's own under the line (LogEntry's `aside`). */
  aside?: string
  /** Where the row goes: the build in the full log, or (on a build's page) the entry on GitHub. */
  href?: string
}

/**
 * A release's patch notes as one line: each note a sentence, joined with ". ".
 * A note that already ends in a full stop keeps just the one (Scribe's notes
 * are sentences; without this they read "...a dictation.. No error sound").
 */
export const notesLine = (notes: { text: string }[]) =>
  notes
    .map((n) => n.text.trim().replace(/\.+$/, ''))
    .filter(Boolean)
    .join('. ')

const names = Object.fromEntries(allBuilds.map((b) => [b.slug, b.name]))

/**
 * A row's data from its entry. `showBuild`: the row names its build and opens
 * its part of the full log (the homepage); off, it opens the entry itself.
 */
export function toLogRow(entry: LogEntry, showBuild = true): LogRowData {
  const line =
    entry.detail ??
    (entry.notes?.length ? notesLine(entry.notes) : undefined) ??
    (entry.more > 0 ? `And ${entry.more} more ${entry.more === 1 ? 'change' : 'changes'} that day.` : undefined)
  const href = showBuild ? `/builds?build=${entry.build}` : entry.url
  const row: LogRowData = {
    id: entry.id,
    build: entry.build,
    name: names[entry.build] ?? entry.build,
    kind: entry.kind,
    date: entry.date,
    day: entry.day,
    dayLabel: entry.dayLabel,
    title: entry.title,
  }
  // Left out when empty, so the JSON carries no `undefined` keys.
  const icon = BUILD_ICONS[entry.build]
  if (icon) row.icon = icon
  if (line) row.line = line
  if (entry.aside) row.aside = entry.aside
  if (href) row.href = href
  return row
}
