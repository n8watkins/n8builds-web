'use client'
import { useEffect } from 'react'

/**
 * How far the reader is through the post, as the CSS variable `--read` (0 to 1)
 * on the page: the phone's 2 px bar below reads it here, and the contents
 * rail's track reads it too. It writes the variable straight to the page (no
 * React state), at most once per frame, so scrolling never re-renders anything.
 */
export default function ReadingProgress({ targetId }: { targetId: string }) {
  useEffect(() => {
    const target = document.getElementById(targetId)
    const root = document.documentElement
    if (!target) return
    let frame = 0
    const update = () => {
      frame = 0
      const rect = target.getBoundingClientRect()
      const span = rect.height - window.innerHeight
      const read = span > 0 ? Math.min(1, Math.max(0, -rect.top / span)) : rect.bottom <= window.innerHeight ? 1 : 0
      root.style.setProperty('--read', read.toFixed(4))
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      if (frame) cancelAnimationFrame(frame)
      root.style.removeProperty('--read')
    }
  }, [targetId])

  // Phones only; from 1024 px the contents rail carries the progress track.
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-[68px] z-40 h-0.5 lg:hidden">
      <div className="h-full origin-left transform-[scaleX(var(--read,0))] bg-linear-to-r from-cyan-400 to-blue-500 will-change-transform" />
    </div>
  )
}
