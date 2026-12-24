'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import DriftingGlows from '@/components/DriftingGlows'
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
export default function HomeEffects() {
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

  // Soft glows that drift, so the page isn't one flat color. They sit at
  // percentages of the page height, so they mount only after hydration: while
  // a slow device is still painting the streamed page, the page grows and they
  // would slide down (a layout shift).
  return hydrated ? <DriftingGlows /> : null
}
