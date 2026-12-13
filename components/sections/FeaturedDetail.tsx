'use client'
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { FiChevronLeft, FiChevronRight, FiMaximize2, FiPlay, FiX } from 'react-icons/fi'
import { useHydrated } from '@/hooks/useHydrated'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { ProjectTour, useClipTurns, type ProjectTourVideo } from '@/components/sections/FeaturedProjectIslands'
import { HIGHLIGHT_ICONS, type HighlightIcon } from '@/lib/highlight-icons'

/**
 * The slim Featured's detail view (owner, 2026-12-13: "a detailed modal view of
 * the featured content", then "improve the ux ui of the detailed view"): one
 * native modal <dialog> for the section, showing the picked build's detail,
 * whose parts arrive rendered on the server (FeaturedSlim's DetailParts).
 *
 * Its shape: a header (the build's name, tags and Star | GitHub, then previous,
 * next and close), a body that scrolls on its own (the clip as the stage, with
 * the build's features beside it on desktop and under it on a phone), and a
 * footer pinned to the foot with one primary action and the quieter ways in.
 * On a phone it is a sheet nearly the screen's height, rising from the bottom,
 * with close at thumb reach in the pinned bar beside the primary action.
 *
 * The native dialog keeps focus inside, closes on Escape, its close buttons and
 * a click on the backdrop, and makes the page behind inert; the page does not
 * scroll (`html.modal-open`, whose `scrollbar-gutter: stable` keeps the page
 * from shifting). Focus goes back to the card's Details button.
 *
 * History: opening pushes one entry at `#featured-<slug>`, so Back (the button
 * or a phone's gesture) closes it; closing it any other way steps back off that
 * entry, so none is left behind. Moving to the previous or next build replaces
 * the entry. A link to `#featured-<slug>` opens it on arrival (the arrival entry
 * becomes the page without the hash, with the detail's entry over it) or on a
 * hash change.
 *
 * Only the open detail is mounted, so a closed one loads nothing. While one is
 * open the cards' clips rest (no slot has the turn), and the turn goes back to
 * the build whose detail closes.
 */

export const DETAIL_HASH = '#featured-'
/** Marks the history entries the detail pushed (Next copies its own state in beside it). */
const OURS = 'featuredDetail'

export interface DetailParts {
  header: React.ReactNode
  body: React.ReactNode
  footer: React.ReactNode
}

interface Details {
  open: (slug: string) => void
}
const DetailsContext = createContext<Details | null>(null)

const base = () => window.location.pathname + window.location.search
const slugIn = (hash: string) => (hash.startsWith(DETAIL_HASH) ? hash.slice(DETAIL_HASH.length) : null)
const isOurs = () => !!(window.history.state as Record<string, unknown> | null)?.[OURS]

/**
 * An entry's state: the router's own (copied whole, so Back to the entry is one the
 * router can restore; its history patch may not be in place yet on arrival), with or
 * without the detail's mark.
 */
function entryState(ours: boolean) {
  const { [OURS]: _mark, ...router } = (window.history.state as Record<string, unknown> | null) ?? {}
  return ours ? { ...router, [OURS]: true } : router
}
/** Writes the address: a new entry (`push`) or the current one, at `hash` or at the page alone. */
function write(how: 'push' | 'replace', slug: string | null) {
  const url = base() + (slug ? DETAIL_HASH + slug : '')
  if (how === 'push') window.history.pushState(entryState(true), '', url)
  else window.history.replaceState(entryState(slug !== null), '', url)
}

/** How far a finger must travel sideways, and how much more sideways than down, to count as a swipe. */
const SWIPE = 60

const control =
  'flex shrink-0 items-center justify-center rounded-xl text-slate-300 transition-colors hover:bg-white/8 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300'

