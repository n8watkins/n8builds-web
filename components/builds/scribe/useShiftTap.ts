'use client'

import { useEffect, useEffectEvent, useState } from 'react'

/** The longest a tap of Shift takes, as in Scribe (TAP in its send_voice.rs). */
const TAP_MS = 400

/** Where Shift belongs to typing, or to a panel over the page. */
const TYPING = 'input, textarea, select, [contenteditable]:not([contenteditable="false"]), dialog, [role="dialog"]'

/**
 * Calls `onTap` for a tap of the keyboard's Shift, counted the way Scribe
 * counts one: down and up again within 0.4 seconds, with no other key or mouse
 * button in between. So Shift+Tab, a capital letter and Shift+click never
 * count.
 *
 * It only listens: no key is ever held back from the page or the browser.
 * `wanted` says, as Shift goes down, whether it is meant for this at all.
 * Returns whether such a Shift is down now, for the key drawn on the page.
 */
export function useShiftTap(wanted: () => boolean, onTap: () => void): boolean {
  const [down, setDown] = useState(false)
  const isWanted = useEffectEvent(wanted)
  const tapped = useEffectEvent(onTap)

  useEffect(() => {
    let since: number | null = null
    const drop = () => {
      since = null
      setDown(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat && e.key === 'Shift') return
      // Any other key, or the second Shift, makes it something else than a tap.
      if (e.key !== 'Shift' || since !== null) return drop()
      if (e.ctrlKey || e.altKey || e.metaKey) return
      if (e.target instanceof Element && e.target.closest(TYPING)) return
      if (!isWanted()) return
      since = e.timeStamp
      setDown(true)
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key !== 'Shift' || since === null) return
      const tap = e.timeStamp - since < TAP_MS
      drop()
      if (tap) tapped()
    }
    // Captured, so a part of the page that stops its keys can't turn Shift with another key into a tap.
    window.addEventListener('keydown', onKeyDown, true)
    window.addEventListener('keyup', onKeyUp, true)
    window.addEventListener('pointerdown', drop, true)
    window.addEventListener('wheel', drop, { capture: true, passive: true })
    window.addEventListener('blur', drop)
    return () => {
      window.removeEventListener('keydown', onKeyDown, true)
      window.removeEventListener('keyup', onKeyUp, true)
      window.removeEventListener('pointerdown', drop, true)
      window.removeEventListener('wheel', drop, true)
      window.removeEventListener('blur', drop)
    }
  }, [])

  return down
}
