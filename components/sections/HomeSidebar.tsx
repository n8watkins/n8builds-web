'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  LuBackpack,
  LuBookOpen,
  LuChefHat,
  LuFlaskConical,
  LuGamepad2,
  LuHammer,
  LuLayoutTemplate,
  LuList,
  LuMail,
  LuPuzzle,
  LuScrollText,
  LuServer,
  LuSparkles,
  LuSquareTerminal,
  LuStar,
  LuUsers,
  LuX,
  LuZap,
} from 'react-icons/lu'

type Part = { id: string; label: string; icon: ReactNode; count?: number; parts?: Part[] }

/** How many of each thing the page shows, where the data says (the rest carry no count). */
export type SidebarCounts = { upcoming: number; games: number; notions: number }

const icon = 'size-4 shrink-0'

/** The homepage's sections in page order; a section's parts show while it is the one on screen. */
const sections = (counts: SidebarCounts): Part[] => [
  { id: 'now', label: 'Working on', icon: <LuZap className={icon} aria-hidden /> },
  { id: 'build-log', label: 'Build log', icon: <LuScrollText className={icon} aria-hidden /> },
  {
    id: 'lab',
    label: 'The Lab',
    icon: <LuFlaskConical className={icon} aria-hidden />,
    parts: [
      { id: 'featured', label: 'Featured', icon: <LuStar className={icon} aria-hidden /> },
      { id: 'template', label: 'Templates', icon: <LuLayoutTemplate className={icon} aria-hidden /> },
      { id: 'extensions', label: 'Chrome extensions', icon: <LuPuzzle className={icon} aria-hidden /> },
      { id: 'upcoming', label: "What's cookin'", icon: <LuChefHat className={icon} aria-hidden />, count: counts.upcoming },
    ],
  },
  { id: 'games', label: 'n8games', icon: <LuGamepad2 className={icon} aria-hidden />, count: counts.games },
  { id: 'notions', label: "N8's Notions", icon: <LuBookOpen className={icon} aria-hidden />, count: counts.notions || undefined },
  { id: 'people', label: 'People I follow', icon: <LuUsers className={icon} aria-hidden /> },
  {
    id: 'loadout-band',
    label: 'Loadout',
    icon: <LuBackpack className={icon} aria-hidden />,
    parts: [
      { id: 'my-setup', label: 'Dev setup', icon: <LuSquareTerminal className={icon} aria-hidden /> },
      { id: 'ai-kit', label: 'AI kit', icon: <LuSparkles className={icon} aria-hidden /> },
      { id: 'default-stack', label: 'Tech stacks', icon: <LuServer className={icon} aria-hidden /> },
      { id: 'tools-i-built', label: "What I've built", icon: <LuHammer className={icon} aria-hidden /> },
    ],
  },
  { id: 'contact', label: 'Contact', icon: <LuMail className={icon} aria-hidden /> },
]

/**
 * The homepage's sidebar (owner, 2026-12-12: "the John Rush approach ... I
 * have to scroll through so much to see what's happening", then "I want the
 * main page to still be the main page"): the page itself is unchanged, and
 * this lists its sections, each with an icon and a count where there is one,
 * so a visitor can jump to any of them. The section on screen is lit, and its
 * parts (the Lab's, the Loadout's) open under it. It appears once the hero has
 * scrolled away, so the hero stays as it is.
 *
 * From 1536px it sits open in the left gutter. From 1280px the gutter is too
 * narrow for labels, so it is a column of icons that opens over the page on
 * hover or keyboard focus. Below that it is a "Sections" button, bottom left,
 * that opens the same list as a sheet.
 */
