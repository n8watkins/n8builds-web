import Image from 'next/image'
import Link from 'next/link'
import { FiBookOpen, FiExternalLink } from 'react-icons/fi'
import Reveal from '@/components/ui/Reveal'
import RepoButtons from '@/components/ui/RepoButtons'
import LabSubheader from '@/components/sections/LabSubheader'
import { StarIcon } from '@/components/ui/PartIcons'
import { ClipSlot, ClipTurns, ProjectTour } from '@/components/sections/FeaturedProjectIslands'
import { ClipCover, DetailButton, FeaturedDetails } from '@/components/sections/FeaturedDetail'
import { getBuild } from '@/data/builds'
import { HIGHLIGHT_ICONS } from '@/lib/highlight-icons'
import { PrimaryButton, buttonBase, featured, outline, tightButton, type FeaturedProject } from '@/components/sections/FeaturedProjects'

/**
 * Star | GitHub in a header row, level with the title on its right (owner,
 * 2026-12-13: "the star count be kinda level with the header with the github
 * button but on the right side"). On a phone the GitHub half is its mark alone,
 * so the title keeps its room.
 */
const HeaderRepo = ({ project }: { project: FeaturedProject }) =>
  project.github ? (
    <RepoButtons
      href={project.github}
      name={project.title}
      halfClassName="px-2.5 py-1.5 text-[0.8125rem]"
      labelClassName="max-sm:sr-only"
      className="shrink-0"
    />
  ) : null

/**
 * A featured build's header: its icon, its name and Star | GitHub on one line,
 * the tagline under the name. `level` is the name's heading level and `titleId` its id.
 */
const Header = ({ project, level, titleId, large = false }: { project: FeaturedProject; level: 'h2' | 'h3'; titleId: string; large?: boolean }) => {
  const Title = level
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 sm:gap-x-3.5" data-detail-header>
      <Image
        src={project.icon}
        alt=""
        width={48}
        height={48}
        unoptimized={project.icon.endsWith('.svg')}
        className={`row-span-2 shrink-0 self-start rounded-xl ring-1 ring-white/10 ${large ? 'h-11 w-11 sm:h-12 sm:w-12' : 'h-10 w-10'}`}
      />
      <Title
        id={titleId}
        className={`min-w-0 leading-tight font-bold tracking-tight text-slate-50 ${large ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-[1.5rem]'}`}
        data-title
      >
        {project.title}
      </Title>
      <div className="col-start-3 row-start-1 justify-self-end" data-header-repo>
        <HeaderRepo project={project} />
      </div>
      <p className="col-span-2 col-start-2 mt-0.5 text-sm leading-snug font-semibold text-balance text-[rgb(var(--lab-from))]">{project.subtitle}</p>
    </div>
  )
}

/**
 * One featured build as a card (owner, 2026-12-13: "im not a fan of the feature
 * section being as small as it is with non video copy"): its clip across the
 * card, a muted loop that loads and plays only in view and takes turns with the
 * other card's (as on the full Featured), its poster under reduced motion; then
 * its header, with Star | GitHub level with the name, and two actions, the
 * primary in its product's colour and Details. A click on the clip opens the
 * details too. The sentence, the features and Full story are in the detail.
 */
