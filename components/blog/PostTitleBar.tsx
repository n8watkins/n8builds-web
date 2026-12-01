'use client'
import { useEffect, useRef, useState } from 'react'
import { FiCheck, FiLink } from 'react-icons/fi'
import { copyText } from '@/lib/copy-text'

/** The fixed navbar's height. The bar sits right under it. */
const NAVBAR_PX = 68

/**
 * A slim bar under the navbar that appears once the post's title has scrolled
 * out of view, so the reader always knows which note they are in (owner,
 * 2026-12-01: "like a secondary nav bar"). Clicking the title goes back to the
 * top; a small button copies the link. Its bottom edge is the reading-progress
 * line.
 *
 * It also writes how far the reader is through the post as the CSS variable
 * `--read` (0 to 1) on the page, which the contents rail's track reads. It
 * writes straight to the page (no React state), at most once per frame, so
 * scrolling never re-renders anything.
 */
export default function PostTitleBar({
  targetId,
  titleId,
  title,
  url,
}: {
  /** The article, whose height the progress is measured against. */
  targetId: string
  /** The post's h1: the bar shows while it is out of view. */
  titleId: string
  title: string
  url: string
}) {
  const [shown, setShown] = useState(false)
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')
  const timer = useRef(0)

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

  useEffect(() => {
    const heading = document.getElementById(titleId)
    if (!heading) return
    // Shown once the heading is above the navbar's bottom edge (not merely off
    // screen below, which is the top of the page).
    const io = new IntersectionObserver(
      ([entry]) => setShown(!entry.isIntersecting && entry.boundingClientRect.top < NAVBAR_PX),
      { rootMargin: `-${NAVBAR_PX}px 0px 0px 0px` },
    )
    io.observe(heading)
    return () => io.disconnect()
  }, [titleId])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const toTop = () => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' })
  }
  const copy = async () => {
    setCopied((await copyText(url)) ? 'copied' : 'failed')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopied('idle'), 2500)
  }

  return (
    <div
      data-post-title-bar
      data-shown={shown}
      // Hidden (not just transparent) until shown, so its buttons are not in the tab order.
      inert={!shown}
      className={`fixed inset-x-0 top-[68px] z-30 border-b border-white/[0.07] bg-darkBlue/97 backdrop-blur-2xl transition-[opacity,translate,visibility] duration-200 motion-reduce:transition-none ${
        shown ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-1.5 opacity-0'
      }`}
    >
      <div className="mx-auto flex h-11 max-w-site items-center gap-2 px-5 sm:px-8">
        <button
          type="button"
          onClick={toTop}
          aria-label={`${title}, back to top`}
          className="min-w-0 flex-1 truncate rounded-md py-2 text-left text-sm font-semibold text-slate-100 transition-colors hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          {title}
        </button>
        <button
          type="button"
          onClick={copy}
          aria-label={copied === 'copied' ? 'Link copied' : copied === 'failed' ? "Couldn't copy the link" : 'Copy link to this note'}
          className="-mr-2.5 flex size-11 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          {copied === 'copied' ? <FiCheck className="h-4 w-4 text-emerald-400" /> : <FiLink className="h-4 w-4" />}
          <span className="sr-only" aria-live="polite">
            {copied === 'copied' ? 'Link copied' : ''}
          </span>
        </button>
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-[-1px] h-0.5">
        <div className="h-full origin-left transform-[scaleX(var(--read,0))] bg-linear-to-r from-cyan-400 to-blue-500 will-change-transform" />
      </div>
    </div>
  )
}
