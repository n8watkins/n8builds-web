'use client'
import { Children, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { FiChevronLeft, FiChevronRight, FiPause, FiPlay } from 'react-icons/fi'
import { useHydrated } from '@/hooks/useHydrated'
import { usePageVisible } from '@/hooks/usePageVisible'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { latestEntry } from '@/lib/intersection'

/** How long a page holds before the next one. */
export const APPS_CYCLE_MS = 7000

const buttonClass =
  'flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/4 text-slate-300 transition-colors hover:bg-white/8 hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-cyan-300'

/**
 * A row of cards that moves a page at a time (three from 1024px, two from
 * 640px, one on a phone with the next peeking in). It is a plain scroll-snap
 * row, so a swipe works without script. It moves on by itself only while on
 * screen, in a shown tab, with no pointer or focus on it and motion allowed;
 * a touch stops it, and the button stops and restarts it. Cards out of view
 * are inert, and only a visitor's own step is announced.
 */
export default function AppsCarousel({ label, ids, children }: { label: string; ids: string[]; children: ReactNode }) {
  const cards = Children.toArray(children)
  const total = cards.length
  // The first card in view, and how many are in view. Nothing is inert until measured.
  const [view, setView] = useState({ first: 0, per: 0 })
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [stopped, setStopped] = useState(false)
  const [onScreen, setOnScreen] = useState(false)
  const [said, setSaid] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLUListElement>(null)
  const hydrated = useHydrated()
  const pageVisible = usePageVisible()
  const reduceMotion = usePrefersReducedMotion()

  const per = view.per || 1
  const pages = Math.max(1, Math.ceil(total / per))
  const page = view.first + per >= total ? pages - 1 : Math.floor(view.first / per)
  const playing = view.per > 0 && pages > 1 && !reduceMotion && !stopped && !hovered && !focused && onScreen && pageVisible

  // Where the row is, read back from it: after a swipe, a step or a resize.
  useEffect(() => {
    const el = track.current
    if (!el) return
    const measure = () => {
      const items = el.children as HTMLCollectionOf<HTMLElement>
      if (!items.length) return
      const step = items[1] ? items[1].offsetLeft - items[0].offsetLeft : el.clientWidth
      const gap = step - items[0].offsetWidth
      const count = Math.max(1, Math.round((el.clientWidth + gap) / step))
      const first = Math.min(total - count, Math.max(0, Math.round(el.scrollLeft / step)))
      setView((v) => (v.first === first && v.per === count ? v : { first, per: count }))
    }
    // Once the scrolling has settled, so cards don't change hands halfway through a step.
    let settle: ReturnType<typeof setTimeout>
    const onScroll = () => {
      clearTimeout(settle)
      settle = setTimeout(measure, 120)
    }
    const resize = new ResizeObserver(measure)
    resize.observe(el)
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      clearTimeout(settle)
      resize.disconnect()
      el.removeEventListener('scroll', onScroll)
    }
  }, [total])

  useEffect(() => {
    const el = root.current
    if (!el) return
    const observer = new IntersectionObserver((entries) => setOnScreen(latestEntry(entries).isIntersecting), { threshold: 0.5 })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  /** Shows a page (wrapping at both ends) and returns its first card's index. */
  const show = (next: number) => {
    const el = track.current!
    const to = ((next % pages) + pages) % pages
    const first = Math.min(to * per, total - per)
    const item = el.children[first] as HTMLElement
    const left = item.offsetLeft - (el.children[0] as HTMLElement).offsetLeft
    el.scrollTo({ left, behavior: reduceMotion ? 'auto' : 'smooth' })
    setView((v) => ({ ...v, first }))
    return first
  }

  const step = (by: number) => {
    const to = (page + by + pages) % pages
    show(to)
    setSaid(`Page ${to + 1} of ${pages}`)
  }

  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(() => show(page + 1), APPS_CYCLE_MS)
    return () => clearTimeout(timer)
    // `show` reads only what is listed here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, page, per])

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const by = event.key === 'ArrowRight' ? 1 : -1
    const fromCard = track.current!.contains(document.activeElement)
    const to = (page + by + pages) % pages
    let first = 0
    // The focused card is about to be inert: focus moves with the page.
    flushSync(() => {
      first = show(to)
      setSaid(`Page ${to + 1} of ${pages}`)
    })
    if (fromCard) (track.current!.children[first] as HTMLElement).querySelector('a')?.focus({ preventScroll: true })
  }

  return (
    <div
      ref={root}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      className="mt-6"
      data-playing={playing ? '' : undefined}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') setHovered(true)
      }}
      onPointerLeave={() => setHovered(false)}
      onPointerDown={(e) => {
        // A finger on it means someone is reading it. The button answers for itself.
        if (e.pointerType === 'touch' && !(e.target as Element).closest('[data-carousel-toggle]')) setStopped(true)
      }}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false)
      }}
      onKeyDown={onKeyDown}
    >
      {/* Positioned, so a card's offsetLeft is measured from the row. */}
      <ul
        ref={track}
        className="relative flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain [scrollbar-width:none] sm:gap-5 [&::-webkit-scrollbar]:hidden"
        data-carousel-track
      >
        {cards.map((card, i) => {
          const hidden = view.per > 0 && (i < view.first || i >= view.first + view.per)
          return (
            <li
              key={ids[i]}
              inert={hidden}
              className="shrink-0 basis-[85%] snap-start sm:basis-[calc((100%-1.25rem)/2)] lg:basis-[calc((100%-2.5rem)/3)]"
              data-app-card={ids[i]}
            >
              {card}
            </li>
          )
        })}
      </ul>

      <div className="mt-4 flex items-center justify-center gap-3">
        <button type="button" disabled={!hydrated} onClick={() => step(-1)} aria-label="Previous apps" className={buttonClass}>
          <FiChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        {/* A fixed width, so the buttons don't move as the number grows. */}
        <span className="w-16 text-center font-mono text-xs text-slate-400 tabular-nums" data-carousel-position>
          {view.per > 0 ? `${page + 1} of ${pages}` : ''}
        </span>
        <button type="button" disabled={!hydrated} onClick={() => step(1)} aria-label="Next apps" className={buttonClass}>
          <FiChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
        {!reduceMotion && (
          <button
            type="button"
            disabled={!hydrated}
            onClick={() => {
              setStopped((v) => !v)
              // Play means play, though the pointer and the focus are still on the button.
              if (stopped) {
                setHovered(false)
                setFocused(false)
              }
            }}
            aria-label={stopped ? 'Play the carousel' : 'Pause the carousel'}
            className={buttonClass}
            data-carousel-toggle
          >
            {stopped ? <FiPlay className="h-4 w-4" aria-hidden="true" /> : <FiPause className="h-4 w-4" aria-hidden="true" />}
          </button>
        )}
      </div>
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
    </div>
  )
}
