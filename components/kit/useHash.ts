'use client'
import { useCallback, useSyncExternalStore } from 'react'

/** Told when this page moves its own address: replaceState and pushState fire no event of their own. */
const MOVED = 'kit:hash'

const subscribe = (change: () => void) => {
  const stop = new AbortController()
  for (const name of ['hashchange', 'popstate', MOVED]) window.addEventListener(name, change, { signal: stop.signal })
  return () => stop.abort()
}

/**
 * The page's hash, and a way to move it. Moving to another example adds a history entry, so
 * Back and Forward walk through what was looked at; changing a setting replaces the entry, so
 * Back does not step through every tap. The server has no hash: it renders the first example,
 * and the one in the address takes its place as the page hydrates.
 */
export function useHash() {
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => '',
  )
  const go = useCallback((next: string, { replace = false }: { replace?: boolean } = {}) => {
    if (next === window.location.hash) return
    const url = `${window.location.pathname}${window.location.search}${next}`
    // Next.js wraps these two and keeps its router in step with the address (its "native History API" support).
    if (replace) window.history.replaceState(null, '', url)
    else window.history.pushState(null, '', url)
    window.dispatchEvent(new Event(MOVED))
  }, [])
  return [hash, go] as const
}
