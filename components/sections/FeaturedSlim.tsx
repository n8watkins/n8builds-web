import Image from 'next/image'
import Link from 'next/link'
import { FiBookOpen, FiExternalLink } from 'react-icons/fi'
import Reveal from '@/components/ui/Reveal'
import RepoButtons from '@/components/ui/RepoButtons'
import TagPill from '@/components/ui/TagPill'
import LabSubheader from '@/components/sections/LabSubheader'
import { StarIcon } from '@/components/ui/PartIcons'
import { ClipSlot, ClipTurns, ProjectTour } from '@/components/sections/FeaturedProjectIslands'
import { ClipCover, DetailButton, DetailScenes, FeaturedDetails, type DetailParts, type Scene } from '@/components/sections/FeaturedDetail'
import { getBuild } from '@/data/builds'
import { PrimaryButton, buttonBase, featured, outline, tightButton, type FeaturedProject } from '@/components/sections/FeaturedProjects'

/**
 * Star | GitHub in a header row, level with the title on its right (owner,
 * 2026-12-13: "the star count be kinda level with the header with the github
 * button but on the right side"). On a phone the GitHub half is its mark alone,
 * so the title keeps its room. In the detail, the Star half says "Star" while
 * the repo has no stars to count.
 */
const HeaderRepo = ({ project, starLabel }: { project: FeaturedProject; starLabel?: string }) =>
  project.github ? (
    <RepoButtons
      href={project.github}
      name={project.title}
      halfClassName="px-2.5 py-1.5 text-[0.8125rem]"
      labelClassName="max-sm:sr-only"
      emptyStarLabel={starLabel}
      className="shrink-0"
    />
  ) : null

/**
 * A featured build's header: its icon, its name and Star | GitHub on one line,
 * the tagline under the name, and in the detail its tags under that. `level` is
 * the name's heading level and `titleId` its id.
 */
