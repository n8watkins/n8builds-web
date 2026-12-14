'use client'
import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Image from 'next/image'
import LogEntryItem, { Timeline } from '@/components/log/LogEntryItem'
import type { LogEntry } from '@/lib/build-log'
import { LOG_KINDS, type LogKind } from '@/lib/build-meta'
import { useLogDayFocus } from '@/components/log/LogDayFocus'

/** The releases an entry stands for (as lib/log-stats.ts counts them; that module is the server's). */
const releasesIn = (e: LogEntry) => (e.kind === 'release' ? (e.releases ?? 1) : 0)

// The activity feed on /builds: month by month, newest first, with two
// filters: the kind of build (Tools, Web apps, Chrome extensions, This site)
// and the build itself (chips with each build's icon, like the N8 Notions
// topic filter), each with its count. Both live in the URL
// (`/builds?kind=extensions`, `/builds?build=scribe`), so build pages can link
// to their part of the log and a filtered view can be shared. One continuous
// list (owner, round 4 of 2026-11-08; it was a box scrolling on its own):
// month headers stick under the navbar, and more entries load as the list's
// foot comes into view, or with "Load more".
//
// The feed is prerendered unfiltered and hydrated in place: it is visible in
// the HTML before any JavaScript runs, and no entry animates in. Only the URL
// reader below is rendered on the client.

type FeedProps = {
  entries: LogEntry[]
  /** Builds in index order, for the chips and entry labels. */
  builds: { slug: string; name: string; href: string; kind: LogKind; icon?: string }[]
  months: Record<string, string>
}

// Runs while the page parses: a shared filtered link (?build=x, ?kind=x) hides the
// prerendered, unfiltered feed until the filter applies, so a slow phone never
// shows every build and then collapses. It marks <html>, which suppresses
// hydration warnings for exactly this kind of attribute.
const HIDE_UNFILTERED = `var q=new URLSearchParams(location.search);if(q.get('build')||q.get('kind'))document.documentElement.dataset.logFiltered=''`

/**
 * Reports the URL's `?build=` and `?kind=` to the feed. useSearchParams opts everything up
 * to the nearest Suspense boundary out of prerendering, and that boundary is
 * rendered again on the client, so it gets a boundary of its own and renders
 * nothing. (Around the whole feed, every visitor's prerendered feed was thrown
 * away on hydration and rendered again, hidden, then faded back in.) Its
 * fallback, which only the prerendered HTML has, is the script above.
 */
function UrlFilter({ onChange }: { onChange: (build: string | null, kind: string | null) => void }) {
  const params = useSearchParams()
  const build = params.get('build')
  const kind = params.get('kind')
  // Before paint, so neither hydration nor a client navigation shows a frame of the wrong feed.
  // The hook only says when to look: while this boundary hydrates, Next can still hold the URL it
  // loaded with, so a filter picked in the meantime would be reset. The address bar is the truth.
  useLayoutEffect(() => {
    const q = new URLSearchParams(window.location.search)
    onChange(q.get('build'), q.get('kind'))
  }, [build, kind, onChange])
  return null
}

/** Sets the filters in the URL: a kind, and optionally one of its builds. The build cards above the feed use it too. */
export function setFilter({ kind = null, build = null }: { kind?: LogKind | null; build?: string | null }) {
  const url = new URL(window.location.href)
  url.searchParams.delete('kind')
  url.searchParams.delete('build')
  if (kind) url.searchParams.set('kind', kind)
  if (build) url.searchParams.set('build', build)
  // Next.js syncs useSearchParams with the native history API, but only for a
  // null (or app-owned) state: a state carrying Next's own router internals is
  // taken as Next's own call and not synced, and the filter would never apply.
  window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
  // Told directly too: Next patches replaceState only once its router has mounted, so a click
  // that lands first changes the URL and nothing else (the card and chips never showed it picked,
  // the feed never filtered). The listeners below never depend on that patch.
  for (const listener of filterListeners) listener(build, kind)
}

const filterListeners = new Set<(build: string | null, kind: string | null) => void>()

/** Listens for filters set with setFilter, whether or not Next has synced them to useSearchParams yet. */
export function useFilterListener(listener: (build: string | null, kind: string | null) => void) {
  // In the layout phase, so a click right after hydration is already heard.
  useLayoutEffect(() => {
    filterListeners.add(listener)
    return () => void filterListeners.delete(listener)
  }, [listener])
}

