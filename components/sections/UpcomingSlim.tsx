import Image from 'next/image'
import Link from 'next/link'
import { FiArrowRight, FiArrowUpRight } from 'react-icons/fi'
import LabSubheader from '@/components/sections/LabSubheader'
import { PotIcon } from '@/components/ui/PartIcons'
import WaitlistDialog from '@/components/upcoming/WaitlistDialog'
import WaitlistPanel from '@/components/upcoming/WaitlistPanel'
import { UPCOMING_LISTED, type UpcomingProject } from '@/data/upcoming'

/**
 * One project as one link to its landing page: its mark, its name and its few
 * words, and an arrow that leans toward the corner on hover. The whole row is
 * the target, so a phone gets a large one.
 */
function Row({ project: p }: { project: UpcomingProject }) {
  return (
    // Two across from 640px and three from 1024px, each a column's width (the gap is 0.375rem), so a short last line is centred.
    <li className="min-w-0 sm:w-[calc((100%-0.375rem)/2)] lg:w-[calc((100%-0.75rem)/3)]">
      <a
        href={p.landing}
        target="_blank"
        rel="noopener noreferrer"
        className="group/row flex h-full items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 transition-colors duration-150 hover:border-orange-200/15 hover:bg-white/[0.045] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-orange-300"
        data-upcoming-slim-row
      >
        <Image src={p.icon} alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded-[11px] ring-1 ring-white/10" />
        <span className="min-w-0 flex-1">
          <span className="block text-[0.95rem] leading-tight font-semibold text-slate-50 transition-colors group-hover/row:text-orange-100">
            {p.name}
          </span>
          {/* Always whole, never cut short: it wraps to a second line where it must, and the rows on a line share that height. */}
          <span className="mt-0.5 block text-[0.84rem] leading-snug text-pretty text-[#9cadc5]">
            {p.short}
          </span>
        </span>
        <FiArrowUpRight
          aria-hidden="true"
          className="h-4 w-4 shrink-0 text-slate-500 transition-[color,translate] duration-150 group-hover/row:translate-x-0.5 group-hover/row:-translate-y-0.5 group-hover/row:text-orange-200 motion-reduce:transition-none"
        />
        <span className="sr-only"> landing page (opens in a new tab)</span>
      </a>
    </li>
  )
}

/**
 * The slim What's cookin', for the preview at /preview/sidebar (owner,
 * 2026-12-13: "yes build the slimmer lab on the preview"): every listed
 * project (owner, 2026-12-13: "What's cooking can display all of what we're
 * working on"), one row each in a single panel, two across from 640px and three
 * from 1024px, a short last line centred; with "Join the waitlist" (the same
 * modal form as the full part) and "More on each" to /upcoming, with their full
 * cards, beside the heading. Same id as the full part, so the sidebar's scroll
 * spy finds it.
 */
export default function UpcomingSlim({ mark }: { mark?: React.ReactNode } = {}) {
  const projects = UPCOMING_LISTED
  return (
    <section id="upcoming" aria-label="What's cookin': upcoming projects" className="lab-accent-upcoming lab-part-wash py-8" data-lab-slim>
      <div className="mx-auto max-w-site px-5 sm:px-8">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 [&>div:first-child]:mb-0">
          <LabSubheader
            icon={mark ?? <PotIcon />}
            title={<>What&rsquo;s cookin&rsquo;</>}
            blurb={<span className="hidden sm:inline">Things I&rsquo;m building in public, each with a landing page and a waitlist.</span>}
          />
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3" data-upcoming-actions>
            <WaitlistDialog>
              <WaitlistPanel heading="h2" headingId="waitlist-dialog-title" layout="modal" />
            </WaitlistDialog>
            <Link
              href="/upcoming"
              className="group inline-flex items-center gap-1.5 text-sm font-semibold text-slate-300 transition-colors hover:text-cyan-200"
              data-upcoming-see-all
            >
              More on each
              <span className="sr-only"> upcoming project</span>
              <FiArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
            </Link>
          </div>
        </div>
        <ul
          className="flex flex-col gap-1 rounded-2xl border border-white/8 bg-[#0a1222]/70 p-1.5 sm:flex-row sm:flex-wrap sm:justify-center sm:gap-1.5"
          aria-label={`${projects.length} upcoming projects`}
        >
          {projects.map((p) => (
            <Row key={p.slug} project={p} />
          ))}
        </ul>
      </div>
    </section>
  )
}
