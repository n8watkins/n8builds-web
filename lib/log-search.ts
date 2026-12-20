import type { LogEntry } from '@/lib/build-log'

// The build log's search (owner, 2026-12-17: one list with "a search bar"): plain words matched
// anywhere in an entry's build name, title, note, release notes, the other changes it names (`also`) or
// date, every word required, in any order, case and accents ignored. Client-safe: no fetchers are imported (types only).

const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

/** The words of a query: lower case, accents off, split on spaces. */
export const queryWords = (query: string) => fold(query).split(/\s+/).filter(Boolean)

/** Everything an entry can be found by, folded. */
export function entryText(entry: LogEntry, buildName: string, monthName = ''): string {
  return fold(
    [buildName, entry.title, entry.detail, entry.aside, entry.dayLabel, monthName, ...(entry.notes ?? []).map((n) => n.text), ...(entry.also ?? [])]
      .filter(Boolean)
      .join(' '),
  )
}

/** The entries whose text holds every word of the query, in feed order. An empty query keeps all. */
export function searchEntries<E extends LogEntry>(
  entries: E[],
  query: string,
  nameOf: (entry: E) => string,
  monthOf: (entry: E) => string = () => '',
): E[] {
  const words = queryWords(query)
  if (!words.length) return entries
  return entries.filter((e) => {
    const text = entryText(e, nameOf(e), monthOf(e))
    return words.every((w) => text.includes(w))
  })
}
