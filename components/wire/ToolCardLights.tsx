'use client'
import { useEffect } from 'react'

/** The dev tool cards (BuiltToolCard), each in a list item that stays put while its card lifts. */
const CARDS = '[data-wires] li > article[data-tool-card]'

/**
 * Sends one light round a dev tool's card, from its icon, and has the icon
 * answer: the key turns, the tag swings, the needle jumps, the clapper claps
 * (wire.css draws all of it). It plays for a pointer, a keyboard or a tap; on
 * a touch screen, where nothing hovers, also once as the card is scrolled to.
 */
export default function ToolCardLights() {
  useEffect(() => {
    const stop = new AbortController()
    const on = { signal: stop.signal }
    const play = (card: HTMLElement) => {
      card.removeAttribute('data-lit')
      void card.offsetWidth // start over if it is still playing
      card.setAttribute('data-lit', '')
    }
    const cards = [...document.querySelectorAll<HTMLElement>(CARDS)]
    const seen = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          play(entry.target as HTMLElement)
          seen.unobserve(entry.target)
        }
      },
      { rootMargin: '-25% 0px -35% 0px' },
    )
    for (const card of cards) {
      const place = card.parentElement!
      place.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && play(card), on)
      place.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && card.removeAttribute('data-lit'), on)
      place.addEventListener('click', () => !matchMedia('(hover: hover)').matches && play(card), on)
      place.addEventListener('focusin', (e) => (e.target as Element).matches(':focus-visible') && !card.hasAttribute('data-lit') && play(card), on)
      place.addEventListener('focusout', (e) => !place.contains(e.relatedTarget as Node | null) && card.removeAttribute('data-lit'), on)
      // A touch card settles once its light has gone round.
      card.addEventListener('animationend', (e) => e.animationName === 'card-light' && !matchMedia('(hover: hover)').matches && card.removeAttribute('data-lit'), on)
      if (!matchMedia('(hover: hover)').matches) seen.observe(card)
    }
    return () => {
      stop.abort()
      seen.disconnect()
      for (const card of cards) card.removeAttribute('data-lit')
    }
  }, [])
  return null
}
