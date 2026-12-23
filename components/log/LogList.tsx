'use client'
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import Link from '@/components/ui/IntentLink'
import { FiSearch, FiX } from 'react-icons/fi'
import { HIDDEN_UNTIL_FILTERED, setFilter, UrlFilter, useFilterListener, useShowFiltered } from '@/components/log/logFilter'
import { useLogDayFocus } from '@/components/log/LogDayFocus'
import LogListRow from '@/components/log/LogListRow'
import type { LogEntry } from '@/lib/build-log'
import { LOG_KINDS, type LogKind } from '@/lib/build-meta'
import { searchEntries } from '@/lib/log-search'

// The build log as one short list (owner, 2026-12-17: "Browse by latest activity" and "Activity by
// month" merged into one, with "a search bar", the chips as "these little shortcuts", most recent
// first, about six minimal entries, then "Show more"). Each entry: the build and the day on one line,
// what changed in up to two lines, and a line more of what happened (owner, 2026-12-20: the one-line
// entries were "truncated"; "maybe giving you a little more information"). The search matches every word anywhere in an entry
// (lib/log-search.ts). The chips filter by kind and by build, in the URL (`?kind=`, `?build=`,
// logFilter.tsx), and a day picked on the build log card above shows that day's entries.
// /builds has it at its `wide` size (2026-12-22).

/** Entries shown at first. */
export const FIRST = 6
/** Entries added by each "Show more". */
export const MORE = 10

type Build = { slug: string; name: string; href: string; kind: LogKind; icon?: string }

type Props = {
  entries: LogEntry[]
  /** Builds in latest-activity order: the build chips follow it. */
  builds: Build[]
  /** `YYYY-MM` to "December 2026", so a month's name finds its entries. */
  months: Record<string, string>
  /**
   * The whole page's width (round 4, owner, 2026-12-21: "not taking up the full width that I want"): the
   * search and the kinds share a row, the builds are one row with the rest behind a button, and an entry
   * sets its build, what changed (the rest of that day under it) and its date side by side (LogListRow).
   */
  wide?: boolean
}

/** Build chips shown in the wide list before "All builds": one row of them from 1280px, and below it. */
const CHIPS = 7
const CHIPS_NARROW = 5