export function FeaturedDetails({
  items,
  details,
  children,
}: {
  /** The builds, in the order of `details`. */
  items: { slug: string; title: string; slot: number }[]
  details: DetailParts[]
  children: React.ReactNode
}) {
  const [openSlug, setOpenSlug] = useState<string | null>(null)
  const ref = useRef<HTMLDialogElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const turns = useClipTurns()
  const index = items.findIndex((item) => item.slug === openSlug)
  const item = index >= 0 ? items[index] : null
  const known = useCallback((slug: string | null) => slug !== null && items.some((i) => i.slug === slug), [items])

  // The address bar decides: on arrival, on Back and Forward, and on a hash change.
  const arrival = useRef(false)
  useEffect(() => {
    const arrived = slugIn(window.location.hash)
    if (known(arrived) && !arrival.current) {
      arrival.current = true
      // Read once on arrival, from the address bar.
      setOpenSlug(arrived)
      // The arrival entry becomes the page itself, with the detail's own entry over it, so
      // Back closes the detail. Only once the router has written its state into the entry:
      // an entry without it makes the router reload the page when Back reaches it. It checks
      // again before writing, so it is not cancelled with the effect (React runs effects twice in development).
      let tries = 0
      const restructure = () => {
        const state = window.history.state as Record<string, unknown> | null
        if (!state?.__NA && tries++ < 120) {
          requestAnimationFrame(restructure)
          return
        }
        if (slugIn(window.location.hash) !== arrived || isOurs() || !state?.__NA) return
        write('replace', null)
        write('push', arrived)
      }
      restructure()
    }
    const sync = () => {
      const slug = slugIn(window.location.hash)
      if (known(slug)) {
        // A hash link on the page: mark its entry, so closing steps back off it.
        if (!isOurs()) write('replace', slug)
        setOpenSlug(slug)
      } else {
        setOpenSlug(null)
      }
    }
    window.addEventListener('popstate', sync)
    window.addEventListener('hashchange', sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener('hashchange', sync)
    }
  }, [known])

  const open = useCallback(
    (slug: string) => {
      if (!known(slug)) return
      write('push', slug)
      setOpenSlug(slug)
    },
    [known],
  )

  const close = useCallback(() => {
    setOpenSlug(null)
    if (slugIn(window.location.hash) === null) return
    if (isOurs()) window.history.back()
    else write('replace', null)
  }, [])

  const step = (by: number) => {
    if (index < 0 || items.length < 2) return
    const next = items[(index + by + items.length) % items.length]
    write('replace', next.slug)
    setOpenSlug(next.slug)
  }

  // Show and hide the dialog with the state, lock the page, rest the cards' clips,
  // and on closing give the turn and focus back to the card.
  const shown = useRef<string | null>(null)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const isOpen = openSlug !== null
    if (isOpen && !dialog.open) dialog.showModal()
    if (!isOpen && dialog.open) dialog.close()
    document.documentElement.classList.toggle('modal-open', isOpen)
    const was = shown.current
    shown.current = openSlug
    if (isOpen) {
      if (was !== openSlug) body.current?.scrollTo({ top: 0 })
    } else if (was) {
      const slot = items.find((i) => i.slug === was)?.slot
      if (slot !== undefined) turns?.pick(slot)
      const back = document.querySelector<HTMLElement>(`[data-detail-open="${was}"]`)
      // After the dialog has closed and the page is no longer inert.
      requestAnimationFrame(() => back?.focus())
    }
  }, [openSlug, items, turns])
  useEffect(() => () => document.documentElement.classList.remove('modal-open'), [])

  // While a detail is open, no card's clip has the turn.
  useEffect(() => {
    if (openSlug !== null && turns && turns.active !== -1) turns.pick(-1)
  }, [openSlug, turns])

  // A sideways swipe on the sheet moves to the previous or next build.
  const touch = useRef<{ x: number; y: number } | null>(null)

  const others = items.length > 1 && index >= 0
  const prev = others ? items[(index - 1 + items.length) % items.length] : null
  const next = others ? items[(index + 1) % items.length] : null
  const parts = index >= 0 ? details[index] : null

  return (
    <DetailsContext.Provider value={{ open }}>
      {children}
      <dialog
        ref={ref}
        aria-labelledby={item ? `featured-detail-${item.slug}-title` : undefined}
        data-featured-dialog={openSlug ?? undefined}
        // Escape: the dialog closes itself; the state and the address follow.
        onClose={() => {
          if (openSlug !== null) close()
        }}
        // A click on the backdrop (the dialog element itself, around its content) closes it.
        onClick={(e) => {
          if (e.target === e.currentTarget) close()
        }}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
          if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
          e.preventDefault()
          step(e.key === 'ArrowRight' ? 1 : -1)
        }}
        className={[
          'overflow-hidden border-white/10 bg-[#0a1220] p-0 text-slate-200 shadow-2xl shadow-black/60 open:flex open:flex-col',
          // Entrance: a short fade and rise (a slide up on a phone); none under reduced motion.
          'transition-[opacity,translate,display,overlay] duration-250 ease-out transition-discrete not-open:opacity-0 starting:open:opacity-0 motion-reduce:transition-none',
          'not-open:translate-y-8 starting:open:translate-y-8 sm:not-open:translate-y-3 sm:starting:open:translate-y-3',
          'backdrop:bg-black/70 backdrop:transition-[opacity,display,overlay] backdrop:duration-250 backdrop:transition-discrete not-open:backdrop:opacity-0 starting:open:backdrop:opacity-0 motion-reduce:backdrop:transition-none',
          // A phone: a sheet from the bottom, nearly the screen's height.
          'max-sm:mx-0 max-sm:mt-auto max-sm:mb-0 max-sm:h-[calc(100dvh-0.75rem)] max-sm:max-h-none max-sm:w-full max-sm:max-w-none max-sm:rounded-t-[1.5rem] max-sm:border-t',
          // From 640px: a centered dialog.
          'sm:m-auto sm:max-h-[calc(100dvh-3rem)] sm:max-w-none sm:w-[min(74rem,calc(100vw-3rem))] sm:rounded-[1.5rem] sm:border',
        ].join(' ')}
      >
        {item && parts ? (
          <>
            {/* Header: on a phone, a handle between previous and next over the name; from 640px, previous, next and close on the right. */}
            <div className="relative shrink-0 border-b border-white/8 px-4 pt-1.5 pb-3.5 sm:px-6 sm:pt-5 sm:pb-4 lg:px-8">
              <div className="flex items-center justify-between sm:hidden">
                <StepButton dir="prev" to={prev} onStep={() => step(-1)} />
                <span aria-hidden="true" className="h-1.5 w-10 rounded-full bg-white/20" />
                <StepButton dir="next" to={next} onStep={() => step(1)} />
              </div>
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">{parts.header}</div>
                <div className="hidden items-center gap-1 sm:flex">
                  <StepButton dir="prev" to={prev} onStep={() => step(-1)} />
                  <StepButton dir="next" to={next} onStep={() => step(1)} />
                  <span aria-hidden="true" className="mx-1 h-6 w-px bg-white/10" />
                  <button type="button" onClick={close} aria-label={`Close the ${item.title} details`} data-detail-close className={`${control} h-10 w-10`}>
                    <FiX aria-hidden="true" className="h-5 w-5" />
                  </button>
                </div>
              </div>
              <p className="sr-only" aria-live="polite">
                {`${item.title}, ${index + 1} of ${items.length}`}
              </p>
            </div>
            <div
              ref={body}
              data-detail-body
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
              onTouchStart={(e) => {
                touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
              }}
              onTouchEnd={(e) => {
                const start = touch.current
                touch.current = null
                if (!start) return
                const dx = e.changedTouches[0].clientX - start.x
                const dy = e.changedTouches[0].clientY - start.y
                if (Math.abs(dx) >= SWIPE && Math.abs(dx) > 2 * Math.abs(dy)) step(dx < 0 ? 1 : -1)
              }}
            >
              {parts.body}
            </div>
            {/* The pinned bar: close (a phone's, at thumb reach) and the actions; clear of a phone's home bar. */}
            <div
              data-detail-actions
              className="flex shrink-0 items-center gap-2 border-t border-white/8 bg-[#0a1220]/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-4 lg:px-8"
            >
              <button
                type="button"
                onClick={close}
                aria-label={`Close the ${item.title} details`}
                data-detail-close-bar
                className={`${control} h-11 w-11 border border-white/12 bg-white/4 sm:hidden`}
              >
                <FiX aria-hidden="true" className="h-5 w-5" />
              </button>
              <div className="min-w-0 flex-1">{parts.footer}</div>
            </div>
          </>
        ) : null}
      </dialog>
    </DetailsContext.Provider>
  )
}

