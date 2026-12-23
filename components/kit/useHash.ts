'use client'
import { useCallback, useSyncExternalStore } from 'react'

/** Told when this page moves its own address: replaceState and pushState fire no event of their own. */
const MOVED = 'kit:hash'

/** The site's skip link moves the address too, to a place on the page and not to an example. */
const SKIP = '#main-content'
/** The hash before the skip link was used. */
let before = ''
const read = () => (window.location.hash === SKIP ? before : window.location.hash)
const urlOf = (hash: string) => `${window.location.pathname}${window.location.search}${hash}`

const subscribe = (change: () => void) => {
  const stop = new AbortController()
  const moved = () => {
    if (window.location.hash === SKIP) window.history.replaceState(null, '', urlOf(before))
    before = window.location.hash
    change()
  }
  before = read()
  for (const name of ['hashchange', 'popstate', MOVED]) window.addEventListener(name, moved, { signal: stop.signal })
  return () => {
    stop.abort()
    before = ''
  }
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
    read,
    () => '',
  )
  const go = useCallback((next: string, { replace = false }: { replace?: boolean } = {}) => {
    if (next === window.location.hash) return
    const url = urlOf(next)
    // Next.js wraps these two and keeps its router in step with the address (its "native History API" support).
    if (replace) window.history.replaceState(null, '', url)
    else window.history.pushState(null, '', url)
    window.dispatchEvent(new Event(MOVED))
  }, [])
  return [hash, go] as const
}
