'use client'
import { useRef, useState } from 'react'
import Link from 'next/link'
import { FiCheck, FiMail } from 'react-icons/fi'
import { useHydrated } from '@/hooks/useHydrated'
import { useNewsletterAnswer } from '@/hooks/useNewsletterOn'
import { useTurnstileOnIntent } from '@/hooks/useTurnstileOnIntent'
import { TOPICS, type TopicId } from '@/lib/newsletter/topics'
import { cn } from '@/lib/utils'

const DIRECT_EMAIL = 'contact@n8builds.dev'
const FALLBACK_ERROR = `Something went wrong. Please try again, or email me at ${DIRECT_EMAIL}.`
const VERIFY_ERROR = `We couldn't verify your browser (an ad or privacy blocker can cause this). Please refresh and try again, or email me at ${DIRECT_EMAIL}.`

type State = { kind: 'idle' | 'sending' } | { kind: 'done'; email: string } | { kind: 'error'; message: string }

/**
 * The n8builds newsletter's sign-up: an email address and the topics to get
 * (Everything, the default, or n8 Notions and New launches), with
 * Turnstile (run on the first focus or input, useTurnstileOnIntent) and a
 * honeypot. Kit keeps the list and sends its own confirm email (double opt-in,
 * app/api/newsletter); the answer is the same whether the address is new or
 * already on the list. Nothing renders while the owner's switch is off
 * (hooks/useNewsletterOn.ts). The "strip" has content below it, so it holds its
 * place, unseen, until that answer is in: nothing moves when the switch is on.
 * `variant`: "index" at the end of /blog below 1024px, "post" at the end of a
 * post, "rail" a compact card in the side column of /blog and of a post,
 * "strip" one line (no topic choice: Everything) for the home page's
 * N8's Notions band. The section's id is `newsletter-<variant>`, the target of
 * NewsletterCta's links.
 */
