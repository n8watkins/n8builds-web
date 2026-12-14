'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { FiArrowUpRight, FiCheck, FiCopy } from 'react-icons/fi'
import CardBackdrop, { PortraitRing } from '@/components/card/CardBackdrop'
import QrCode from '@/components/card/QrCode'
import type { CardBrand } from '@/lib/card'
import type { CardLink } from '@/lib/card-link'
import { copyText } from '@/lib/copy-text'
import { cn } from '@/lib/utils'

/** How often the code is made again while the app is on screen (owner, 2026-12-13: "updated often automatically"). */
export const REFRESH_MS = 5 * 60 * 1000

type Kind = 'business' | 'personal'

/** What the app shows of its brand (lib/card.ts CardBrand): no secret names reach the browser. */
export type AppBrand = Pick<CardBrand, 'siteLabel' | 'mark' | 'app'>

const KINDS: { kind: Kind; label: string }[] = [
  { kind: 'business', label: 'Business' },
  { kind: 'personal', label: 'Personal' },
]

/**
 * The owner's card app (/card/show, unlocked with his passkey): a Business |
 * Personal switch, a QR code to a fresh card link of that kind, and "Copy
 * share link" for the same kind of link to text. The link is made on the
 * server (/api/card/link) when the app opens, every five minutes while it is
 * on screen, whenever it comes back on screen, and on each switch; each link
 * works for a week. While the app is open the screen is kept awake where the
 * browser can (Screen Wake Lock).
 */
