import type { CSSProperties } from 'react'
import Image from 'next/image'
import Navbar from '@/components/layout/Navbar'
import FadeIn from '@/components/ui/FadeIn'
import Reveal from '@/components/ui/Reveal'
import JoinButton from '@/components/upcoming/JoinButton'
import { LandingButton } from '@/components/upcoming/ProjectLinks'
import WaitlistPanel from '@/components/upcoming/WaitlistPanel'
import { STATUS_LABEL, UPCOMING_LISTED, type UpcomingProject } from '@/data/upcoming'
import { pageMetadata } from '@/lib/seo'

export const metadata = pageMetadata({
  title: 'Upcoming | n8builds',
  description:
    "What I'm building in public: Feelium, Pivot and Solara for your habits and health; Cutely Ask Me for two; Tend for the people you love; KeysReady for auto repair shops. Each has a landing page you can try it from; join a waitlist to hear what's next.",
  shareDescription:
    "What I'm building in public, from a habit tracker and a date planner to thoughtful messages on Signal and a status page for auto shops. Join a waitlist to hear what's next.",
  path: '/upcoming',
})

/** A status pill's tint: green for something you can use now, amber for early access, quiet for the rest. */
const STATUS_TONE: Record<UpcomingProject['status'], string> = {
  'try-it': 'border-emerald-300/30 bg-emerald-300/10 text-emerald-200',
  'early-access': 'border-amber-300/30 bg-amber-300/10 text-amber-200',
  'in-development': 'border-white/12 bg-white/5 text-slate-300',
  concept: 'border-white/12 bg-white/5 text-slate-400',
}

/**
 * One project as a teaser (owner, round 11 of 2026-11-09: "far too much going
 * on"; its only job is to send people to check it out): its landing page's
 * picture, its mark, name and status, one line, then "Check it out" and the
 * waitlist. The full pitch lives on the landing page.
 *
 * `wide`: an odd last card (five listed projects since 2026-11-11) spans both columns
 * from 640px, its picture beside its words, so it never sits alone in half a row.
 */
