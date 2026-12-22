'use client'
import { useEffect, useRef, useState } from 'react'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import LightRun, { type ChipLook } from './LightRun'
import RunPanel from './RunPanel'
import { advance, BACK, dwell, SHIP, STEPS, type Answer } from './lightSteps'
import { useOnScreen } from './useOnScreen'

/** A wait this long gets a second line, so it does not look stuck. */
export const LONG_WAIT_MS = 6000

/**
 * A message on its way, for a wait of unknown length: the build loop's light goes prompt, build,
 * ship and round again until the answer comes, then runs on to ship and settles there. Sent, all
 * three stay lit; not sent, it stops at ship, says why, and Try again carries on from ship.
 * Give it the answer; it owns only the light and the words.
 */
export default function Sending({ answer, error, onRetry }: { answer: Answer; error: string; onRetry: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  const [spot, setSpot] = useState(0)
  const [settled, setSettled] = useState(false)
  const [tries, setTries] = useState(1)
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
  }

  useEffect(() => {
    if (settled || (still && answer === 'waiting')) return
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
  }, [answer, tries])

  const sent = settled && answer === 'sent'
  const failed = settled && answer === 'failed'
  const chips = STEPS.map((_, i): ChipLook => {
    const ship = i === STEPS.length - 1
    if (sent) return ship ? 'done' : 'lit'
    if (failed) return ship ? 'failed' : 'idle'
    if (reduced) return 'idle'
    return spot === i * 2 ? 'on' : 'idle'
  })
  const wires = [1, 3].map((at) => (sent ? 'lit' : !settled && spot === at ? 'run' : 'idle') as 'lit' | 'run' | 'idle')
  return (
    <RunPanel
      ref={box}
      light={<LightRun chips={chips} wires={wires} back={!settled && spot === BACK ? 'run' : 'idle'} still={still} />}
      now={sent ? 'Sent. I will reply by email.' : slow ? 'Still sending. This is taking longer than usual.' : 'Sending your message'}
      failure={failed ? { title: 'Not sent', detail: error, n: tries } : undefined}
      busy={!settled}
      sent={sent}
      retried={tries > 1}
      onRetry={() => {
        setTries((n) => n + 1)
        onRetry()
      }}
    />
  )
}