export default function CardApp({ name, title, brand, initial }: { name: string; title: string; brand: AppBrand; initial: CardLink }) {
  const [kind, setKind] = useState<Kind>('business')
  const [link, setLink] = useState<CardLink>(initial)
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const [failed, setFailed] = useState(false)
  // The kind the newest request asked for, so a slow answer for the other kind is dropped.
  const wanted = useRef<Kind>('business')

  const refresh = useCallback(async (next: Kind) => {
    wanted.current = next
    setLoading(true)
    try {
      const response = await fetch('/api/card/link', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: next }) })
      // The session ran out: the page shows the lock again.
      if (response.status === 401) return window.location.reload()
      if (!response.ok) throw new Error(String(response.status))
      const fresh = (await response.json()) as CardLink
      if (wanted.current === fresh.kind) {
        setLink(fresh)
        setFailed(false)
      }
    } catch {
      setFailed(true)
    } finally {
      if (wanted.current === next) setLoading(false)
    }
  }, [])

  // A new link every REFRESH_MS, and whenever the app comes back on screen.
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') refresh(wanted.current)
    }, REFRESH_MS)
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh(wanted.current)
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [refresh])

  // Keep the screen on while someone scans; the lock drops when the app is hidden, so take it again on return.
  useEffect(() => {
    let lock: WakeLockSentinel | null = null
    const request = async () => {
      if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return
      try {
        lock = await navigator.wakeLock.request('screen')
      } catch {
        // Refused (battery saver, an old browser): the code works anyway.
      }
    }
    request()
    document.addEventListener('visibilitychange', request)
    return () => {
      document.removeEventListener('visibilitychange', request)
      lock?.release().catch(() => {})
    }
  }, [])

  const choose = (next: Kind) => {
    if (next === kind) return
    setKind(next)
    refresh(next)
  }

  const copy = async () => {
    if (await copyText(link.url)) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    }
  }

  const label = KINDS.find((k) => k.kind === kind)!.label

  return (
    <main id="main-content" tabIndex={-1} className="relative isolate flex min-h-svh flex-col overflow-hidden bg-darkBlue text-slate-100 focus:outline-none">
      {/* The card's own backdrop, so the app reads as part of it. */}
      <CardBackdrop />

      <header className="mx-auto flex h-14 w-full max-w-md items-center justify-between px-5">
        <span className="-ml-1 flex min-h-11 items-center gap-2 px-1 text-sm font-bold tracking-tight text-slate-200">
          <Image src={brand.mark.src} alt="" width={brand.mark.width} height={brand.mark.height} sizes="30px" className="h-[22px] w-auto" />
          {brand.siteLabel}
        </span>
        {/* What the person scanning sees, in a new tab. */}
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-cyan-300/40 bg-[#0a2430] px-3.5 whitespace-nowrap text-sm font-semibold max-[340px]:min-h-9 max-[340px]:px-2.5 max-[340px]:text-[0.78rem] text-cyan-100 transition-colors hover:border-cyan-300/70 hover:bg-[#0d2f3d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
        >
          Open the card
          <FiArrowUpRight className="size-4" aria-hidden="true" />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </header>

      {/* The name, the switch and the code share the height under the header evenly. */}
      <div className="flex flex-1 flex-col justify-evenly pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex w-full max-w-md items-center gap-3.5 px-5">
          <div data-card-block="" className="relative size-14 shrink-0">
            <PortraitRing />
            <Image src="/hero/portrait.jpg" alt="" fill sizes="56px" className="rounded-full border-[3px] border-darkBlue object-cover" />
          </div>
          {/* A block for the backdrop's lights: none runs behind the name. */}
          <div data-card-block="" className="min-w-0 py-1 pr-2">
            <h1 className="text-[1.45rem] font-extrabold leading-none tracking-tight text-slate-50">{name}</h1>
            <p className="mt-1.5 text-[0.85rem] font-semibold leading-snug text-cyan-200">{title}</p>
          </div>
        </div>

        <div role="group" aria-label="Which number the card shows" data-card-block="" className="mx-auto grid w-[calc(100%-2.5rem)] max-w-xs grid-cols-2 rounded-full border border-white/10 bg-[#070c1a] p-1">
          {KINDS.map((k) => (
            <button
              key={k.kind}
              type="button"
              aria-pressed={kind === k.kind}
              onClick={() => choose(k.kind)}
              className={cn(
                'min-h-11 rounded-full text-sm font-semibold [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300',
                kind === k.kind ? 'bg-cyan-300 text-slate-950 shadow-[0_6px_20px_-8px_rgba(34,211,238,0.8)]' : 'text-slate-300 hover:text-white'
              )}
            >
              {k.label}
            </button>
          ))}
        </div>

        <section aria-label="Scan to open my card" className="flex flex-col items-center px-5">
          {/* Dark on white with its quiet zone, so it scans; the brand is the frame, the eyes and the mark. */}
          <div
            data-card-block=""
            data-card-link={link.url}
            data-card-kind={link.kind}
            aria-busy={loading}
            className={cn(
              'w-[min(86vw,46svh,26rem)] rounded-[1.75rem] bg-linear-to-br from-cyan-300 via-sky-400 to-blue-600 p-[3px] shadow-[0_0_0_1px_rgba(103,232,249,0.25),0_0_36px_-4px_rgba(34,211,238,0.6),0_24px_60px_-20px_rgba(37,99,235,0.6)] transition-opacity [@media(max-height:620px)]:w-[min(86vw,40svh)]',
              // The old code stays until the new one is in, dimmed, so it is never scanned by mistake.
              (loading && link.kind !== kind) || failed ? 'opacity-30' : 'opacity-100'
            )}
          >
            <div className="overflow-hidden rounded-[calc(1.75rem-3px)] bg-white">
              <QrCode qr={link.qr} brand={brand} label={`QR code: my card with my ${link.kind} number`} />
            </div>
          </div>
          <h2 className="mt-4 text-center text-xl font-extrabold tracking-tight text-slate-50">Scan to open my card</h2>
          <p aria-live="polite" className="sr-only">
            {loading ? `Making a ${label.toLowerCase()} code` : `Showing the ${link.kind} code`}
          </p>
          {failed && (
            <p role="alert" className="mt-1 text-sm text-rose-300">
              Could not make a new code. Check the connection.
            </p>
          )}
          <button
            type="button"
            onClick={copy}
            disabled={loading && link.kind !== kind}
            className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full border border-white/12 bg-[#11182a] px-4 text-sm font-semibold text-slate-100 transition-colors hover:border-white/20 hover:bg-[#19213a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 disabled:opacity-50"
          >
            {copied ? <FiCheck className="size-4 text-cyan-300" aria-hidden="true" /> : <FiCopy className="size-4" aria-hidden="true" />}
            <span aria-live="polite">{copied ? 'Link copied' : 'Copy share link'}</span>
          </button>
        </section>
      </div>
    </main>
  )
}
