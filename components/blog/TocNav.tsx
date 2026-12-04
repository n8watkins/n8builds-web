'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { FiChevronDown } from 'react-icons/fi'
import type { ContentsItem } from '@/lib/blog-toc'

/**
 * The heading the reader is in: the last one whose top has passed the
 * activation line (40% down the window), or the last one at the very end of
 * the page, where a short final section never reaches the line. Before any has
 * passed the line (the top of the page) it is the first entry: "TL;DR", which has
 * no element of its own, or "Introduction".
 */
function currentHeading(ids: string[]): string | null {
  const line = window.innerHeight * 0.4
  const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4
  let found: string | null = ids[0] ?? null
  for (const id of ids) {
    const el = document.getElementById(id)
    if (!el) continue
    if (el.getBoundingClientRect().top <= line) found = id
    else break
  }
  return atEnd && ids.length ? ids[ids.length - 1] : found
}

/**
 * Which heading is current. An IntersectionObserver over the headings (a band
 * under the fixed header) says when one crosses the line, so scrolling by
 * hand does no work per frame; the answer is always recomputed from where the
 * headings are, so a jump that skips headings (End key, fast fling, the
 * scrollbar) can't leave it stale. A trailing check 120 ms after the last
 * scroll event covers a jump that crossed no band. A click locks the
 * highlight on the clicked entry until its smooth scroll ends.
 */
function useActiveHeading(items: ContentsItem[]) {
  const ids = useMemo(() => items.map((i) => i.id), [items])
  const [active, setActive] = useState<string | null>(null)
  const lock = useRef<{ cancel: () => void } | null>(null)

  useEffect(() => {
    const sync = () => {
      if (!lock.current) setActive(currentHeading(ids))
    }
    const io = new IntersectionObserver(sync, { rootMargin: '-128px 0px -60% 0px' })
    for (const id of ids) {
      const el = document.getElementById(id)
      if (el) io.observe(el)
    }
    let trailing = 0
    const onScroll = () => {
      window.clearTimeout(trailing)
      trailing = window.setTimeout(sync, 120)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    sync()
    return () => {
      io.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      window.clearTimeout(trailing)
      lock.current?.cancel()
      lock.current = null
    }
  }, [ids])

  /** Keep the clicked entry highlighted until the scroll has settled (or 900 ms at most). */
  const hold = useCallback(
    (id: string) => {
      lock.current?.cancel()
      setActive(id)
      const cancel = () => {
        window.removeEventListener('scrollend', release)
        window.clearTimeout(timer)
      }
      const release = () => {
        cancel()
        lock.current = null
        setActive(currentHeading(ids) ?? id)
      }
      const timer = window.setTimeout(release, 900)
      window.addEventListener('scrollend', release)
      lock.current = { cancel }
    },
    [ids]
  )

  return { active, hold }
}

/** Jump to a section: smooth unless the reader prefers less motion, link in the address bar, focus moved there. */
function jumpTo(id: string, top = false) {
  if (top) {
    // The "TL;DR" entry: the very top of the page, with no hash, focus on the title.
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' })
    window.history.replaceState(null, '', window.location.pathname + window.location.search)
    const title = document.getElementById('post-title')
    title?.setAttribute('tabindex', '-1')
    title?.focus({ preventScroll: true })
    return
  }
  const el = document.getElementById(id)
  if (!el) return
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' })
  window.history.replaceState(null, '', `#${id}`)
  el.setAttribute('tabindex', '-1')
  el.focus({ preventScroll: true })
}

function Entries({
  items,
  active,
  onPick,
}: {
  items: ContentsItem[]
  active: string | null
  onPick: (item: ContentsItem) => void
}) {
  return (
    <ol className="m-0 list-none space-y-0.5 p-0">
      {items.map((item) => {
        const current = item.id === active
        return (
          <li key={item.id}>
            <a
              href={item.kind === 'top' ? '#' : `#${item.id}`}
              aria-current={current ? 'location' : undefined}
              onClick={(e) => {
                e.preventDefault()
                onPick(item)
              }}
              data-toc-id={item.id}
              className={`block rounded-md py-1.5 pr-2 text-sm leading-snug transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                item.level === 3 ? 'pl-6 text-[0.8125rem]' : 'pl-3'
              } ${current ? 'font-semibold text-cyan-300' : 'text-slate-400 hover:text-slate-100'}`}
            >
              {item.text}
            </a>
          </li>
        )
      })}
    </ol>
  )
}

/**
 * "On this page" for a post. `rail` is the sticky left column (from 1024 px):
 * a track beside the list fills as the post is read and the list scrolls
 * itself when taller than the window. `inline` is the phone's closed-by-default
 * disclosure under the post header.
 */
export default function TocNav({ items, variant }: { items: ContentsItem[]; variant: 'rail' | 'inline' }) {
  const { active, hold } = useActiveHeading(items)
  const listRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)

  // Keep the current entry visible inside a rail that scrolls.
  useEffect(() => {
    const box = listRef.current
    if (variant !== 'rail' || !box || !active) return
    const link = box.querySelector<HTMLElement>(`[data-toc-id="${CSS.escape(active)}"]`)
    if (!link) return
    const top = link.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop
    if (top < box.scrollTop + 8) box.scrollTop = Math.max(0, top - 8)
    else if (top + link.offsetHeight > box.scrollTop + box.clientHeight - 8) box.scrollTop = top + link.offsetHeight - box.clientHeight + 8
  }, [active, variant])

  const go = (item: ContentsItem) => {
    hold(item.id)
    // Closing the phone list shifts the page, so let that land before scrolling.
    flushSync(() => setOpen(false))
    jumpTo(item.id, item.kind === 'top')
  }

  if (items.length === 0) return null

  if (variant === 'inline') {
    const current = items.find((i) => i.id === active)
    return (
      <details
        open={open}
        onToggle={(e) => setOpen(e.currentTarget.open)}
        className="group mt-6 rounded-xl border border-white/10 bg-white/3 lg:hidden"
      >
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 [&::-webkit-details-marker]:hidden">
          <span className="shrink-0">On this page</span>
          {current && !open && <span className="min-w-0 flex-1 truncate font-normal text-cyan-300/90">{current.text}</span>}
          <FiChevronDown aria-hidden="true" className="ml-auto h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
        </summary>
        <nav aria-label="On this page" className="max-h-[60dvh] overflow-y-auto border-t border-white/8 px-2 py-2">
          <Entries items={items} active={active} onPick={go} />
        </nav>
      </details>
    )
  }

  return (
    <nav aria-label="On this page" className="flex max-h-[calc(100dvh-7.5rem)] flex-col">
      <p className="mb-3 mt-1.5 shrink-0 font-mono text-xs font-semibold tracking-wide text-slate-450">On this page</p>
      <div ref={listRef} className="min-h-0 overflow-y-auto overscroll-contain">
        <div className="relative pb-1 pl-px">
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-px bg-white/10" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-px origin-top bg-cyan-400 transform-[scaleY(var(--read,0))]"
          />
          <Entries items={items} active={active} onPick={go} />
        </div>
      </div>
    </nav>
  )
}
