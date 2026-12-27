'use client'

import React, { useEffect, useRef, type RefObject } from 'react'
import Image from 'next/image'
import { FiX } from 'react-icons/fi'
import ContactForm from '@/components/ContactForm'
import { ContactFormErrorBoundary } from '@/components/ContactFormErrorBoundary'
import { SOCIALS, STREAMING_LABELS, type Social } from '@/data/socials'
import type { ContactPresetId } from '@/lib/contactPresets'
import { lockPageScroll } from '@/lib/pageScrollLock'
import { refHref } from '@/lib/referrals'
import { TECH_FOR_PROS } from '@/lib/techForPros'
import styles from './ContactPanel.module.css'

/** A preset to start the message with; `n` changes on every request, so the same preset can apply again. */
export type ContactPreset = { id: ContactPresetId; n: number }

export interface ContactPanelProps {
  open: boolean
  /** Escape, the close button or a press on the dimmed page: the loader updates the state and the address. */
  onClose: () => void
  preset: ContactPreset | null
  /** The link that opened it, where focus goes back on closing. */
  opener: RefObject<HTMLElement | null>
}

const LINK =
  'text-cyan-400 underline decoration-cyan-400/40 underline-offset-2 transition-colors hover:text-cyan-300 hover:decoration-cyan-300'

// The streaming links come from the socials list, so a hidden link (enabled: false in
// data/socials.ts, or STREAMING_SHOWN false) drops out of the sentence, and with none the line goes.
const stream = SOCIALS.filter((s) => STREAMING_LABELS.includes(s.label))

/** "A", "A and B": inline links to some of the socials. */
const SocialLinks = ({ links }: { links: Social[] }) => (
  <>
    {links.map((s, i) => (
      <React.Fragment key={s.label}>
        {i > 0 && (i === links.length - 1 ? ' and ' : ', ')}
        <a href={s.href} target="_blank" rel="noopener noreferrer" className={LINK}>
          {s.label}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </React.Fragment>
    ))}
  </>
)

/**
 * The contact panel (owner, 2026-12-16), loaded by ContactPanelLoader when
 * first wanted: the homepage's old contact card in a native modal <dialog>,
 * in the site's navy and cyan, in the middle of the page (rising from the
 * bottom on a phone; ContactPanel.module.css). `roomy` (app/globals.css) is a
 * window with room for its full spacing; others get the phone's.
 *
 * The dialog keeps focus inside, closes on Escape, its close button and a
 * press on the dimmed page, and makes the page behind inert; the page does not
 * scroll (`html.modal-open`). Opening focuses the Name field, or on a touch
 * screen the heading, so the keyboard stays down until a field is tapped;
 * closing returns focus to the link that opened it. The form is the site's
 * one contact form (components/ContactForm), kept mounted while closed.
 */