function StepButton({ dir, to, onStep }: { dir: 'prev' | 'next'; to: { title: string } | null; onStep: () => void }) {
  if (!to) return <span className="h-10 w-10" />
  const Icon = dir === 'prev' ? FiChevronLeft : FiChevronRight
  return (
    <button
      type="button"
      onClick={onStep}
      aria-label={`${dir === 'prev' ? 'Previous' : 'Next'}: ${to.title}`}
      data-detail-step={dir}
      className={`${control} h-10 w-10`}
    >
      <Icon aria-hidden="true" className="h-5 w-5" />
    </button>
  )
}

/** A card's "Details" button: opens its build's detail. */
export function DetailButton({ slug, title, className }: { slug: string; title: string; className: string }) {
  const details = useContext(DetailsContext)
  const hydrated = useHydrated()
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      data-detail-open={slug}
      // Server-rendered: a click before hydration would be lost (as the waitlist's button).
      disabled={!hydrated}
      onClick={() => details?.open(slug)}
      className={className}
    >
      <FiMaximize2 aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
      Details<span className="sr-only"> of {title}</span>
    </button>
  )
}

/**
 * The card's clip as a way in too: a click anywhere on it opens the detail. Not a
 * second keyboard stop (the Details button is that), so it stays out of the tab
 * order and the accessibility tree.
 */
