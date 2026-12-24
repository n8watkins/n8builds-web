'use client'
import { useEffect, useRef } from 'react'
import { keepsUp } from '@/lib/keepsUp'
import styles from './DriftingGlows.module.css'

/**
 * Where each glow sits, its color, and the second color that fades in and out
 * over it. Each drifts on its own loop length, delay and reach, so they never
 * move in step; the sideways reach is capped by the screen's width, so a phone
 * keeps them in view, and a negative delay starts one mid-loop. The last sits
 * beside the hero: the rest start below a phone's first screen.
 */
const GLOWS = [
  { at: 'left-[-10%] top-[6%] h-160 w-160', color: 'from-cyan-400/25', tint: 'from-indigo-500/30', time: '28s', delay: '-9s', x: 'min(26rem, 35vw)', y: '15rem' },
  { at: 'right-[-12%] top-[26%] h-152 w-152', color: 'from-blue-500/28', tint: 'from-teal-400/26', time: '34s', delay: '-21s', x: 'max(-28rem, -35vw)', y: '16rem' },
  { at: 'left-[12%] top-[46%] h-136 w-136', color: 'from-teal-400/22', tint: 'from-blue-500/30', time: '31s', delay: '-14s', x: 'min(28rem, 35vw)', y: '-15rem' },
  { at: 'right-[-8%] top-[66%] h-136 w-136', color: 'from-indigo-500/26', tint: 'from-cyan-400/22', time: '37s', delay: '-27s', x: 'max(-26rem, -35vw)', y: '-17rem' },
  { at: 'left-[8%] top-[86%] h-136 w-136', color: 'from-emerald-400/18', tint: 'from-sky-500/26', time: '29s', delay: '-4s', x: 'min(26rem, 35vw)', y: '14rem' },
  { at: 'right-[-20%] top-[-3%] h-136 w-136', color: 'from-blue-500/22', tint: 'from-teal-400/22', time: '26s', delay: '-12s', x: 'max(-22rem, -35vw)', y: '8rem' },
]

/** How often the page is checked before the glows stay still for good, and the wait in between. */
const LOOKS = 5
const LOOK_AGAIN_MS = 3000

/**
 * The homepage's moving background (owner, 2026-12-23: "some movement in the
 * background in general"; docs/DECISIONS.md "A moving background"): soft glows
 * that drift and shift color behind the page. They move only while the page
 * keeps up: checked before they start, and once more with them moving. On a
 * slow computer they stay where they are. components/HomeEffects.tsx mounts it.
 */
export default function DriftingGlows() {
  const layer = useRef<HTMLDivElement>(null)

  // A glow that is off screen holds still, so the page draws nothing it cannot show.
  useEffect(() => {
    if (!layer.current) return
    const sight = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) entry.target.toggleAttribute('data-offscreen', !entry.isIntersecting)
      },
      { rootMargin: '25% 0px' },
    )
    for (const glow of layer.current.children) sight.observe(glow)
    return () => sight.disconnect()
  }, [])

  useEffect(() => {
    const el = layer.current
    if (!el) return
    const stop = new AbortController()
    void (async () => {
      // The page is busiest as it loads, so a slow start gets a few more looks.
      for (let look = 1; !(await keepsUp(stop.signal)); look++) {
        if (look === LOOKS || stop.signal.aborted) return
        await new Promise((resolve) => setTimeout(resolve, LOOK_AGAIN_MS))
      }
      if (stop.signal.aborted) return
      el.toggleAttribute('data-moving', true)
      if (!(await keepsUp(stop.signal))) el.removeAttribute('data-moving')
    })()
    return () => stop.abort()
  }, [])

  return (
    <div
      ref={layer}
      aria-hidden
      data-ambient=""
      className={`${styles.layer} fade-in pointer-events-none absolute inset-0 z-0 overflow-hidden`}
      style={{ animationDuration: '0.8s' }}
    >
      {/* data-hold: play-state in the stylesheet decides, which a play() from lib/offscreenAnimations.ts would override for good. */}
      {GLOWS.map((glow) => (
        <div
          key={glow.at}
          data-hold="css"
          className={`absolute ${glow.at} scale-[1.6] bg-radial ${glow.color} ${styles.drift} to-transparent to-70%`}
          style={{
            ['--drift-time' as string]: glow.time,
            ['--drift-delay' as string]: glow.delay,
            ['--drift-x' as string]: glow.x,
            ['--drift-y' as string]: glow.y,
          }}
        >
          <span data-hold="css" className={`absolute inset-0 bg-radial ${glow.tint} ${styles.tint} to-transparent to-70%`} />
        </div>
      ))}
    </div>
  )
}
