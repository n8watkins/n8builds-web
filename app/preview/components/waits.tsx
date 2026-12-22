'use client'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { LuSend, LuStar } from 'react-icons/lu'
import type { StageProps } from '@/components/kit/types'
import BlockProgress from '@/components/kit-parts/BlockProgress'
import EmptyResult from '@/components/kit-parts/EmptyResult'
import MainButton, { BUTTON_STATES, type ButtonKind, type ButtonState } from '@/components/kit-parts/MainButton'
import NotFoundPiece from '@/components/kit-parts/NotFoundPiece'
import PressButton from '@/components/kit-parts/PressButton'
import Recovery from '@/components/kit-parts/Recovery'
import Sending from '@/components/kit-parts/Sending'
import type { Answer } from '@/components/kit-parts/lightSteps'
import { PRESS_MS } from '@/components/kit-parts/usePress'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'

/*
 * The stages for the buttons, the waits and the errors (owner, 2026-12-21: "start with the buttons
 * and the loading and error states"). Nothing here talks to a server: each stage plays the answer picked.
 */

const named = (state: ButtonState) => state[0].toUpperCase() + state.slice(1)

/** Pressing it sends: busy, then done, moving the State variation with it. Replay lifts it, then presses it. */
export function MainButtonStage({ values, run, set }: StageProps) {
  const box = useRef<HTMLDivElement>(null)
  const state = BUTTON_STATES.find((s) => named(s) === values.state) ?? 'ready'
  const [sending, setSending] = useState(false)
  const write = useRef(set)
  useEffect(() => {
    write.current = set
  })
  // Picking another state meanwhile leaves the send behind.
  if (sending && state !== 'busy') setSending(false)
  useEffect(() => {
    if (!sending) return
    const t = setTimeout(() => write.current('state', 'Done'), 1600)
    return () => clearTimeout(t)
  }, [sending])
  useEffect(() => {
    const button = box.current?.querySelector('[data-main-button]')
    if (!run || !button || button.hasAttribute('aria-disabled')) return
    button.setAttribute('data-held', '')
    const down = setTimeout(() => {
      button.removeAttribute('data-held')
      button.setAttribute('data-pressed', '')
    }, 600)
    const up = setTimeout(() => button.removeAttribute('data-pressed'), 600 + 2 * PRESS_MS)
    return () => {
      clearTimeout(down)
      clearTimeout(up)
      button.removeAttribute('data-held')
      button.removeAttribute('data-pressed')
    }
  }, [run])
  return (
    <div ref={box}>
      <MainButton
        kind={values.kind.toLowerCase() as ButtonKind}
        icon={values.icon === 'Hidden' ? undefined : <LuSend aria-hidden="true" />}
        state={state}
        labels={{ busy: 'Sending', done: 'Sent', failed: 'Try again' }}
        failedNote="Not sent. Try again"
        onClick={() => {
          setSending(true)
          set('state', 'Busy')
        }}
      >
        Send message
      </MainButton>
    </div>
  )
}

/** Its links are off here, so a tap does not leave the library. */
const stay = (e: React.MouseEvent) => (e.target as Element).closest('a') && e.preventDefault()

export function EmptyResultStage({ values, run }: StageProps) {
  const search = values.why !== 'Nothing yet'
  return (
    <div className="w-full max-w-md" onClickCapture={stay}>
      <EmptyResult
        key={`${values.why}-${run}`}
        way={
          <MainButton kind="secondary" href={search ? '/blog' : '/builds'}>
            {search ? 'Show all notes' : 'See the build log'}
          </MainButton>
        }
      >
        {search ? 'No notes match “webhooks”.' : 'No notes here yet.'}
      </EmptyResult>
    </div>
  )
}

export function NotFoundStage({ values, run }: StageProps) {
  return (
    <div className="w-full max-w-md" onClickCapture={stay}>
      <NotFoundPiece key={`${values.number}-${run}`} zero={values.number === 'Whole'} />
    </div>
  )
}

const STRENGTH: Record<string, CSSProperties> = {
  Light: { '--press-depth': '1px', '--press-scale': 0.985 } as CSSProperties,
  Firm: { '--press-depth': '3px', '--press-scale': 0.94 } as CSSProperties,
}