export function ClipCover({ slug }: { slug: string }) {
  const details = useContext(DetailsContext)
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden="true"
      data-detail-cover={slug}
      onClick={() => details?.open(slug)}
      className="group/cover absolute inset-0 cursor-zoom-in"
    >
      <span className="pointer-events-none absolute inset-0 bg-[#07101d]/0 transition-colors duration-200 group-hover/cover:bg-[#07101d]/10 motion-reduce:transition-none" />
    </button>
  )
}

export interface Scene {
  icon: HighlightIcon
  title: string
  detail?: string
  /** Its screenshot (16:10, like the clip), when there is one. */
  shot?: { src: string; alt: string }
}

/**
 * The detail's stage and the build's features, which drive it (owner, 2026-12-13,
 * "improve the ux ui of the detailed view"; picking an extension's tab changes its
 * panel the same way): the stage opens on the clip, large and looping, and
 * picking a feature that has a screenshot shows that screenshot in its place;
 * "Watch it in use" goes back to the clip. The clips are one take each, with no
 * marked scenes, so a feature shows its screenshot rather than a point in the
 * clip. A feature without a screenshot is plain text. Nothing but the clip's
 * poster loads until it is wanted: the clip only in view (ProjectTour), a
 * screenshot only once picked.
 *
 * From 1024px the stage takes the wide left column, top-aligned, with the
 * sentence and the features in a narrower one beside it; narrower, the features
 * run under the stage, and picking one brings the stage into view.
 */
