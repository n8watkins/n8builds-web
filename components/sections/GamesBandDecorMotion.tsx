'use client'
import { useEffect } from 'react'

/**
 * Lets the games band's decoration bob only while the band is on screen: sets
 * `data-decor-run` on the band (by its id) while any of it is in view, and takes it
 * off once it scrolls away, so nothing off screen keeps animating. Renders nothing.
 */
export default function GamesBandDecorMotion({ bandId }: { bandId: string }) {
  useEffect(() => {
    const band = document.getElementById(bandId)
    if (!band || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([entry]) => band.toggleAttribute('data-decor-run', entry.isIntersecting))
    io.observe(band)
    return () => {
      io.disconnect()
      band.removeAttribute('data-decor-run')
    }
  }, [bandId])
  return null
}
