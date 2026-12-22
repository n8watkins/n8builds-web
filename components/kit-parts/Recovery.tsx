'use client'
import { useRef, type ReactNode } from 'react'
import LightRun, { type ChipLook, type WireLook } from './LightRun'
import RunPanel from './RunPanel'
import { STEPS } from './lightSteps'
import { useOnScreen } from './useOnScreen'

/**
 * Work whose steps are known, and what happens when one of them stops: the light stays at that
 * step, which says what went wrong, and Try again carries on from there, so the steps before it
 * are never done twice. `at` is the step it is on; `tries` counts the attempts at it.
 */
export default function Recovery({
  at,
  state,
  tries,
  doing,
  sent,
  error,
  onRetry,
}: {
  at: number
  state: 'running' | 'failed' | 'done'
  tries: number
  /** What each step is doing, in words, in the order of the steps. */
  doing: readonly string[]
  sent: string
  error: ReactNode
  onRetry: () => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const onScreen = useOnScreen(box)
  const chips = STEPS.map((_, i): ChipLook => {
    if (state === 'done') return i === STEPS.length - 1 ? 'done' : 'lit'
    if (i !== at) return i < at ? 'lit' : 'idle'
    return state === 'failed' ? 'failed' : 'on'
  })
  const wires = [0, 1].map((i): WireLook => (i < at ? 'lit' : 'idle'))
  return (
    <RunPanel
      ref={box}
      light={<LightRun chips={chips} wires={wires} still={!onScreen} />}
      now={state === 'done' ? sent : doing[at]}
      failure={state === 'failed' ? { title: `Stopped at ${STEPS[at]}`, detail: error, n: tries } : undefined}
      busy={state === 'running'}
      sent={state === 'done'}
      retried={tries > 1}
      onRetry={onRetry}
    />
  )
}
