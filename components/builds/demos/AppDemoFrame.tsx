'use client'

import Image from 'next/image'
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, type ComponentType, type CSSProperties } from 'react'
import { FiRotateCcw } from 'react-icons/fi'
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
  narrow,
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
   * An upright size for a phone (narrower than 640px), for a demo too wide to
   * read scaled down there (a whole window): the demo lays itself out for the
   * size it is given.
   */
  narrow?: { width: number; height: number }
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
  const { scene, clear } = useDemoScene()
  const frameRef = useRef<HTMLDivElement>(null)

  // On a phone the demo takes its upright size, if it has one. The box gets its
  // shape from CSS (max-sm, the same 640px), so it is right before this runs.
  const phone = useSyncExternalStore(onPhoneChange, isPhone, () => false)
  const w = narrow && phone ? narrow.width : width
  const h = narrow && phone ? narrow.height : height
  const shape = {
    '--demo-w': `${width}px`,
    '--demo-ratio': `${width} / ${height}`,
    '--demo-nw': `${(narrow ?? { width }).width}px`,
    '--demo-nratio': narrow ? `${narrow.width} / ${narrow.height}` : `${width} / ${height}`,
  } as CSSProperties

  // Scale to the box: the box keeps the demo's proportions, so only its width matters.
  useEffect(() => {
    const box = boxRef.current
    if (!box) return
    const fit = () => setScale(Math.min(1, box.clientWidth / w))
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(box)
    return () => ro.disconnect()
  }, [w])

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
      <div className="mx-auto flex w-full max-w-(--demo-w) items-center justify-between gap-3 pb-2.5 max-sm:max-w-(--demo-nw)" style={shape}>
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
      <div
        ref={boxRef}
        className="relative mx-auto aspect-(--demo-ratio) w-full max-w-(--demo-w) max-sm:aspect-(--demo-nratio) max-sm:max-w-(--demo-nw)"
        style={shape}
      >
        {!ready && (
          <Image src={still.src} alt={still.alt} fill priority sizes={`${w}px`} className="rounded-[14px] object-contain" />
        )}
        {Demo && (
          <div
            className="absolute top-0 left-0 origin-top-left"
            style={{ width: w, height: h, transform: `scale(${scale})`, visibility: ready ? 'visible' : 'hidden' }}
            role="region"
            aria-label={`${name} demo on sample data`}
          >
            {/* A smaller view of the app (Pulse's compact panel) sits at the top, under the label. */}
            <div className="flex h-full items-start justify-center">
              <Demo key={round} active={inView && visible} onReady={onReady} scene={scene} />
            </div>
          </div>
        )}
      </div>
      <span id={`${uid}-end`} tabIndex={-1} className="sr-only">
        End of the {name} demo
      </span>
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
    </div>
  )
}

// Tailwind's `max-sm` (under 40rem), which shapes the box before any script runs.
const PHONE = '(width < 40rem)'
const isPhone = () => matchMedia(PHONE).matches
function onPhoneChange(change: () => void) {
  const m = matchMedia(PHONE)
  m.addEventListener('change', change)
  return () => m.removeEventListener('change', change)
}
