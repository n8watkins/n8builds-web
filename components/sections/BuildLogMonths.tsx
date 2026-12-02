'use client'
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import BuildLogCard from '@/components/build-log/BuildLogCard'
import BuildLogPages from '@/components/sections/BuildLogPages'
import LogRowView from '@/components/log/LogRowView'
import { dayListNote } from '@/lib/day-list'
import { toCardMonths } from '@/lib/log-card-months'
import type { LogMonth } from '@/lib/log-months'
import type { LogRowData } from '@/lib/log-row'

export type { LogMonth }

/** Where an earlier month's rows come from (app/api/build-log/[month]/route.ts). */
export const monthRowsUrl = (id: string) => `/api/build-log/${encodeURIComponent(id)}`

/**
 * Each month's rows as loaded so far: the rows, or `error` when the last try
 * failed (`retrying` while it is tried again). A month not in it is on its way.
 */
type Loaded = Record<string, LogRowData[] | 'error' | 'retrying'>

/** How long a month's rows may take before the try counts as failed. */
const LOAD_TIMEOUT_MS = 15_000

/** The card's arrows (components/build-log/BuildLogCard.tsx), by name: which way each goes. */
const ARROWS: Record<string, 1 | -1> = { 'Older month': 1, 'Newer month': -1 }

/** A month's rows from the server; throws on anything but a good answer. */
async function fetchRows(id: string): Promise<LogRowData[]> {
  const res = await fetch(monthRowsUrl(id), {
    signal: typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(LOAD_TIMEOUT_MS) : undefined,
  })
  if (!res.ok) throw new Error(`Build log month ${id}: ${res.status}`)
  const body: unknown = await res.json()
  const rows = (body as { rows?: unknown }).rows
  if (!Array.isArray(rows)) throw new Error(`Build log month ${id}: no rows`)
  return rows as LogRowData[]
}

/** Which month the build log shows. */
const MonthContext = createContext<{ index: number; setIndex: (i: number) => void }>({
  index: 0,
  setIndex: () => {},
})

/** Holds the month the build log shows, for the card and the updates beside it. */
export function LogMonthProvider({ children }: { children: React.ReactNode }) {
  const [index, setIndex] = useState(0)
  return <MonthContext.Provider value={{ index, setIndex }}>{children}</MonthContext.Provider>
}

/**
 * How long a day has to stay picked before the list follows it, and how long
 * the list waits before it goes back to the latest changes. A sweep across the
 * chart lights each day and rolls the readout at once, while the list moves
 * only where the pointer rests.
 */
const FOLLOW_MS = 160
const RETURN_MS = 320
/** A day's rows shown at most, the same as a page of the latest changes. */
const DAY_ROWS = 3

const longDay = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
const changes = (n: number) => `${n} ${n === 1 ? 'change' : 'changes'}`

/**
 * The homepage build log: the build log card (the same card as the
 * portfolio's, components/build-log/; owner, 2026-11-25), the month's updates
 * a page of three at a time beside it (BuildLogPages), and the release-kit ad.
 *
 * The card's month arrows pick the month for both: back through the months
 * with something shipped, as far as the /builds feed's 12-month window, and
 * round at either end. The card's months don't move on by themselves here:
 * the updates beside it already do (every 4 seconds), and two things moving
 * side by side was too much (round 9 of 2026-11-09, "only one clip plays at a
 * time"). The card announces a month picked with its arrows.
 *
 * A day picked on the card (hovered, tapped or reached with the arrow keys)
 * shows that day's entries in the list's place (owner, 2026-11-25: "if I
 * hover over the changes in the month, the stuff that's being displayed on
 * the build log ... adjusts"): headed by the day and its changes, at most
 * three with a count of the rest, or a line saying the day's changes have no
 * entry of their own. The list's pages hold still meanwhile and come back when
 * no day is picked. It waits for the pointer to rest (FOLLOW_MS), so a sweep
 * does not churn it, keeps the list's height (the pages stay in place,
 * hidden), and tells screen readers what it shows.
 *
 * Every month's card (its figures and a bar per day) comes with the page, but
 * only the first month's rows do (2026-12-01: the whole year's, rendered, was
 * about 650 KB of the homepage's component payload, and every other page
 * prefetches that payload through the logo). An earlier month's rows are
 * fetched as compact data (/api/build-log/[month], cached like the page) and
 * drawn here with the same row (LogRowView). They are fetched ahead, so the
 * switch is usually instant: when a month arrow is pointed at, touched or
 * focused (the month it leads to), and after each move (the next month the
 * same way). While a month's rows are on their way the list holds its place
 * and height with quiet placeholders; if they can't be read it says so, with
 * a Try again (and going to the month again tries again). A new month's
 * updates fade in (not under reduced motion).
 */
