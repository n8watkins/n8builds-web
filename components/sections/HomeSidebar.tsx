'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { MdRadioButtonChecked } from 'react-icons/md'
import {
  LuBackpack,
  LuGamepad2,
  LuList,
  LuMail,
  LuNotebookPen,
  LuServer,
  LuSparkles,
  LuSquareTerminal,
  LuUsers,
  LuX,
} from 'react-icons/lu'
import HomeSectionRow from '@/components/sections/HomeSectionRow'
import BubblingFlask from '@/components/ui/BubblingFlask'
import { HammerIcon, PotIcon, PuzzleIcon, ScrollIcon, StarIcon } from '@/components/ui/PartIcons'

/** `href`: where the row's link goes, when not to its section (`id` is then only where the page is). */
export type Part = { id: string; label: string; icon: ReactNode; count?: number; parts?: Part[]; href?: string }

/** How many of each thing the page shows, where the data says (the rest carry no count). */
export type SidebarCounts = { upcoming: number; games: number; notions: number }

// Icon sizes: a section's icon fills half its chip, a part's a little more of its smaller chip.
const icon = 'size-4 shrink-0'
const partIcon = 'size-3.5 shrink-0'

/**
 * The homepage's sections in page order; a section's parts show while it is the
 * one on screen. Each icon is the one its section's heading wears where it has
 * one (the Lab's flask, the parts' animated icons from components/ui/PartIcons.tsx,
 * the Notions' pen), so the links and the page read as one.
 */
const sections = (counts: SidebarCounts): Part[] => [
  { id: 'now', label: 'Working on', icon: <MdRadioButtonChecked className={icon} aria-hidden /> },
  { id: 'build-log', label: 'Build log', icon: <ScrollIcon className={icon} /> },
  {
    id: 'lab',
    label: 'The Lab',
    icon: <BubblingFlask className={icon} />,
    parts: [
      { id: 'featured', label: 'Featured', icon: <StarIcon className={partIcon} /> },
      { id: 'extensions', label: 'Chrome extensions', icon: <PuzzleIcon className={partIcon} /> },
      { id: 'upcoming', label: "What's cookin'", icon: <PotIcon className={partIcon} />, count: counts.upcoming },
    ],
  },
  { id: 'games', label: 'n8games', icon: <LuGamepad2 className={icon} aria-hidden />, count: counts.games },
  { id: 'notions', label: "N8's Notions", icon: <LuNotebookPen className={icon} aria-hidden />, count: counts.notions || undefined },
  { id: 'people', label: 'People I follow', icon: <LuUsers className={icon} aria-hidden /> },
  {
    id: 'loadout-band',
    label: 'Loadout',
    icon: <LuBackpack className={icon} aria-hidden />,
    // The page's order (owner, 2026-12-13): the AI kit first, the dev setup as the round-off.
    parts: [
      { id: 'ai-kit', label: 'AI kit', icon: <LuSparkles className={partIcon} aria-hidden /> },
      { id: 'default-stack', label: 'Tech stacks', icon: <LuServer className={partIcon} aria-hidden /> },
      { id: 'tools-i-built', label: "What I've built", icon: <HammerIcon className={partIcon} /> },
      { id: 'my-setup', label: 'Dev setup', icon: <LuSquareTerminal className={partIcon} aria-hidden /> },
    ],
  },
  // Lit at the page's end (its "Send me a message" band); the link opens the contact panel (2026-12-16).
  { id: 'get-in-touch', label: 'Contact', href: '/#contact', icon: <LuMail className={icon} aria-hidden /> },
]

/** The easing every moving part of the sheet's list shares, so they move as one. */
const ease = 'duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none'

/**
 * The homepage's section links, so a visitor can jump to any part of a long page (owner,
 * 2026-12-12: "I have to scroll through so much to see what's happening").
 *
 * From 1280px they are a centered row under the navbar (HomeSectionRow.tsx; owner, 2026-12-22:
 * "i liked it better when it was more of a centered vs side bar"), which replaced a sidebar in the
 * left gutter. Below that they are a "Sections" button, bottom left, that opens the list as a sheet.
 *
 * In the sheet every icon sits in a chip on one wire: the wire fills down to where you are, a
 * light rides the end of the fill, and the current chip is lit with a comet circling it. The
 * current section's parts are open under it, indented from its row.
 */
