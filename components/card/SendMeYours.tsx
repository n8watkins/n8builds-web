'use client'
import { useRef, useState } from 'react'
import { FiCheck } from 'react-icons/fi'
import { useTurnstileOnIntent } from '@/hooks/useTurnstileOnIntent'
import type { CardSource } from '@/lib/card'
import { trackEvent } from '@/lib/analytics'

type State = { kind: 'idle' | 'sending' } | { kind: 'done'; name: string } | { kind: 'error'; message: string; field?: 'name' | 'reach' }

// A first check in the browser; /api/card checks again with the full rules (lib/validations/card.ts).
const looksLikeEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
const looksLikePhone = (v: string) => /^\+?[\d\s().-]{7,25}$/.test(v) && (v.match(/\d/g)?.length ?? 0) >= 7

const field =
  'w-full rounded-xl border border-slate-600 bg-slate-900/80 px-4 text-base text-slate-100 placeholder-slate-450 transition-colors hover:border-slate-500 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-cyan-400 disabled:opacity-70'

/**
 * "Send me yours": the visitor leaves their name and one way to reach them
 * (email or phone) and an optional note; the owner gets it by email
 * (app/api/card). Turnstile runs on the first focus, like every form here.
 */
export default function SendMeYours({ source, turnstileSiteKey, email }: { source: CardSource | null; turnstileSiteKey: string; email: string }) {
  const [name, setName] = useState('')
  const [reach, setReach] = useState('')
  const [note, setNote] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [state, setState] = useState<State>({ kind: 'idle' })
  const turnstile = useTurnstileOnIntent(turnstileSiteKey)
  const doneHeading = useRef<HTMLHeadingElement>(null)
  const busy = state.kind === 'sending'

  const fallback = `That didn't go through. Please try again, or email me at ${email}.`

  if (state.kind === 'done') {
    return (
      <div role="status" className="fade-in mt-4 rounded-2xl border border-cyan-300/25 bg-cyan-300/8 p-5">
        <span className="flex size-10 items-center justify-center rounded-full bg-cyan-300 text-slate-950">
          <FiCheck className="size-5" strokeWidth={3} aria-hidden="true" />
        </span>
        <h2 ref={doneHeading} tabIndex={-1} className="mt-3 text-lg font-bold text-slate-50 focus:outline-none">
          Details sent
        </h2>
        <p className="mt-1 text-[0.95rem] leading-relaxed text-slate-300">Thanks, {state.name}. I&rsquo;ll be in touch.</p>
      </div>
    )
  }

  const error = state.kind === 'error' ? state : null

  return (
    <form
      {...turnstile.intentProps}
      noValidate
      aria-labelledby="send-me-yours-title"
      className="fade-in mt-4 rounded-2xl border border-white/10 bg-slate-900/60 p-4"
      onSubmit={async (e) => {
        e.preventDefault()
        if (busy) return
        const n = name.trim()
        const r = reach.trim()
        if (n.length < 2) {
          setState({ kind: 'error', field: 'name', message: 'Add your name.' })
          document.getElementById('card-name-field')?.focus()
          return
        }
        if (!looksLikeEmail(r) && !looksLikePhone(r)) {
          setState({ kind: 'error', field: 'reach', message: 'Add an email address or a phone number.' })
          document.getElementById('card-reach-field')?.focus()
          return
        }
        setState({ kind: 'sending' })
        const token = await turnstile.getToken()
        if (!token) {
          setState({ kind: 'error', message: `We couldn't verify your browser (a blocker can cause this). Please refresh and try again, or email me at ${email}.` })
          return
        }
        turnstile.spend()
        try {
          const response = await fetch('/api/card', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: n, reach: r, note: note.trim(), ...(source ? { source } : {}), turnstile: token, honeypot }),
          })
          const data = (await response.json().catch(() => ({}))) as { error?: unknown }
          if (response.ok) {
            trackEvent('card_send', { event_category: 'Card', source: source ?? 'direct' })
            setState({ kind: 'done', name: n.split(' ')[0] })
            requestAnimationFrame(() => doneHeading.current?.focus())
            return
          }
          setState({ kind: 'error', message: typeof data.error === 'string' ? data.error : fallback })
        } catch {
          setState({ kind: 'error', message: fallback })
        }
        turnstile.prepare()
      }}
    >
      <h2 id="send-me-yours-title" className="text-base font-bold text-slate-50">
        Send me your details
      </h2>
      <p className="mt-0.5 text-sm text-slate-400">They come straight to my inbox. Nothing is stored.</p>

      <div className="hidden">
        <input type="text" name="website" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" />
      </div>

      <label htmlFor="card-name-field" className="mt-4 block text-sm font-semibold text-slate-200">
        Your name
      </label>
      <input
        id="card-name-field"
        name="name"
        autoComplete="name"
        maxLength={50}
        value={name}
        onChange={(e) => setName(e.target.value)}
        disabled={busy}
        aria-invalid={error?.field === 'name' || undefined}
        aria-describedby={error?.field === 'name' ? 'card-form-error' : undefined}
        className={`${field} mt-1.5 h-12`}
      />

      <label htmlFor="card-reach-field" className="mt-3.5 block text-sm font-semibold text-slate-200">
        How to reach you
      </label>
      <input
        id="card-reach-field"
        name="reach"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="Email or phone"
        maxLength={100}
        value={reach}
        onChange={(e) => setReach(e.target.value)}
        disabled={busy}
        aria-invalid={error?.field === 'reach' || undefined}
        aria-describedby={error?.field === 'reach' ? 'card-form-error' : undefined}
        className={`${field} mt-1.5 h-12`}
      />

      <label htmlFor="card-note-field" className="mt-3.5 block text-sm font-semibold text-slate-200">
        Note <span className="font-normal text-slate-400">(optional)</span>
      </label>
      <textarea
        id="card-note-field"
        name="note"
        rows={2}
        maxLength={500}
        placeholder="Where we met, what you're working on"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        disabled={busy}
        className={`${field} mt-1.5 resize-none py-3 leading-snug`}
      />

      {error && (
        <p id="card-form-error" role="alert" className="mt-3.5 rounded-xl border border-red-800 bg-red-900/25 px-4 py-3 text-sm leading-relaxed text-red-200">
          {error.message}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="mt-4 flex h-12 w-full items-center justify-center rounded-xl bg-cyan-300 text-[0.95rem] font-bold text-slate-950 transition-[filter] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 disabled:cursor-wait disabled:opacity-75"
      >
        {busy ? 'Sending...' : 'Send my details'}
      </button>
      {/* Invisible unless Cloudflare needs a challenge. */}
      {turnstile.widget}
    </form>
  )
}
