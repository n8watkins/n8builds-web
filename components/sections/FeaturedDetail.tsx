'use client'
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { FiMaximize2, FiX } from 'react-icons/fi'
import { useHydrated } from '@/hooks/useHydrated'
import { useClipTurns } from '@/components/sections/FeaturedProjectIslands'

/**
 * The slim Featured's detail view (owner, 2026-12-13: "a detailed modal view of
 * the featured content ... that matches the quality we get from the chrome
 * extensions"): one native modal <dialog> for the section, showing the picked
 * build's detail, which arrives rendered on the server (FeaturedDetailBody).
 *
 * A modal, not an inline panel like the extensions' tabs: the two cards sit side
 * by side, so a panel under them would open far from the card on a phone, and
 * the detail is richer than a card. The native dialog keeps focus inside it,
 * closes on Escape, on its close button and on a click on the backdrop, makes
 * the page behind it inert, and the page does not scroll (`html.modal-open`).
 * Focus goes back to whatever opened it, or to the build's Details button.
 *
 * Deep links: `#featured-<slug>` opens that build's detail, on arrival or on a
 * hash change, and opening one writes its hash into the address bar (replaced,
 * not pushed, so Back still leaves the page), ready to copy; closing clears it.
 * Each card's article carries the same id, so the page under a deep link
 * already sits at the card.
 *
 * Only the open detail is mounted, so a closed one loads no clip. While one is
 * open the cards' clips rest (no slot has the turn), and the turn goes back to
 * the build whose detail closes.
 */

export const DETAIL_HASH = '#featured-'

interface Details {
  open: (slug: string) => void
}
const DetailsContext = createContext<Details | null>(null)

export function FeaturedDetails({
  items,
  details,
  children,
}: {
  /** The builds, in the order of `details`. */
  items: { slug: string; title: string; slot: number }[]
  details: React.ReactNode[]
  children: React.ReactNode
}) {
  const [openSlug, setOpenSlug] = useState<string | null>(null)
  const ref = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  const turns = useClipTurns()
  const index = items.findIndex((item) => item.slug === openSlug)
  const item = index >= 0 ? items[index] : null

  const open = useCallback(
    (slug: string) => {
      if (!items.some((i) => i.slug === slug)) return
      opener.current = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null
      setOpenSlug(slug)
      const hash = `${DETAIL_HASH}${slug}`
      if (window.location.hash !== hash) {
        window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search + hash)
      }
    },
    [items],
  )

  // Arriving at, or moving to, #featured-<slug> opens it.
  useEffect(() => {
    const fromHash = () => {
      const { hash } = window.location
      if (hash.startsWith(DETAIL_HASH)) open(hash.slice(DETAIL_HASH.length))
    }
    fromHash()
    window.addEventListener('hashchange', fromHash)
    return () => window.removeEventListener('hashchange', fromHash)
  }, [open])

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const isOpen = openSlug !== null
    if (isOpen && !dialog.open) dialog.showModal()
    if (!isOpen && dialog.open) dialog.close()
    document.documentElement.classList.toggle('modal-open', isOpen)
    return () => document.documentElement.classList.remove('modal-open')
  }, [openSlug])

  // While a detail is open, no card's clip has the turn.
  useEffect(() => {
    if (openSlug !== null && turns && turns.active !== -1) turns.pick(-1)
  }, [openSlug, turns])

  const close = () => {
    if (openSlug === null) return
    const closing = item
    setOpenSlug(null)
    if (window.location.hash.startsWith(DETAIL_HASH)) {
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
    }
    if (closing) turns?.pick(closing.slot)
    // Back to what opened it; from the clip (not a keyboard stop) or a deep link, to the build's Details button.
    const back =
      opener.current?.isConnected && !opener.current.hasAttribute('data-detail-cover')
        ? opener.current
        : closing
          ? document.querySelector<HTMLElement>(`[data-detail-open="${closing.slug}"]`)
          : null
    opener.current = null
    // After the dialog has closed and the page is no longer inert.
    requestAnimationFrame(() => back?.focus())
  }

  return (
    <DetailsContext.Provider value={{ open }}>
      {children}
      <dialog
        ref={ref}
        aria-labelledby={item ? `featured-detail-${item.slug}-title` : undefined}
        data-featured-dialog={openSlug ?? undefined}
        onClose={close}
        // A click on the backdrop (the dialog element itself, around its content) closes it.
        onClick={(e) => {
          if (e.target === e.currentTarget) close()
        }}
        className="m-auto max-h-[calc(100dvh-1rem)] w-[min(64rem,calc(100vw-1rem))] overflow-y-auto overscroll-contain rounded-[1.5rem] border border-white/10 bg-[#0a1220] p-0 text-slate-200 shadow-2xl shadow-black/60 opacity-0 transition-[opacity,translate,display,overlay] duration-200 transition-discrete translate-y-2 open:translate-y-0 open:opacity-100 starting:open:translate-y-2 starting:open:opacity-0 backdrop:bg-black/70 backdrop:backdrop-blur-sm motion-reduce:transition-none sm:max-h-[calc(100dvh-3rem)]"
      >
        {item ? (
          <div className="relative">
            <button
              type="button"
              onClick={close}
              aria-label={`Close the ${item.title} details`}
              data-detail-close
              className="absolute top-3 right-3 z-10 flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/8 hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-cyan-300 sm:top-5 sm:right-5"
            >
              <FiX aria-hidden="true" className="h-5 w-5" />
            </button>
            {details[index]}
          </div>
        ) : null}
      </dialog>
    </DetailsContext.Provider>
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