export default function HomeSidebar({ counts }: { counts: SidebarCounts }) {
  const list = sections(counts)
  const [present, setPresent] = useState<Set<string> | null>(null)
  const [current, setCurrent] = useState('')
  const [shown, setShown] = useState(false)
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
      setShown(first < window.innerHeight * 0.66)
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
  const visible = list.filter((s) => has(s.id))
  // The section the current id belongs to (itself, or the parent of the part).
  const currentSection = visible.find((s) => s.id === current || s.parts?.some((p) => p.id === current))?.id ?? ''

  const go = (id: string) => (event: React.MouseEvent) => {
    const el = document.getElementById(id)
    if (!el) return
    event.preventDefault()
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
    history.replaceState(null, '', `#${id}`)
    setOpen(false)
  }

  /** The rows, for the gutter (`compact`: labels hidden until the rail opens) and for the sheet. */
  const rows = (compact: boolean) => (
    <ul className="flex flex-col gap-0.5">
      {visible.map((s) => {
        const on = s.id === currentSection
        const label = compact
          ? 'max-w-0 overflow-hidden opacity-0 transition-[max-width,opacity] duration-200 group-hover/side:max-w-44 group-hover/side:opacity-100 group-focus-within/side:max-w-44 group-focus-within/side:opacity-100 2xl:max-w-44 2xl:opacity-100 motion-reduce:transition-none'
          : ''
        return (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              onClick={go(s.id)}
              aria-current={on ? 'location' : undefined}
              aria-label={s.label}
              className={`flex min-h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-cyan-300 motion-reduce:transition-none ${
                on
                  ? 'bg-cyan-400/10 text-white ring-1 ring-cyan-300/35 ring-inset'
                  : 'text-slate-300 hover:bg-white/6 hover:text-white'
              }`}
            >
              <span className={on ? 'text-cyan-300' : 'text-cyan-300/70'}>{s.icon}</span>
              <span className={`flex flex-1 items-center gap-2 ${label}`}>
                {s.label}
                {s.count ? (
                  <span className="ml-auto rounded-md bg-white/8 px-1.5 py-px font-mono text-[0.68rem] font-medium text-slate-300">{s.count}</span>
                ) : null}
              </span>
            </a>
            {on && s.parts ? (
              <ul className={`mt-0.5 mb-1 ml-[1.05rem] flex flex-col border-l border-white/10 pl-2 ${compact ? 'hidden group-hover/side:flex group-focus-within/side:flex 2xl:flex' : ''}`}>
                {s.parts.filter((p) => has(p.id)).map((p) => (
                  <li key={p.id}>
                    <a
                      href={`#${p.id}`}
                      onClick={go(p.id)}
                      aria-current={p.id === current ? 'location' : undefined}
                      className={`flex min-h-8 items-center gap-2 rounded-md px-2 text-[0.82rem] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-cyan-300 motion-reduce:transition-none ${
                        p.id === current ? 'text-cyan-300' : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
                      }`}
                    >
                      {p.icon}
                      <span className="flex-1">{p.label}</span>
                      {p.count ? <span className="font-mono text-[0.68rem] text-slate-400">{p.count}</span> : null}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        )
      })}
    </ul>
  )

  const fade = shown ? 'opacity-100' : 'pointer-events-none opacity-0'

  return (
    <>
      {/* The gutter: icons from 1280px (open on hover or focus), open from 1536px. */}
      <nav
        aria-label="Page sections"
        data-testid="home-sidebar"
        className={`group/side fixed top-1/2 left-3 z-40 hidden -translate-y-1/2 rounded-2xl border border-transparent p-1.5 transition-[opacity,background-color,border-color,box-shadow] duration-300 hover:border-white/10 hover:bg-[#070c1a] hover:shadow-xl hover:shadow-black/50 focus-within:border-white/10 focus-within:bg-[#070c1a] focus-within:shadow-xl focus-within:shadow-black/50 xl:block 2xl:left-5 2xl:hover:border-transparent 2xl:hover:bg-transparent 2xl:hover:shadow-none 2xl:focus-within:border-transparent 2xl:focus-within:bg-transparent 2xl:focus-within:shadow-none motion-reduce:transition-none ${fade}`}
      >
        {rows(true)}
      </nav>

      {/* Phones and tablets: a button, bottom left, that opens the list as a sheet. */}
      <button
        ref={sheetButton}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        data-testid="home-sidebar-button"
        className={`fixed bottom-6 left-4 z-40 inline-flex min-h-11 items-center gap-2 rounded-full border border-white/12 bg-[#0a1122] px-4 text-sm font-semibold text-slate-100 shadow-lg shadow-black/50 transition-opacity duration-300 [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-cyan-300 xl:hidden motion-reduce:transition-none ${fade}`}
      >
        <LuList className="size-4 text-cyan-300" aria-hidden />
        Sections
      </button>
      {open ? (
        <div className="fixed inset-0 z-[60] xl:hidden" role="dialog" aria-modal="true" aria-label="Page sections">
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
            {rows(false)}
          </div>
        </div>
      ) : null}
    </>
  )
}
