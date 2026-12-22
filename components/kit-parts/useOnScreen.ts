import { useEffect, useState, type RefObject } from 'react'
import { usePageVisible } from '@/hooks/usePageVisible'
import { latestEntry } from '@/lib/intersection'

/** False while the element is scrolled out of view or the tab is in the background, so its motion can hold still. */
export function useOnScreen(ref: RefObject<Element | null>): boolean {
  const [inView, setInView] = useState(true)
  const visible = usePageVisible()
  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver === 'undefined') return
    const seen = new IntersectionObserver((entries) => setInView(latestEntry(entries).isIntersecting))
    seen.observe(ref.current)
    return () => seen.disconnect()
  }, [ref])
  return inView && visible
}
