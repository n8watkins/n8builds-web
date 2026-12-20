'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { FiArrowUpRight } from 'react-icons/fi'
import BuildLogCard from '@/components/build-log/BuildLogCard'
import { ReleaseBadge } from '@/components/log/ReleaseBadge'
import type { BuildDayLog as Log } from '@/lib/build-day-log'

const longDay = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/**
 * A desktop app's build log on its preview page (owner, 2026-12-16: "way
 * shorter, closer to the build.log on the n8builds.dev home page with the
 * changes of the day you can scroll through, maybe wider ... what I shipped,
 * how many commits, more interactive than a long list of patch notes").
 *
 * The homepage's build log card (components/build-log/BuildLogCard.tsx) for
 * this build alone, a month at a time, beside that month's days: each day
 * what shipped, how many changes and any release, in a list that scrolls on
 * its own. Pointing at, tapping or arrowing onto a day on the card brings
 * that day into view in the list and lights it; the card's month arrows
 * change the month for both.
 */
export default function BuildDayLog({ name, slug, log }: { name: string; slug: string; log: Log }) {
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const list = useRef<HTMLOListElement>(null)
  const month = log.months[index]
  const days = log.days.filter((d) => d.month === month.id)
  const monthReleases = days.reduce((n, d) => n + d.versions.length, 0)

  // A picked day with something shipped scrolls into view inside the list (never the page).
  useEffect(() => {
    if (!picked || !list.current) return
    const el = list.current.querySelector<HTMLElement>(`[data-day="${picked}"]`)
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    list.current.scrollTo({ top: el.offsetTop - list.current.offsetTop - 8, behavior: reduce ? 'auto' : 'smooth' })
  }, [picked])

  // A new month starts at its newest day.
  useEffect(() => {
    list.current?.scrollTo({ top: 0 })
  }, [index])

  return (
    <section aria-labelledby="build-log-heading" data-build-day-log>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <h2 id="build-log-heading" className="text-2xl font-bold tracking-tight md:text-[1.75rem]">
          Build <span className="bg-linear-to-r from-emerald-300 to-teal-300 bg-clip-text text-transparent">log</span>
        </h2>
        <p className="text-sm text-muted-blue">
          {plural(log.changes, 'change', 'changes')}
          {log.releases ? `, ${plural(log.releases, 'release', 'releases')}` : ''} on {plural(log.days.length, 'day', 'days')}, from GitHub
        </p>
      </div>

      <div className="mt-4 grid grid-cols-1 overflow-hidden rounded-2xl border border-white/8 bg-[#0a1526]/70 [-webkit-tap-highlight-color:transparent] md:grid-cols-[17rem_minmax(0,1fr)]">
        <div className="border-b border-white/8 md:border-r md:border-b-0" data-log-card>
          <BuildLogCard
            months={log.months}
            index={index}
            onIndexChange={(i) => {
              setPicked(null)
              setIndex(i)
            }}
            onDayChange={(day) => day && setPicked(day)}
            cycle={false}
            heading="h3"
            links={{ right: { label: `All of ${name}'s log`, href: `/builds?build=${slug}#activity` } }}
          />
        </div>

        <div className="flex min-h-0 flex-col">
          <p className="flex items-baseline justify-between gap-3 border-b border-white/[0.06] px-4 py-2.5 font-mono text-[0.7rem] font-semibold tracking-wider text-emerald-300/90 uppercase">
            {month.title}
            <span className="font-normal text-slate-400">
              {plural(month.changes, 'change', 'changes')}
              {monthReleases ? ` · ${plural(monthReleases, 'release', 'releases')}` : ''}
            </span>
          </p>
          <ol
            ref={list}
            aria-label={`${name} in ${month.title}, by day`}
            className="relative max-h-[22rem] flex-1 space-y-1 overflow-y-auto overscroll-contain p-2 md:max-h-[19.5rem] [scrollbar-color:rgba(148,163,184,0.25)_transparent] [scrollbar-width:thin]"
            data-day-list
          >
            {days.map((d) => {
              const lit = d.day === picked
              return (
                <li
                  key={d.day}
                  data-day={d.day}
                  data-picked={lit || undefined}
                  className={`rounded-xl border px-3 py-2.5 transition-colors duration-200 ${
                    lit ? 'border-emerald-300/35 bg-emerald-300/[0.07]' : 'border-transparent hover:bg-white/[0.03]'
                  }`}
                >
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                    <time dateTime={d.day} className="font-semibold text-slate-100">
                      {longDay(d.day)}
                    </time>
                    <span className="text-slate-400">{plural(d.changes, 'change', 'changes')}</span>
                    {d.versions.map((v) => (
                      <span key={v} className="inline-flex items-center gap-1.5">
                        <ReleaseBadge />
                        <span className="font-mono text-xs text-cyan-300">{v}</span>
                      </span>
                    ))}
                  </p>
                  <ul className="mt-1.5 space-y-1">
                    {d.rows.map((row) => {
                      // A release's version is on the day's line already: its row says what's in it.
                      const title = row.kind === 'release' ? (row.line ?? (row.href ? 'Release notes on GitHub' : row.title)) : row.title
                      const text = (
                        <>
                          <span className="line-clamp-2">{title}</span>
                          {row.href ? (
                            <FiArrowUpRight
                              aria-hidden
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-475 transition-colors group-hover:text-cyan-300"
                            />
                          ) : null}
                        </>
                      )
                      return (
                        <li key={row.id} className="text-[0.92rem] leading-snug text-slate-300">
                          {row.href ? (
                            <Link
                              href={row.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group -mx-1 flex items-start justify-between gap-2 rounded-md px-1 py-0.5 hover:text-cyan-100 focus-visible:outline-2 focus-visible:outline-cyan-400/60"
                            >
                              {text}
                              <span className="sr-only"> (opens in a new tab)</span>
                            </Link>
                          ) : (
                            <span className="flex items-start justify-between gap-2 py-0.5">{text}</span>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    </section>
  )
}
