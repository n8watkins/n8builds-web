'use client'
import { useEffect, useState, type ReactNode, type Ref } from 'react'
import MainButton from './MainButton'

/**
 * What Sending and Recovery share: the light, what is going on in words, and Try again.
 * The words are said once each to a screen reader: progress politely, a failure at once.
 * Try again arrives with the first failure and then stays, busy while it tries, so the
 * focus on it is never lost. The room for it is kept from the start, so nothing jumps.
 */
export default function RunPanel({
  ref,
  light,
  now,
  failure,
  busy,
  onRetry,
  retried,
  sent,
}: {
  ref?: Ref<HTMLDivElement>
  light: ReactNode
  /** What is happening, or how it ended well. */
  now: string
  /** Set once it has failed: what stopped, and what that means. `n` counts the failures, so the same one is said again. */
  failure?: { title: string; detail: ReactNode; n: number }
  busy: boolean
  onRetry: () => void
  /** Try again has been pressed at least once. */
  retried: boolean
  sent: boolean
}) {
  // A region is only read out when words arrive in one that is already there.
  const [listening, setListening] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setListening(true), 50)
    return () => clearTimeout(t)
  }, [])
  return (
    <div ref={ref} data-run-panel="" className="@container flex w-full max-w-sm flex-col items-center text-center">
      {light}
      <div className="mt-6 min-h-18">
        <p role="status" className="text-base font-semibold text-slate-100">
          {listening && !failure ? now : ''}
        </p>
        <div role="alert">
          {failure && (
            <div key={failure.n}>
              <p className="text-base font-semibold text-red-400">{failure.title}</p>
              <p className="mt-1 text-sm text-pretty text-slate-300">{failure.detail}</p>
            </div>
          )}
        </div>
      </div>
      <div className="mt-3 flex min-h-12 items-start">
        {(failure || retried) && (
          <MainButton kind="secondary" silent state={failure ? 'ready' : sent ? 'done' : busy ? 'busy' : 'ready'} labels={{ busy: 'Trying again', done: 'Sent' }} onClick={onRetry}>
            Try again
          </MainButton>
        )}
      </div>
    </div>
  )
}
