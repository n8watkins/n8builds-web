'use client'

import { useId, useRef, useState } from 'react'
import { LuArrowDown, LuArrowUp, LuPlus, LuRotateCcw, LuX } from 'react-icons/lu'
import { buildLoopHtml, initialSteps } from './build-loop-html'

const control = 'inline-flex min-h-11 min-w-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/12 px-2 text-sm text-slate-200 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300 disabled:cursor-default disabled:opacity-40'
const maxSteps = 10
const startingItems = initialSteps.map((label, id) => ({ label, id }))

export default function BuildLoopEditor() {
  const [steps, setSteps] = useState(startingItems)
  const [run, setRun] = useState(0)
  const [copyState, setCopyState] = useState<'idle' | 'success' | 'fallback'>('idle')
  const nextId = useRef(startingItems.length)
  const id = useId()
  const html = buildLoopHtml(steps.map(({ label }) => label))

  function move(index: number, direction: -1 | 1) {
    const next = [...steps]
    const target = index + direction
    if (target < 0 || target >= next.length) return
    const item = next[index]
    next[index] = next[target]
    next[target] = item
    setSteps(next)
  }

  function add() {
    if (steps.length >= maxSteps) return
    setSteps([...steps, { id: nextId.current++, label: 'New step' }])
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(html)
      setCopyState('success')
    } catch {
      setCopyState('fallback')
    }
  }

  return (
    <div className="grid w-full min-w-0 max-w-2xl gap-3 px-3 sm:px-0">
      <iframe key={run} title="Animated Build Loop" sandbox="" srcDoc={html} className="h-32 w-full rounded-xl border border-white/10 bg-[#081322]" />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={control} onClick={() => setRun(run + 1)}><LuRotateCcw aria-hidden="true" /> Replay</button>
        <button type="button" className={control} onClick={copy}>Copy HTML</button>
        <span role="status" className="text-sm text-cyan-200">{copyState === 'success' ? 'Copied to clipboard.' : ''}</span>
      </div>
      <details open className="min-w-0 rounded-xl border border-white/10 bg-white/3 px-3 py-2">
        <summary className="cursor-pointer py-2 text-sm font-semibold text-slate-50">Customize the steps</summary>
        <p className="mb-2 text-xs text-slate-400">Add, remove, rename, or move steps. Copy HTML takes your version with you.</p>
        <ol className="grid gap-1.5">
          {steps.map(({ id: stepId, label }, index) => (
            <li className="grid grid-cols-[minmax(0,1fr)_auto_auto_auto] items-center gap-1 sm:gap-2" key={stepId}>
              <label className="sr-only" htmlFor={`${id}-${stepId}`}>Step {index + 1}</label>
              <input id={`${id}-${stepId}`} value={label} maxLength={32} className="min-h-11 w-full min-w-0 rounded-lg border border-white/15 bg-[#0b1524] px-2 font-mono text-sm text-slate-100 focus-visible:outline-2 focus-visible:outline-cyan-300"
                onChange={(event) => setSteps(steps.map((step) => step.id === stepId ? { ...step, label: event.target.value } : step))} />
              <button type="button" className={control} disabled={index === 0} aria-label={`Move step ${index + 1} up`} onClick={() => move(index, -1)}><LuArrowUp aria-hidden="true" /></button>
              <button type="button" className={control} disabled={index === steps.length - 1} aria-label={`Move step ${index + 1} down`} onClick={() => move(index, 1)}><LuArrowDown aria-hidden="true" /></button>
              <button type="button" className={control} disabled={steps.length <= 2} aria-label={`Remove step ${index + 1}`} onClick={() => setSteps(steps.filter((step) => step.id !== stepId))}><LuX aria-hidden="true" /></button>
            </li>
          ))}
        </ol>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button type="button" className={control} disabled={steps.length >= maxSteps} onClick={add}><LuPlus aria-hidden="true" /> Add step</button>
          <button type="button" className={control} onClick={() => { setSteps(startingItems); setRun(run + 1) }}>Reset steps</button>
        </div>
      </details>
      {copyState === 'fallback' && (
        <label className="grid gap-1 text-sm text-slate-300">
          Select and copy this HTML
          <textarea readOnly onFocus={(event) => event.currentTarget.select()} value={html} rows={5} className="w-full min-w-0 rounded-lg border border-white/15 bg-[#0b1524] p-2 font-mono text-xs" />
        </label>
      )}
    </div>
  )
}
