import { useEffect, useState, type RefObject } from 'react'
import type { ChipLook, WireLook } from '@/components/kit-parts/LightRun'
import { advance, BACK, dwell, SHIP, STEPS, type Answer } from '@/components/kit-parts/lightSteps'
import { LONG_WAIT_MS } from '@/components/kit-parts/Sending'
import { useOnScreen } from '@/components/kit-parts/useOnScreen'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'

/**
 * The light of the kit's Sending piece (components/kit-parts/Sending.tsx) without its own Try again:
 * here the form's one button sends, waits and tries again, so it has to know when the light has settled.
 * `answer` is null until something is sent.
 */
export function useSendLight(box: RefObject<Element | null>, answer: Answer | null) {
  const [spot, setSpot] = useState(0)
  const [settled, setSettled] = useState(false)
  const [slow, setSlow] = useState(false)
  // Out of sight or with reduced motion the light stands still, and the answer shows as soon as it is in.
  const reduced = usePrefersReducedMotion()
  const onScreen = useOnScreen(box)
  const still = reduced || !onScreen

  const [last, setLast] = useState(answer)
  if (last !== answer) {
    setLast(answer)
    setSettled(false)
    setSlow(false)
    if (answer === null) setSpot(0)
  }

  useEffect(() => {
    if (answer === null || settled || (still && answer === 'waiting')) return
    const next = still ? { spot: SHIP, settled: true } : advance(spot, answer)
    const t = setTimeout(
      () => {
        setSpot(next.spot)
        setSettled(next.settled)
      },
      still ? 0 : dwell(spot, answer),
    )
    return () => clearTimeout(t)
  }, [spot, answer, settled, still])

  useEffect(() => {
    if (answer !== 'waiting') return
    const t = setTimeout(() => setSlow(true), LONG_WAIT_MS)
    return () => clearTimeout(t)
  }, [answer])

  /** What to show: the answer only once the light has reached it. */
  const shown = answer === null ? null : settled ? answer : 'waiting'
  const chips = STEPS.map((_, i): ChipLook => {
    const ship = i === STEPS.length - 1
    if (shown === 'sent') return ship ? 'done' : 'lit'
    if (shown === 'failed') return ship ? 'failed' : 'idle'
    return !reduced && spot === i * 2 ? 'on' : 'idle'
  })
  const wires = [1, 3].map((at): WireLook => (shown === 'sent' ? 'lit' : !settled && spot === at ? 'run' : 'idle'))
  const back: WireLook = !settled && spot === BACK ? 'run' : 'idle'
  return { shown, slow, light: { chips, wires, back, still } }
}
