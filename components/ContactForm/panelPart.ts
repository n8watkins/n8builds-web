import { useEffect, type ComponentType } from 'react'
import type { ContactPanelProps } from './ContactPanel'

/**
 * Which panel ContactPanelLoader fetches. The loader is in the root layout, out of a page's reach,
 * so a preview page cannot hand it a part as a prop (HomeParts in components/HomePage.tsx). It names
 * its own panel here instead, for as long as it is on screen. The page brings the `import()` with
 * it, so the live site knows nothing of the preview's panel and never sends it.
 */
export type LoadPanel = () => Promise<ComponentType<ContactPanelProps>>

const live: LoadPanel = () => import('./ContactPanel').then((mod) => mod.default)

let part = live
const watchers = new Set<() => void>()
const set = (next: LoadPanel) => {
  part = next
  watchers.forEach((tell) => tell())
}

export const panelPart = () => part

/** Calls `tell` when a page brings its own panel, or takes it away again. */
export function onPanelPart(tell: () => void) {
  watchers.add(tell)
  return () => {
    watchers.delete(tell)
  }
}

/** For a preview page: while it is mounted, contact links open this panel. Pass a function defined outside the component. */
export function useContactPanelPart(load: LoadPanel) {
  useEffect(() => {
    set(load)
    return () => set(live)
  }, [load])
}