export default function NewsletterSignup({
  turnstileSiteKey,
  variant,
  heading,
}: {
  turnstileSiteKey: string
  variant: 'index' | 'post' | 'rail' | 'strip'
  /** Overrides the variant's heading. */
  heading?: string
}) {
  const hydrated = useHydrated()
  const on = useNewsletterAnswer()
  const [email, setEmail] = useState('')
  const [topics, setTopics] = useState<TopicId[]>(['everything'])
  const [honeypot, setHoneypot] = useState('')
  const [state, setState] = useState<State>({ kind: 'idle' })
  const turnstile = useTurnstileOnIntent(turnstileSiteKey)
  const doneHeading = useRef<HTMLHeadingElement>(null)
  const id = `newsletter-${variant}`
  const rail = variant === 'rail'
  const strip = variant === 'strip'
  const title =
    heading ??
    (rail
      ? 'Get the next one by email'
      : variant === 'post'
        ? 'Liked this? Get the next one by email'
        : strip
          ? "Get N8's Notions by email"
          : 'Get new posts by email')

  const busy = state.kind === 'sending'
  const ready = hydrated && !busy

  // Everything stands for the rest: picking it clears them, and picking one of them clears it.
  const toggleTopic = (topic: TopicId) =>
    setTopics((list) => {
      if (list.includes(topic)) return list.filter((t) => t !== topic)
      return topic === 'everything' ? ['everything'] : [...list.filter((t) => t !== 'everything'), topic]
    })

  // Still unknown: only the strip takes its room (invisible: not seen, focused or read out).
  if (on === false || (on === null && !strip)) return null

  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      data-newsletter={variant}
      className={cn(
        'relative scroll-mt-28 overflow-hidden rounded-2xl border border-cyan-400/15 bg-linear-to-br from-slate-900/80 to-[#0b1324]/80',
        rail ? 'p-4' : strip ? 'p-5 sm:p-6' : 'p-6 sm:p-8',
        variant === 'index' ? 'mt-10' : variant === 'post' ? 'mt-14' : strip ? 'mt-6' : undefined,
        on === null && 'invisible'
      )}
    >
      <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-radial from-cyan-500/10 to-transparent to-70%" />
      {state.kind === 'done' ? (
        <div role="status" className="fade-in relative">
          <span className="flex h-11 w-11 items-center justify-center rounded-full border border-cyan-400/30 bg-cyan-400/10 text-cyan-300">
            <FiMail className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 id={`${id}-title`} ref={doneHeading} tabIndex={-1} className="mt-4 text-xl font-bold text-slate-50 focus:outline-none">
            Got it
          </h2>
          {/* Kit emails a link only to an address that is new to it, and the answer never says which one this is. */}
          <p className="mt-2 max-w-lg text-sm leading-relaxed text-slate-300">
            If <span className="font-semibold text-slate-100">{state.email}</span> is new here, check your inbox: Kit, the service that sends
            the newsletter, is sending you a link to confirm, and nothing else comes until you click it. If you already confirmed,
            you&rsquo;re all set, with no email to look for.
          </p>
        </div>
      ) : (
        <div className={cn('relative', strip && 'lg:flex lg:items-start lg:gap-8')}>
          <div className={strip ? 'lg:flex-1' : undefined}>
            <p className="font-mono text-[0.7rem] font-bold uppercase tracking-[0.22em] text-cyan-400">Newsletter</p>
            <h2 id={`${id}-title`} className={cn('mt-2 font-bold tracking-tight text-slate-50', rail ? 'text-base' : strip ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl')}>
              {title}
            </h2>
            <p className={cn('mt-2 leading-relaxed text-muted-blue', rail || strip ? 'text-sm' : 'max-w-xl text-sm sm:text-base')}>
              {strip
                ? 'Every new note in your inbox. One click to unsubscribe from any email.'
                : 'Pick what you want to hear about. One click to unsubscribe from any email.'}
            </p>
          </div>
          <form
            {...turnstile.intentProps}
            noValidate
            className={rail ? 'mt-4' : strip ? 'mt-4 lg:mt-1 lg:w-[28rem] lg:shrink-0' : 'mt-5'}
            onSubmit={async (e) => {
              e.preventDefault()
              if (!ready) return
              const address = email.trim()
              if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
                setState({ kind: 'error', message: 'Please enter a valid email address.' })
                document.getElementById(`${id}-email`)?.focus()
                return
              }
              if (topics.length === 0) {
                setState({ kind: 'error', message: 'Pick at least one topic.' })
                document.getElementById(`${id}-topic-everything`)?.focus()
                return
              }
              setState({ kind: 'sending' })
              const token = await turnstile.getToken()
              if (!token) return setState({ kind: 'error', message: VERIFY_ERROR })
              // Tokens are single-use: this one is spent once sent.
              turnstile.spend()
              try {
                const response = await fetch('/api/newsletter', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ email: address, topics, turnstile: token, honeypot, page: window.location.pathname }),
                })
                const data = (await response.json().catch(() => ({}))) as { error?: unknown }
                if (response.ok) {
                  setState({ kind: 'done', email: address })
                  requestAnimationFrame(() => doneHeading.current?.focus())
                  return
                }
                setState({ kind: 'error', message: typeof data.error === 'string' ? data.error : FALLBACK_ERROR })
              } catch {
                setState({ kind: 'error', message: FALLBACK_ERROR })
              }
              // The visitor will likely try again: have a fresh token ready.
              turnstile.prepare()
            }}
          >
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
            {/* The strip keeps the default, Everything, to stay one line. */}
            <fieldset className={strip ? 'hidden' : 'mb-4'}>
              <legend className="sr-only">Topics</legend>
              <div className="flex flex-wrap gap-2">
                {TOPICS.map((topic) => {
                  const checked = topics.includes(topic.id)
                  return (
                    <label
                      key={topic.id}
                      title={topic.hint}
                      className={cn(
                        'inline-flex cursor-pointer items-center gap-2 pointer-coarse:min-h-11 rounded-full border px-2.5 py-1.5 text-[13px] transition-colors sm:px-3.5 sm:text-sm has-focus-visible:focus-ring',
                        checked ? 'border-cyan-400/60 bg-cyan-400/10 text-slate-50' : 'border-slate-600 bg-slate-800/60 text-slate-300 hover:border-slate-500'
                      )}
                    >
                      <input
                        id={`${id}-topic-${topic.id}`}
                        type="checkbox"
                        name="topics"
                        value={topic.id}
                        checked={checked}
                        onChange={() => toggleTopic(topic.id)}
                        disabled={busy}
                        className="sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className={cn(
                          'flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors',
                          checked ? 'border-cyan-400 bg-cyan-400 text-slate-950' : 'border-slate-500 text-transparent'
                        )}
                      >
                        <FiCheck className="h-3 w-3" strokeWidth={3} />
                      </span>
                      {topic.label}
                    </label>
                  )
                })}
              </div>
            </fieldset>
            <div className={cn('flex flex-col gap-3', !rail && 'sm:flex-row')}>
              <label htmlFor={`${id}-email`} className="sr-only">
                Email
              </label>
              <input
                id={`${id}-email`}
                type="email"
                name="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={busy}
                aria-describedby={state.kind === 'error' ? `${id}-error` : undefined}
                className={cn('h-12 w-full min-w-0 rounded-lg border border-slate-600 bg-slate-800/80 px-4 text-slate-100 placeholder-slate-400 transition-colors hover:border-slate-500 focus:border-transparent focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 disabled:opacity-75', !rail && 'sm:w-auto sm:flex-1')}
              />
              <button
                type="submit"
                disabled={!ready}
                className={cn('inline-flex h-12 shrink-0 items-center justify-center rounded-lg bg-linear-to-r from-cyan-600 to-blue-700 px-6 text-sm font-semibold text-white transition-[filter] hover:brightness-110 focus-visible:focus-ring disabled:cursor-not-allowed disabled:opacity-75')}
              >
                {busy ? 'Subscribing...' : 'Subscribe'}
              </button>
            </div>
            {state.kind === 'error' && (
              <p
                id={`${id}-error`}
                role="alert"
                className="fade-in mt-4 rounded-lg border border-red-800 bg-red-900/20 p-4 text-sm leading-relaxed text-red-200"
              >
                {state.message}
              </p>
            )}
            {/* Invisible unless Cloudflare needs a challenge; see the contact form. */}
            {turnstile.widget}
            <p className="mt-3 text-xs leading-relaxed text-slate-400">
              Kit sends a link to confirm first, and every email has an unsubscribe link.{' '}
              <Link href="/privacy" className="text-slate-300 underline underline-offset-2 hover:text-cyan-300">
                Privacy
              </Link>
            </p>
          </form>
        </div>
      )}
    </section>
  )
}
