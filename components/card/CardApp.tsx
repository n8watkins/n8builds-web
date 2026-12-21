'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { FiArrowUpRight, FiCheck, FiCopy, FiUser } from 'react-icons/fi'
import CardBackdrop, { PortraitRing } from '@/components/card/CardBackdrop'
import QrCode from '@/components/card/QrCode'
import { TECH_FOR_PROS } from '@/lib/techForPros'
import TechForProsMark from '@/components/ui/TechForProsMark'
import type { CardBrand } from '@/lib/card'
import type { CardKind } from '@/lib/card-token'
import type { CardLink, FixedCardLink } from '@/lib/card-link'
import { copyText } from '@/lib/copy-text'
import { cn } from '@/lib/utils'

/** How often the code is made again while the app is on screen (owner, 2026-12-13: "updated often automatically"). */
export const REFRESH_MS = 5 * 60 * 1000

/** A kept link works until it expires. */
function stillGood(link: CardLink) {
  return link.expires * 1000 > Date.now()
}

/** What the code on screen is: a made link, or the fixed Tech for Pros address. */
type Shown = { kind: Kind | CardKind; url: string; qr: CardLink['qr'] }

type Kind = 'business' | 'personal' | 'techforpros'

/** What the app shows of its brand (lib/card.ts CardBrand): no secret names reach the browser. */
export type AppBrand = Pick<CardBrand, 'siteLabel' | 'mark' | 'app'>

/** The switch, left to right (owner, 2026-12-16). "n8builds" is the business kind: the kind's value is what the API and the tokens know. */
const KINDS: { kind: Kind; label: string }[] = [
  { kind: 'personal', label: 'Personal' },
  { kind: 'business', label: 'n8builds' },
  { kind: 'techforpros', label: 'Tech for Pros' },
]

/**
 * The owner's card app (/card/show, unlocked with his passkey): a Personal |
 * n8builds | Tech for Pros switch and a QR code to a card link of that kind.
 * It opens on Personal. Personal and n8builds links are made on the server
 * (/api/card/link) and kept, one per kind: switching shows the kept one at
 * once, and asks only when that kind has none yet (or its link ran out). The
 * one on screen is made again every five minutes and whenever the app comes
 * back on screen; each link works for a week. Tech for Pros is one fixed
 * address, so nothing is made or refreshed for it. "Copy share link" copies
 * the link on screen. While the app is open the screen is kept awake where the
 * browser can (Screen Wake Lock).
 */
