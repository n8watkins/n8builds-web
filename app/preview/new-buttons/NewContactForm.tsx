'use client'
import { useEffect, useRef, useState } from 'react'
import { LuSend } from 'react-icons/lu'
import { ContactInputs } from '@/components/ContactForm/ContactInputs'
import type { ContactPreset } from '@/components/ContactForm/ContactPanel'
import { loadContactResolver, SubmissionError, useContactFormSubmit } from '@/components/ContactForm/useContactFormSubmit'
import { useContactPreset } from '@/components/ContactForm/useContactPreset'
import LightRun from '@/components/kit-parts/LightRun'
import MainButton from '@/components/kit-parts/MainButton'
import { useTurnstileOnIntent } from '@/hooks/useTurnstileOnIntent'
import { NO_ANSWER, playedSend } from './playedSend'
import { useSendLight } from './useSendLight'

const played = playedSend()
const send = async () => {
  if (!(await played())) throw new SubmissionError(NO_ANSWER)
}
/** A send that goes nowhere is not counted either. */
const track = () => {}

const ANSWERS = { idle: null, submitting: 'waiting', success: 'sent', error: 'failed' } as const
const BUTTON = { waiting: 'busy', sent: 'done', failed: 'failed' } as const

/**
 * The contact form in the kit's style. One button does it all: it sends, waits with the light running
 * round it, then says Sent or Try again. While it does, the build loop's light takes the fields' place
 * (they keep their room and what was typed), so nothing on the panel moves.
 * What happens is read out once, from the words under the light; the button stays silent.
 */
export default function NewContactForm({ preset }: { preset: ContactPreset | null }) {
  const box = useRef<HTMLFormElement>(null)
  // No site key: a send that goes nowhere needs no check.
  const turnstile = useTurnstileOnIntent('')
  const { submissionState, setSubmissionState, errorMessage, isVerifying, form, handleFormSubmit } = useContactFormSubmit(turnstile, { send, track })
  useContactPreset(form, preset)
  // The validation, ready well before a message is sent.
  useEffect(() => void loadContactResolver().catch(() => {}), [])

  const { shown, slow, light } = useSendLight(box, isVerifying ? 'waiting' : ANSWERS[submissionState])
  /** Back at the fields after a failed send, to change the message first. */
  const [editing, setEditing] = useState(false)
  const covered = shown !== null && !editing

  // Sent with Enter from a field: the field goes away, so the focus moves to the button.
  useEffect(() => {
    const at = document.activeElement
    if (submissionState === 'submitting' && (at === document.body || at?.matches('#contact-form :is(input, textarea)')))
      box.current?.querySelector<HTMLElement>('button[type="submit"]')?.focus({ preventScroll: true })
  }, [submissionState])

  const toField = useRef<'name' | 'message' | null>(null)
  useEffect(() => {
    if (covered || !toField.current) return
    document.getElementById(toField.current)?.focus({ preventScroll: true })
    toField.current = null
  }, [covered])

  return (
    <form
      ref={box}
      {...turnstile.intentProps}
      id="contact-form"
      onSubmit={(e) => {
        e.preventDefault()
        if (shown === 'waiting' || shown === 'sent') return
        setEditing(false)
        void handleFormSubmit()
      }}
    >
      <div className="grid">
        <div data-contact-fields inert={covered} className={`col-start-1 row-start-1 space-y-3 sm:space-y-4 ${covered ? 'invisible' : ''}`}>
          <ContactInputs form={form} />
        </div>
        <div
          data-send-light
          className={`@container col-start-1 row-start-1 flex flex-col items-center self-center text-center ${covered ? 'fade-in' : 'pointer-events-none'}`}
        >
          {covered && <LightRun {...light} />}
          {/* Both regions are there from the start: words are only read out when they arrive in one that is. */}
          <div className={covered ? 'mt-6 min-h-18' : ''}>
            <p role="status" className="text-base font-semibold text-slate-100">
              {!covered || shown === 'failed' ? '' : shown === 'sent' ? 'Sent. I will reply by email.' : slow ? 'Still sending. This is taking longer than usual.' : 'Sending your message'}
            </p>
            <div role="alert">
              {covered && shown === 'failed' && (
                <>
                  <p className="text-base font-semibold text-red-400">Not sent</p>
                  <p className="mt-1 text-sm text-pretty text-slate-300">{errorMessage}</p>
                </>
              )}
            </div>
          </div>
          {covered && (
            <div className="mt-1 min-h-11">
              {shown === 'failed' && (
                <MainButton
                  kind="quiet"
                  onClick={() => {
                    toField.current = 'message'
                    setEditing(true)
                  }}
                >
                  Edit message
                </MainButton>
              )}
              {shown === 'sent' && (
                <MainButton
                  kind="quiet"
                  onClick={() => {
                    toField.current = 'name'
                    setSubmissionState('idle')
                  }}
                >
                  Send another message
                </MainButton>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-col items-center gap-2 sm:mt-5 sm:gap-3">
        <MainButton
          type="submit"
          icon={<LuSend aria-hidden="true" />}
          state={shown === null ? 'ready' : BUTTON[shown]}
          labels={{ busy: 'Sending', done: 'Sent', failed: 'Try again' }}
          silent
          className="w-full"
        >
          Send message
        </MainButton>
        <p className="text-center text-sm text-balance text-slate-400">
          Or email me at{' '}
          <a
            href="mailto:contact@n8builds.dev"
            className="text-cyan-400 underline underline-offset-2 hover:text-cyan-300 max-sm:inline-flex max-sm:min-h-11 max-sm:items-center"
          >
            contact@n8builds.dev
          </a>
        </p>
      </div>
    </form>
  )
}
