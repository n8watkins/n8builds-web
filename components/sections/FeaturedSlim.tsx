import Image from 'next/image'
import Link from 'next/link'
import { FiBookOpen } from 'react-icons/fi'
import Reveal from '@/components/ui/Reveal'
import RepoButtons from '@/components/ui/RepoButtons'
import LabSubheader from '@/components/sections/LabSubheader'
import { StarIcon } from '@/components/ui/PartIcons'
import { getBuild } from '@/data/builds'
import {
  PrimaryButton,
  buttonBase,
  featured,
  outline,
  tightButton,
  type FeaturedProject,
} from '@/components/sections/FeaturedProjects'

/**
 * Where each card's still is cropped in: a close-up of the part of the app that
 * says what it does, so it reads at thumbnail size (the whole screen, shrunk,
 * read as noise). `x`/`y` is the point the zoom keeps in place.
 */
const FOCUS: Record<string, { x: string; y: string; zoom: number }> = {
  // "All systems operational" over the API's 90 days of uptime bars.
  openping: { x: '50%', y: '0%', zoom: 1.6 },
  // The UV curve with its peak and the hour-by-hour UV chips.
  solara: { x: '2%', y: '100%', zoom: 1.6 },
}

/**
 * One featured build at about half the height of the full card (FeaturedProjects'
 * FeaturedCard): a cropped still of the app beside its name, tagline and the
 * same three actions (the primary in its product's colour, Full story, Star |
 * GitHub). A still, not the clip: at this size the clips' screens are too small
 * to read, and a still costs no video download. On a phone the still sits
 * beside the name and the actions run the full width under both.
 */
const SlimCard = ({ project }: { project: FeaturedProject }) => {
  const build = getBuild(project.buildSlug)
  const action = build?.tryIt
  const still = build?.clip?.poster ?? project.images[0]?.src
  const focus = FOCUS[project.buildSlug] ?? { x: '50%', y: '0%', zoom: 1 }
  return (
    <Reveal className="group/slim relative grid h-full grid-cols-[7.5rem_minmax(0,1fr)] gap-x-4 gap-y-4 rounded-[1.25rem] border border-white/10 bg-[#081120]/80 p-3 shadow-xl shadow-black/25 transition-colors duration-300 [grid-template-areas:'media_head'_'actions_actions'] hover:border-[rgb(var(--lab-from)/0.4)] sm:grid-cols-[minmax(0,38%)_minmax(0,1fr)] sm:grid-rows-[1fr_auto] sm:gap-x-5 sm:gap-y-3 sm:p-3.5 sm:[grid-template-areas:'media_head'_'media_actions']">
      {/* Its colour, a soft glow behind the still. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 -z-10 h-full w-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(var(--lab-from)/0.13),transparent)] blur-2xl"
      />
      {still ? (
        <div
          className="relative aspect-16/10 self-center overflow-hidden rounded-xl border border-white/8 bg-[#07101d] [grid-area:media]"
          data-featured-still
        >
          <Image
            src={still}
            alt={build?.clip?.alt ?? project.images[0]?.alt ?? ''}
            fill
            // Requested larger than it shows: the crop zooms in, and a small source would blur.
            sizes="(min-width: 1024px) 420px, (min-width: 640px) 60vw, 220px"
            className="object-cover transition-transform duration-500 ease-out group-hover/slim:scale-[1.04] motion-reduce:transition-none"
            style={{ objectPosition: `${focus.x} ${focus.y}`, transformOrigin: `${focus.x} ${focus.y}`, scale: String(focus.zoom) }}
          />
          {/* The product's colour along the still's foot, so the crop reads as part of the card. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-[rgb(var(--lab-from)/0.18)] to-transparent"
          />
        </div>
      ) : null}
      <div className="flex min-w-0 items-center gap-3 self-center [grid-area:head] sm:self-start sm:pt-1">
        <Image
          src={project.icon}
          alt=""
          width={40}
          height={40}
          unoptimized={project.icon.endsWith('.svg')}
          className="hidden h-9 w-9 shrink-0 rounded-[10px] ring-1 ring-white/10 sm:block lg:h-10 lg:w-10"
        />
        <div className="min-w-0">
          <h3 id={`${project.buildSlug}-title`} className="text-xl leading-tight font-bold tracking-tight text-slate-50 sm:text-[1.375rem]">
            {project.title}
          </h3>
          <p className="mt-0.5 text-[0.84rem] leading-snug font-semibold text-balance text-[rgb(var(--lab-from))]">{project.subtitle}</p>
        </div>
      </div>
      {/* The same three actions as the full card: the primary over Full story and Star | GitHub. */}
      <div className="@container/lab-actions w-full self-end [grid-area:actions]">
        <div className="grid grid-cols-[repeat(2,minmax(max-content,1fr))] gap-2">
          {action ? (
            <div className="col-span-2 grid">
              <PrimaryButton project={project} action={action} />
            </div>
          ) : null}
          <Link href={`/builds/${project.buildSlug}`} className={`${buttonBase} ${tightButton} border ${outline}`}>
            <FiBookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Full story<span className="sr-only"> of {project.title}</span>
          </Link>
          {project.github && <RepoButtons href={project.github} name={project.title} halfClassName={tightButton} className="w-full" />}
        </div>
      </div>
    </Reveal>
  )
}

/**
 * The slim Featured, for the preview at /preview/sidebar (owner, 2026-12-13:
 * "yes build the slimmer lab on the preview"): the two featured builds as half-
 * height cards, side by side from 1024px. Same id as the full part, so the
 * sidebar's scroll spy finds it.
 */
export default function FeaturedSlim() {
  const projects = featured.filter((p) => p.group === 'featured')
  return (
    <section id="featured" aria-label="Featured" className="lab-accent-featured py-8" data-lab-slim>
      <div className="mx-auto max-w-site px-5 sm:px-8">
        <Reveal className="[&>div]:mb-6">
          <LabSubheader title="Featured" icon={<StarIcon />} />
        </Reveal>
        <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
          {projects.map((p) => (
            <article key={p.title} aria-labelledby={`${p.buildSlug}-title`} className={`lab-accent-${p.accent} relative isolate`} data-featured-slim>
              <SlimCard project={p} />
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
