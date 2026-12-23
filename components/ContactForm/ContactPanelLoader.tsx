'use client'

import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react'
import { CONTACT_HASH, EARLY_TAP_ATTR, atContact, contactLink, dropInquiry, hashChangedToContact, isOurs, writeEntry } from '@/lib/contactPanel'
import { isContactPresetId, type ContactPresetId } from '@/lib/contactPresets'
import type { ContactPanelProps, ContactPreset } from './ContactPanel'
import { onPanelPart, panelPart, type LoadPanel } from './panelPart'

/**
 * The contact panel's trigger, on every page (app/layout.tsx). It is all a page
 * downloads up front: a few listeners, no form. The panel itself (the form, its
 * validation, Turnstile) is fetched when a contact link is first hovered,
 * focused or clicked, or on arrival at `#contact`, and stays mounted once open,
 * so what was typed survives closing and reopening it.
 *
 * Every link to `#contact` on the site opens it in place (lib/contactPanel.ts):
 * the navbar, the footer, the sidebar, the homepage's "Send me a message",
 * and `/?inquiry=<id>#contact` links, which also start the message
 * (lib/contactPresets.ts). A click with a modifier key (a new tab) is left alone.
 */

let loading: { part: LoadPanel; panel: ReturnType<LoadPanel> } | null = null
/** The panel this page shows (panelPart.ts): the site's own, or a preview's. */
const loadPanel = (): ReturnType<LoadPanel> => {
  const part = panelPart()
  if (loading?.part !== part) loading = { part, panel: part() }
  const mine = loading
  return mine.panel.then(
    // A preview page brought its own panel meanwhile: that one, then.
    (component) => (part === panelPart() ? component : loadPanel()),
    (error) => {
      // A failed load (a deploy since the page was opened) can be tried again.
      if (loading === mine) loading = null
      throw error
    }
  )
}

/** Tried once a session: a page whose panel chunk can't load reloads at `#contact` to get the new build. */
const RELOADED = 'contact-panel-reloaded'

export default function ContactPanelLoader() {
  const [Panel, setPanel] = useState<ComponentType<ContactPanelProps> | null>(null)
  const [open, setOpen] = useState(false)
  const [preset, setPreset] = useState<ContactPreset | null>(null)
  const opener = useRef<HTMLElement | null>(null)
  /** Counts the times the panel was asked to close (Back, its close button), so a slow chunk fetch does not open it after that. */
  const closes = useRef(0)

  /** Fetch the panel if needed, then show it (if the address still asks for it). */
  const show = useCallback((inquiry?: string | null) => {
    const asked = closes.current
    if (isContactPresetId(inquiry)) setPreset((p) => ({ id: inquiry as ContactPresetId, n: (p?.n ?? 0) + 1 }))
    loadPanel().then(
      (component) => {
        try {
          sessionStorage.removeItem(RELOADED)
        } catch {}
        setPanel(() => component)
        // Asked for when called, so not left to the address: Next's router can write its own
        // address (without `#contact`) back while the chunk loads, e.g. when it finishes hydrating
        // after a hash arrival under load. Only a close since then cancels it.
        if (closes.current !== asked) return
        // Put the hash back if the router took it, so closing and Back behave as for any open panel.
        if (!atContact()) writeEntry('replace', true)
        setOpen(true)
      },
      () => {
        try {
          if (sessionStorage.getItem(RELOADED)) return
          sessionStorage.setItem(RELOADED, '1')
        } catch {
          return
        }
        window.location.reload()
      }
    )
  }, [])

  const close = useCallback(() => {
    closes.current++
    setOpen(false)
    if (!atContact()) return
    if (isOurs()) window.history.back()
    else writeEntry('replace', false)
  }, [])

  // A preview page came or went: its panel gives way to the other one.
  useEffect(
    () =>
      onPanelPart(() => {
        setPanel(null)
        setOpen(false)
        if (atContact()) show()
      }),
    [show]
  )

  useEffect(() => {
    // A click on a link to the panel opens it in place. Capture phase on the
    // window, so it runs before the link's own handlers (next/link and the
    // navbar's section scroll both leave a prevented click alone).
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const hit = contactLink(e.target)
      if (!hit) return
      e.preventDefault()
      opener.current = hit.link
      if (!atContact()) writeEntry('push', true)
      show(hit.inquiry)
    }
    // Hovering or focusing a contact link fetches the panel, so it opens at once.
    const onIntent = (e: Event) => {
      if (contactLink(e.target)) loadPanel().catch(() => {})
    }
    // Back and Forward, and a typed or pre-hydration `#contact`, decide too.
    const sync = () => {
      if (atContact()) {
        // A hash link the click handler did not see: mark its entry, so closing steps back off it.
        if (!isOurs()) writeEntry('replace', true)
        show()
      } else {
        closes.current++
        setOpen(false)
      }
    }
    window.addEventListener('click', onClick, true)
    window.addEventListener('pointerover', onIntent, { capture: true, passive: true })
    window.addEventListener('focusin', onIntent, true)
    // A hash change to `#contact` counts even if the router wrote the old address back before
    // this ran (hashchange is delivered late; hydrating under load can undo the hash first).
    const onHashChange = (e: HashChangeEvent) => {
      if (hashChangedToContact(e) && !atContact()) writeEntry('replace', true)
      sync()
    }
    window.addEventListener('popstate', sync)
    window.addEventListener('hashchange', onHashChange)
    // Listening: a click from here on opens the panel in place (the tests wait for it).
    document.documentElement.dataset.contactReady = ''

    // Arrival: `#contact`, or a preset link (`?inquiry=<id>`, with or without the hash).
    const inquiry = new URLSearchParams(window.location.search).get('inquiry')
    // A tap before hydration, noted by the head script (EARLY_TAP_SCRIPT): read once.
    const root = document.documentElement
    const early = root.hasAttribute(EARLY_TAP_ATTR)
    root.removeAttribute(EARLY_TAP_ATTR)
    if (atContact() || early || isContactPresetId(inquiry)) {
      dropInquiry()
      // A preset link without the hash (`/?inquiry=<id>`), or a tap the router's hydration undid, opens the panel too.
      if (!atContact()) window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search + CONTACT_HASH)
      // Read once on arrival, from the address bar: setting state here is the point.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      show(inquiry)
      // The arrival entry becomes the page itself, with the panel's own entry over
      // it, so Back closes the panel. Only once the router has written its state
      // into the entry: an entry without it makes the router reload the page when
      // Back reaches it.
      let tries = 0
      const restructure = () => {
        const state = window.history.state as Record<string, unknown> | null
        if (!state?.__NA && tries++ < 120) {
          requestAnimationFrame(restructure)
          return
        }
        // Not if the panel was closed meanwhile, or a click already pushed its entry.
        if (!atContact() || isOurs() || !state?.__NA) return
        writeEntry('replace', false)
        writeEntry('push', true)
      }
      restructure()
    }

    return () => {
      window.removeEventListener('click', onClick, true)
      window.removeEventListener('pointerover', onIntent, true)
      window.removeEventListener('focusin', onIntent, true)
      window.removeEventListener('popstate', sync)
      window.removeEventListener('hashchange', onHashChange)
      delete document.documentElement.dataset.contactReady
    }
  }, [show])

  if (!Panel) return null
  return <Panel open={open} onClose={close} preset={preset} opener={opener} />
}
