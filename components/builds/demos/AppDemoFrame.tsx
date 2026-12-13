'use client'

import Image from 'next/image'
import { useCallback, useEffect, useId, useRef, useState, type ComponentType } from 'react'
import { FiMaximize2, FiPlay, FiRotateCcw, FiX } from 'react-icons/fi'
import { DEMOS } from './registry'
import type { DemoProps } from './types'
import { useDemoScene } from './scene'

/**
 * The frame a build's live demo runs in, on its build page (owner, 2026-12-10:
 * "a demo version ... that obviously doesn't work but has dummy data"). It
 * says it is a demo on sample data, offers a reset, keeps the demo at its
 * real size and scales it down to fit a narrow screen (CSS, so text stays
 * sharp), and keeps the page fast: the still picture holds the demo's box
 * until the demo's own chunk has loaded and drawn itself, so nothing moves,
 * and the demo only loads as it nears the screen. Its timers run only while it
 * is on screen and the tab is visible. A link before it skips past it for
 * keyboard users. Nothing here knows which build it shows: the build names its
 * demo in data/builds.tsx and the registry loads it.
 */
export default function AppDemoFrame({
  id,
  name,
  width,
  height,
  still,
  watch,
  className = '',
}: {
  /** The demo's key in the registry (components/builds/demos/registry.ts). */
  id: string
  /** The app's name, for the labels. */
  name: string
  /** The demo's real size in CSS pixels. */
  width: number
  height: number
  /** A picture of the app at the same size, shown until the demo is ready. */
  still: { src: string; alt: string }
  /**
   * For a demo of a whole window, which on a phone is scaled down too far to
   * use by touch: shown full width there, to watch, with this button under it
   * (a full-size tap target) that plays one of its scenes.
   */
  watch?: { label: string; scene: string }
  className?: string
}) {
  const uid = useId().replace(/:/g, '')
  const boxRef = useRef<HTMLDivElement>(null)
  const [Demo, setDemo] = useState<ComponentType<DemoProps> | null>(null)
  const [ready, setReady] = useState(false)
  const [scale, setScale] = useState(1)
  const [inView, setInView] = useState(false)
  const [visible, setVisible] = useState(true)
  const [round, setRound] = useState(0)
  const [said, setSaid] = useState('')
  const { scene, clear, play } = useDemoScene()
  const frameRef = useRef<HTMLDivElement>(null)

  // A window to watch, opened larger: the whole screen, turned sideways on an upright phone when that is bigger.
  const [open, setOpen] = useState<{ vw: number; vh: number; turn: boolean } | null>(null)
  const openRef = useRef<HTMLButtonElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  // Scale to the box: the box keeps the demo's proportions, so only its width matters.
  useEffect(() => {
    const box = boxRef.current
    if (!box) return
    const fit = () => {
      if (!open) return setScale(Math.min(1, box.clientWidth / width))
      const vw = innerWidth
      const vh = innerHeight - BAR
      const upright = Math.min(1, vw / width, vh / height)
      const turned = Math.min(1, vh / width, vw / height)
      const turn = turned > upright * 1.15
      setScale(turn ? turned : upright)
      setOpen((o) => (o && o.vw === vw && o.vh === vh && o.turn === turn ? o : { vw, vh, turn }))
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(box)
    addEventListener('resize', fit)
    return () => {
      ro.disconnect()
      removeEventListener('resize', fit)
    }
  }, [width, height, open])

  // Opened larger, it holds the page still, Escape closes it and focus goes back to where it came from.
  const isOpen = !!open
  useEffect(() => {
    if (!isOpen) return
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null)
    }
    addEventListener('keydown', esc)
    const root = document.documentElement
    root.style.overflow = 'hidden'
    closeRef.current?.focus()
    const opener = openRef.current
    return () => {
      removeEventListener('keydown', esc)
      root.style.overflow = ''
      opener?.focus({ preventScroll: true })
    }
  }, [isOpen])

  // Load the demo as it nears the screen, and know when it is on screen.
  useEffect(() => {
    const box = boxRef.current
    if (!box) return
    const near = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          near.disconnect()
          const load = DEMOS[id]
          if (load)
            load()
              .then((m) => setDemo(() => m.default))
              .catch(() => {
                // The still picture stays; the page loses nothing.
              })
        }
      },
      { rootMargin: '300px' },
    )
    near.observe(box)
    const seen = new IntersectionObserver((entries) => setInView(entries.some((e) => e.isIntersecting)))
    seen.observe(box)
    return () => {
      near.disconnect()
      seen.disconnect()
    }
  }, [id])

  useEffect(() => {
    const on = () => setVisible(document.visibilityState === 'visible')
    on()
    document.addEventListener('visibilitychange', on)
    return () => document.removeEventListener('visibilitychange', on)
  }, [])

  // A tap on a feature may be far from the demo (a phone): bring it into view, gently.
  useEffect(() => {
    if (!scene?.reveal) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    frameRef.current?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' })
  }, [scene])

  const onReady = useCallback(() => setReady(true), [])
  const openLarger = () => setOpen({ vw: innerWidth, vh: innerHeight - BAR, turn: false })
  const reset = () => {
    setRound((r) => r + 1)
    clear()
    setSaid(`The ${name} demo is back to how it started.`)
  }

  return (
    <div ref={frameRef} className={`mx-auto w-full scroll-mt-24 scroll-mb-6 ${className}`} data-build-demo={id}>
      <a
        href={`#${uid}-end`}
        className="sr-only rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-cyan-200 focus:not-sr-only focus:absolute focus:z-20 focus:outline-2 focus:outline-cyan-300"
      >
        Skip the {name} demo
      </a>
      <div className="mx-auto flex w-full items-center justify-between gap-3 pb-2.5" style={{ maxWidth: width }}>
        <p className="flex min-w-0 items-center gap-2 text-sm text-slate-300">
          <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
          <span className="truncate">
            <span className="font-semibold text-slate-100">Live demo</span>
            <span className="text-slate-400">
              {' '}
              · sample data<span className="max-[420px]:hidden">, not your PC</span>
            </span>
          </span>
        </p>
        <button
          type="button"
          onClick={reset}
          disabled={!ready}
          className="-my-1 inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-slate-300 transition-colors hover:bg-white/8 hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300 disabled:opacity-50 disabled:hover:bg-transparent"
        >
          <FiRotateCcw aria-hidden className="h-3.5 w-3.5" />
          Reset
          <span className="sr-only"> the {name} demo</span>
        </button>
      </div>
      {/* A window to watch uses a phone's whole width (the page's 1.25rem side padding back). */}
      <div
        ref={boxRef}
        className={`relative mx-auto w-full ${watch ? 'max-sm:-mx-5 max-sm:w-[calc(100%+2.5rem)] max-sm:max-w-none!' : ''}`}
        style={{ maxWidth: width, aspectRatio: `${width} / ${height}` }}
      >
      {/* Opened larger, this layer covers the screen; the box above keeps its place in the page. */}
      <div
        className={open ? 'fixed inset-0 z-[100] bg-[#060a16]' : 'absolute inset-0'}
        role={open ? 'dialog' : undefined}
        aria-modal={open ? true : undefined}
        aria-label={open ? `The ${name} demo, larger` : undefined}
      >
        {open && (
          <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-3 pr-2 pl-4 text-sm text-slate-400" style={{ height: BAR }}>
            <span>{open.turn ? 'Turn your phone sideways' : ''}</span>
            <button
              ref={closeRef}
              type="button"
              onClick={() => setOpen(null)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-white/15 bg-slate-800 px-4 font-semibold text-slate-100 focus-visible:outline-2 focus-visible:outline-cyan-300"
            >
              <FiX aria-hidden className="h-4 w-4" />
              Close
              <span className="sr-only"> the larger view</span>
            </button>
          </div>
        )}
        {!ready && (
          <Image src={still.src} alt={still.alt} fill priority sizes={`${width}px`} className="rounded-[14px] object-contain" />
        )}
        {Demo && (
          <div
            className="absolute top-0 left-0 origin-top-left"
            style={{ width, height, transform: placed(open, scale, width, height), visibility: ready ? 'visible' : 'hidden' }}
            role="region"
            aria-label={`${name} demo on sample data`}
          >
            {/* A smaller view of the app (Pulse's compact panel) sits at the top, under the label. */}
            <div className="flex h-full items-start justify-center">
              <Demo key={round} active={inView && visible} onReady={onReady} scene={scene} />
            </div>
          </div>
        )}
        {/* On a phone a tap anywhere on the window opens it larger (the button under it does the same, for the keyboard). */}
        {watch && ready && !open && (
          <button type="button" tabIndex={-1} aria-hidden onClick={openLarger} className="absolute inset-0 z-10 cursor-zoom-in sm:hidden" />
        )}
      </div>
      </div>
      {watch && (
        <div className="mt-3 flex flex-wrap justify-center gap-2 sm:hidden">
          <button
            type="button"
            onClick={() => play(watch.scene)}
            disabled={!ready}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-linear-to-r from-cyan-500 to-blue-600 px-5 text-[0.95rem] font-semibold text-white shadow-lg shadow-cyan-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 disabled:opacity-60"
          >
            <FiPlay aria-hidden className="h-4 w-4" />
            {watch.label}
          </button>
          <button
            ref={openRef}
            type="button"
            onClick={openLarger}
            disabled={!ready}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-[0.95rem] font-semibold text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 disabled:opacity-60"
          >
            <FiMaximize2 aria-hidden className="h-4 w-4" />
            Open larger
          </button>
        </div>
      )}
      <span id={`${uid}-end`} tabIndex={-1} className="sr-only">
        End of the {name} demo
      </span>
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
    </div>
  )
}

// The bar above a demo opened larger, with its Close button.
const BAR = 52

/** Where the demo sits: scaled in its box, or centred on the screen when opened larger (turned when that is bigger). */
function placed(open: { vw: number; vh: number; turn: boolean } | null, s: number, w: number, h: number) {
  if (!open) return `scale(${s})`
  if (open.turn) return `translate(${(open.vw + h * s) / 2}px, ${BAR + (open.vh - w * s) / 2}px) rotate(90deg) scale(${s})`
  return `translate(${(open.vw - w * s) / 2}px, ${BAR + Math.max(0, (open.vh - h * s) / 2)}px) scale(${s})`
}
