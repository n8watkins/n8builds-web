import type { ReactNode } from 'react'

/**
 * A homepage section's heading in the Lab's style, so the Lab, N8's Notions
 * and the Loadout read as one family: the section's icon in a cyan chip
 * beside its name, centred, then one line on what's inside and an optional
 * action under it. The Lab's own heading is the same mark at a larger size.
 */
export default function SectionMark({
  id,
  icon,
  title,
  children,
  action,
}: {
  id?: string
  icon: ReactNode
  title: ReactNode
  children?: ReactNode
  action?: ReactNode
}) {
  // On the tight phone page (`tight:`, app/globals.css) it is one row, as on johnrush.me: the mark and
  // name on the left, the action small on the right, the line on what's inside under both.
  return (
    <div className="mb-10 flex flex-col items-center text-center tight:mb-3 tight:grid tight:grid-cols-[minmax(0,1fr)_auto] tight:items-center tight:gap-x-3 tight:text-left">
      <div className="flex items-center gap-3.5 sm:gap-4 tight:min-w-0 tight:gap-2.5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-300 ring-1 ring-cyan-300/30 sm:h-13 sm:w-13 [&_svg]:h-6 [&_svg]:w-6 sm:[&_svg]:h-7 sm:[&_svg]:w-7 tight:size-8 tight:rounded-xl tight:[&_svg]:size-[1.125rem]">
          {icon}
        </span>
        <h2 id={id} className="text-4xl font-bold tracking-tight text-slate-50 sm:text-5xl tight:text-2xl tight:whitespace-nowrap">
          {title}
        </h2>
      </div>
      {children && (
        <p className="mt-4 max-w-[560px] text-balance text-muted-blue sm:text-lg tight:col-span-2 tight:row-start-2 tight:mt-1 tight:max-w-none tight:text-[13px] tight:leading-snug tight:text-pretty">
          {children}
        </p>
      )}
      {action && (
        <div className="mt-5 tight:col-start-2 tight:row-start-1 tight:mt-0 tight:[&_a]:gap-1 tight:[&_a]:rounded-lg tight:[&_a]:px-2.5 tight:[&_a]:py-1.5 tight:[&_a]:text-xs">
          {action}
        </div>
      )}
    </div>
  )
}
