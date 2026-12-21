'use client'
import { useState } from 'react'
import Image from 'next/image'
import { startAuthentication, startRegistration } from '@simplewebauthn/browser'
import { FiKey, FiLock } from 'react-icons/fi'
import type { AppBrand } from '@/components/card/CardApp'
import CardBackdrop from '@/components/card/CardBackdrop'

async function post(path: string, body: unknown): Promise<{ ok: boolean; data: Record<string, unknown> }> {
  const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>
  return { ok: response.ok, data }
}

const errorOf = (data: Record<string, unknown>, fallback: string) => (typeof data.error === 'string' ? data.error : fallback)

/**
 * The lock in front of the owner's card app (/card/show): unlock with the
 * passkey on his phone, or, the first time on a phone, add a passkey with the
 * one-time enrollment code (CARD_ENROLL_CODE). Either one starts a 30-day
 * session and reloads into the app.
 */
export default function CardUnlock({ brand }: { brand: AppBrand }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [enrolling, setEnrolling] = useState(false)
  const [code, setCode] = useState('')

  const run = async (task: () => Promise<string | null>) => {
    setBusy(true)
    setError(null)
    try {
      const failure = await task()
      if (failure) setError(failure)
      else window.location.reload()
    } catch (e) {
      // Closing the phone's passkey sheet is a choice, not an error worth a red line.
      setError(e instanceof Error && e.name === 'NotAllowedError' ? 'No passkey was used.' : 'That did not work. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const unlock = () =>
    run(async () => {
      const options = await post('/api/card/passkey/login', { step: 'options' })
      if (!options.ok) return errorOf(options.data, 'The card is unavailable right now.')
      const response = await startAuthentication({ optionsJSON: options.data as never })
      const verified = await post('/api/card/passkey/login', { step: 'verify', response })
      return verified.ok ? null : errorOf(verified.data, 'That passkey did not unlock the card.')
    })

  const enroll = (event: React.FormEvent) => {
    event.preventDefault()
    run(async () => {
      const options = await post('/api/card/passkey/register', { step: 'options', code })
      if (!options.ok) return errorOf(options.data, 'That code is not right.')
      const response = await startRegistration({ optionsJSON: options.data as never })
      const verified = await post('/api/card/passkey/register', { step: 'verify', code, response })
      return verified.ok ? null : errorOf(verified.data, 'The passkey was not accepted.')
    })
  }

  return (
    <main id="main-content" tabIndex={-1} className="relative isolate flex min-h-svh flex-col items-center justify-center overflow-hidden bg-darkBlue px-6 text-slate-100 focus:outline-none">
      <CardBackdrop />
      <div data-card-block="" className="w-full max-w-xs rounded-3xl border border-white/8 bg-slate-950/90 px-6 py-8 text-center shadow-[0_30px_80px_-30px_rgba(8,145,178,0.35)]">
        <Image src={brand.mark.src} alt="" width={brand.mark.width} height={brand.mark.height} sizes="48px" className="mx-auto h-9 w-auto" />
        <h1 className="mt-4 text-xl font-extrabold tracking-tight text-slate-50">{brand.app.shortName}</h1>
        <button
          type="button"
          onClick={unlock}
          disabled={busy}
          className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-cyan-300 font-bold text-slate-950 shadow-[0_10px_30px_-12px_rgb(var(--wire-rgb)/0.7)] transition-[filter] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 disabled:opacity-60"
        >
          <FiLock className="size-5" aria-hidden="true" />
          Unlock with passkey
        </button>
        <p className="mt-2 text-xs text-slate-400">On a computer too: use the passkey from your phone.</p>

        {enrolling ? (
          <form onSubmit={enroll} className="mt-5 text-left">
            <label htmlFor="card-enroll-code" className="block text-sm font-semibold text-slate-200">
              Setup code
            </label>
            <input
              id="card-enroll-code"
              // Shown as typed, so a 20-character code is easy to check on a phone; it works only once.
              type="text"
              autoComplete="one-time-code"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="mt-1.5 block min-h-11 w-full rounded-xl border border-white/12 bg-[#0a1122] px-3 font-mono tracking-wide text-slate-100 focus-visible:outline-2 focus-visible:outline-cyan-300"
            />
            <button
              type="submit"
              disabled={busy || !code}
              className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border border-white/12 bg-[#11182a] font-semibold text-slate-100 hover:border-white/20 hover:bg-[#19213a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 disabled:opacity-50"
            >
              <FiKey className="size-4" aria-hidden="true" />
              Add a passkey on this phone
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setEnrolling(true)}
            className="mt-4 min-h-11 text-sm font-semibold text-cyan-200 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-cyan-300"
          >
            First time on this phone?
          </button>
        )}

        <p role="alert" className="mt-4 min-h-5 text-sm text-rose-300">
          {error}
        </p>
      </div>
    </main>
  )
}
