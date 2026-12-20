'use client'
import { useEffect, useRef, useState } from 'react'
import { FiPause, FiPlay } from 'react-icons/fi'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { usePageVisible } from '@/hooks/usePageVisible'
import './flapboard.css'

// The build log's figures as one pill under its heading (owner, 2026-12-17: "one pill ... that
// cycles through the stats", with a "train station" split-flap animation). Each view is two
// phrases; every letter is a flap that riffles through a few others before it lands, left to right.
// One character is one tile, big enough to read on a phone (two rows there), and a settled tile is
// seamless: the split between its flaps shows only while it flips (owner, 2026-12-20).
//
// Every view is padded to the longest phrase, so the pill never changes width. It holds still while
// hovered or focused, in a background tab, off screen, or after its pause button (WCAG 2.2.2). Under
// reduced motion the views cross-fade instead of flipping. Screen readers get every figure as a
// plain list; the board itself is hidden from them.

/** How long a view stays up once it has landed. */
const HOLD_MS = 4200
/** Under reduced motion: a slower, plain change. */
const HOLD_STILL_MS = 6000
/** One flap of one letter. */
const TICK_MS = 65
/** Letters a flap shows on its way to the right one. */
const RIFFLE = 3
const CHARSET = 'ABCDEFGHIJKLMNOPRSTUVWXYZ0123456789'

const pad = (s: string, width: number) => s.padEnd(width, ' ')

type Props = {
  views: [string, string][]
  /** Every figure in words, for screen readers. */
  spoken: string[]
  /** What the list is, said before it. */
  label: string
}

export default function FlapBoard({ views, spoken, label }: Props) {
  const width = Math.max(...views.flat().map((s) => s.length))
  const lines = views.map(([a, b]) => pad(a, width) + pad(b, width))
  const [index, setIndex] = useState(0)
  const [chars, setChars] = useState(() => [...lines[0]])
  // Bumped each time a letter flaps, so its animation plays again.
  const [flips, setFlips] = useState<number[]>(() => lines[0].split('').map(() => 0))
  const [settled, setSettled] = useState(true)
  const [paused, setPaused] = useState(false)
  const [held, setHeld] = useState(false)
  const [onScreen, setOnScreen] = useState(true)
  const still = usePrefersReducedMotion()
  const visible = usePageVisible()
  const root = useRef<HTMLDivElement>(null)
  const shown = useRef(lines[0])

  useEffect(() => {
    const el = root.current
    if (!el) return
    const observer = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // The next view, once this one has been up long enough.
  const running = !paused && !held && visible && onScreen && settled && views.length > 1
  useEffect(() => {
    if (!running) return
    const t = setTimeout(() => setIndex((i) => (i + 1) % views.length), still ? HOLD_STILL_MS : HOLD_MS)
    return () => clearTimeout(t)
  }, [running, index, still, views.length])

  // Flip to the view: each letter that changes riffles, starting a beat after the one to its left.
  const target = lines[index]
  useEffect(() => {
    // Under reduced motion the board shows `target` as it is (below) and nothing flips.
    if (still || shown.current === target) return
    const from = shown.current
    shown.current = target
    const plan = [...target].map((to, i) => {
      if (from[i] === to) return [] as string[]
      const riffle = to === ' ' ? 1 : RIFFLE + (i % 2)
      const steps = Array.from({ length: riffle }, (_, k) => CHARSET[(i * 7 + k * 11 + target.length) % CHARSET.length])
      return [...steps, to]
    })
    const start = plan.map((_, i) => Math.floor(i / 2))
    const last = Math.max(0, ...plan.map((p, i) => (p.length ? start[i] + p.length : 0)))
    let tick = 0
    setSettled(false)
    const timer = setInterval(() => {
      tick++
      setChars((prev) => {
        const next = [...prev]
        plan.forEach((steps, i) => {
          const step = tick - start[i] - 1
          if (step >= 0 && step < steps.length) next[i] = steps[step]
        })
        return next
      })
      setFlips((prev) => prev.map((n, i) => (tick - start[i] - 1 >= 0 && tick - start[i] - 1 < plan[i].length ? n + 1 : n)))
      if (tick >= last) {
        clearInterval(timer)
        setChars([...target])
        setSettled(true)
      }
    }, TICK_MS)
    return () => {
      clearInterval(timer)
      setChars([...target])
      setSettled(true)
    }
  }, [target, still])

  const half = (from: number) =>
    (still ? [...target] : chars).slice(from, from + width).map((c, k) => {
      const i = from + k
      return (
        <span key={i} className="flapboard-cell" data-blank={c === ' ' ? '' : undefined}>
          <span key={flips[i]} className={flips[i] ? 'flapboard-flip' : undefined}>
            {c === ' ' ? ' ' : c}
          </span>
        </span>
      )
    })

  return (
    <div
      ref={root}
      className="mt-6 inline-flex max-w-full items-center gap-3 rounded-2xl border border-white/10 bg-[#0a1526]/80 py-2 pl-3 pr-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:rounded-full sm:py-1.5 sm:pl-3.5 sm:pr-1.5"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHeld(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHeld(false)}
      data-flapboard
      data-view={index}
      data-settled={settled ? '' : undefined}
    >
      <p className="sr-only">{label}</p>
      <ul className="sr-only">
        {spoken.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      {/* Two rows on a phone, so each tile can be big enough to read; one row from 640px. */}
      <span
        aria-hidden="true"
        data-flapboard-text={target.replace(/\s+/g, ' ').trim()}
        className={`flapboard flex flex-col gap-[3px] font-mono text-[17px] font-bold text-slate-50 min-[400px]:text-[18px] sm:flex-row sm:items-center sm:gap-[0.45em] sm:text-[15px] md:text-[18px] lg:text-[20px] ${still ? 'flapboard-still' : ''}`}
      >
        <span key={still ? `a${index}` : 'a'} className="flex gap-[2px]" data-flapboard-half>
          {half(0)}
        </span>
        <span className="hidden h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400/80 sm:block" />
        <span key={still ? `b${index}` : 'b'} className="flex gap-[2px]" data-flapboard-half>
          {half(width)}
        </span>
      </span>
      <button
        type="button"
        onClick={() => setPaused((p) => !p)}
        aria-pressed={paused}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-white/8 hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-400"
        data-flapboard-pause
      >
        {paused ? <FiPlay className="h-3.5 w-3.5" aria-hidden="true" /> : <FiPause className="h-3.5 w-3.5" aria-hidden="true" />}
        <span className="sr-only">{paused ? 'Play the figures' : 'Pause the figures'}</span>
      </button>
    </div>
  )
}