export default function BuildLogMonths({
  months,
  firstRows,
  aside,
}: {
  months: LogMonth[]
  /** The first month's rows, newest first: in the page's HTML, so they are there before any script. */
  firstRows: LogRowData[]
  /** A third column on the right from 1024px (the release-kit note); under the rest below that. */
  aside?: React.ReactNode
}) {
  const { index, setIndex } = useContext(MonthContext)
  const month = months[index]
  const cardMonths = useMemo(() => toCardMonths(months), [months])

  // Two stores, kept apart so fetching ahead never re-renders anything:
  // - the fetches, ahead or not, in a cache outside React state (`fetched`: each month's
  //   request; `ready`: its rows once in). Filling it calls no setState, so the month on
  //   screen (and a row the keyboard is on) is never re-rendered by a warm-up;
  // - `loaded`, React state, holds only the months the visitor has gone to, and changes
  //   only for the month on screen: when the visitor moves, or when that month's own rows
  //   come in or fail.
  const [loaded, setLoaded] = useState<Loaded>(() => ({ [months[0].id]: firstRows }))
  const fetched = useRef(new Map<string, Promise<LogRowData[]>>())
  const ready = useRef(new Map<string, LogRowData[]>([[months[0].id, firstRows]]))
  /** The month on screen, for a fetch that settles after the visitor has moved on. */
  const onScreen = useRef(months[0].id)
  const idAt = (i: number) => months[(i + months.length) % months.length]?.id
  /** A month's request: the one already made, or a new one (a failed one is forgotten, so it can be tried again). */
  const fetchAhead = (id: string) => {
    let request = fetched.current.get(id)
    if (!request) {
      request = fetchRows(id)
      fetched.current.set(id, request)
      request.then(
        (rows) => ready.current.set(id, rows),
        () => fetched.current.delete(id)
      )
    }
    return request
  }
  /** Puts a month's rows into state, once they are in, if it is still the month on screen. */
  const showRows = (id: string, retry = false) => {
    const rows = ready.current.get(id)
    if (rows) {
      setLoaded((s) => (s[id] === rows ? s : { ...s, [id]: rows }))
      return
    }
    // A failed month says so while it is tried again, its Try again in place (and keeping focus).
    if (retry) setLoaded((s) => ({ ...s, [id]: 'retrying' }))
    // Going to a failed month again tries again, its placeholders meanwhile.
    else setLoaded((s) => (id in s ? Object.fromEntries(Object.entries(s).filter(([k]) => k !== id)) : s))
    fetchAhead(id).then(
      (got) => onScreen.current === id && setLoaded((s) => ({ ...s, [id]: got })),
      () => onScreen.current === id && setLoaded((s) => ({ ...s, [id]: 'error' }))
    )
  }
  /** The card's arrows move the month: its rows are shown (or fetched), and the next ones the same way fetched ahead. */
  const goTo = (next: number) => {
    const by = next === (index + 1) % months.length ? 1 : -1
    const id = idAt(next)
    setIndex(next)
    if (!id) return
    onScreen.current = id
    showRows(id)
    const after = idAt(next + by)
    if (after && !ready.current.has(after)) fetchAhead(after)
  }
  /** A month arrow pointed at, touched or focused: the month it leads to is fetched ahead, into the cache only. */
  const warm = (target: EventTarget) => {
    const arrow = target instanceof Element ? target.closest('button[aria-label]') : null
    const by = arrow ? ARROWS[arrow.getAttribute('aria-label') ?? ''] : undefined
    const id = by ? idAt(index + by) : undefined
    if (id && !ready.current.has(id)) fetchAhead(id)
  }
  const monthRows = (loaded as Partial<Loaded>)[month.id]
  /** Where the month's rows are: here (none), on their way, or failed (and maybe being tried again). */
  const status = Array.isArray(monthRows) ? undefined : (monthRows ?? 'loading')
  const view = useMemo(() => {
    const rows = Array.isArray(monthRows) ? monthRows : []
    return {
      rows: rows.map((row) => <LogRowView key={row.id} row={row} twoLines />),
      // Each row's build and title, read out when the visitor pages to it.
      labels: rows.map((row) => `${row.name}, ${row.title}`),
      // Each row's day, so a day picked on the card can show its own (owner, 2026-11-25).
      rowDays: rows.map((row) => row.day),
    }
  }, [monthRows])

  // The day the list shows: the card's picked day, once it has rested there a moment.
  const [shownDay, setShownDay] = useState<string | null>(null)
  const follow = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  /** The card's picked day right now, and whether the pointer is on the day's list (to open a row). */
  const picked = useRef<string | null>(null)
  const onList = useRef(false)
  /** Keyboard focus is inside the day's list: its row must not be taken from under the visitor. */
  const focusInList = useRef(false)
  /** The pointer is over the build log (a mouse or a finger): only then does a sweep need the list to wait. */
  const pointerIn = useRef(false)
  const schedule = (day: string | null) => {
    clearTimeout(follow.current)
    const apply = () => {
      // A pointer that has left the chart for the day's list, or focus that has tabbed into
      // its rows, keeps the day showing.
      if (!day && (onList.current || focusInList.current)) return
      setShownDay(day)
    }
    // Keyboard focus leaving the chart puts the latest changes back at once: they are
    // where the next Tab goes, and a row focused in the day's list would be pulled out
    // from under the visitor when it went back after RETURN_MS.
    if (!day && !pointerIn.current) return apply()
    follow.current = setTimeout(apply, day ? FOLLOW_MS : RETURN_MS)
  }
  const onDay = (day: string | null) => {
    picked.current = day
    schedule(day)
  }
  useEffect(() => () => clearTimeout(follow.current), [])
  const dayCount = shownDay ? month.days.find((d) => d.day === shownDay) : undefined
  const showing = !!shownDay && !!dayCount
  const dayRows = showing ? view.rows.filter((_, i) => view.rowDays[i] === shownDay) : []
  // The day's list going away (its day changed or the month moved on) takes its focus with it.
  useEffect(() => {
    if (!showing) focusInList.current = false
  }, [showing])

  return (
    // No tap highlight on its controls (round 7 of 2026-11-09: a white box flashed on a tap);
    // each keeps a ring for the keyboard. The release-kit column is as wide as the month's,
    // so the card is symmetric (round 7).
    <div
      className={`grid grid-cols-1 overflow-hidden rounded-2xl border border-white/8 bg-[#0a1526]/70 [-webkit-tap-highlight-color:transparent] md:grid-cols-[17rem_minmax(0,1fr)] ${
        aside ? 'lg:grid-cols-[17rem_minmax(0,1fr)_17rem]' : ''
      }`}
      data-log-months={months.length}
      onPointerEnter={() => (pointerIn.current = true)}
      onPointerLeave={() => (pointerIn.current = false)}
    >
      <div
        className="flex flex-col border-b border-white/8 md:border-r md:border-b-0"
        data-log-card
        // A month arrow pointed at (a mouse, or a finger before its tap), or reached with Tab.
        onPointerOver={(e) => warm(e.target)}
        onPointerDown={(e) => warm(e.target)}
        onFocus={(e) => warm(e.target)}
      >
        <BuildLogCard
          months={cardMonths}
          index={index}
          onIndexChange={goTo}
          onDayChange={onDay}
          cycle={false}
          // Under the section's own "Build log" (an h3).
          heading="h4"
          links={{ right: { label: 'Full build log', href: '/builds' } }}
        />
      </div>
      {/* The month's updates, a page of three at a time, with the staggered fade (BuildLogPages);
          a picked day's own in their place, over them, so the list keeps its height. */}
      <div
        key={`rows-${month.id}`}
        className={`relative p-3 sm:p-4 ${index ? 'log-month-in' : ''}`}
      >
        {/* Hidden, not removed (it keeps the list's height): see-through, inert (no Tab stop, no
            pointer) and aria-hidden (out of the accessibility tree, for tools that skip inert).
            Never `invisible`: visibility is inherited, and under reduced motion the site gives
            every element a near-instant transition of every property (globals.css), so showing
            the list again ran a visibility transition down each level of it, a frame per level.
            On a slow frame rate that left a focused row or page arrow `hidden` for most of a
            second, long after it was shown and focused, and WebKit took focus away from it
            (dropping it to the page), or Tab skipped rows not yet visible (2026-12-02).
            Opacity is not inherited, so only this element changes. */}
        <div
          className={showing ? 'pointer-events-none opacity-0' : ''}
          inert={showing}
          aria-hidden={showing || undefined}
          data-latest
        >
          <BuildLogPages
            rows={view.rows}
            labels={view.labels}
            label={month.listLabel}
            held={showing}
            status={status}
            onRetry={() => showRows(month.id, true)}
          />
        </div>
        {showing && (
          <div
            key={shownDay}
            role="group"
            aria-label={`Entries on ${longDay(shownDay)}`}
            className="log-month-in absolute inset-3 flex flex-col sm:inset-4"
            data-day-rows={shownDay}
            onMouseEnter={() => {
              onList.current = true
              clearTimeout(follow.current)
            }}
            onMouseLeave={() => {
              onList.current = false
              if (!picked.current) schedule(null)
            }}
            onFocus={() => {
              focusInList.current = true
              clearTimeout(follow.current)
            }}
            onBlur={(e) => {
              // Focus moving between the day's own rows keeps it.
              if (e.currentTarget.contains(e.relatedTarget as Node | null)) return
              focusInList.current = false
              if (!picked.current) schedule(null)
            }}
          >
            <p className="mb-1.5 px-2 text-sm font-semibold text-emerald-300/90">
              {longDay(shownDay)}
              <span className="font-normal text-slate-400"> · {changes(dayCount.count)}</span>
            </p>
            {dayRows.length ? (
              <ul className="grid flex-1 grid-cols-1 content-start gap-y-0.5">
                {dayRows.slice(0, DAY_ROWS).map((row, i) => (
                  <li key={i} data-day-row>
                    {row}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="flex-1 px-2 pt-1 text-sm text-[#9cadc5]" data-day-empty={status ?? ''}>
                {/* The month's rows still on their way, or failed: the list beside says so too. */}
                {status === 'loading'
                  ? "Loading that day's entries…"
                  : status
                    ? "That day's entries couldn't be loaded."
                    : dayListNote(dayCount.count, 0)}
              </p>
            )}
            <p className="mt-2 flex h-8 items-center px-2 font-mono text-xs text-slate-450">
              {dayRows.length > DAY_ROWS ? `and ${dayRows.length - DAY_ROWS} more that day` : ''}
            </p>
          </div>
        )}
        <p className="sr-only" aria-live="polite">
          {showing
            ? `Showing ${longDay(shownDay)}: ${
                dayRows.length
                  ? `${dayRows.length} ${dayRows.length === 1 ? 'entry' : 'entries'}`
                  : status
                    ? `${changes(dayCount.count)}, entries ${status === 'loading' ? 'loading' : 'not loaded'}`
                    : dayCount.count
                    ? `${changes(dayCount.count)}, none with a write-up`
                    : 'nothing shipped'
              }`
            : ''}
        </p>
      </div>
      {aside && (
        <div className="border-t border-white/8 md:col-span-2 lg:col-span-1 lg:border-t-0 lg:border-l">
          {aside}
        </div>
      )}
    </div>
  )
}
