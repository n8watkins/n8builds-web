'use client'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { FiSearch, FiX } from 'react-icons/fi'
import PostCard from '@/components/blog/PostCard'
import FadeIn from '@/components/ui/FadeIn'
import Reveal from '@/components/ui/Reveal'
import type { Post } from '@/lib/sanity'
import { matchesQuery } from '@/lib/blog-search'
import { useHydrated } from '@/hooks/useHydrated'

/**
 * The notes on /blog: a search box, topic chips and the cards.
 *
 * Search runs in the browser (owner, 2026-12-13: "N8's Notions should have
 * searching"). Every post's card data (title, excerpt, topics, tags) is already
 * in the page for the cards, and there are a handful of posts, so filtering as
 * you type costs nothing and needs no request; a server query would only add a
 * round trip per keystroke. Revisit if the list ever grows past a few hundred.
 *
 * The query and the topic live in the address (`?q=`, `?topic=`), so a search can
 * be shared or reloaded. Without JavaScript the server's full list shows, and the
 * box is a plain GET form that reloads the same full list.
 */
export default function NotionsList({ posts }: { posts: Post[] }) {
  const [active, setActive] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const inputId = useId()
  const input = useRef<HTMLInputElement>(null)
  const hydrated = useHydrated()

  // Read the address once on load (not useSearchParams, which would make the
  // page client-rendered up to a Suspense boundary and drop the server list).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const q = params.get('q') ?? ''
    const topic = params.get('topic')
    /* eslint-disable react-hooks/set-state-in-effect -- one read of the address after hydration */
    if (q) setQuery(q)
    if (topic) setActive(topic)
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [])

  // Keep the address in step, without adding a history entry per keystroke.
  const synced = useRef(false)
  useEffect(() => {
    if (!synced.current) {
      synced.current = true
      return
    }
    const url = new URL(window.location.href)
    const q = query.trim()
    if (q) url.searchParams.set('q', q)
    else url.searchParams.delete('q')
    if (active) url.searchParams.set('topic', active)
    else url.searchParams.delete('topic')
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
  }, [query, active])

  const topics = useMemo(() => {
    const set = new Set<string>()
    posts.forEach((p) => p.topics?.forEach((t) => set.add(t)))
    return Array.from(set).sort()
  }, [posts])

  const visible = useMemo(
    () => posts.filter((p) => (!active || p.topics?.includes(active)) && matchesQuery(p, query)),
    [active, query, posts]
  )

  const searching = query.trim() !== ''
  const filtered = searching || active !== null
  const clear = () => {
    setQuery('')
    setActive(null)
    input.current?.focus()
  }

  return (
    <>
      <FadeIn delay={0.05} className="mt-8 flex flex-col gap-4">
        {/* A real form: without JavaScript, Enter loads /blog?q=... (the full list). */}
        <form
          role="search"
          action="/blog"
          method="get"
          onSubmit={(e) => e.preventDefault()}
          data-hydrated={hydrated || undefined}
          className="relative max-w-xl"
        >
          <label htmlFor={inputId} className="sr-only">
            Search notes
          </label>
          <FiSearch aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            ref={input}
            id={inputId}
            type="search"
            name="q"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && query) {
                e.preventDefault()
                setQuery('')
              }
            }}
            placeholder="Search notes"
            autoComplete="off"
            enterKeyHint="search"
            data-notes-search
            className="h-12 w-full rounded-xl border border-white/12 bg-white/4 pl-11 pr-11 text-base text-slate-100 placeholder-slate-400 transition-colors hover:border-white/20 focus:border-transparent focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                input.current?.focus()
              }}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/8 hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-cyan-300"
            >
              <FiX aria-hidden className="h-4 w-4" />
            </button>
          )}
        </form>

        {topics.length > 1 && (
          <div role="group" aria-label="Filter by topic" className="flex flex-wrap items-center gap-2">
            <button type="button" aria-pressed={active === null} onClick={() => setActive(null)} className={chip(active === null)}>
              All<span className="ml-1.5 text-xs opacity-60">{posts.length}</span>
            </button>
            {topics.map((t) => (
              <button
                type="button"
                key={t}
                aria-pressed={active === t}
                onClick={() => setActive((cur) => (cur === t ? null : t))}
                className={chip(active === t)}
              >
                {t}
              </button>
            ))}
          </div>
        )}
      </FadeIn>

      {/* Says how many notes match as the visitor types (screen readers hear it too). */}
      <p role="status" aria-live="polite" className={filtered ? 'mt-5 text-sm text-slate-400' : 'sr-only'}>
        {filtered ? `${visible.length} ${visible.length === 1 ? 'note' : 'notes'}${searching ? ` matching “${query.trim()}”` : ''}${active ? ` in ${active}` : ''}` : ''}
      </p>

      {visible.length > 0 ? (
        <>
          {/* Keeps heading levels sequential: page h1 -> list h2 -> card h3. */}
          <h2 className="sr-only">{filtered ? 'Matching notes' : 'All notes'}</h2>
          <div className={`grid gap-5 sm:grid-cols-2 ${filtered ? 'mt-4' : 'mt-8'}`}>
            {visible.map((p, i) => (
              <CardFade key={p._id} index={i}>
                {/* The first card's cover is the page's largest paint: load it now, at high priority. */}
                <PostCard post={p} priority={i === 0} />
              </CardFade>
            ))}
          </div>
        </>
      ) : posts.length > 0 ? (
        <div data-notes-empty className="mt-6 rounded-2xl border border-dashed border-white/12 px-6 py-12 text-center">
          <p className="text-lg font-semibold text-slate-100">No notes match that.</p>
          <p className="mt-2 text-sm text-slate-400">Try another word, or look through every note.</p>
          <button
            type="button"
            onClick={clear}
            className="mt-5 inline-flex min-h-11 items-center rounded-xl border border-cyan-400/35 bg-cyan-400/10 px-4 text-sm font-semibold text-cyan-200 transition-colors hover:bg-cyan-400/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
          >
            Show all notes
          </button>
        </div>
      ) : (
        <p className="mt-16 text-center font-mono text-sm text-slate-475">{'// nothing here yet - more notes soon.'}</p>
      )}
    </>
  )
}

/** Cards in the first row: they are on screen at load, so they fade with CSS. */
const FIRST_ROW = 3

/**
 * Staggered card fades. The first row fades in on load with CSS (no waiting on
 * hydration above the fold); later cards fade up as they scroll into view,
 * staggered across the row. `grid` lets the card fill its grid cell.
 */
function CardFade({ index, children }: { index: number; children: React.ReactNode }) {
  return index < FIRST_ROW ? (
    <FadeIn delay={index * 0.08} className="grid">
      {children}
    </FadeIn>
  ) : (
    <Reveal delay={(index % FIRST_ROW) * 0.08} className="grid">
      {children}
    </Reveal>
  )
}

function chip(isActive: boolean): string {
  return `rounded-full border px-3 py-1 text-sm font-semibold transition-all pointer-coarse:min-h-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 ${
    isActive
      ? 'border-cyan-400/40 bg-cyan-400/10 text-cyan-300'
      : 'border-white/10 bg-white/3 text-slate-400 hover:bg-white/6 hover:text-slate-200'
  }`
}
