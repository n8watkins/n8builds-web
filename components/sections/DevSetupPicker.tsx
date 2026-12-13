'use client'

import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { FiArrowUpRight } from 'react-icons/fi'

/** One piece of the setup a visitor can pick, built on the server from data/loadout.tsx (HomeStack.tsx). */
export type SetupPick = {
  id: string
  /** The chip's short label. */
  label: string
  icon: ReactNode
  /** Where it sits in the setup: its group in My dev setup, or The rig and The desk. */
  kind: string
  /** Its full name, with a few words after it where the data has them. */
  name: string
  note?: string
  /** What I use it for, where the data says. */
  what?: string
  /** What it sits with, where the data has no line on what it is for. */
  with?: { label: string; items: string[] }
  link: { href: string; label: string; external?: boolean }
}

/**
 * My dev setup at a glance, made something to explore (owner, 2026-12-13:
 * "make the dev setup a little more interactive"): the pieces I touch all day,
 * from the PC to the mic, as a row of chips; pick one (a click, a tap, or the
 * arrow keys) and the panel under them says what it is, what I use it for and
 * where to read more. Built as tabs, like the Chrome extensions' (roving
 * tabindex, Home and End). On a phone the chips are one row that scrolls
 * sideways, so the part is no taller than the wrapped chips were. Every panel
 * sits in the same grid cell, so the panel is as tall as the tallest and never
 * jumps; the picked one fades in (not under reduced motion).
 */
export default function DevSetupPicker({ picks }: { picks: SetupPick[] }) {
  const [active, setActive] = useState(0)
  const row = useRef<HTMLDivElement>(null)

  const pick = (i: number, focus = false) => {
    setActive(i)
    const tab = row.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[i]
    if (!tab) return
    if (focus) tab.focus({ preventScroll: true })
    // Keep the picked chip in view in the phone's sideways row, without moving the page.
    const box = row.current!
    const left = tab.offsetLeft - box.offsetLeft
    if (left < box.scrollLeft || left + tab.offsetWidth > box.scrollLeft + box.clientWidth) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      box.scrollTo({ left: left - 16, behavior: reduce ? 'auto' : 'smooth' })
    }
  }

  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const n = picks.length
    const next =
      event.key === 'ArrowRight' ? (active + 1) % n : event.key === 'ArrowLeft' ? (active - 1 + n) % n : event.key === 'Home' ? 0 : event.key === 'End' ? n - 1 : -1
    if (next < 0) return
    event.preventDefault()
    pick(next, true)
  }

  return (
    <div data-setup-picker>
      <div className="-mx-4 sm:mx-0">
        <div
          ref={row}
          role="tablist"
          aria-label="My dev setup: pick a piece to see what it is for"
          onKeyDown={onKey}
          // On a phone the row fades out at its right edge: there is more to scroll to.
          className="flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 py-1 [mask-image:linear-gradient(to_right,#000_calc(100%-2.5rem),transparent)] [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:px-0 sm:py-0 sm:[mask-image:none] [&::-webkit-scrollbar]:hidden"
        >
          {picks.map((p, i) => {
            const on = i === active
            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                id={`setup-tab-${p.id}`}
                aria-selected={on}
                aria-controls={`setup-panel-${p.id}`}
                tabIndex={on ? 0 : -1}
                onClick={() => pick(i)}
                data-setup-pick={p.id}
                className={`inline-flex min-h-8 shrink-0 snap-start items-center gap-1.5 rounded-lg border px-2.5 py-1 text-sm font-semibold whitespace-nowrap transition-[border-color,background-color,color,box-shadow] duration-200 [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 motion-reduce:transition-none ${
                  on
                    ? 'border-cyan-300/55 bg-cyan-400/[0.09] text-white shadow-[0_0_18px_-6px_rgba(34,211,238,0.55)]'
                    : 'border-white/10 bg-white/[0.03] text-slate-200 hover:border-white/25 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <span aria-hidden="true" className="flex h-5 min-w-4 items-center justify-center text-slate-300 [&_img]:size-4 [&_img]:rounded-[3px] [&_svg]:size-4">
                  {p.icon}
                </span>
                {p.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* A little wider than the box's padding on a phone, so the longest line takes one row fewer. */}
      <div className="-mx-2 mt-2 grid rounded-xl border border-white/8 bg-[#081224]/70 px-3 py-2.5 sm:mx-0 sm:mt-3 sm:px-4 sm:py-3">
        {picks.map((p, i) => {
          const on = i === active
          return (
            <div
              key={p.id}
              id={`setup-panel-${p.id}`}
              role="tabpanel"
              aria-labelledby={`setup-tab-${p.id}`}
              inert={!on}
              aria-hidden={!on}
              data-setup-panel={p.id}
              className={`col-start-1 row-start-1 min-w-0 transition-opacity duration-300 motion-reduce:transition-none ${on ? 'opacity-100' : 'invisible opacity-0'}`}
            >
              {/* Where it sits, with the link to read more on its right: one line, so the panel stays short on a phone. */}
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-mono text-[0.68rem] font-bold tracking-[0.16em] text-cyan-300 uppercase">{p.kind}</p>
                <a
                  href={p.link.href}
                  {...(p.link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  className="group inline-flex shrink-0 items-center gap-1 text-[0.8125rem] font-semibold text-cyan-300 underline decoration-cyan-300/30 underline-offset-4 transition-colors hover:text-cyan-200"
                >
                  {p.link.label}
                  <FiArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  {p.link.external && <span className="sr-only"> (opens in a new tab)</span>}
                </a>
              </div>
              <p className="mt-1 font-semibold text-balance text-slate-50">
                {p.name}
                {p.note && <span className="font-normal text-[#9cadc5]"> · {p.note}</span>}
              </p>
              {p.what && <p className="mt-0.5 text-[0.8125rem] leading-snug text-pretty text-[#b4c2d6] sm:text-sm">{p.what}</p>}
              {p.with && (
                <p className="mt-0.5 text-[0.8125rem] leading-snug text-pretty text-[#9cadc5] sm:text-sm">
                  {p.with.label}: <span className="text-slate-200">{p.with.items.join(', ')}</span>
                </p>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
