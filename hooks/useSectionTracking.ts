import { useEffect } from 'react'
import { trackSectionView } from '@/lib/analytics'

/** The share that counts as seen: of the section, or of the screen for a section too long for that. */
const SEEN_SHARE = 0.3

/**
 * Whether a section counts as seen: 30% of it is on screen, or it fills 30% of the screen.
 * The second part is for long ones: a section several phone screens tall never has 30% of itself
 * on screen at once, so it was never counted.
 */
export function isSeen(
  entry: Pick<IntersectionObserverEntry, 'isIntersecting' | 'intersectionRatio' | 'intersectionRect' | 'rootBounds'>
): boolean {
  if (!entry.isIntersecting) return false
  if (entry.intersectionRatio >= SEEN_SHARE) return true
  return !!entry.rootBounds && entry.intersectionRect.height >= entry.rootBounds.height * SEEN_SHARE
}

/** A look at every hundredth of a section, 0 to 0.3, so a long one is measured as it fills the screen. */
const THRESHOLDS = Array.from({ length: 31 }, (_, i) => i / 100)

/**
 * Hook to track section views using Intersection Observer
 */
export const useSectionTracking = () => {
  useEffect(() => {
    const seen = new Set<string>()

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const { id } = entry.target
          // Only track each section once per page load
          if (!id || seen.has(id) || !isSeen(entry)) return
          seen.add(id)
          observer.unobserve(entry.target)
          trackSectionView(id)
        })
      },
      {
        threshold: THRESHOLDS,
        rootMargin: '-10% 0px -10% 0px', // Add some margin for better UX
      }
    )

    // Observe all sections with IDs
    const sections = document.querySelectorAll('section[id], div[id]')
    sections.forEach((section) => {
      if (section.id && section.id !== 'main-content') {
        observer.observe(section)
      }
    })

    return () => {
      observer.disconnect()
    }
  }, [])
}
