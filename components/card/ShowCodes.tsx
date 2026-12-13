'use client'
import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { FiArrowRight, FiDownload } from 'react-icons/fi'
import CardBackdrop, { PortraitRing } from '@/components/card/CardBackdrop'
import type { QrSvg } from '@/lib/qr'
import { cn } from '@/lib/utils'

// The site's dark blue (--color-darkBlue), for the codes' modules.
const INK = '#050812'
// The n8 mark's own proportions (public/brand/n8-mark.png, 1086 x 826).
const MARK_RATIO = 826 / 1086

/** The n8 mark on a dark rounded tile, filling a code's hole but for half a module of white round it. */
function QrLogo({ at, size }: { at: number; size: number }) {
  const tile = size - 1
  const width = tile * 0.68
  const height = width * MARK_RATIO
  return (
    <g>
      <rect x={at + 0.5} y={at + 0.5} width={tile} height={tile} rx={tile * 0.24} fill={INK} />
      <image href="/brand/n8-mark.png" x={at + 0.5 + (tile - width) / 2} y={at + 0.5 + (tile - height) / 2} width={width} height={height} />
    </g>
  )
}

// How long a tap on the switch takes to bring the other code in.
const SWITCH_MS = 170

/** One of the numbers a contact code can carry, with its own code and contact file. */
export interface ShowCodeChoice {
  id: string
  label: string
  qr: QrSvg
  saveHref: string
}

export interface ShowCode {
  id: string
  tab: string
  title: string
  qr: QrSvg
  /** Two or more versions of this code to pick from (the contact's Business | Personal); the first shows first. */
  choices?: ShowCodeChoice[]
}

/** The code's own drawing: dark navy modules on white, rounded eyes, the n8 mark in its hole. */
function QrCode({ qr, label }: { qr: QrSvg; label: string }) {
  return (
    <svg viewBox={`0 0 ${qr.size} ${qr.size}`} role="img" aria-label={label} className="block h-auto w-full">
      <rect width={qr.size} height={qr.size} fill="#fff" />
      {/* Dark navy on white: the site's own dark, and all the contrast a camera needs. */}
      <path d={qr.path} fill={INK} shapeRendering="crispEdges" />
      {/* The three corner eyes, rounded: a ring one module thick round a 3x3 center. */}
      {qr.eyes.map(([x, y]) => (
        <g key={`${x},${y}`}>
          <rect x={x + 0.5} y={y + 0.5} width={6} height={6} rx={1.7} fill="none" stroke={INK} strokeWidth={1} />
          <rect x={x + 2} y={y + 2} width={3} height={3} rx={0.9} fill={INK} />
        </g>
      ))}
      {/* The n8 mark in the hole the code leaves for it (lib/qr.ts). */}
      {qr.hole && <QrLogo at={qr.hole.at} size={qr.hole.size} />}
    </svg>
  )
}

/**
 * The Business | Personal switch under the contact code, and the contact file
 * of the chosen number (owner, 2026-12-13). Only rendered when the page was
 * given a choice, which only happens behind his Access sign-in.
 */
function ChoiceSwitch({ choices, chosen, onChoose }: { choices: ShowCodeChoice[]; chosen: number; onChoose: (index: number) => void }) {
  return (
    <div className="mt-3 flex items-center gap-3 max-[340px]:gap-1.5">
      <div role="group" aria-label="Which number the contact carries" className="grid grid-cols-2 rounded-full border border-white/10 bg-[#070c1a] p-1">
        {choices.map((choice, i) => (
          <button
            key={choice.id}
            type="button"
            aria-pressed={chosen === i}
            onClick={() => onChoose(i)}
            className={cn(
              'min-h-9 rounded-full px-3.5 text-[0.82rem] font-semibold max-[340px]:px-3 max-[340px]:text-[0.78rem] [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300',
              chosen === i ? 'bg-cyan-300 text-slate-950' : 'text-slate-300 hover:text-white'
            )}
          >
            {choice.label}
          </button>
        ))}
      </div>
      <a
        href={choices[chosen].saveHref}
        className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full px-2 text-[0.82rem] font-semibold max-[340px]:px-1 max-[340px]:text-[0.78rem] text-cyan-200 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-cyan-300"
      >
        <FiDownload className="size-4" aria-hidden="true" />
        Save contact
      </a>
    </div>
  )
}

/**
 * The QR codes on /card/show, one per view: swipe between them (scroll
 * snapping, no gesture code) or tap the switch above. Each code is dark navy on
 * white with its quiet zone, rounded eyes and the n8 mark in the middle, in the card's colors and over the card's
 * backdrop, as large as the screen allows. While the page
 * is open the screen is kept awake where the browser can (Screen Wake Lock).
 */