export function DetailScenes({
  title,
  clip,
  scenes,
  intro,
  after,
}: {
  title: string
  clip: ProjectTourVideo
  scenes: Scene[]
  /** The build's sentence, over the features. */
  intro: React.ReactNode
  /** Under the features: the quieter ways in, on a phone. */
  after?: React.ReactNode
}) {
  // -1: the clip; else the index of the feature shown.
  const [shown, setShown] = useState(-1)
  const stage = useRef<HTMLDivElement>(null)
  const reduced = usePrefersReducedMotion()
  // Only a pointer that moves picks by hovering, so scrolling the list under a still pointer changes nothing.
  const pointer = useRef({ x: -1, y: -1 })
  const pick = (i: number, reveal: boolean) => {
    setShown(i)
    if (!reveal) return
    const box = stage.current?.getBoundingClientRect()
    if (box && (box.bottom < 80 || box.top > window.innerHeight * 0.4)) {
      stage.current?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' })
    }
  }
  const current = shown >= 0 ? scenes[shown] : null
  const row =
    'group/scene flex w-full items-start gap-3 rounded-xl px-2.5 py-2 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cyan-300 motion-reduce:transition-none'
  const chip = (on: boolean) =>
    `flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1 transition-colors duration-150 ${
      on
        ? 'bg-[rgb(var(--lab-from)/0.2)] text-[rgb(var(--lab-from))] ring-[rgb(var(--lab-from)/0.55)]'
        : 'bg-white/4 text-slate-300 ring-white/10 group-hover/scene:text-[rgb(var(--lab-from))]'
    }`
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:gap-8">
      {/* On a short screen (1024x600) the stage narrows until the whole clip fits between the header and the bar. */}
      <div className="min-w-0 lg:sticky lg:top-0 lg:mx-auto lg:w-full lg:max-w-[calc((100dvh-19.5rem)*1.6)] lg:self-start">
        <div ref={stage} className="scroll-mt-3" data-detail-stage={current ? `shot-${shown}` : 'clip'}>
          {current?.shot ? (
            <div className="relative aspect-16/10 overflow-hidden rounded-[1.1rem] border border-white/8 bg-[#07101d]">
              <Image src={current.shot.src} alt={current.shot.alt} fill sizes="(min-width: 1024px) 720px, 100vw" className="object-cover" data-detail-shot />
            </div>
          ) : (
            <ProjectTour title={title} tour={clip} noun="clip" className="w-full" frameClassName="rounded-[1.1rem] border border-white/8" sizes="(min-width: 1024px) 720px, 100vw" />
          )}
        </div>
        <p className="mt-2.5 min-h-[1.25rem] text-[0.8rem] leading-snug text-slate-400" aria-live="polite" data-detail-caption>
          {current ? current.title : `${title} in use`}
        </p>
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        {intro}
        <ul aria-label={`What ${title} does`} className="-mx-2.5 flex flex-col gap-0.5" data-detail-highlights>
          <li>
            <button
              type="button"
              aria-pressed={shown === -1}
              onClick={() => pick(-1, true)}
              onPointerMove={(e) => {
                if (e.pointerType !== 'mouse' || (e.clientX === pointer.current.x && e.clientY === pointer.current.y)) return
                pointer.current = { x: e.clientX, y: e.clientY }
                if (shown !== -1) pick(-1, false)
              }}
              className={`${row} ${shown === -1 ? 'bg-white/6' : 'hover:bg-white/4'}`}
              data-scene="clip"
            >
              <span aria-hidden="true" className={chip(shown === -1)}>
                <FiPlay className="h-3.5 w-3.5 translate-x-px" />
              </span>
              <span className="min-w-0">
                <span className="block text-[0.92rem] leading-snug font-semibold text-slate-100">Watch it in use</span>
                <span className="mt-0.5 block text-[0.84rem] leading-snug text-slate-400">The short clip</span>
              </span>
            </button>
          </li>
          {scenes.map((s, i) => {
            const Icon = HIGHLIGHT_ICONS[s.icon]
            const label = (
              <>
                <span aria-hidden="true" className={chip(shown === i)}>
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[0.92rem] leading-snug font-semibold text-slate-100">{s.title}</span>
                  {s.detail ? <span className="mt-0.5 block text-[0.84rem] leading-snug text-slate-400">{s.detail}</span> : null}
                </span>
              </>
            )
            return (
              <li key={s.title}>
                {s.shot ? (
                  <button
                    type="button"
                    aria-pressed={shown === i}
                    onClick={() => pick(i, true)}
                    onPointerMove={(e) => {
                      if (e.pointerType !== 'mouse' || (e.clientX === pointer.current.x && e.clientY === pointer.current.y)) return
                      pointer.current = { x: e.clientX, y: e.clientY }
                      if (shown !== i) pick(i, false)
                    }}
                    className={`${row} ${shown === i ? 'bg-white/6' : 'hover:bg-white/4'}`}
                    data-scene={i}
                  >
                    {label}
                  </button>
                ) : (
                  <div className={row} data-scene-text>
                    {label}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
        {after}
      </div>
    </div>
  )
}