export default function LogFeed({ entries, builds, months }: FeedProps) {
  // Null until the URL is read: the prerendered feed is unfiltered.
  const [active, setActive] = useState<string | null>(null)
  const [kind, setKind] = useState<LogKind | null>(null)
  const [synced, setSynced] = useState(false)
  // How many entries show; more load as the foot of the list comes into view.
  const [limit, setLimit] = useState(PAGE)
  const sentinel = useRef<HTMLDivElement>(null)
  const bySlug = useMemo(() => Object.fromEntries(builds.map((b) => [b.slug, b])), [builds])
  const withEntries = useMemo(() => builds.filter((b) => entries.some((e) => e.build === b.slug)), [builds, entries])
  const kinds = useMemo(() => LOG_KINDS.filter((k) => withEntries.some((b) => b.kind === k.id)), [withEntries])

  const onUrl = useCallback(
    (build: string | null, kindParam: string | null) => {
      const b = build && Object.hasOwn(bySlug, build) ? build : null
      const k = LOG_KINDS.find((x) => x.id === kindParam)?.id ?? null
      setActive(b)
      // A kind that doesn't hold the build is dropped, so the build's chip stays in the row.
      setKind(b && k && bySlug[b].kind !== k ? null : k)
      setSynced(true)
    },
    [bySlug],
  )
  useFilterListener(onUrl)
  // The URL's filter has applied: show what the inline script hid.
  useLayoutEffect(() => {
    if (synced) delete document.documentElement.dataset.logFiltered
  }, [synced])

  const visible = active
    ? entries.filter((e) => e.build === active)
    : kind
      ? entries.filter((e) => bySlug[e.build]?.kind === kind)
      : entries
  const shown = visible.slice(0, limit)
  const more = visible.length - shown.length
  // A new filter starts from the top again.
  const filterKey = `${active ?? ''}|${kind ?? ''}`
  const [lastKey, setLastKey] = useState(filterKey)
  if (lastKey !== filterKey) {
    setLastKey(filterKey)
    setLimit(PAGE)
  }
  // A day picked on the build log card above (LogDayFocus): load as far as its entries, light
  // them, and bring the first into view. When the filter hides every one of them, it is cleared.
  // A day only looked at (`preview`) lights softly where it already is; nothing scrolls.
  const { listen, preview } = useLogDayFocus()
  const [pickedDay, setPickedDay] = useState<{ day: string; at: number } | null>(null)
  const latest = useRef({ visible, active, kind })
  useEffect(() => {
    latest.current = { visible, active, kind }
  })
  useEffect(
    () =>
      listen((day) => {
        let list = latest.current.visible
        if (!list.some((e) => e.day === day) && (latest.current.active || latest.current.kind)) {
          setFilter({})
          setActive(null)
          setKind(null)
          setLastKey('|')
          list = entries
        }
        const last = list.findLastIndex((e) => e.day === day)
        if (last < 0) return
        setLimit((n) => Math.max(n, last + 1))
        setPickedDay((p) => ({ day, at: (p?.at ?? 0) + 1 }))
      }),
    [listen, entries],
  )
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!pickedDay) return
    const first = list.current?.querySelector<HTMLElement>(`li[data-day="${pickedDay.day}"]`)
    if (!first) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    first.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' })
    // The keyboard carries on from there; a screen reader reads the entry.
    first.focus({ preventScroll: true })
  }, [pickedDay])
  // Load more as the list's foot nears the screen.
  useEffect(() => {
    const el = sentinel.current
    if (!el || more <= 0) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setLimit((n) => n + PAGE)
      },
      { rootMargin: '600px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [more, limit])
  // The build chips: every build, or the chosen kind's.
  const buildChips = kind ? withEntries.filter((b) => b.kind === kind) : withEntries
  const countFor = (k: LogKind) => entries.filter((e) => bySlug[e.build]?.kind === k).length
  const countForBuild = (slug: string) => entries.filter((e) => e.build === slug).length

  // Entries arrive in feed order, so each month is one contiguous run.
  const groups: { month: string; entries: LogEntry[] }[] = []
  for (const entry of shown) {
    const last = groups.at(-1)
    if (last?.month === entry.month) last.entries.push(entry)
    else groups.push({ month: entry.month, entries: [entry] })
  }

  const emptyName = active ? bySlug[active].name : kinds.find((k) => k.id === kind)?.label

  return (
    <div className="[[data-log-filtered]_&]:invisible">
      <Suspense fallback={<script dangerouslySetInnerHTML={{ __html: HIDE_UNFILTERED }} />}>
        <UrlFilter onChange={onUrl} />
      </Suspense>

      {withEntries.length > 1 && (
        <div className="mt-6 flex flex-col gap-3">
          {/* The counts are entries (a build's day, a release or a note), said in full for screen
              readers and on hover: never "updates" or "changes", which the card above counts. */}
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-slate-400">Entries by kind</p>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter entries by kind">
            <button
              type="button"
              aria-pressed={!active && !kind}
              title={updates(entries.length)}
              onClick={() => setFilter({})}
              className={chip(!active && !kind)}
            >
              All<Count n={entries.length} />
            </button>
            {kinds.length > 1 &&
              kinds.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  aria-pressed={!active && kind === k.id}
                  title={updates(countFor(k.id))}
                  onClick={() => setFilter(!active && kind === k.id ? {} : { kind: k.id })}
                  className={chip(!active && kind === k.id)}
                >
                  {k.label}
                  <Count n={countFor(k.id)} />
                </button>
              ))}
          </div>
          {/* Phones: one row that scrolls sideways, so eight builds don't stack four rows deep. */}
          <div
            className="flex items-center gap-2 max-sm:-mx-5 max-sm:overflow-x-auto max-sm:px-5 max-sm:pb-1 max-sm:[scrollbar-width:none] sm:flex-wrap"
            role="group"
            aria-label="Filter by build"
          >
            {buildChips.map((b) => (
              <button
                key={b.slug}
                type="button"
                aria-pressed={active === b.slug}
                onClick={() => setFilter({ kind, build: active === b.slug ? null : b.slug })}
                className={`${chip(active === b.slug, true)} inline-flex shrink-0 items-center gap-2`}
              >
                {b.icon && (
                  <Image src={b.icon} alt="" width={18} height={18} unoptimized={b.icon.endsWith('.svg')} className="h-[18px] w-[18px] rounded-[5px]" />
                )}
                {b.name}
                <Count n={countForBuild(b.slug)} />
              </button>
            ))}
          </div>
        </div>
      )}

      {groups.length > 0 ? (
        <div ref={list} data-log-list className="mt-8">
          <div className="space-y-8">
            {groups.map((group) => (
              <section key={group.month} aria-labelledby={`month-${group.month}`}>
                {/* Sticks under the navbar while its month scrolls by. */}
                <h3 className="sticky top-[68px] z-10 -mx-4 mb-4 flex items-center gap-3 bg-[#060d1c]/95 px-4 py-3 font-mono text-xs font-bold uppercase tracking-[0.18em] text-cyan-400 backdrop-blur-sm after:h-px after:flex-1 after:bg-white/8 sm:-mx-6 sm:px-6">
                  {/* The month alone names its region; the counts follow it. */}
                  <span id={`month-${group.month}`} className="bg-linear-to-r from-cyan-300 to-blue-400 bg-clip-text text-transparent">
                    {months[group.month]}
                  </span>
                  <span className="font-sans text-[0.7rem] font-semibold normal-case tracking-normal text-slate-450">
                    {updates(group.entries.length)}
                    {group.entries.some((e) => e.kind === 'release') &&
                      `, ${group.entries.reduce((n, e) => n + releasesIn(e), 0)} ${group.entries.reduce((n, e) => n + releasesIn(e), 0) === 1 ? 'release' : 'releases'}`}
                  </span>
                </h3>
                <Timeline className="ml-3">
                  {group.entries.map((entry) => (
                    <LogEntryItem
                      key={entry.id}
                      entry={entry}
                      buildName={bySlug[entry.build]?.name ?? entry.build}
                      buildHref={bySlug[entry.build]?.href}
                      icon={bySlug[entry.build]?.icon}
                      picked={pickedDay?.day === entry.day}
                      previewed={preview === entry.day}
                    />
                  ))}
                </Timeline>
              </section>
            ))}
          </div>
          {more > 0 && (
            <div ref={sentinel} className="mt-8 flex flex-col items-start gap-2">
              <button
                type="button"
                onClick={() => setLimit((n) => n + PAGE)}
                className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-slate-200 transition-colors hover:border-cyan-400/30 hover:bg-white/10"
              >
                Load more<span className="ml-1.5 text-xs text-slate-400">{more}</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <p className="mt-12 font-mono text-sm text-slate-450">
          {emptyName ? `// nothing from ${emptyName} logged yet.` : '// nothing logged yet - check back soon.'}
        </p>
      )}
    </div>
  )
}

/** Entries shown at first, and added each time more load. */
const PAGE = 30

/** The feed counts entries: each is one build's day (its changes folded in), a release or a note. */
const updates = (n: number) => `${n} ${n === 1 ? 'entry' : 'entries'}`

/** A chip's count of entries, as a small badge. */
function Count({ n }: { n: number }) {
  return (
    <span className="ml-2 rounded-full bg-white/10 px-1.5 py-px font-mono text-[0.7rem] font-semibold tabular-nums">
      {n}
      <span className="sr-only"> {n === 1 ? 'entry' : 'entries'}</span>
    </span>
  )
}

function chip(isActive: boolean, withIcon = false): string {
  // relative: the count's screen-reader text (absolute) stays inside the chip, so the phones'
  // sideways-scrolling row of build chips can't widen the page.
  return `relative rounded-full border ${withIcon ? 'py-1 pl-1.5 pr-3' : 'px-3 py-1'} text-sm font-semibold transition-all ${
    isActive
      ? 'border-cyan-400/40 bg-cyan-400/10 text-cyan-300'
      : 'border-white/10 bg-white/3 text-slate-400 hover:bg-white/6 hover:text-slate-200'
  }`
}
