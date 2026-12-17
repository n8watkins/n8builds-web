'use client'
import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { MY_TOOLS_HASH, MY_TOOLS_TARGET } from '@/lib/movedAnchors'
import { useSectionTracking } from '@/hooks/useSectionTracking'
import { useScrollTracking } from '@/hooks/useScrollTracking'
import { useHydrated } from '@/hooks/useHydrated'
import { pauseOffscreenAnimations } from '@/lib/offscreenAnimations'
import styles from './HomeEffects.module.css'

/**
 * The homepage's script that belongs to no one section: section and scroll
 * analytics, the ambient color glows behind the page, holding off-screen
 * animations still, and sending an old /#my-tools link on to /loadout.
 */
export default function HomeEffects({
  ambient = false,
}: {
  /** The preview's drifting glows (owner, 2026-12-13): the same glows, moving slowly. */
  ambient?: boolean
} = {}) {
  useSectionTracking()
  useScrollTracking()
  const hydrated = useHydrated()
  const router = useRouter()

  // Looping animations off screen hold still, so the long page leaves the main
  // thread free for the visitor's next tap (lib/offscreenAnimations.ts).
  useEffect(() => pauseOffscreenAnimations(), [])

  // A client-side arrival at /#my-tools (the root layout's script handles a full load).
  useEffect(() => {
    if (window.location.hash === MY_TOOLS_HASH) router.replace(MY_TOOLS_TARGET)
  }, [router])

  // Ambient color shift - soft glows so the page isn't one flat color. They
  // sit at percentages of the page height, so they mount only after
  // hydration: while a slow device is still painting the streamed page, the
  // page grows and they would slide down (a layout shift).
  if (!hydrated) return null
  return <Glows ambient={ambient} />
}

/**
 * Each glow's drift in the `ambient` preview: its own loop length, delay and
 * reach, so they never move in step. Negative delays start them mid-loop.
 */
const DRIFTS = [
  { time: '46s', delay: '-9s', x: '16rem', y: '9rem' },
  { time: '58s', delay: '-31s', x: '-18rem', y: '10rem' },
  { time: '52s', delay: '-18s', x: '18rem', y: '-9rem' },
  { time: '64s', delay: '-40s', x: '-16rem', y: '-11rem' },
  { time: '50s', delay: '-4s', x: '16rem', y: '9rem' },
]

/** Where each glow sits, and its color: still on `/`, a little brighter when it drifts, so the movement reads. */
const GLOWS = [
  { at: 'left-[-10%] top-[6%] h-160 w-160', still: 'from-cyan-500/10', drifting: 'from-cyan-500/15' },
  { at: 'right-[-12%] top-[26%] h-152 w-152', still: 'from-blue-600/11', drifting: 'from-blue-600/16' },
  { at: 'left-[12%] top-[46%] h-136 w-136', still: 'from-teal-500/9', drifting: 'from-teal-500/14' },
  { at: 'right-[-8%] top-[66%] h-136 w-136', still: 'from-indigo-600/9', drifting: 'from-indigo-600/14' },
  { at: 'left-[8%] top-[86%] h-136 w-136', still: 'from-emerald-500/[0.07]', drifting: 'from-emerald-500/11' },
]

function Glows({ ambient }: { ambient: boolean }) {
  const layer = useRef<HTMLDivElement>(null)

  // A drifting glow that is off screen holds still, so the page draws nothing it cannot show.
  useEffect(() => {
    if (!ambient || !layer.current) return
    const sight = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) entry.target.toggleAttribute('data-offscreen', !entry.isIntersecting)
      },
      { rootMargin: '25% 0px' },
    )
    for (const glow of layer.current.children) sight.observe(glow)
    return () => sight.disconnect()
  }, [ambient])

  return (
    <div
      ref={layer}
      aria-hidden
      data-ambient={ambient ? '' : undefined}
      className="fade-in pointer-events-none absolute inset-0 z-0 overflow-hidden"
      style={{ animationDuration: '0.8s' }}
    >
      {GLOWS.map((glow, i) => (
        <div
          key={glow.at}
          className={`absolute ${glow.at} scale-[1.6] bg-radial ${ambient ? `${glow.drifting} ${styles.drift}` : glow.still} to-transparent to-70%`}
          style={
            ambient
              ? {
                  ['--drift-time' as string]: DRIFTS[i].time,
                  ['--drift-delay' as string]: DRIFTS[i].delay,
                  ['--drift-x' as string]: DRIFTS[i].x,
                  ['--drift-y' as string]: DRIFTS[i].y,
                }
              : undefined
          }
        />
      ))}
    </div>
  )
}