const longDay = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
const count = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'entry' : 'entries'}`

/**
 * The lines under an entry's title: its own note, else a release's first patch note, else the site's
 * aside; else the day's next strongest changes ("Also: ..."). And how many changes are left unnamed.
 */
const summaryOf = (entry: LogEntry): { text?: string; left: number } => {
  const note = entry.detail ?? entry.notes?.[0]?.text ?? entry.aside
  if (note && note.trim() !== entry.title.trim()) return { text: note, left: entry.more }
  const also = entry.also ?? []
  return also.length ? { text: `Also: ${also.join('; ')}`, left: Math.max(entry.more - also.length, 0) } : { left: entry.more }
}

export default function LogList({ entries, builds, months, wide = false }: Props) {
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<LogKind | null>(null)
  const [build, setBuild] = useState<string | null>(null)
  const [day, setDay] = useState<string | null>(null)
  const [limit, setLimit] = useState(FIRST)
  const [allChips, setAllChips] = useState(false)
  const searchId = useId()
  const top = useRef<HTMLDivElement>(null)
  // The search box is in the server HTML, so a visitor can type before the page hydrates: React then
  // keeps the typed text in the box but never hears it, and the list stayed unfiltered under it.
  const search = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const typed = search.current?.value
    if (typed) setQuery(typed)
  }, [])
  const bySlug = useMemo(() => Object.fromEntries(builds.map((b) => [b.slug, b])), [builds])
  const withEntries = useMemo(() => builds.filter((b) => entries.some((e) => e.build === b.slug)), [builds, entries])
  const kinds = useMemo(() => LOG_KINDS.filter((k) => withEntries.some((b) => b.kind === k.id)), [withEntries])

  // The URL's filter, so build pages' links (`?build=scribe`) land filtered. It is told twice of one
  // filter (setFilter, then Next's own sync), so only a new one starts the list from the top again.
  const [synced, setSynced] = useState(false)
  const applied = useRef('|')
  const fromUrl = useCallback(
    (b: string | null, k: string | null) => {
      const slug = b && Object.hasOwn(bySlug, b) ? b : null
      const asked = LOG_KINDS.find((x) => x.id === k)?.id ?? null
      // A kind that doesn't hold the build is dropped, so the build's chip stays in the row.
      const kindId = slug && asked && bySlug[slug].kind !== asked ? null : asked
      setBuild(slug)
      setKind(kindId)
      if (slug || kindId) setDay(null)
      const key = `${slug ?? ''}|${kindId ?? ''}`
      if (key !== applied.current) setLimit(FIRST)
      applied.current = key
      setSynced(true)
    },
    [bySlug],
  )
  useFilterListener(fromUrl)
  useShowFiltered(synced)

  // A day picked on the card: its entries, every other filter let go.
  const { listen, preview } = useLogDayFocus()
  const [dayPicks, setDayPicks] = useState(0)
  const list = useRef<HTMLUListElement>(null)
  // The keyboard carries on from that day's first entry; a screen reader reads it.
  useEffect(() => {
    if (dayPicks) list.current?.querySelector('a')?.focus({ preventScroll: true })
  }, [dayPicks])
  useEffect(
    () =>
      listen((d) => {
        setDayPicks((n) => n + 1)
        setDay(d)
        setQuery('')
        setFilter({})
        setLimit(FIRST)
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        top.current?.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' })
      }),
    [listen],
  )

  const filtered = useMemo(() => {
    let list = entries
    if (day) list = list.filter((e) => e.day === day)
    else if (build) list = list.filter((e) => e.build === build)
    else if (kind) list = list.filter((e) => bySlug[e.build]?.kind === kind)
    return searchEntries(list, query, (e) => bySlug[e.build]?.name ?? e.build, (e) => months[e.month] ?? '')
  }, [entries, day, build, kind, query, bySlug, months])
  const shown = filtered.slice(0, limit)
  const left = filtered.length - shown.length

  const buildChips = kind ? withEntries.filter((b) => b.kind === kind) : withEntries
  const kindCount = (k: LogKind) => entries.filter((e) => bySlug[e.build]?.kind === k).length
  /** Past the wide list's one row: out of sight from 640px until asked for (a phone's row scrolls sideways). */
  const tucked = (slug: string, i: number) =>
    !wide || allChips || build === slug || i < CHIPS_NARROW ? '' : i < CHIPS ? 'sm:max-xl:hidden' : 'sm:hidden'
  const buildCount = (slug: string) => entries.filter((e) => e.build === slug).length
  const pickKind = (k: LogKind | null) => {
    setDay(null)
    setFilter(k && !build && kind === k ? {} : { kind: k })
  }
  const pickBuild = (slug: string) => {
    setDay(null)
    setFilter({ kind, build: build === slug ? null : slug })
  }

  return (
    <div ref={top} className={`scroll-mt-24 ${HIDDEN_UNTIL_FILTERED}`} data-log-list>
      <UrlFilter onChange={fromUrl} />
      <div className={wide ? 'mt-5 flex flex-col gap-2.5 xl:grid xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center xl:gap-x-4 xl:gap-y-3' : undefined}>
        <div className={wide ? 'relative' : 'relative mt-5'}>
          <label htmlFor={searchId} className="sr-only">
            Search the build log
          </label>
          <FiSearch aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            ref={search}
            id={searchId}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setLimit(FIRST)
            }}
            placeholder="Search builds and changes"
            autoComplete="off"
            enterKeyHint="search"
            className="h-11 w-full rounded-xl border border-white/10 bg-white/3 pl-10 pr-10 text-[16px] text-slate-100 placeholder:text-slate-450 focus:border-cyan-400/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/40 sm:text-[15px] [&::-webkit-search-cancel-button]:hidden"
            data-log-search
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-white/8 hover:text-slate-200"
            >
              <FiX className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">Clear the search</span>
            </button>
          )}
        </div>

        {/* The shortcuts: one row each, sideways on a phone. */}
        {withEntries.length > 1 && (
          <div className={wide ? 'contents' : 'mt-3 flex flex-col gap-2'}>
            <div className={ROW} role="group" aria-label="Filter by kind">
              <button type="button" aria-pressed={!kind && !build && !day} onClick={() => pickKind(null)} className={chip(!kind && !build && !day)}>
                All<Count n={entries.length} plain={wide} />
              </button>
              {kinds.length > 1 &&
                kinds.map((k) => (
                  <button key={k.id} type="button" aria-pressed={!build && !day && kind === k.id} onClick={() => pickKind(k.id)} className={chip(!build && !day && kind === k.id)}>
                    {k.label}
                    <Count n={kindCount(k.id)} plain={wide} />
                  </button>
                ))}
            </div>
            <div className={wide ? `${ROW} xl:col-span-2` : ROW} role="group" aria-label="Filter by build, most recently active first">
              {buildChips.map((b, i) => (
                <button
                  key={b.slug}
                  type="button"
                  aria-pressed={!day && build === b.slug}
                  onClick={() => pickBuild(b.slug)}
                  className={`${chip(!day && build === b.slug, true)} inline-flex items-center gap-1.5 ${tucked(b.slug, i)}`}
                  data-build-chip={b.slug}
                >
                  {b.icon && (
                    <Image src={b.icon} alt="" width={16} height={16} unoptimized={b.icon.endsWith('.svg')} className="h-4 w-4 rounded-[4px]" />
                  )}
                  {b.name}
                  <Count n={buildCount(b.slug)} plain={wide} />
                </button>
              ))}
              {wide && buildChips.length > CHIPS && (
                <button
                  type="button"
                  aria-expanded={allChips}
                  onClick={() => setAllChips((all) => !all)}
                  className="rounded-full px-2.5 py-1 text-[0.8rem] font-semibold whitespace-nowrap text-cyan-300 transition-colors hover:bg-white/6 hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300 max-sm:hidden"
                  data-all-builds
                >
                  {allChips ? 'Fewer builds' : `All ${buildChips.length} builds`}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 flex min-h-6 items-center justify-between gap-3 text-xs text-slate-400">
        <p aria-live="polite" data-log-count>
          {day ? `${count(filtered.length)} on ${longDay(day)}` : query || kind || build ? `${count(filtered.length)} found` : `${count(entries.length)}, newest first`}
        </p>
        {day && (
          <button type="button" onClick={() => setDay(null)} className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-slate-300 hover:bg-white/8 hover:text-cyan-200">
            <FiX className="h-3.5 w-3.5" aria-hidden="true" />
            Every day
          </button>
        )}
      </div>

      {shown.length > 0 ? (
        // One column at a comfortable reading width, centered by the page (owner, 2026-12-20: "wider or
        // centered"; two columns left ragged gaps beside short entries).
        // (owner, 2026-12-20: "it could be wider ... giving you a little more information").
        <ul ref={list} className="mt-2 border-b border-white/6" aria-label="Build log entries">
          {shown.map((entry) => {
            const b = bySlug[entry.build]
            const version = entry.kind === 'release' ? /^Shipped (v\S+)$/.exec(entry.title)?.[1] : undefined
            const more = summaryOf(entry)
            return (
              <li
                key={entry.id}
                data-entry={entry.id}
                data-build={entry.build}
                data-day={entry.day}
                data-previewed={preview === entry.day ? '' : undefined}
                className="border-t border-white/6 transition-colors data-previewed:bg-cyan-400/6"
              >
                {wide ? (
                  <LogListRow entry={entry} build={b} fullDate={longDay(entry.day)} />
                ) : (
                  <Link
                    href={b?.href ?? '/builds'}
                    className="group flex gap-3 rounded-lg px-1 py-3 transition-colors hover:bg-white/4 focus-visible:outline-2 focus-visible:outline-cyan-300 sm:px-2"
                  >
                    {b?.icon ? (
                      <Image src={b.icon} alt="" width={24} height={24} unoptimized={b.icon.endsWith('.svg')} className="mt-px h-6 w-6 shrink-0 rounded-[6px]" />
                    ) : (
                      <span aria-hidden="true" className="mt-px h-6 w-6 shrink-0 rounded-[6px] bg-white/8" />
                    )}
                    <span className="min-w-0 flex-1">
                      {/* The build and the day on one line, the day at its end. */}
                      <span className="flex items-baseline gap-2 leading-6">
                        <span className="truncate text-[0.85rem] font-semibold text-slate-300">{b?.name ?? entry.build}</span>
                        {entry.kind === 'release' && (
                          <span className="shrink-0 rounded-full border border-cyan-400/30 bg-cyan-400/8 px-1.5 font-mono text-[0.6rem] font-bold uppercase leading-4 tracking-wider text-cyan-300">
                            Release
                          </span>
                        )}
                        <span className="sr-only">: </span>
                        <time dateTime={entry.day} className="ml-auto shrink-0 font-mono text-xs text-slate-400" title={longDay(entry.day)}>
                          {entry.dayLabel}
                        </time>
                      </span>
                      {/* What changed: two lines at most. */}
                      <span className="mt-0.5 line-clamp-2 text-[0.95rem] font-medium leading-snug text-slate-100 group-hover:text-cyan-50" data-entry-title>
                        {version ? (
                          <>
                            Shipped <span className="font-mono text-[0.9em] text-cyan-300">{version}</span>
                          </>
                        ) : (
                          entry.title
                        )}
                      </span>
                      {/* More of what happened: a release's lead note or a day's strongest change, and how many more. */}
                      {more.text && (
                        <span className="mt-1 line-clamp-2 text-sm leading-snug text-muted-blue" data-entry-more>
                          {more.text}
                        </span>
                      )}
                      {more.left > 0 && (
                        <span className="mt-1 block font-mono text-[0.7rem] text-slate-450">
                          and {more.left} more {more.left === 1 ? 'change' : 'changes'}
                        </span>
                      )}
                    </span>
                  </Link>
                )}
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="mt-3 rounded-xl border border-white/8 px-4 py-6 text-center text-sm text-slate-400" data-log-empty>
          Nothing in the log matches{query ? ` "${query}"` : ' that'}.{' '}
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setDay(null)
              setFilter({})
            }}
            className="font-semibold text-cyan-300 underline decoration-cyan-300/30 underline-offset-4 hover:text-cyan-200"
          >
            Show everything
          </button>
        </p>
      )}

      {left > 0 && (
        // Centered under the list (owner, 2026-12-23).
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => setLimit((n) => n + MORE)}
            className="inline-flex items-center rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-slate-200 transition-colors hover:border-cyan-400/30 hover:bg-white/10"
            data-log-more
          >
            Show more<span className="ml-1.5 text-xs font-normal text-slate-400">{Math.min(MORE, left)} of {left.toLocaleString('en-US')}</span>
          </button>
        </div>
      )}
    </div>
  )
}

const ROW ='flex items-center gap-1.5 max-sm:-mx-5 max-sm:overflow-x-auto max-sm:px-5 max-sm:pb-0.5 max-sm:[scrollbar-width:none] sm:flex-wrap'

/** `plain`: a quiet number with no pill round it, so a chip takes less room (the wide list). */
function Count({ n, plain = false }: { n: number; plain?: boolean }) {
  return (
    <span
      className={
        plain
          ? 'ml-1.5 text-[0.72rem] font-medium tabular-nums opacity-75'
          : 'ml-1.5 rounded-full bg-white/10 px-1.5 py-px font-mono text-[0.66rem] font-semibold tabular-nums'
      }
    >
      {n}
      <span className="sr-only"> {n === 1 ? 'entry' : 'entries'}</span>
    </span>
  )
}

function chip(active: boolean, withIcon = false): string {
  return `relative shrink-0 whitespace-nowrap rounded-full border ${withIcon ? 'py-1 pl-1.5 pr-2.5' : 'px-2.5 py-1'} text-[0.8rem] font-semibold transition-colors ${
    active ? 'border-cyan-400/40 bg-cyan-400/10 text-cyan-300' : 'border-white/10 bg-white/3 text-slate-400 hover:bg-white/6 hover:text-slate-200'
  }`
}