const Header = ({
  project,
  level,
  titleId,
  tags,
}: {
  project: FeaturedProject
  level: 'h2' | 'h3'
  titleId: string
  /** The detail's: its build's tags, close to its name. */
  tags?: string[]
}) => {
  const Title = level
  const detail = !!tags
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 sm:gap-x-3.5" data-detail-header>
      <Image
        src={project.icon}
        alt=""
        width={48}
        height={48}
        unoptimized={project.icon.endsWith('.svg')}
        className={`row-span-2 shrink-0 self-start rounded-xl ring-1 ring-white/10 ${detail ? 'h-10 w-10 sm:h-12 sm:w-12' : 'h-10 w-10'}`}
      />
      <Title
        id={titleId}
        className={`min-w-0 leading-tight font-bold tracking-tight break-words text-slate-50 ${detail ? 'text-[1.375rem] sm:text-3xl' : 'text-xl sm:text-[1.5rem]'}`}
        data-title
      >
        {project.title}
      </Title>
      <div className="col-start-3 row-start-1 justify-self-end" data-header-repo>
        <HeaderRepo project={project} starLabel={detail ? 'Star' : undefined} />
      </div>
      <p className="col-span-2 col-start-2 mt-0.5 text-sm leading-snug font-semibold text-balance text-[rgb(var(--lab-from))]">{project.subtitle}</p>
      {tags?.length ? (
        <ul aria-label="Built with" className="col-span-3 mt-2.5 flex flex-wrap gap-1.5 sm:col-span-2 sm:col-start-2" data-detail-tags>
          {tags.map((t) => (
            <li key={t}>
              <TagPill tag={t} />
            </li>
          ))}
        </ul>
      ) : null}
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

/** A quiet way in: no fill until pointed at, so the primary action leads. */
const quiet =
  'inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-sm font-semibold text-slate-300 transition-colors duration-200 hover:bg-white/6 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300'

/** Full story and the build's other actions, as quiet links. */
const QuietLinks = ({ project, className }: { project: FeaturedProject; className: string }) => {
  const more = getBuild(project.buildSlug)?.moreActions ?? []
  return (
    <div className={className} data-detail-quiet>
      <Link href={`/builds/${project.buildSlug}`} className={quiet}>
        <FiBookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Full story<span className="sr-only"> of {project.title}</span>
      </Link>
      {more.map((m) => (
        <a key={m.href} href={m.href} target="_blank" rel="noopener noreferrer" className={quiet}>
          {m.label}
          <FiExternalLink className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      ))}
    </div>
  )
}

/**
 * A featured build's detail, in the section's modal (FeaturedDetail.tsx), in
 * three parts the modal places: the header (name, tagline, tags, Star | GitHub
 * level with the name), the body (the clip as the stage, driven by the build's
 * features, each with its screenshot, beside the build's sentence) and the
 * pinned footer (the one primary action, in the product's colour, with Full
 * story and the build's other actions as quiet links; on a phone those move into
 * the body, so the bar holds only close and the primary).
 */
const detailParts = (project: FeaturedProject): DetailParts | null => {
  const build = getBuild(project.buildSlug)
  const clip = project.tour ?? build?.clip
  if (!build || !clip) return null
  const action = build.tryIt
  const alt = (src: string) => build.images?.find((i) => i.src === src)?.alt ?? ''
  const scenes: Scene[] = (build.highlights ?? []).slice(0, 5).map((h) => ({
    icon: h.icon,
    title: h.title,
    detail: h.detail,
    shot: h.shot ? { src: h.shot, alt: alt(h.shot) || h.title } : undefined,
  }))
  const accent = `lab-accent-${project.accent}`
  return {
    header: (
      <div data-featured-detail={project.buildSlug} className={`${accent} relative isolate`}>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 left-0 -z-10 h-40 w-2/3 rounded-full bg-[radial-gradient(closest-side,rgb(var(--lab-from)/0.16),transparent)] blur-2xl"
        />
        <Header project={project} level="h2" titleId={`featured-detail-${project.buildSlug}-title`} tags={build.tags} />
      </div>
    ),
    body: (
      <div className={`${accent} px-4 pt-4 pb-6 sm:px-6 sm:pt-5 lg:px-8 lg:pt-6`}>
        <DetailScenes
          title={project.title}
          clip={clip}
          scenes={scenes}
          intro={<p className="text-[0.95rem] leading-relaxed text-pretty text-slate-300">{project.description}</p>}
          after={<QuietLinks project={project} className="-mx-3 flex flex-wrap gap-1 border-t border-white/8 pt-3 sm:hidden" />}
        />
      </div>
    ),
    footer: (
      <div className={`${accent} flex items-center gap-2`}>
        <QuietLinks project={project} className="mr-auto hidden flex-wrap gap-1 sm:-ml-3 sm:flex" />
        {action ? (
          <div className="grid flex-1 sm:flex-none sm:[&>a]:min-w-56" data-detail-primary>
            <PrimaryButton project={project} action={action} />
          </div>
        ) : null}
      </div>
    ),
  }
}

/**
 * The slim Featured, for the preview at /preview/sidebar (owner, 2026-12-13:
 * "yes build the slimmer lab on the preview", then "i feel like we should be able
 * to get a detailed modal view of the featured content"): the two featured
 * builds as clip cards, side by side from 1024px, each opening its detail in a
 * modal (FeaturedDetail.tsx), at `#featured-<slug>` for a link. Same id as the
 * full part, so the sidebar's scroll spy finds it.
 */
export default function FeaturedSlim({ mark }: { mark?: React.ReactNode } = {}) {
  const projects = featured.filter((p) => p.group === 'featured')
  const withDetails = projects.map((p) => ({ project: p, parts: detailParts(p) }))
  const detailed = withDetails.filter((d): d is { project: FeaturedProject; parts: DetailParts } => d.parts !== null)
  return (
    <section id="featured" aria-label="Featured" className="lab-accent-featured py-8" data-lab-slim>
      <div className="mx-auto max-w-site px-5 sm:px-8">
        <Reveal className="[&>div]:mb-6">
          <LabSubheader title="Featured" icon={mark ?? <StarIcon />} />
        </Reveal>
        <ClipTurns count={projects.length}>
          <FeaturedDetails
            items={detailed.map(({ project }) => ({ slug: project.buildSlug, title: project.title, slot: projects.indexOf(project) }))}
            details={detailed.map(({ parts }) => parts)}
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
