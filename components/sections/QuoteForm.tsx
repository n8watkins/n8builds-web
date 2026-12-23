'use client'
import { useEffect, useRef, useState, type ComponentType } from 'react'
import { FiArrowRight, FiCheck } from 'react-icons/fi'
import { useHydrated } from '@/hooks/useHydrated'
import { useTurnstileOnIntent } from '@/hooks/useTurnstileOnIntent'

const DIRECT_EMAIL = 'contact@n8builds.dev'
const FALLBACK_ERROR = `Something went wrong. Please try again, or email me at ${DIRECT_EMAIL}.`
const VERIFY_ERROR = `We couldn't verify your browser (an ad or privacy blocker can cause this). Please refresh and try again, or email me at ${DIRECT_EMAIL}.`

/** The quote field's anchor: /#quote lands on it, ready to type. */
export const QUOTE_ANCHOR = 'quote'

type State =
  | { kind: 'idle' }
  | { kind: 'sending' }
  | { kind: 'error'; message: string }
  | { kind: 'done'; email: string }

/** A preview's own button (HomePage's `parts`), in place of "Get my quote". */
export type QuoteButton = ComponentType<{ state: 'ready' | 'busy' | 'failed'; hydrated: boolean }>

const postQuote = (body: object) =>
  fetch('/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

/**
 * The Tech for Pros ad's quote request (round 5 of 2026-11-02; in "What I'm
 * working on" since 2026-11-08, components/sections/NowBuilding.tsx): an email
 * field and "Get my quote". It posts to the contact backend (/api/contact,
 * `kind: 'techforpros-quote'`: Turnstile, honeypot, rate limits, test mode),
 * which emails the owner a quote request with the visitor's address; nothing
 * is stored. Invisible Turnstile and a hidden honeypot, as the waitlist and the
 * contact form. Arriving at #quote focuses the field. A clear success state replaces the form.
 */
export default function QuoteForm({
  turnstileSiteKey,
  Button,
  post = postQuote,
}: {
  turnstileSiteKey: string
  Button?: QuoteButton
  /** How the request goes out. A preview plays it instead, so trying it emails no one. */
  post?: (body: object) => Promise<Response>
}) {
  const hydrated = useHydrated()
  // Turnstile runs on the first focus or input in the form (useTurnstileOnIntent).
  const turnstile = useTurnstileOnIntent(turnstileSiteKey)
  const [email, setEmail] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [state, setState] = useState<State>({ kind: 'idle' })
  const [invalid, setInvalid] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const done = useRef<HTMLParagraphElement>(null)

  // A link to /#quote lands here, ready to type.
  useEffect(() => {
    const focus = () => {
      if (window.location.hash === `#${QUOTE_ANCHOR}`) input.current?.focus({ preventScroll: true })
    }
    focus()
    window.addEventListener('hashchange', focus)
    return () => window.removeEventListener('hashchange', focus)
  }, [])

  useEffect(() => {
    if (state.kind === 'done') done.current?.focus()
  }, [state.kind])

  const submit = async () => {
    const address = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setInvalid(true)
      return input.current?.focus()
    }
    setState({ kind: 'sending' })
    const token = await turnstile.getToken()
    if (!token) return setState({ kind: 'error', message: VERIFY_ERROR })
    // Tokens are single-use: this one is spent once sent.
    turnstile.spend()
    try {
      const response = await post({ kind: 'techforpros-quote', email: address, turnstile: token, honeypot })
      const data = await response.json().catch(() => ({}))
      if (response.ok) return setState({ kind: 'done', email: address })
      setState({ kind: 'error', message: typeof data.error === 'string' ? data.error : FALLBACK_ERROR })
    } catch {
      setState({ kind: 'error', message: FALLBACK_ERROR })
    }
    // The visitor will likely try again: have a fresh token ready.
    turnstile.prepare()
  }

  if (state.kind === 'done') {
    return (
      <div
        id={QUOTE_ANCHOR}
        role="status"
        className="fade-in flex scroll-mt-28 items-start gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.06] p-4"
        data-quote-done
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-400/10 text-emerald-300">
          <FiCheck className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <p ref={done} tabIndex={-1} className="font-bold text-slate-50 focus:outline-none">
            Got it. Your quote is on its way.
          </p>
          <p className="mt-1 text-sm leading-relaxed text-slate-300">
            I&apos;ll email <span className="font-semibold text-slate-100">{state.email}</span>{' '}
            myself, usually within a day.
          </p>
        </div>
      </div>
    )
  }

  const busy = state.kind === 'sending'
  const errorId = 'quote-email-error'
  return (
    <form
      {...turnstile.intentProps}
      id={QUOTE_ANCHOR}
      noValidate
      className="@container scroll-mt-28"
      aria-label="Get a Tech for Pros quote"
      data-scroll-top-avoid
      onSubmit={(e) => {
        e.preventDefault()
        if (hydrated && !busy) submit()
      }}
    >
      {/* Security: honeypot, hidden from people. */}
      <div className="hidden">
        <input
          type="text"
          name="website"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
        />
      </div>
      {/* Named for screen readers only: the placeholder and the button say it (owner, round 3 of 2026-11-08). */}
      <label htmlFor="quote-email" className="sr-only">
        Where should the quote go?
      </label>
      {/* The field and the button side by side where the form has room (a container
          query, 24rem: the copy column is narrow from 1024px), stacked where it hasn't, so
          the placeholder always has room (2026-11-08). */}
      <div className="flex flex-col gap-2.5 @sm:flex-row @sm:gap-2">
        <input
          ref={input}
          id="quote-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@yourbusiness.com"
          required
          value={email}
          disabled={busy}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid || state.kind === 'error' ? errorId : undefined}
          onChange={(e) => {
            setEmail(e.target.value)
            setInvalid(false)
          }}
          className={`h-11 w-full min-w-0 rounded-xl @sm:w-auto @sm:flex-1 border bg-[#081120] px-3 text-[15px] text-slate-100 placeholder:text-slate-450 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60 disabled:opacity-60 ${
            invalid
              ? 'border-rose-400/70'
              : 'border-white/12 hover:border-white/20 focus:border-sky-400/60'
          }`}
        />
        {Button ? (
          <Button state={busy ? 'busy' : state.kind === 'error' ? 'failed' : 'ready'} hydrated={hydrated} />
        ) : (
        <button
          type="submit"
          disabled={!hydrated || busy}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#1066f4] px-4 text-sm font-bold text-white transition-all duration-200 hover:bg-[#3b82f6] focus-visible:focus-ring disabled:cursor-not-allowed disabled:opacity-70"
        >
          {busy ? 'Sending...' : 'Get my quote'}
          {!busy && <FiArrowRight aria-hidden="true" className="h-4 w-4" />}
        </button>
        )}
      </div>
      {invalid && (
        <p id={errorId} role="alert" className="mt-2 text-sm text-rose-300">
          Please enter a valid email address.
        </p>
      )}
      {state.kind === 'error' && (
        <p id={errorId} role="alert" className="mt-2 text-sm text-rose-300">
          {state.message}
        </p>
      )}
      {/* Invisible unless Cloudflare needs a challenge; see the contact form. */}
      {turnstile.widget}
    </form>
  )
}