const Card = ({ project, slot }: { project: FeaturedProject; slot: number }) => {
  const build = getBuild(project.buildSlug)
  const action = build?.tryIt
  const clip = project.tour ?? build?.clip
  return (
    <ClipSlot slot={slot} className="h-full">
      <Reveal className="relative flex h-full flex-col rounded-[1.5rem] border border-white/10 bg-[#081120]/80 p-2.5 shadow-2xl shadow-black/30 transition-colors duration-300 hover:border-[rgb(var(--lab-from)/0.4)] sm:p-3">
        {/* Its colour, a soft glow behind the card. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 top-0 -z-10 h-2/3 rounded-full bg-[radial-gradient(closest-side,rgb(var(--lab-from)/0.14),transparent)] blur-2xl"
        />
        {clip ? (
          <ProjectTour
            title={project.title}
            tour={clip}
            noun="clip"
            className="w-full"
            frameClassName="rounded-[1.1rem] border border-white/8"
            sizes="(min-width: 1024px) 560px, 100vw"
            cover={<ClipCover slug={project.buildSlug} />}
          />
        ) : null}
        <div className="flex flex-1 flex-col gap-4 px-1.5 pt-3.5 pb-1 sm:px-2.5 sm:pt-4">
          <Header project={project} level="h3" titleId={`${project.buildSlug}-title`} />
          <div className="mt-auto grid grid-cols-2 gap-2">
            {action ? <PrimaryButton project={project} action={action} /> : null}
            <DetailButton
              slug={project.buildSlug}
              title={project.title}
              className={`${buttonBase} ${tightButton} border ${outline} disabled:cursor-wait ${action ? '' : 'col-span-2'}`}
            />
          </div>
        </div>
      </Reveal>
    </ClipSlot>
  )
}

/**
 * A featured build's detail, in the section's modal (FeaturedDetail.tsx), the
 * counterpart of an extension's tab panel (ExtensionsShowcase): its header with
 * Star | GitHub level with the name, its clip large and looping beside its
 * sentence, what it does (its build's highlights, each with its icon), its tags,
 * and every way in: the primary action, Full story and its build's other actions.
 */
const DetailBody = ({ project }: { project: FeaturedProject }) => {
  const build = getBuild(project.buildSlug)
  if (!build) return null
  const action = build.tryIt
  const clip = project.tour ?? build.clip
  const more = build.moreActions ?? []
  return (
    <div data-featured-detail={project.buildSlug} className={`lab-accent-${project.accent} relative isolate overflow-hidden p-4 sm:p-6 lg:p-8`}>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/4 -z-10 h-72 w-2/3 rounded-full bg-[radial-gradient(closest-side,rgb(var(--lab-from)/0.16),transparent)] blur-2xl"
      />
      {/* Room on the right for the dialog's close button. */}
      <div className="pr-12 sm:pr-14">
        <Header project={project} level="h2" titleId={`featured-detail-${project.buildSlug}-title`} large />
      </div>
      <div className="mt-5 grid gap-6 sm:mt-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-8">
        <div className="min-w-0 lg:self-center">
          {clip ? (
            <ProjectTour
              title={project.title}
              tour={clip}
              noun="clip"
              className="w-full"
              frameClassName="rounded-[1.1rem] border border-white/8"
              sizes="(min-width: 1024px) 600px, 100vw"
            />
          ) : null}
          <div className="mt-3 flex flex-wrap gap-1.5" data-detail-tags>
            {build.tags.map((t) => (
              <span key={t} className="rounded-md border border-white/8 bg-white/3 px-2 py-0.5 font-mono text-[0.68rem] text-slate-400">
                {t}
              </span>
            ))}
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-5">
          <p className="text-[0.95rem] leading-relaxed text-pretty text-[#9cadc5]">{project.description}</p>
          {build.highlights?.length ? (
            <ul aria-label={`What ${project.title} does`} className="flex flex-col gap-3" data-detail-highlights>
              {build.highlights.slice(0, 5).map((h) => {
                const Icon = HIGHLIGHT_ICONS[h.icon]
                return (
                  <li key={h.title} className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[rgb(var(--lab-from)/0.1)] text-[rgb(var(--lab-from))] ring-1 ring-[rgb(var(--lab-from)/0.25)]"
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[0.92rem] leading-snug font-semibold text-slate-100">{h.title}</span>
                      {h.detail ? <span className="mt-0.5 block text-[0.84rem] leading-snug text-slate-400">{h.detail}</span> : null}
                    </span>
                  </li>
                )
              })}
            </ul>
          ) : null}
          <div className="mt-auto flex flex-col gap-2 pt-1">
            {action ? (
              <div className="grid">
                <PrimaryButton project={project} action={action} />
              </div>
            ) : null}
            {/* Two to a line; an odd last one takes the whole line. */}
            <div className="grid grid-cols-2 gap-2 [&>:last-child:nth-child(odd)]:col-span-2">
              <Link href={`/builds/${project.buildSlug}`} className={`${buttonBase} border ${outline}`}>
                <FiBookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Full story<span className="sr-only"> of {project.title}</span>
              </Link>
              {more.map((m) => (
                <a key={m.href} href={m.href} target="_blank" rel="noopener noreferrer" className={`${buttonBase} border ${outline}`}>
                  {m.label}
                  <FiExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * The slim Featured, for the preview at /preview/sidebar (owner, 2026-12-13:
 * "yes build the slimmer lab on the preview", then "i feel like we should be able
 * to get a detailed modal view of the featured content"): the two featured
 * builds as clip cards, side by side from 1024px, each opening its detail in a
 * modal (FeaturedDetail.tsx), at `#featured-<slug>` for a link. Same id as the
 * full part, so the sidebar's scroll spy finds it.
 */
export default function FeaturedSlim() {
  const projects = featured.filter((p) => p.group === 'featured')
  return (
    <section id="featured" aria-label="Featured" className="lab-accent-featured py-8" data-lab-slim>
      <div className="mx-auto max-w-site px-5 sm:px-8">
        <Reveal className="[&>div]:mb-6">
          <LabSubheader title="Featured" icon={<StarIcon />} />
        </Reveal>
        <ClipTurns count={projects.length}>
          <FeaturedDetails
            items={projects.map((p, i) => ({ slug: p.buildSlug, title: p.title, slot: i }))}
            details={projects.map((p) => (
              <DetailBody key={p.buildSlug} project={p} />
            ))}
          >
            <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
              {projects.map((p, i) => (
                <article
                  key={p.title}
                  id={`featured-${p.buildSlug}`}
                  aria-labelledby={`${p.buildSlug}-title`}
                  className={`lab-accent-${p.accent} relative isolate scroll-mt-24`}
                  data-featured-slim
                >
                  <Card project={p} slot={i} />
                </article>
              ))}
            </div>
          </FeaturedDetails>
        </ClipTurns>
      </div>
    </section>
  )
}
