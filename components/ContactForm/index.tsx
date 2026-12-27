'use client'
import { useEffect, useRef, useState } from 'react'
import { LuSend } from 'react-icons/lu'
import LightRun from '@/components/kit-parts/LightRun'
import MainButton from '@/components/kit-parts/MainButton'
import { useSendLight } from '@/components/kit-parts/useSendLight'
import { useTurnstileOnIntent } from '@/hooks/useTurnstileOnIntent'
import { trackContactEvent } from '@/lib/analytics'
import { ContactInputs } from './ContactInputs'
import type { ContactPreset } from './ContactPanel'
import { loadContactResolver, useContactFormSubmit } from './useContactFormSubmit'
import { useContactPreset } from './useContactPreset'

const trackFieldFocus = (field: string) => trackContactEvent('field_focus', field)

/** How long "Sent" stays before the form is ready for another message. */
const SENT_FOR_MS = 30_000

const ANSWERS = { idle: null, submitting: 'waiting', success: 'sent', error: 'failed' } as const
const BUTTON = { waiting: 'busy', sent: 'done', failed: 'failed' } as const

/**
 * The site's one contact form, in the contact panel. One button does it all: it sends, waits with the light running
 * round it, then says Sent or Try again. While it does, the build loop's light takes the fields' place
 * (they keep their room and what was typed), so nothing on the panel moves.
 * What happens is read out once, from the words under the light; the button stays silent.
 */
export default function ContactForm({ preset }: { preset: ContactPreset | null }) {
  // Under `next dev` the server skips Turnstile, and the production site key
  // rejects localhost (Cloudflare error 110200), so don't render the widget.
  const turnstileSiteKey =
    process.env.NODE_ENV === 'development' ? '' : process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || ''
  if (!turnstileSiteKey && process.env.NODE_ENV === 'production') {
    console.error('Missing NEXT_PUBLIC_TURNSTILE_SITE_KEY')
  }

  const box = useRef<HTMLFormElement>(null)
  // Turnstile runs on the visitor's first focus or input in the form, not with the page.
  const turnstile = useTurnstileOnIntent(turnstileSiteKey, {
    onToken: () => trackContactEvent('turnstile_complete'),
  })
  const { submissionState, setSubmissionState, errorMessage, isVerifying, form, handleFormSubmit } = useContactFormSubmit(turnstile)
  useContactPreset(form, preset)
  // The form mounts when the panel first opens: count the view, and have the validation ready well before a message is sent.
  useEffect(() => {
    trackContactEvent('view')
    loadContactResolver().catch(() => {})
  }, [])

  useEffect(() => {
    if (submissionState !== 'success') return
    const t = setTimeout(() => setSubmissionState('idle'), SENT_FOR_MS)
    return () => clearTimeout(t)
  }, [submissionState, setSubmissionState])

  const { shown, slow, light } = useSendLight(box, isVerifying ? 'waiting' : ANSWERS[submissionState])
  /** Back at the fields after a failed send, to change the message first. */
  const [editing, setEditing] = useState(false)
  // Until the next send is really on its way: one stopped by a field's error leaves the fields in view.
  if (editing && shown === 'waiting') setEditing(false)
  const covered = shown !== null && !editing

  // Sent with Enter from a field: the field goes away, so the focus moves to the button.
  useEffect(() => {
    const at = document.activeElement
    if (covered && (at === document.body || at?.matches('#contact-form :is(input, textarea)')))
      box.current?.querySelector<HTMLElement>('button[type="submit"]')?.focus({ preventScroll: true })
  }, [covered])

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
        void handleFormSubmit()
      }}
    >
      <div className="grid">
        <div data-contact-fields inert={covered} className={`col-start-1 row-start-1 space-y-3 roomy:space-y-4 ${covered ? 'invisible' : ''}`}>
          <ContactInputs form={form} onFieldFocus={trackFieldFocus} />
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

      <div className="mt-4 flex flex-col items-center gap-2 roomy:mt-5 roomy:gap-3">
        {/* Invisible Cloudflare Turnstile: mounted and run on the first focus or
            input in the form; a send before its token is ready waits for it. */}
        {turnstile.widget}
        <MainButton
          type="submit"
          kind="white"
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
