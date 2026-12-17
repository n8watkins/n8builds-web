import type { CSSProperties, ReactNode } from 'react'

/**
 * Each part's colour (an `r g b` triple), for its heading's icon tile: the
 * same as its stop on /loadout where it has one (data/loadout.tsx).
 */
export const HOME_PART_ACCENTS = {
  aiKit: '167 139 250',
  stacks: '52 211 153',
  tools: '251 191 36',
  setup: '34 211 238',
} as const

/**
 * A part's heading in the homepage's Loadout (owner, round 9 of 2026-11-09:
 * AI kit, My tech stacks, Tools I've built and Dev setup "all get the same
 * treatment"; in that order since 2026-12-13): its own icon in a rounded tile in its colour, the title, an
 * optional line under it, and an optional action on the right. `accent` is
 * the part's colour as an `r g b` triple, the same one its rail stop and
 * /loadout's part use.
 */
export default function LoadoutPartHeading({
  id,
  icon,
  title,
  blurb,
  shortBlurb,
  accent,
  action,
}: {
  /** The heading's id, for the part's aria-labelledby. */
  id: string
  icon: ReactNode
  title: string
  blurb?: ReactNode
  /** A shorter line in place of `blurb` on the tight phone page (`tight:`); elsewhere `blurb`. */
  shortBlurb?: ReactNode
  accent: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 tight:gap-y-1" style={{ '--part': accent } as CSSProperties} data-part-heading>
      <div className="flex min-w-0 items-start gap-3 tight:gap-2.5">
        {/* data-part-icon: the side rail lights this part as this icon passes the middle of the window. */}
        <span
          aria-hidden="true"
          data-part-icon
          className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-[rgb(var(--part)/0.1)] text-[rgb(var(--part))] ring-1 ring-[rgb(var(--part)/0.3)] sm:size-10 [&_svg]:size-5 sm:[&_svg]:size-[1.375rem] tight:size-7 tight:rounded-lg tight:[&_svg]:size-4"
        >
          {icon}
        </span>
        <div className="min-w-0">
          <h3 id={id} className="text-2xl font-bold tracking-tight text-slate-50 tight:text-lg tight:leading-snug">
            {title}
          </h3>
          {blurb && (
            <p className="mt-0.5 text-sm font-semibold text-blue-300 tight:mt-0 tight:text-xs tight:leading-snug">
              {/* The tight phone page's shorter line, where there is one (owner, 2026-12-17: "less description"). */}
              {shortBlurb ? (
                <>
                  <span className="tight:hidden">{blurb}</span>
                  <span className="hidden tight:inline">{shortBlurb}</span>
                </>
              ) : (
                blurb
              )}
            </p>
          )}
        </div>
      </div>
      {action}
    </div>
  )
}
