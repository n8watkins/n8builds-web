'use client'

import { useEffect } from 'react'
import { outTarget } from '@/lib/actionCounts'

/**
 * Counts clicks on links to GitHub and LinkedIn, by part of the site: an anonymous daily number
 * with no cookie (app/api/count/route.ts). One listener on the document, so a link needs nothing
 * of its own; the beacon goes in the background and the link opens as it always did.
 */
export default function ClickCounts() {
  useEffect(() => {
    const count = (event: MouseEvent) => {
      // `click` is the main button and the keyboard; `auxclick` the others, of which only the middle one opens a link.
      if (event.type === 'auxclick' && event.button !== 1) return
      try {
        const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null
        const to = link && outTarget(link.hostname)
        if (to) navigator.sendBeacon?.('/api/count', JSON.stringify({ to, page: window.location.pathname }))
      } catch {
        // A count is never worth a click.
      }
    }
    document.addEventListener('click', count, { capture: true, passive: true })
    document.addEventListener('auxclick', count, { capture: true, passive: true })
    return () => {
      document.removeEventListener('click', count, { capture: true })
      document.removeEventListener('auxclick', count, { capture: true })
    }
  }, [])
  return null
}