/** Replay presses it by itself. */
export function PressStage({ values, run }: StageProps) {
  const box = useRef<HTMLDivElement>(null)
  // Which of the two is on, so turning one on does not turn on the other.
  const [chosen, setChosen] = useState('')
  const on = chosen === values.control
  const toggle = () => setChosen(on ? '' : values.control)
  useEffect(() => {
    const button = box.current?.querySelector('button')
    if (!run || !button) return
    button.setAttribute('data-pressed', '')
    const t = setTimeout(() => button.removeAttribute('data-pressed'), 2 * PRESS_MS)
    return () => {
      clearTimeout(t)
      button.removeAttribute('data-pressed')
    }
  }, [run])
  return (
    <div ref={box} style={STRENGTH[values.strength]}>
      {values.control === 'Icon' ? (
        <PressButton shape="icon" label="Star" on={on} onToggle={toggle}>
          <LuStar aria-hidden="true" />
        </PressButton>
      ) : values.control === 'Pill' ? (
        <PressButton shape="pill" on={on} onToggle={toggle}>
          Open source
        </PressButton>
      ) : (
        <MainButton>Press and hold</MainButton>
      )}
    </div>
  )
}

const WAIT: Record<string, number> = { '0.3 s': 300, '2 s': 2000, '10 s': 10_000 }

export function SendingStage({ values, run }: StageProps) {
  return <Send key={`${values.outcome}-${values.wait}-${run}`} fails={values.outcome === 'Failed'} wait={WAIT[values.wait] ?? 2000} />
}

/** Failed fails the first time only, so Try again shows how it recovers. */
function Send({ fails, wait }: { fails: boolean; wait: number }) {
  const [answer, setAnswer] = useState<Answer>('waiting')
  const [again, setAgain] = useState(false)
  useEffect(() => {
    if (answer !== 'waiting') return
    const t = setTimeout(() => setAnswer(fails && !again ? 'failed' : 'sent'), wait)
    return () => clearTimeout(t)
  }, [answer, again, fails, wait])
  return (
    <Sending
      answer={answer}
      error="The server did not answer. Your message is still here."
      onRetry={() => {
        setAgain(true)
        setAnswer('waiting')
      }}
    />
  )
}

const STOPS = ['Prompt', 'Build', 'Ship']
const DOING = ['Checking your browser', 'Handing it to the server', 'Sending the email']
const WRONG = [
  'Your browser could not be checked. An ad blocker can cause this.',
  'The server took too long to answer. Your message is still here.',
  'The email did not go out. Your message is still here.',
]
const STEP_MS = 1200

export function RecoveryStage({ values, run }: StageProps) {
  return <Recover key={`${values.stop}-${values.retry}-${run}`} stop={STOPS.indexOf(values.stop)} failures={values.retry === 'Works' ? 1 : 2} />
}

function Recover({ stop, failures }: { stop: number; failures: number }) {
  const [now, setNow] = useState<{ at: number; tries: number; state: 'running' | 'failed' | 'done' }>({ at: 0, tries: 1, state: 'running' })
  const { at, tries, state } = now
  useEffect(() => {
    if (state !== 'running') return
    const t = setTimeout(() => {
      if (at === stop && tries <= failures) setNow({ at, tries, state: 'failed' })
      else if (at === DOING.length - 1) setNow({ at, tries, state: 'done' })
      else setNow({ at: at + 1, tries, state })
    }, STEP_MS)
    return () => clearTimeout(t)
  }, [at, tries, state, stop, failures])
  return (
    <Recovery
      at={at}
      state={state}
      tries={tries}
      doing={DOING}
      sent="Sent. I will reply by email."
      error={
        tries > 1 ? (
          <>
            {WRONG[at]} You can also email{' '}
            <a href="mailto:contact@n8builds.dev" className="text-cyan-300 underline underline-offset-2">
              contact@n8builds.dev
            </a>
          </>
        ) : (
          WRONG[at]
        )
      }
      onRetry={() => setNow({ at, tries: tries + 1, state: 'running' })}
    />
  )
}

/** Replay counts up from nothing to the amount picked. */
export function BlockProgressStage({ values, run }: StageProps) {
  const amount = Number(values.amount)
  const still = usePrefersReducedMotion()
  return <Climb key={run} amount={amount} climbs={run > 0 && !still} />
}

function Climb({ amount, climbs }: { amount: number; climbs: boolean }) {
  const [shown, setShown] = useState(climbs ? 0 : 100)
  const climbing = shown < amount
  useEffect(() => {
    if (!climbing) return
    const t = setTimeout(() => setShown((n) => n + 2), 40)
    return () => clearTimeout(t)
  }, [climbing, shown])
  return <BlockProgress percent={Math.min(shown, amount)} label="Loading the demo" done="Ready" />
}
