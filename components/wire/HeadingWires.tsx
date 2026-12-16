'use client'
import { useEffect } from 'react'

/** The main sections' headings (The Lab, N8's Notions, People I follow, My Loadout), not the sub headers inside them. */
const CHIPS = '[data-wires] main span:not([data-part-icon]):has(> svg):has(+ h2)'

/**
 * Sends the hero's light once along each main section's heading as it scrolls into
 * view: round the icon, then down the wire under the title (wire.css draws
 * both). It only marks the heading's row, so the headings stay as they are.
 */
export default function HeadingWires() {
  useEffect(() => {
    const seen = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.setAttribute('data-wire', 'run')
          seen.unobserve(entry.target)
        }
      },
      // Once the heading is well inside the window, so the light is not spent at its edge.
      { rootMargin: '0px 0px -22% 0px' },
    )
    for (const chip of document.querySelectorAll(CHIPS)) if (chip.parentElement) seen.observe(chip.parentElement)
    return () => seen.disconnect()
  }, [])
  return null
}
