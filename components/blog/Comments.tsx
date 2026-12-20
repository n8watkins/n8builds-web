'use client'

import { useEffect, useRef, useState } from 'react'
import { GISCUS } from '@/lib/comments'

// Start loading well before the section is on screen, so it is usually ready on arrival.
const LOAD_MARGIN = '800px 0px'

/**
 * The comments under a post. giscus's script (and its frame) is only requested once
 * the section is near the viewport, so a page load makes no third-party request.
 * The section reserves its height, so the page does not jump when the widget loads,
 * and shows the quiet shape of giscus's own layout (reactions, the comment box, the
 * count) in that space until giscus's frame has loaded.
 */
export default function Comments() {
  const host = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const el = host.current
    if (!el) return
    const load = () => {
      if (el.querySelector('script')) return
      const script = document.createElement('script')
      script.src = `${GISCUS.origin}/client.js`
      script.async = true
      script.crossOrigin = 'anonymous'
      // Blocked or offline: say so instead of a placeholder that never ends.
      script.onerror = () => setFailed(true)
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
      <div ref={host} data-comments className="group/comments relative min-h-72">
        {/*
          Laid over the reserved space, so it moves nothing. giscus puts its frame in
          this box with the class giscus-frame--loading (and opacity 0) and drops the
          class once the frame has loaded; the placeholder goes at that moment, with no
          script of ours watching for it. Not shown without JavaScript (noscript says why).
        */}
        <div
          role="status"
          data-comments-placeholder={failed ? 'failed' : 'loading'}
          className="pointer-events-none absolute inset-x-0 top-0 hidden max-h-72 overflow-hidden group-has-[.giscus-frame:not(.giscus-frame--loading)]/comments:hidden! [@media(scripting:enabled)]:block"
        >
          {failed ? (
            <p className="text-sm text-slate-400">Comments couldn&apos;t load right now. Try again later.</p>
          ) : (
            <>
              <span className="sr-only">Loading comments…</span>
              {/* giscus's own order: the reactions, centred; the count; the comment box. */}
              <div aria-hidden="true" className="motion-safe:animate-pulse">
                <div className="flex flex-col items-center gap-3 pt-2">
                  <span className="h-4 w-28 rounded-full bg-white/6" />
                  <span className="h-8 w-8 rounded-full border border-white/8" />
                </div>
                <span className="mt-7 block h-4 w-28 rounded-full bg-white/6" />
                <div className="mt-5 rounded-md border border-white/8">
                  <div className="flex items-end gap-4 border-b border-white/8 px-2 pt-2">
                    <span className="flex h-9 w-17 items-center justify-center rounded-t-md border border-b-0 border-white/8">
                      <span className="h-3 w-9 rounded-full bg-white/6" />
                    </span>
                    <span className="mb-3 h-3 w-12 rounded-full bg-white/4" />
                  </div>
                  <div className="m-2 flex h-24 items-center justify-center rounded-md border border-white/8">
                    <span className="text-sm text-slate-450">Loading comments…</span>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
        <noscript>
          <p className="text-sm text-slate-400">Comments need JavaScript, and a GitHub account to write one.</p>
        </noscript>
      </div>
    </section>
  )
}