export default function ShowCodes({ name, title, codes }: { name: string; title: string; codes: ShowCode[] }) {
  const [active, setActive] = useState(0)
  // The picked number of a code with choices (only the contact code has them).
  const [choice, setChoice] = useState(0)
  const track = useRef<HTMLDivElement>(null)
  const glide = useRef(0)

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
    setActive(index)
    cancelAnimationFrame(glide.current)
    const from = el.scrollLeft
    const to = index * el.clientWidth
    if (from === to) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.scrollLeft = to
      return
    }
    // The browser's own smooth scroll takes about half a second; this takes SWITCH_MS (owner, 2026-12-09: "a little bit faster").
    // Snapping is off while it runs, or the browser pulls the track back to the code it is leaving.
    el.style.scrollSnapType = 'none'
    // Timed from the first frame's own clock.
    let began = 0
    const step = (now: number) => {
      began ||= now
      const t = Math.min(1, (now - began) / SWITCH_MS)
      el.scrollLeft = from + (to - from) * (1 - (1 - t) ** 3)
      if (t < 1) glide.current = requestAnimationFrame(step)
      else el.style.scrollSnapType = ''
    }
    glide.current = requestAnimationFrame(step)
  }

  return (
    <main id="main-content" tabIndex={-1} className="relative isolate flex min-h-svh flex-col overflow-hidden bg-darkBlue text-slate-100 focus:outline-none">
      {/* The card's own backdrop, so this page reads as part of it (owner, 2026-12-08). */}
      <CardBackdrop />

      <header className="mx-auto flex h-14 w-full max-w-md items-center justify-between px-5">
        <Link href="/" aria-label="n8builds.dev home" className="-ml-1 flex min-h-11 items-center gap-2 rounded-lg px-1 text-sm font-bold tracking-tight text-slate-200 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-400">
          <Image src="/brand/n8-mark.png" alt="" width={1086} height={826} sizes="30px" className="h-[22px] w-auto" />
          n8builds.dev
        </Link>
        <Link
          href="/card"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-cyan-300/40 bg-[#0a2430] px-3.5 whitespace-nowrap text-sm font-semibold max-[340px]:min-h-9 max-[340px]:px-2.5 max-[340px]:text-[0.78rem] text-cyan-100 transition-colors hover:border-cyan-300/70 hover:bg-[#0d2f3d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
        >
          Open my card
          <FiArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </header>

      {/* The name, the switch and the code share the height under the header evenly (owner, 2026-12-09). */}
      <div className="flex flex-1 flex-col justify-evenly pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      {/* Who this is, as on the card: the portrait in its turning ring, the name and the title. */}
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

      <div role="group" aria-label="Which code to show" data-card-block="" className="mx-auto grid w-[calc(100%-2.5rem)] max-w-xs grid-cols-2 rounded-full border border-white/10 bg-[#070c1a] p-1">
        {codes.map((code, i) => (
          <button
            key={code.id}
            type="button"
            aria-pressed={active === i}
            onClick={() => go(i)}
            className={cn(
              'min-h-11 rounded-full text-sm font-semibold [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300',
              active === i ? 'bg-cyan-300 text-slate-950 shadow-[0_6px_20px_-8px_rgba(34,211,238,0.8)]' : 'text-slate-300 hover:text-white'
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
          // A tap already set the switch; only a swipe (snapping on) sets it from the scroll position.
          if (el.style.scrollSnapType === 'none') return
          const index = Math.round(el.scrollLeft / el.clientWidth)
          if (index !== active) setActive(index)
        }}
        className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cyan-300 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {codes.map((code, i) => (
          <section
            key={code.id}
            aria-label={code.title}
            aria-hidden={active !== i || undefined}
            className="flex w-full shrink-0 snap-center flex-col items-center justify-center px-5 py-5"
          >
            {/* Dark on white with its quiet zone, so it scans; the brand is the frame, the eyes and the mark. */}
            <div
              data-card-block=""
              className={cn(
                'rounded-[1.75rem] bg-linear-to-br from-cyan-300 via-sky-400 to-blue-600 p-[3px] shadow-[0_0_0_1px_rgba(103,232,249,0.25),0_0_36px_-4px_rgba(34,211,238,0.6),0_24px_60px_-20px_rgba(37,99,235,0.6)]',
                // A code with a switch under it leaves room for the switch's row.
                code.choices
                  ? 'w-[min(86vw,44svh,26rem)] [@media(max-height:620px)]:w-[min(86vw,36svh)]'
                  : 'w-[min(86vw,48svh,26rem)] [@media(max-height:620px)]:w-[min(86vw,42svh)]'
              )}
            >
              <div className="overflow-hidden rounded-[calc(1.75rem-3px)] bg-white">
                <QrCode
                  qr={code.choices ? code.choices[choice].qr : code.qr}
                  label={`QR code: ${code.title.toLowerCase()}${code.choices ? ` (${code.choices[choice].label.toLowerCase()} number)` : ''}`}
                />
              </div>
            </div>
            <h2 className="mt-4 text-center text-xl font-extrabold tracking-tight text-slate-50">{code.title}</h2>
            {code.choices && <ChoiceSwitch choices={code.choices} chosen={choice} onChoose={setChoice} />}
          </section>
        ))}
      </div>
      </div>
    </main>
  )
}
