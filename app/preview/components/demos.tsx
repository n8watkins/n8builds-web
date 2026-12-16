'use client'
import { Fragment, useState, type ReactNode } from 'react'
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
