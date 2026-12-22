'use client'
import { useEffect, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { GLOWS } from '@/components/glows'
import { MY_TOOLS_HASH, MY_TOOLS_TARGET } from '@/lib/movedAnchors'
import { useSectionTracking } from '@/hooks/useSectionTracking'
import { useScrollTracking } from '@/hooks/useScrollTracking'
import { useHydrated } from '@/hooks/useHydrated'
import { pauseOffscreenAnimations } from '@/lib/offscreenAnimations'

/**
 * The homepage's script that belongs to no one section: section and scroll
 * analytics, the ambient color glows behind the page, holding off-screen
 * animations still, and sending an old /#my-tools link on to /loadout.
 */
export default function HomeEffects({
  glows,
}: {
  /** A preview's own glows in place of the still ones (components/DriftingGlows.tsx). */
  glows?: ReactNode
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
  return (
    glows ?? (
      <div aria-hidden className="fade-in pointer-events-none absolute inset-0 z-0 overflow-hidden" style={{ animationDuration: '0.8s' }}>
        {GLOWS.map((glow) => (
          <div key={glow.at} className={`absolute ${glow.at} scale-[1.6] bg-radial ${glow.color} to-transparent to-70%`} />
        ))}
      </div>
    )
  )
}
