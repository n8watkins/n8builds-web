'use client'
import { Fragment, useRef, useState, type ReactNode } from 'react'
import BuildLogCard from '@/components/build-log/BuildLogCard'
import HomeSidebar from '@/components/sections/HomeSidebar'
import Reveal from '@/components/ui/Reveal'
import type { LogMonth } from '@/lib/monthFacts'
import { LuRotateCcw } from 'react-icons/lu'
import HeadingWires from '@/components/wire/HeadingWires'
import PlayTabs, { type PlayTab } from '@/components/wire/PlayTabs'

const TABS: PlayTab[] = [
  { id: 'pool', name: 'Pool', label: 'Pool', kind: 'pool' },
  { id: 'hvac', name: 'HVAC', label: 'HVAC', kind: 'hvac' },
  { id: 'landscaping', name: 'Landscaping', label: 'Landscaping', kind: 'landscaping' },
  { id: 'roofing', name: 'Roofing', label: 'Roofing', kind: 'roofing' },
]

export function TabsDemo() {
  const [index, setIndex] = useState(0)
  return <PlayTabs tabs={TABS} index={index} onPick={setIndex} className="grid grid-cols-2 gap-2 sm:flex" />
}

/** A heading's light runs once, when it is scrolled to; here it can be sent again. */
export function HeadingDemo({ children }: { children: ReactNode }) {
  const [run, setRun] = useState(0)
  return (
    <div className="flex flex-col items-center">
      <Fragment key={run}>
        {children}
        <HeadingWires />
      </Fragment>
      <button
        type="button"
        onClick={() => setRun(run + 1)}
        className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm font-semibold text-slate-400 transition-colors hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300"
      >
        <LuRotateCcw aria-hidden="true" className="h-4 w-4" />
        Play again
      </button>
    </div>
  )
}

const SAMPLE_COUNTS = [1, 0, 2, 4, 1, 0, 3, 2, 0, 1]
const SAMPLE_MONTHS: LogMonth[] = [{
  id: '2026-12',
  title: 'December 2026',
  changes: SAMPLE_COUNTS.reduce((total, count) => total + count, 0),
  days: SAMPLE_COUNTS.map((count, i) => ({ day: `2026-12-${String(i + 1).padStart(2, '0')}`, count })),
}]

export function BuildLogDemo() {
  const [hoveredDay, setHoveredDay] = useState<string | null>(null)
  const [pickedDay, setPickedDay] = useState<string | null>(null)
  const day = hoveredDay ?? pickedDay
  const result = useRef<HTMLDivElement>(null)
  return (
    <div className="grid w-full min-w-0 max-w-xl gap-3 px-2">
      <p className="text-center text-xs text-slate-400">Sample build log data</p>
      <BuildLogCard
        months={SAMPLE_MONTHS}
        onDayChange={setHoveredDay}
        onDayClick={(day) => {
          setPickedDay(day)
          const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
          result.current?.focus({ preventScroll: true })
          result.current?.scrollIntoView({ behavior: reduce ? 'instant' : 'smooth', block: 'nearest' })
        }}
      />
      <div ref={result} data-build-log-readout="" tabIndex={-1} className="rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-200 focus-visible:outline-2 focus-visible:outline-cyan-300">
        {day ? `Changes for ${day}: ${SAMPLE_MONTHS[0].days.find((item) => item.day === day)?.count ?? 0}` : 'Hover or focus a day to see its count. Click or press Enter to jump to it.'}
      </div>
    </div>
  )
}

export function ScrollRevealDemo() {
  const [run, setRun] = useState(0)
  return (
    <div className="grid w-full max-w-lg gap-2 px-3">
      <button type="button" onClick={() => setRun(run + 1)} className="min-h-11 justify-self-start rounded-lg border border-white/15 px-3 text-sm focus-visible:outline-2 focus-visible:outline-cyan-300">Reset scroll demo</button>
      <div key={run} tabIndex={0} role="region" aria-label="Scroll reveal playground" className="h-64 overflow-y-auto rounded-xl border border-white/10 p-5 focus-visible:outline-2 focus-visible:outline-cyan-300">
        <p className="flex h-60 items-start text-slate-300">Scroll inside this panel ↓</p>
        {['A section enters', 'Then the next one'].map((title) => (
          <Reveal key={title} className="mb-8 flex h-36 items-center justify-center rounded-xl border border-cyan-300/30 bg-cyan-300/5 font-semibold text-cyan-100">
            {title}
          </Reveal>
        ))}
      </div>
    </div>
  )
}

const navigationSections = [
  ['now', 'Working on'],
  ['build-log', 'Build log'],
  ['lab', 'The Lab'],
  ['featured', 'Featured'],
  ['upcoming', "What's cookin'"],
  ['loadout-band', 'Loadout'],
  ['ai-kit', 'AI kit'],
  ['my-setup', 'Dev setup'],
]

export function NavigationDemo() {
  const scrollRoot = useRef<HTMLDivElement>(null)
  return (
    <div className="relative grid h-88 w-full min-w-0 grid-rows-[minmax(0,1fr)] overflow-hidden bg-[#081322] text-slate-200 sm:grid-cols-[8rem_minmax(0,1fr)] lg:grid-cols-[9.5rem_minmax(0,1fr)]">
      <HomeSidebar counts={{ upcoming: 1, games: 0, notions: 0 }} previewRoot={scrollRoot} />
      <div ref={scrollRoot} role="region" aria-label="Sample page" tabIndex={0} className="min-w-0 overflow-y-auto p-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cyan-300 sm:p-5">
        <p className="pb-3 text-sm text-slate-300">Scroll this panel or use Sections to jump.</p>
        {navigationSections.map(([id, title]) => (
          <section key={id} id={`demo-${id}`} data-demo-section={id} className="mb-4 min-h-56 rounded-xl border border-cyan-300/15 bg-cyan-300/5 p-5">
            <h3 className="text-lg font-bold">{title}</h3>
          </section>
        ))}
      </div>
    </div>
  )
}
