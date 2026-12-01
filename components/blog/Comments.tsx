'use client'

import { useEffect, useRef } from 'react'
import { GISCUS } from '@/lib/comments'

// Start loading well before the section is on screen, so it is usually ready on arrival.
const LOAD_MARGIN = '800px 0px'

/**
 * The comments under a post. giscus's script (and its frame) is only requested once
 * the section is near the viewport, so a page load makes no third-party request.
 * The section reserves its height, so the page does not jump when the widget loads.
 */
export default function Comments() {
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = host.current
    if (!el) return
    const load = () => {
      if (el.querySelector('script')) return
      const script = document.createElement('script')
      script.src = `${GISCUS.origin}/client.js`
      script.async = true
      script.crossOrigin = 'anonymous'
      const attrs: Record<string, string> = {
        'data-repo': GISCUS.repo,
        'data-repo-id': GISCUS.repoId,
        'data-category': GISCUS.category,
        'data-category-id': GISCUS.categoryId,
        'data-mapping': GISCUS.mapping,
        'data-strict': '1',
        'data-reactions-enabled': '1',
        'data-emit-metadata': '0',
        'data-input-position': 'top',
        'data-theme': GISCUS.theme,
        'data-lang': GISCUS.lang,
        'data-loading': 'lazy',
      }
      for (const [k, v] of Object.entries(attrs)) script.setAttribute(k, v)
      el.appendChild(script)
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[entries.length - 1].isIntersecting) {
          observer.disconnect()
          load()
        }
      },
      { rootMargin: LOAD_MARGIN },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <section id="comments" aria-labelledby="comments-heading" className="mt-12 scroll-mt-24">
      <h2 id="comments-heading" className="mb-4 text-sm font-bold uppercase tracking-widest text-slate-450">
        Comments
      </h2>
      <div ref={host} data-comments className="min-h-72">
        <noscript>
          <p className="text-sm text-slate-400">Comments need JavaScript, and a GitHub account to write one.</p>
        </noscript>
      </div>
    </section>
  )
}