export default function CardApp({
  name,
  title,
  brand,
  initial,
  techForPros,
  lifetimeDays,
}: {
  name: string
  title: string
  brand: AppBrand
  /** The first link, of the Personal kind (the app opens on it). */
  initial: CardLink
  techForPros: FixedCardLink
  /** How long a made link works, in days (lib/card-token.ts CARD_TOKEN_TTL_SECONDS). */
  lifetimeDays: number
}) {
  const [kind, setKind] = useState<Kind>('personal')
  const [shown, setShown] = useState<Shown>(initial)
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const [failed, setFailed] = useState(false)
  // The kind the newest request asked for, so a slow answer for the other kind is dropped.
  const wanted = useRef<Kind>('personal')
  // The link last made for each kind: a switch shows it again without asking.
  const kept = useRef<Partial<Record<CardKind, CardLink>>>({ [initial.kind]: initial })

  const refresh = useCallback(async (next: Kind) => {
    wanted.current = next
    // The Tech for Pros address is fixed: nothing to sign, nothing to refresh.
    if (next === 'techforpros') return
    setLoading(true)
    try {
      const response = await fetch('/api/card/link', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: next }) })
      // The session ran out: the page shows the lock again.
      if (response.status === 401) return window.location.reload()
      if (!response.ok) throw new Error(String(response.status))
      const fresh = (await response.json()) as CardLink
      kept.current[fresh.kind] = fresh
      if (wanted.current === fresh.kind) {
        setShown(fresh)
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
    wanted.current = next
    setFailed(false)
    if (next === 'techforpros') {
      setLoading(false)
      setShown({ kind: next, url: techForPros.url, qr: techForPros.qr })
      return
    }
    const have = kept.current[next]
    if (have && stillGood(have)) {
      setLoading(false)
      setShown(have)
    } else {
      refresh(next)
    }
  }

  const copy = async () => {
    if (await copyText(shown.url)) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    }
  }

  const label = KINDS.find((k) => k.kind === kind)!.label
  const codeLabel = shown.kind === 'techforpros' ? 'QR code: my Tech for Pros card' : `QR code: my card with my ${shown.kind} number`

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
          href={shown.url}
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

        <div role="group" aria-label="Which card the code opens" data-card-block="" className="mx-auto grid w-[calc(100%-2.5rem)] max-w-sm grid-cols-3 rounded-full border border-white/10 bg-[#070c1a] p-1">
          {KINDS.map((k) => (
            <button
              key={k.kind}
              type="button"
              aria-pressed={kind === k.kind}
              onClick={() => choose(k.kind)}
              className={cn(
                'flex min-h-[3.25rem] flex-col items-center justify-center gap-1 rounded-full px-1 text-[0.8rem] leading-none whitespace-nowrap font-semibold [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300',
                kind === k.kind ? 'bg-cyan-300 text-slate-950 shadow-[0_6px_20px_-8px_rgb(var(--wire-rgb)/0.8)]' : 'text-slate-300 hover:text-white'
              )}
            >
              <KindIcon kind={k.kind} brand={brand} />
              {k.label}
            </button>
          ))}
        </div>

        <section aria-label="Scan to open my card" className="flex flex-col items-center px-5">
          {/* Dark on white with its quiet zone, so it scans; the brand is the frame, the eyes and the mark. */}
          <div
            data-card-block=""
            data-card-link={shown.url}
            data-card-kind={shown.kind}
            aria-busy={loading}
            className={cn(
              'w-[min(86vw,46svh,26rem)] rounded-[1.75rem] bg-linear-to-br from-cyan-300 via-sky-400 to-blue-600 p-[3px] shadow-[0_0_0_1px_rgb(var(--wire-light-rgb)/0.25),0_0_36px_-4px_rgb(var(--wire-rgb)/0.6),0_24px_60px_-20px_rgba(37,99,235,0.6)] transition-opacity [@media(max-height:620px)]:w-[min(86vw,40svh)]',
              // The old code stays until the new one is in, dimmed, so it is never scanned by mistake.
              (loading && shown.kind !== kind) || failed ? 'opacity-30' : 'opacity-100'
            )}
          >
            <div className="overflow-hidden rounded-[calc(1.75rem-3px)] bg-white">
              <QrCode qr={shown.qr} brand={brand} label={codeLabel} logo={shown.kind === 'techforpros' ? { src: TECH_FOR_PROS.icon, width: 256, height: 256 } : undefined} />
            </div>
          </div>
          <h2 className="mt-4 text-center text-xl font-extrabold tracking-tight text-slate-50">Scan to open my card</h2>
          {/* A made link lapses; the Tech for Pros address does not. */}
          <p data-card-lifetime="" className="mt-1 text-center text-[0.8rem] text-slate-400">
            {shown.kind === 'techforpros' ? 'Always works' : `This code works for ${lifetimeDays} days`}
          </p>
          <p aria-live="polite" className="sr-only">
            {loading ? `Making a ${label} code` : `Showing the ${label} code`}
          </p>
          {failed && (
            <p role="alert" className="mt-1 text-sm text-rose-300">
              Could not make a new code. Check the connection.
            </p>
          )}
          <button
            type="button"
            onClick={copy}
            disabled={loading && shown.kind !== kind}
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

/** The small picture on a switch button: a person, the n8 mark, the Tech for Pros mark. */
function KindIcon({ kind, brand }: { kind: Kind; brand: AppBrand }) {
  if (kind === 'personal') return <FiUser className="size-[18px]" aria-hidden="true" />
  if (kind === 'techforpros') return <TechForProsMark className="size-[18px]" sizes="18px" />
  return <Image src={brand.mark.src} alt="" width={brand.mark.width} height={brand.mark.height} sizes="24px" className="h-[18px] w-auto" />
}
