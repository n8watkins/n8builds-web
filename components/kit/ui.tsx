import type { MouseEvent } from 'react'

/** The library's own small button and link: words, 44px tall. */
export const plain =
  'inline-flex min-h-11 min-w-0 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-sm font-semibold whitespace-nowrap text-slate-400 transition-colors hover:text-cyan-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cyan-300'

/** Keeps a press on a link in the page, and leaves the ones that open a new tab to the browser. */
export const inPage = (run: () => void) => (e: MouseEvent) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  e.preventDefault()
  run()
}

export function Count({ n }: { n: number }) {
  return <span className="min-w-6 rounded-full bg-white/8 px-1.5 py-0.5 text-center font-mono text-xs text-slate-300 tabular-nums">{n}</span>
}
