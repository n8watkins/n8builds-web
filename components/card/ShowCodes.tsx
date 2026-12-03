'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import type { QrSvg } from '@/lib/qr'
import { cn } from '@/lib/utils'

export interface ShowCode {
  id: string
  tab: string
  title: string
  detail: string
  qr: QrSvg
}

/**
 * The QR codes on /card/show, one per view: swipe between them (scroll
 * snapping, no gesture code) or tap the switch above. Each code is black on
 * white with its quiet zone, as large as the screen allows. While the page
 * is open the screen is kept awake where the browser can (Screen Wake Lock).
 */
export default function ShowCodes({ name, codes }: { name: string; codes: ShowCode[] }) {
  const [active, setActive] = useState(0)
  const track = useRef<HTMLDivElement>(null)

  // Keep the screen on while someone scans; the lock drops when the tab is hidden, so take it again on return.
  useEffect(() => {
    let lock: WakeLockSentinel | null = null
    const request = async () => {
      if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return
      try {
        lock = await navigator.wakeLock.request('screen')
      } catch {
        // Refused (battery saver, an old browser): the codes work anyway.
      }
    }
    request()
    document.addEventListener('visibilitychange', request)
    return () => {
      document.removeEventListener('visibilitychange', request)
      lock?.release().catch(() => {})
    }
  }, [])

  const go = (index: number) => {
    const el = track.current
    if (!el) return
    el.scrollTo({ left: index * el.clientWidth, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    setActive(index)
  }

  return (
    <main id="main-content" tabIndex={-1} className="flex focus:outline-none min-h-svh flex-col bg-darkBlue text-slate-100">
      <header className="mx-auto flex w-full max-w-md items-center justify-between px-5 pt-4">
        <h1 className="text-lg font-bold tracking-tight text-slate-50">{name}</h1>
        <Link href="/card" className="-mr-2 inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-cyan-300 hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-400">
          Open my card
        </Link>
      </header>

      <div role="group" aria-label="Which code to show" className="mx-auto mt-3 grid w-[calc(100%-2.5rem)] max-w-xs grid-cols-2 rounded-full border border-white/10 bg-white/5 p-1">
        {codes.map((code, i) => (
          <button
            key={code.id}
            type="button"
            aria-pressed={active === i}
            onClick={() => go(i)}
            className={cn(
              'min-h-11 rounded-full text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300',
              active === i ? 'bg-cyan-300 text-slate-950' : 'text-slate-300 hover:text-white'
            )}
          >
            {code.tab}
          </button>
        ))}
      </div>

      <div
        ref={track}
        // Focusable, so the arrow keys scroll between the codes too.
        tabIndex={0}
        role="region"
        aria-label="QR codes"
        onScroll={(e) => {
          const el = e.currentTarget
          const index = Math.round(el.scrollLeft / el.clientWidth)
          if (index !== active) setActive(index)
        }}
        className="mt-2 flex flex-1 snap-x snap-mandatory overflow-x-auto overscroll-x-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cyan-300 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {codes.map((code, i) => (
          <section
            key={code.id}
            aria-label={code.title}
            aria-hidden={active !== i || undefined}
            className="flex w-full shrink-0 snap-center flex-col items-center justify-center px-5 pb-8 pt-4"
          >
            <div className="w-[min(88vw,56svh,28rem)] overflow-hidden rounded-3xl bg-white shadow-[0_0_0_1px_rgba(255,255,255,0.4),0_24px_60px_-20px_rgba(34,211,238,0.45)]">
              <svg
                viewBox={`0 0 ${code.qr.size} ${code.qr.size}`}
                role="img"
                aria-label={`QR code: ${code.title.toLowerCase()}`}
                shapeRendering="crispEdges"
                className="block h-auto w-full"
              >
                <rect width={code.qr.size} height={code.qr.size} fill="#fff" />
                <path d={code.qr.path} fill="#000" />
              </svg>
            </div>
            <h2 className="mt-5 text-center text-xl font-bold text-slate-50">{code.title}</h2>
            <p className="mt-1 text-center text-sm text-slate-400">{code.detail}</p>
          </section>
        ))}
      </div>
    </main>
  )
}
