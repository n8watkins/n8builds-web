import { FiGithub, FiStar } from 'react-icons/fi'
import { formatStars, repoFromUrl, repoStars } from '@/lib/github-stars'

/**
 * A repo's two links as one split control: "Star" (amber, like StarButton) and
 * "GitHub", joined. Both open the repo; starring happens there. Each half has
 * its own accessible name ("Star <name> on GitHub", "<name> on GitHub"). The
 * Star half shows only the star and the repo's live star count (cached hourly
 * on the server, lib/github-stars.ts); just the star while there is none.
 * `className` sizes the whole control: give it `w-full` and the GitHub half
 * takes the room the star doesn't need. `halfClassName` adds to both halves
 * (the Lab rows tighten them where their columns are narrow).
 *
 * A server component: rendered with the page, no client JS.
 */
export default async function RepoButtons({
  href,
  name,
  className = '',
  halfClassName = '',
  labelClassName,
  emptyStarLabel,
}: {
  href: string
  name: string
  className?: string
  halfClassName?: string
  /**
   * Classes for the GitHub half's visible word: `max-sm:sr-only` leaves its mark
   * alone on a phone (its name still says "GitHub"), for a header row with little
   * room beside a title (the preview's slim cards).
   */
  labelClassName?: string
  /** A word for the Star half while the repo has no stars to count ("Star"), instead of the star alone. */
  emptyStarLabel?: string
}) {
  const repo = repoFromUrl(href)
  const stars = repo ? await repoStars(repo) : null
  const half =
    'inline-flex items-center justify-center gap-1.5 whitespace-nowrap px-3.5 py-2 text-sm font-semibold transition-colors duration-200 focus-visible:relative focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 ' + halfClassName
  return (
    <div role="group" aria-label={`${name} on GitHub`} className={`inline-flex items-stretch rounded-xl ${className}`}>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`group/star ${half} flex-none rounded-l-xl border border-amber-300/35 bg-amber-300/[0.08] text-amber-200 hover:border-amber-300/55 hover:bg-amber-300/[0.15]`}
      >
        <FiStar className="h-3.5 w-3.5 shrink-0 transition-[fill] group-hover/star:fill-current" />
        <span className="sr-only">Star {name} on GitHub (opens in a new tab)</span>
        {stars !== null && stars > 0 ? (
          <span aria-hidden="true" className="tabular-nums">
            {formatStars(stars)}
          </span>
        ) : emptyStarLabel ? (
          <span aria-hidden="true">{emptyStarLabel}</span>
        ) : null}
      </a>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`${half} -ml-px flex-1 rounded-r-xl border border-white/12 bg-white/4 text-slate-300 hover:bg-white/8 hover:text-slate-100`}
      >
        <FiGithub className="h-3.5 w-3.5 shrink-0" />
        <span className={labelClassName}>
          <span className="sr-only">{name} on </span>GitHub<span className="sr-only"> (opens in a new tab)</span>
        </span>
      </a>
    </div>
  )
}
