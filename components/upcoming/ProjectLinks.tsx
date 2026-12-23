import type { CSSProperties } from 'react'
import { FiArrowUpRight } from 'react-icons/fi'
import type { UpcomingProject } from '@/data/upcoming'

/**
 * An upcoming project's main action (owner, 2026-11-02: "the landing page
 * should be the main thing"): its landing page, in a new tab, as a solid
 * button in the project's colour. "Join the waitlist" (JoinButton) is the
 * second action.
 * /upcoming's cards (the homepage's What's cookin' rows have their own quiet
 * link since 2026-11-08). Full width:
 * its row sets the size, so it matches the Join button beside or under it.
 */
export function LandingButton({ project }: { project: UpcomingProject }) {
  return (
    <a
      href={project.landing}
      target="_blank"
      rel="noopener noreferrer"
      style={{ '--accent': project.accent } as CSSProperties}
      className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-lg bg-(--accent) px-3 text-sm font-bold whitespace-nowrap text-slate-950 transition-[filter] duration-150 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent)"
    >
      Check it out
      <span className="sr-only"> for {project.name} (opens in a new tab)</span>
      <FiArrowUpRight aria-hidden="true" className="h-4 w-4 shrink-0" />
    </a>
  )
}
