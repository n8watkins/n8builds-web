'use client'
import { useRef, useState } from 'react'
import LightRun from './LightRun'
import RunPanel from './RunPanel'
import type { Answer } from './lightSteps'
import { useSendLight } from './useSendLight'

/**
 * A message on its way, for a wait of unknown length: the build loop's light goes prompt, build,
 * ship and round again until the answer comes, then runs on to ship and settles there. Sent, all
 * three stay lit; not sent, it stops at ship, says why, and Try again carries on from ship.
 * Give it the answer; it owns only the light and the words.
 */
export default function Sending({ answer, error, onRetry }: { answer: Answer; error: string; onRetry: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  const [tries, setTries] = useState(1)
  const { shown, slow, light } = useSendLight(box, answer)
  const sent = shown === 'sent'
  return (
    <RunPanel
      ref={box}
      light={<LightRun {...light} />}
      now={sent ? 'Sent. I will reply by email.' : slow ? 'Still sending. This is taking longer than usual.' : 'Sending your message'}
      failure={shown === 'failed' ? { title: 'Not sent', detail: error, n: tries } : undefined}
      busy={shown === 'waiting'}
      sent={sent}
      retried={tries > 1}
      onRetry={() => {
        setTries((n) => n + 1)
        onRetry()
      }}
    />
  )
}