export default function ContactPanel({ open, onClose, preset, opener }: ContactPanelProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const wasOpen = useRef(false)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      const touch = window.matchMedia('(pointer: coarse)').matches
      const name = dialog.querySelector<HTMLInputElement>('#contact-form input[name="name"]')
      // While a send is on its way, or has just gone out, the fields are covered and take no focus.
      ;(touch || !name || name.closest('[inert]') ? heading.current : name)?.focus({ preventScroll: true })
    }
    if (!open && dialog.open) dialog.close()
    lockPageScroll(open)
    if (!open && wasOpen.current) {
      const back = opener.current
      // After the dialog has closed and the page is no longer inert.
      requestAnimationFrame(() => {
        if (back?.isConnected) back.focus({ preventScroll: true })
      })
    }
    wasOpen.current = open
  }, [open, opener])
  useEffect(() => () => lockPageScroll(false), [])

  // On a phone, the sheet rides on top of the on-screen keyboard: the visual
  // viewport says how much of the screen the keyboard covers.
  useEffect(() => {
    const dialog = ref.current
    const viewport = window.visualViewport
    if (!open || !dialog || !viewport) return
    const update = () => {
      const covered = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
      dialog.style.setProperty('--kb', `${Math.round(covered)}px`)
      dialog.style.setProperty('--vvh', `${Math.round(viewport.height)}px`)
      // Keep the field being typed in on screen once the sheet has moved.
      const field = document.activeElement
      if (covered > 0 && field instanceof HTMLElement && dialog.contains(field) && field.matches('input, textarea')) {
        requestAnimationFrame(() => field.scrollIntoView({ block: 'nearest' }))
      }
    }
    update()
    viewport.addEventListener('resize', update)
    viewport.addEventListener('scroll', update)
    return () => {
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
    }
  }, [open])

  // A press that starts and ends on the dimmed page closes it; dragging out of a field does not.
  const outside = useRef(false)
  const isOutside = (e: React.PointerEvent | React.MouseEvent) => {
    const box = e.currentTarget.getBoundingClientRect()
    return (
      e.target === e.currentTarget &&
      (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
    )
  }

  return (
    <dialog
      ref={ref}
      id="contact-panel"
      aria-labelledby="contact-panel-title"
      className={styles.panel}
      // Escape: the dialog closes itself; the state and the address follow.
      onClose={() => {
        if (open) onClose()
      }}
      onPointerDown={(e) => {
        outside.current = isOutside(e)
      }}
      onClick={(e) => {
        if (outside.current && isOutside(e)) onClose()
      }}
    >
      {/* The old card's accent line, across the panel's top. */}
      <div aria-hidden className="h-1 bg-linear-to-r from-cyan-400 via-blue-500 to-cyan-400" />

      {/* Who it goes to, and close, pinned while the panel scrolls. */}
      <div data-panel-header className="sticky top-0 z-30 flex items-center gap-2.5 border-b border-white/8 bg-[#08152a]/95 px-5 py-2 backdrop-blur-sm sm:px-7 roomy:py-3">
        <div className="relative h-10 w-10 shrink-0">
          <Image
            src="/hero/portrait.jpg"
            alt=""
            fill
            sizes="40px"
            className="rounded-xl object-cover ring-1 ring-white/15"
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold text-slate-50">Nathan &quot;n8&quot; Watkins</p>
          <p className="truncate font-mono text-xs text-cyan-400 max-[359px]:text-[11px]">building software in public</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-300 transition-colors hover:bg-white/8 hover:text-white focus-visible:focus-ring"
        >
          <FiX aria-hidden="true" className="h-5 w-5" />
        </button>
      </div>

      {/* It has to fit without scrolling (owner, 2026-12-17, on a phone): the heading is smaller and the intro is left out there, and in a window under 41rem tall. */}
      <div className="px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-7 roomy:pt-6 roomy:pb-6">
        <div className="@container">
          {/* One line at every width (owner, 2026-12-22): 20px, or as much as the panel has room for. */}
          <h2
            ref={heading}
            id="contact-panel-title"
            tabIndex={-1}
            className="text-[min(1.25rem,4.95cqi)] leading-tight font-extrabold tracking-tight whitespace-nowrap text-slate-50 focus:outline-none"
          >
            Want to work together or{' '}
            <span className="bg-linear-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">follow the build?</span>
          </h2>
        </div>
        <div className="mt-3 hidden flex-col gap-1.5 text-[15px] leading-relaxed text-muted-blue sm:[@media(min-height:41rem)]:flex">
          {/* The form's foot carries the email address ("Or email me at"). */}
          <p>This goes straight to my inbox.</p>
          <p>
            Need technical help with your business?{' '}
            <a href={refHref('techforpros', 'footer')} target="_blank" rel="noopener noreferrer" className={LINK}>
              {TECH_FOR_PROS.name}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>{' '}
            can help.
          </p>
          {stream.length > 0 && (
            <p>
              Watch me build live on <SocialLinks links={stream} />.
            </p>
          )}
        </div>

        <div className="@container mt-3 roomy:mt-5">
          <ContactFormErrorBoundary>
            <ContactForm preset={preset} />
          </ContactFormErrorBoundary>
          <p className="mt-2 flex roomy:mt-4 items-center justify-center gap-1 text-xs text-slate-450 select-none">
            <span aria-hidden="true">🛡️</span>
            <span>Protected by Cloudflare Turnstile</span>
          </p>
        </div>
      </div>
    </dialog>
  )
}