export default function HomeSidebar({ counts }: { counts: SidebarCounts }) {
  const list = sections(counts)
  const [present, setPresent] = useState<Set<string> | null>(null)
  const [current, setCurrent] = useState('')
  const [pastHero, setPastHero] = useState(false)
  const [open, setOpen] = useState(false)
  const sheetButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const ids = list.flatMap((s) => [s.id, ...(s.parts ?? []).map((p) => p.id)])
    const els = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => !!el)
    const found = new Set(els.map((el) => el.id))
    let frame = 0
    const update = () => {
      frame = 0
      setPresent(found)
      // Past the hero: the first section has come into the top two thirds of the window.
      const first = els[0]?.getBoundingClientRect().top ?? 0
      setPastHero(first < window.innerHeight * 0.66)
      // The last section or part whose top has passed 40% of the window is the current one.
      const line = window.innerHeight * 0.4
      let now = ''
      for (const el of els) if (el.getBoundingClientRect().top <= line) now = el.id
      setCurrent(now)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
    // The list's ids never change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        sheetButton.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const has = (id: string) => !present || present.has(id)
  const visible = list
    .filter((s) => has(s.id))
    .map((s) => (s.parts ? { ...s, parts: s.parts.filter((p) => has(p.id)) } : s))
  const sectionIndex = visible.findIndex((s) => s.id === current || s.parts?.some((p) => p.id === current))
  const currentSection = sectionIndex >= 0 ? visible[sectionIndex] : undefined
  const partIndex = currentSection?.parts?.findIndex((p) => p.id === current) ?? -1

  const go = (id: string) => (event: React.MouseEvent) => {
    const el = document.getElementById(id)
    if (!el) return
    event.preventDefault()
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
    history.replaceState(null, '', `#${id}`)
    setOpen(false)
  }

  // Where the wire's fill ends: the current chip's centre, measured from the first chip's
  // centre. Every section above the current one is closed, so this is plain arithmetic.
  const fill =
    sectionIndex < 0
      ? '0px'
      : partIndex < 0
        ? `calc(var(--row) * ${sectionIndex})`
        : // Inside a part: the main wire fills to where it turns in, and the parts' own wire takes over.
          `calc(var(--row) * ${sectionIndex} + var(--row) / 2)`
  // The parts are indented (owner, 2026-12-12), so the wire steps in with them (owner,
  // 2026-12-13: "the sidebar line isn't really indented correctly"): the main wire has a
  // gap where the current section's parts are, and a wire of their own runs through their
  // chips, joined to it by a short step above and below.
  const openParts = sectionIndex >= 0 ? (visible[sectionIndex].parts?.length ?? 0) : 0
  const gapFrom = `calc(var(--row) * ${sectionIndex} + var(--row) / 2)`
  const gap = openParts
    ? `linear-gradient(to bottom, #000 ${gapFrom}, transparent ${gapFrom}, transparent calc(${gapFrom} + var(--part) * ${openParts}), #000 calc(${gapFrom} + var(--part) * ${openParts}))`
    : undefined
  const partFill = partIndex < 0 ? '0px' : `calc(var(--part) * ${partIndex} + var(--part) / 2)`

  /** The sheet's rows. */
  const rows = (
      <ul
        className="relative [--chip:2rem] [--indent:0.5rem] [--part:2rem] [--row:2.5rem]"
        style={{ '--fill': fill, '--part-fill': partFill } as CSSProperties}
      >
        {/* The wire through every section chip's centre, from the first to the last, and its fill down to where you are. */}
        <span aria-hidden="true" className="absolute top-[calc(var(--row)/2)] bottom-[calc(var(--row)/2)] left-[calc(0.25rem+var(--chip)/2)] w-px -translate-x-1/2">
          {/* The line itself, with a gap where the open section's parts step in (the light sits outside the mask). */}
          <span className="absolute inset-0 bg-cyan-400/12" style={gap ? { maskImage: gap, WebkitMaskImage: gap } : undefined}>
            <span className={`absolute inset-x-0 top-0 h-(--fill) bg-linear-to-b from-cyan-300/70 to-blue-500/70 transition-[height] ${ease}`} />
          </span>
          <span
            className={`absolute top-(--fill) left-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-100 shadow-[0_0_8px_2px_rgba(34,211,238,0.6)] transition-[top,opacity] ${ease} ${
              sectionIndex < 0 || partIndex >= 0 ? 'opacity-0' : 'opacity-100'
            }`}
          />
        </span>

        {/* The current section's highlight, sliding between rows. */}
        <span
          aria-hidden="true"
          className={`absolute inset-x-0 top-0 h-(--row) rounded-xl bg-cyan-400/[0.07] ring-1 ring-cyan-300/15 ring-inset transition-[translate,opacity] ${ease} ${
            sectionIndex < 0 ? 'opacity-0' : 'opacity-100'
          }`}
          style={{ translate: `0 calc(var(--row) * ${Math.max(sectionIndex, 0)})` }}
        />

        {visible.map((s, i) => {
          const on = i === sectionIndex
          const parts = s.parts ?? []
          return (
            <li key={s.id} className="relative">
              <a
                href={s.href ?? `#${s.id}`}
                // A row with its own href (Contact) opens the contact panel instead of scrolling.
                onClick={s.href ? () => setOpen(false) : go(s.id)}
                aria-current={on ? 'location' : undefined}
                aria-label={s.label}
                className={`flex h-(--row) items-center rounded-xl px-1 text-[0.8125rem] font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-cyan-300 motion-reduce:transition-none ${
                  on ? 'text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Chip size="size-(--chip)" on={on}>
                  {s.icon}
                </Chip>
                <span className="ml-2.5 flex flex-1 items-center gap-2 overflow-hidden">
                  {s.label}
                  {s.count ? (
                    <span className="ml-auto rounded-md bg-white/8 px-1.5 py-px font-mono text-[0.68rem] font-medium text-slate-300">{s.count}</span>
                  ) : null}
                </span>
              </a>
              {parts.length ? (
                // Opens and closes smoothly: the grid's one row eases between 0fr and 1fr.
                <div
                  className={`grid transition-[grid-template-rows,opacity] ${ease} ${on ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
                  inert={!on}
                >
                  <ul className="relative min-h-0 overflow-hidden">
                    {/* The parts' own wire, stepped in with them: a step in from the main wire, down through
                        their chips, and a step back out. It fills to the current part. */}
                    <span aria-hidden="true" className="absolute inset-y-0 left-[calc(0.25rem+var(--chip)/2)] w-(--indent)">
                      <span className={`absolute top-0 left-0 h-px w-full transition-colors ${ease} ${on && partIndex >= 0 ? 'bg-cyan-300/70' : 'bg-cyan-400/12'}`} />
                      <span className="absolute bottom-0 left-0 h-px w-full bg-cyan-400/12" />
                      <span className="absolute inset-y-0 right-0 w-px translate-x-1/2 bg-cyan-400/12">
                        <span className={`absolute inset-x-0 top-0 h-(--part-fill) bg-linear-to-b from-cyan-300/70 to-blue-500/70 transition-[height] ${ease}`} />
                        <span
                          className={`absolute top-(--part-fill) left-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-100 shadow-[0_0_8px_2px_rgba(34,211,238,0.6)] transition-[top,opacity] ${ease} ${
                            on && partIndex >= 0 ? 'opacity-100' : 'opacity-0'
                          }`}
                        />
                      </span>
                    </span>
                    {parts.map((p, j) => {
                      const lit = on && j === partIndex
                      return (
                        <li key={p.id}>
                          <a
                            href={`#${p.id}`}
                            onClick={go(p.id)}
                            aria-current={lit ? 'location' : undefined}
                            aria-label={p.label}
                            // Indented from the section's own row (owner, 2026-12-12), on the parts' own wire.
                            className={`relative ml-(--indent) flex h-(--part) items-center rounded-lg px-1 text-[0.78rem] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-cyan-300 motion-reduce:transition-none ${
                              lit ? 'text-cyan-200' : 'text-slate-400 hover:text-slate-100'
                            }`}
                          >
                            {/* A part's chip is smaller, centred on the same wire. */}
                            <span className="flex w-(--chip) shrink-0 justify-center">
                              <Chip size="size-6" on={lit} small>
                                {p.icon}
                              </Chip>
                            </span>
                            <span className="ml-2.5 flex flex-1 items-center gap-2 overflow-hidden">
                              {p.label}
                              {p.count ? <span className="ml-auto font-mono text-[0.68rem] text-slate-400">{p.count}</span> : null}
                            </span>
                          </a>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ) : null}
            </li>
          )
        })}
      </ul>
  )

  return (
    <>
      <HomeSectionRow sections={visible} current={currentSection?.id} shown={pastHero} ready={present !== null} go={go} />

      {/* Phones and tablets: a button, bottom left, that opens the list as a sheet. It waits
          until the hero has gone by, so it never sits over the hero's links. */}
      <button
        ref={sheetButton}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        // Unseen over the hero, so Tab and screen readers skip it there.
        inert={!pastHero && !open}
        data-testid="home-sidebar-button"
        className={`fixed bottom-6 left-4 z-40 inline-flex min-h-11 items-center gap-2 rounded-full border border-white/12 bg-[#0a1122] px-4 text-sm font-semibold text-slate-100 shadow-lg shadow-black/50 transition-opacity duration-300 [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-cyan-300 xl:hidden motion-reduce:transition-none ${
          pastHero ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <LuList className="size-4 text-cyan-300" aria-hidden />
        Sections
      </button>
      {open ? (
        <div className="fixed inset-0 z-[60] xl:hidden" role="dialog" aria-modal="true" aria-label="Page sections" data-icons-by-current="">
          <button type="button" aria-label="Close the sections list" onClick={() => setOpen(false)} className="absolute inset-0 bg-black/60" />
          <div className="absolute inset-x-0 bottom-0 max-h-[80svh] overflow-y-auto rounded-t-3xl border-t border-white/10 bg-[#070c1a] px-4 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <div className="mb-2 flex items-center justify-between">
              <p className="px-2 font-mono text-xs font-semibold tracking-[0.14em] text-slate-400 uppercase">On this page</p>
              <button
                type="button"
                autoFocus
                onClick={() => setOpen(false)}
                className="inline-flex size-10 items-center justify-center rounded-full text-slate-300 hover:bg-white/8 focus-visible:outline-2 focus-visible:outline-cyan-300"
              >
                <LuX className="size-5" aria-hidden />
                <span className="sr-only">Close</span>
              </button>
            </div>
            {rows}
          </div>
        </div>
      ) : null}
    </>
  )
}

/**
 * An icon's chip: dark and quiet, or lit (cyan, with a ring and a slow comet
 * circling it, like the hero chain's chips) when its section or part is the
 * current one. Opaque, so the wire passes behind it.
 */
function Chip({ size, on, small = false, children }: { size: string; on: boolean; small?: boolean; children: ReactNode }) {
  return (
    <span
      className={`relative flex ${size} shrink-0 items-center justify-center ${small ? 'rounded-md' : 'rounded-lg'} ring-1 transition-[background-color,color,box-shadow] duration-300 ring-inset motion-reduce:transition-none ${
        on ? 'bg-[#0b1d2e] text-cyan-300 ring-cyan-300/40 shadow-[0_0_14px_-2px_rgba(34,211,238,0.45)]' : 'bg-[#080e1c] text-slate-400 ring-white/10'
      }`}
    >
      {children}
      {on && !small ? <Comet /> : null}
    </span>
  )
}

/** A light circling the current chip's outline: a conic gradient spinning under a ring-shaped mask. Still under reduced motion. */
function Comet() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -inset-px overflow-hidden rounded-[0.5625rem] p-px [mask:linear-gradient(#fff_0_0)_content-box_exclude,linear-gradient(#fff_0_0)]"
    >
      <span
        className="absolute -inset-1/2 animate-spin bg-[conic-gradient(from_0deg,transparent_0_55%,rgba(34,211,238,0.25)_78%,rgba(165,243,252,0.85)_96%,transparent_100%)] motion-reduce:animate-none"
        style={{ animationDuration: '4s' }}
      />
    </span>
  )
}
