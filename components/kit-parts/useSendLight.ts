import { useEffect, useState, type RefObject } from 'react'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import type { ChipLook, WireLook } from './LightRun'
import { advance, BACK, dwell, SHIP, STEPS, type Answer } from './lightSteps'
import { useOnScreen } from './useOnScreen'

/** A wait this long gets a second line, so it does not look stuck. */
const LONG_WAIT_MS = 6000

/**
 * The build loop's light while something is sent, for the Sending piece (Sending.tsx) and the contact
 * form (components/ContactForm): it goes round until the answer is in, then runs on to ship and settles.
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
