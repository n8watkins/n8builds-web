'use client'
import { Suspense, useLayoutEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import type { LogKind } from '@/lib/build-meta'

// The build log's filter, in the URL (`/builds?kind=extensions`, `/builds?build=scribe`), so build pages
// can link to their part of the log and a filtered view can be shared. Read and set here for whatever
// lists the entries (LogList; LogFeed and BuildIndex on the earlier previews).

type OnFilter = (build: string | null, kind: string | null) => void

// Runs while the page parses: a shared filtered link (?build=x, ?kind=x) hides the
// prerendered, unfiltered feed until the filter applies, so a slow phone never
// shows every build and then collapses. It marks <html>, which suppresses
// hydration warnings for exactly this kind of attribute.
const HIDE_UNFILTERED = `var q=new URLSearchParams(location.search);if(q.get('build')||q.get('kind'))document.documentElement.dataset.logFiltered=''`

/** On the list's wrapper: out of sight while the script above has marked the page. */
export const HIDDEN_UNTIL_FILTERED = '[[data-log-filtered]_&]:invisible'

function UrlReader({ onChange }: { onChange: OnFilter }) {
  const params = useSearchParams()
  const build = params.get('build')
  const kind = params.get('kind')
  // Before paint, so neither hydration nor a client navigation shows a frame of the wrong feed.
  // The hook only says when to look: while this boundary hydrates, Next can still hold the URL it
  // loaded with, so a filter picked in the meantime would be reset. The address bar is the truth.
  useLayoutEffect(() => {
    const q = new URLSearchParams(window.location.search)
    onChange(q.get('build'), q.get('kind'))
  }, [build, kind, onChange])
  return null
}

/**
 * Reports the URL's `?build=` and `?kind=` to the list (`onChange` must be stable). useSearchParams
 * opts everything up to the nearest Suspense boundary out of prerendering, and that boundary is
 * rendered again on the client, so it gets a boundary of its own and renders
 * nothing. (Around the whole feed, every visitor's prerendered feed was thrown
 * away on hydration and rendered again, hidden, then faded back in.) Its
 * fallback, which only the prerendered HTML has, is the script above.
 */
export function UrlFilter({ onChange }: { onChange: OnFilter }) {
  return (
    <Suspense fallback={<script dangerouslySetInnerHTML={{ __html: HIDE_UNFILTERED }} />}>
      <UrlReader onChange={onChange} />
    </Suspense>
  )
}

/** Once the URL's filter has applied (`synced`), shows what the inline script hid. */
export function useShowFiltered(synced: boolean) {
  useLayoutEffect(() => {
    if (synced) delete document.documentElement.dataset.logFiltered
  }, [synced])
}

const filterListeners = new Set<OnFilter>()

/** Sets the filters in the URL: a kind, and optionally one of its builds. */
export function setFilter({ kind = null, build = null }: { kind?: LogKind | null; build?: string | null }) {
  const url = new URL(window.location.href)
  url.searchParams.delete('kind')
  url.searchParams.delete('build')
  if (kind) url.searchParams.set('kind', kind)
  if (build) url.searchParams.set('build', build)
  // Next.js syncs useSearchParams with the native history API, but only for a
  // null (or app-owned) state: a state carrying Next's own router internals is
  // taken as Next's own call and not synced, and the filter would never apply.
  window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
  // Told directly too: Next patches replaceState only once its router has mounted, so a click
  // that lands first changes the URL and nothing else (the card and chips never showed it picked,
  // the feed never filtered). The listeners below never depend on that patch.
  for (const listener of filterListeners) listener(build, kind)
}

/** Listens for filters set with setFilter, whether or not Next has synced them to useSearchParams yet. */
export function useFilterListener(listener: OnFilter) {
  // In the layout phase, so a click right after hydration is already heard.
  useLayoutEffect(() => {
    filterListeners.add(listener)
    return () => void filterListeners.delete(listener)
  }, [listener])
}
