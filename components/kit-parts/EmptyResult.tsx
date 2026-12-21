import type { ReactNode } from 'react'
import LookingDino from './LookingDino'

/**
 * A list with nothing in it: the site's dino looks about for what is missing, over one plain
 * line and one way out (a MainButton). The line is a status, so a search that comes up empty is
 * read out; a page that already reads out its count (components/blog/NotionsList.tsx) should
 * stop doing so at zero.
 */
export default function EmptyResult({ children, way }: { children: ReactNode; way: ReactNode }) {
  return (
    <div data-empty-result="" className="flex w-full max-w-md flex-col items-center text-center">
      <span className="flex w-full justify-center border-b border-cyan-400/30">
        <LookingDino />
      </span>
      <p role="status" className="mt-5 max-w-full text-lg font-semibold text-balance wrap-anywhere text-slate-100">
        {children}
      </p>
      <div className="mt-4">{way}</div>
    </div>
  )
}