function ProjectCard({ project, index, wide = false }: { project: UpcomingProject; index: number; wide?: boolean }) {
  return (
    <FadeIn
      as="article"
      delay={0.05 + (index % 4) * 0.06}
      id={project.slug}
      aria-labelledby={`${project.slug}-name`}
      className={`flex scroll-mt-24 ${wide ? 'sm:col-span-2' : ''}`}
      data-wide={wide ? '' : undefined}
    >
      <div
        style={{ '--accent': project.accent } as CSSProperties}
        className={`group relative flex w-full flex-col overflow-hidden rounded-2xl border border-white/8 bg-[#0a1222]/80 transition-colors hover:border-(--accent)/40 ${wide ? 'sm:flex-row' : ''}`}
      >
        {/* A renamed project's old anchor (#rewire) still lands here. */}
        {project.oldIds?.map((id) => (
          <span key={id} id={id} aria-hidden className="absolute -top-24" />
        ))}
        <span aria-hidden className="absolute inset-x-0 top-0 z-10 h-[3px] bg-(--accent)" />
        {/* Its landing page, as a picture: the link below opens the real one. */}
        <div
          className={`relative aspect-16/10 overflow-hidden border-b border-white/8 bg-[#07101d] ${wide ? 'sm:w-1/2 sm:shrink-0 sm:border-r sm:border-b-0' : ''}`}
        >
          <Image
            src={project.shot}
            alt=""
            fill
            // The first is on screen as the page opens, on a wider screen the second beside it too.
            priority={index === 0}
            loading={index === 1 ? 'eager' : undefined}
            sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw"
            // A wide card's picture is taller than 16:10 beside its words, so the cover crops its
            // sides: keep the left, where a landing page's headline is, not the middle.
            className={`object-cover transition-transform duration-500 group-hover:scale-[1.02] motion-reduce:transition-none ${wide ? 'object-top sm:object-left-top' : 'object-top'}`}
          />
        </div>
        <div className="flex flex-1 flex-col p-5">
          {/* A name is never cut: it takes two lines, or the status moves under it. */}
          <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Image src={project.icon} alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded-xl ring-1 ring-white/10" />
            <h2 id={`${project.slug}-name`} className="min-w-min flex-1 text-xl leading-tight font-extrabold tracking-tight text-balance text-slate-50 lg:text-lg">
              {project.name}
            </h2>
            <span data-status={project.status} className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_TONE[project.status]}`}>
              {STATUS_LABEL[project.status]}
            </span>
          </header>
          <p className="mt-3 text-[0.95rem] leading-snug text-pretty text-slate-300">{project.tagline}</p>
          <p className="mt-2 text-[0.88rem] leading-snug text-pretty text-slate-400" data-summary>
            {project.summary}
          </p>
          {/* Side by side, and under each other where the two don't fit (a small phone, or zoomed in far). */}
          <div className="mt-auto flex flex-wrap gap-2 pt-5 *:min-w-fit *:grow *:basis-[calc(50%-0.25rem)]">
            <LandingButton project={project} />
            <JoinButton slug={project.slug} name={project.name} accent={project.accent} compact />
          </div>
        </div>
      </div>
    </FadeIn>
  )
}

export default function UpcomingPage() {
  return (
    <>
      <Navbar />
      <main id="main-content" tabIndex={-1} className="relative min-h-screen bg-darkBlue text-slate-100 focus:outline-none">
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute left-[-10%] top-0 h-128 w-lg scale-[1.6] bg-radial from-cyan-500/6 to-transparent to-70%" />
          <div className="absolute right-[-10%] top-[60rem] h-120 w-120 scale-[1.6] bg-radial from-blue-600/6 to-transparent to-70%" />
        </div>

        <div className="relative mx-auto max-w-site px-5 pb-24 pt-28 sm:px-8 md:pt-36">
          <FadeIn as="header">
            <p className="font-mono text-[0.7rem] font-bold uppercase tracking-[0.22em] text-cyan-400">Upcoming</p>
            <h1 className="mt-3 text-[2.6rem] font-extrabold leading-[1.03] tracking-tight text-slate-50 sm:text-6xl/none">
              What&rsquo;s{' '}
              <span className="bg-linear-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">cookin&rsquo;</span>
            </h1>
            <p className="mt-4 max-w-[640px] text-base leading-relaxed text-muted-blue sm:text-lg/7">
              Things I&rsquo;m building in public, each with its own landing page and most of them ones you can already try.
              Join a waitlist and I&rsquo;ll email you when there&rsquo;s news.
            </p>
          </FadeIn>

          {/* From 1024px the waitlist is a sticky column beside the cards (round 5 of
               2026-11-02: sign up while reading), the cards one to a row beside it;
               below that the cards come first (two by two from 960px, an odd last
               card spanning the row) and the waitlist after them. One form either
               way, so ?interest= and the cards' Join buttons tick the same one. */}
          <div className="mt-10 grid grid-cols-1 gap-6 md:mt-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-8 xl:grid-cols-[minmax(0,1fr)_24rem]">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {/* The listed projects only: an unlisted one has no card (data/upcoming.ts). */}
              {UPCOMING_LISTED.map((project, index) => (
                <ProjectCard
                  key={project.slug}
                  project={project}
                  index={index}
                  wide={UPCOMING_LISTED.length % 2 === 1 && index === UPCOMING_LISTED.length - 1}
                />
              ))}
            </div>

            <Reveal
              as="section"
              id="waitlist"
              className="waitlist-flash mx-auto mt-10 w-full max-w-2xl scroll-mt-24 rounded-2xl md:mt-14 lg:sticky lg:top-24 lg:mt-0 lg:max-h-[calc(100dvh-7rem)] lg:max-w-none lg:overflow-y-auto"
            >
              <WaitlistPanel layout="side" />
            </Reveal>
          </div>
        </div>
      </main>
    </>
  )
}
