import Image from 'next/image'
import Link from 'next/link'
import { FiArrowLeft, FiArrowUpRight, FiChevronDown, FiDownload, FiGithub } from 'react-icons/fi'
import { FaApple, FaLinux, FaWindows } from 'react-icons/fa6'
import Navbar from '@/components/layout/Navbar'
import { isWindowsOnly, type Build } from '@/data/builds'
import { shelfMeta, getShelf } from '@/data/shelves'
import Reveal from '@/components/ui/Reveal'
import BuildPageLog from '@/components/log/BuildPageLog'
import RepoButtons from '@/components/ui/RepoButtons'
import ActionLabel from '@/components/ui/ActionLabel'
import { DOWNLOADS, desktopDownloads, downloadCaption, hasDesktopLayout, isDesktopApp, latestAsset } from '@/lib/downloads'
import PlatformDownload from '@/components/builds/PlatformDownload'
import { getRecentActivity } from '@/lib/build-log'
import N8buildsCaseStudy from '@/components/builds/n8builds/CaseStudy'
import { LightboxGallery, LightboxThumb } from '@/components/builds/Lightbox'
import MoreBuilds from '@/components/builds/MoreBuilds'
import BuiltWith from '@/components/builds/BuiltWith'
import DemoNotices from '@/components/builds/DemoNotices'
import N8gamesPage from '@/components/builds/n8games/N8gamesPage'
import FadeIn from '@/components/ui/FadeIn'
import FeatureShots, { type Feature } from '@/components/builds/FeatureShots'
import StackTabs from '@/components/builds/StackTabs'
import { BUILD_ICONS } from '@/lib/build-meta'
import { TechGlyph, type TechKey } from '@/lib/tech-icons'
import ProductStage from '@/components/builds/ProductStage'
import AppDemoFrame from '@/components/builds/demos/AppDemoFrame'
import demoStyles from '@/components/builds/demos/AppDemoFrame.module.css'
import { DemoSceneProvider } from '@/components/builds/demos/scene'
import FeatureScenes from '@/components/builds/FeatureScenes'
import BuildSidebar, { BuildFactsPanel, type BuildFacts, type PagePart } from '@/components/builds/BuildSidebar'
import { repoFacts, repoFromUrl } from '@/lib/github-stars'
import { LOG_TIME_ZONE, type LogEntry } from '@/lib/build-log'
import { buildDayLog } from '@/lib/build-day-log'
import { AppIdentityPhone, AppIdentitySidebar } from '@/components/builds/desktop/AppIdentity'
import StickyAppBar from '@/components/builds/desktop/StickyAppBar'
import BuildPitch from '@/components/builds/desktop/BuildPitch'
import BuildDayLog from '@/components/builds/desktop/BuildDayLog'
import ScribePreviewPage from '@/components/builds/scribe/ScribePreviewPage'
import CopyMenu from '@/components/agents/CopyMenu'
import { buildMarkdownPath, buildPath } from '@/lib/agents/build-markdown'
import { askPrompt } from '@/lib/agents/open-in'
import { absoluteUrl } from '@/lib/seo'

/**
 * A build's page (app/builds/[slug]/page.tsx), and its preview
 * (app/preview/builds/[slug]/page.tsx), which passes `previewDemo` to show a
 * live demo that is not on the live page yet (the build's `previewDemo`), and
 * `desktopLayout` for a desktop app's new layout (DesktopAppPage), pending the owner.
 * `copyMenu` shows the Copy menu (copy link or Markdown, open in ChatGPT or
 * Claude) under the header's actions; off everywhere until the owner has seen
 * it on /agents (2026-12-16).
 */
export default async function BuildPageView({
  build: listed,
  previewDemo = false,
  desktopLayout = false,
  copyMenu = false,
}: {
  build: Build
  previewDemo?: boolean
  desktopLayout?: boolean
  copyMenu?: boolean
}) {
  const build = previewDemo && listed.previewDemo ? { ...listed, demo: listed.previewDemo } : listed
  if (desktopLayout && hasDesktopLayout(build)) {
    // Scribe's preview tries a new direction (owner, 2026-12-16: "I like the aesthetics and the
    // delivery of Cantrip's information"); Pulse and Traybay keep the desktop app layout.
    return build.slug === 'scribe' ? <ScribePreviewPage build={build} /> : <DesktopAppPage build={build} />
  }
  const slug = build.slug

  // n8games has its own page in the games' own look, with a page per game
  // under it (owner, 2026-11-16: "fun and light ... on brand to the thing that we built").
  if (slug === 'n8games') {
    return (
      <>
        <Navbar />
        <N8gamesPage />
      </>
    )
  }

  const shelf = shelfMeta[getShelf(build)]
  const activity = await getRecentActivity(slug, Infinity)
  // How it's built: the layers this build has, in order.
  const layers = (['Frontend', 'Backend', 'Cloud'] as const).filter((layer) => build.stack.some((item) => item.layer === layer))
  // Its features, each with the index of its screenshot, if it has one.
  // A build with a live demo shows no screenshots here: its features drive the demo (FeatureScenes).
  const features: Feature[] = (build.highlights ?? []).map(({ shot, scene: _scene, leave: _leave, ...h }) =>
    shot && !build.demo ? { ...h, shot: build.images.findIndex((i) => i.src === shot) } : h,
  )
  const onDemo = !!build.demo && features.length > 0
  const icon = BUILD_ICONS[build.slug]
  const caption = build.tryIt?.download ? await downloadCaption(build.tryIt.download) : undefined
  const facts = await buildFacts(build, activity)
  // A demo, clip or picture to put beside the header from 1024px.
  const split = !!build.demo || !!build.clip || build.images.length > 0
  // A demo of a whole window (Scribe's) gets more of the row, so it shows nearer its real size.
  const wideDemo = (build.demo?.width ?? 0) > 700

  // This site's own page is its own layout: a case study for developers
  // deciding whether to fork it (linked from the homepage's "Use as a template").
  if (slug === 'n8builds') {
    return (
      <>
        <Navbar />
        <N8buildsCaseStudy build={build} activity={activity} />
      </>
    )
  }

  return (
    <>
      <Navbar />
      <main
        id="main-content"
        tabIndex={-1}
        className="relative min-h-screen bg-darkBlue text-slate-100 focus:outline-none"
      >
        <div className="mx-auto max-w-6xl px-5 pt-24 pb-10 sm:px-8 md:pt-28 md:pb-14">
          {/* Top nav */}
          <Link
            href={shelf.href}
            className="-my-2.5 inline-flex items-center gap-2 py-2.5 text-sm font-semibold text-slate-400 hover:text-cyan-300 transition-colors"
          >
            <FiArrowLeft className="w-4 h-4" />
            Back to {shelf.label}
          </Link>

          <LightboxGallery images={build.images} title={build.name}>
            {/* Header (owner, 2026-11-09): everything about the build (the
                kind, the name and tagline, the actions, Star | GitHub), then
                the product. From 1024px a build with a picture or clip puts
                the header on the left and the product on the right (owner,
                2026-12-10: "on the left side not at the top"); otherwise, and
                on narrower screens, the header is centred above it. Above the
                fold, so it fades in with CSS on load (FadeIn), never Reveal. */}
            <DemoSceneProvider>
            <div
              className={`mt-6 md:mt-8 ${split ? `lg:grid ${wideDemo ? demoStyles.wideStage : 'lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]'} lg:gap-x-10 ${onDemo ? 'lg:grid-rows-[auto_1fr]' : ''} ${build.demo ? 'lg:items-start' : 'lg:items-center'}` : ''}`}
              data-build-hero={split ? 'split' : 'centred'}
            >
            {/* Beside a tall live demo the text starts level with the demo's label, not centered on it.
                The demo sits straight on the page, in no box of its own (owner, 2026-12-12:
                "a box container that was kind of weird ... a flush container color"). */}
            <header className={`text-center ${split ? 'lg:text-left' : ''}`}>
              <FadeIn>
                <p className="font-mono text-xs font-semibold tracking-[0.16em] text-cyan-300/90 uppercase">
                  {build.category}
                  {build.status ? <span className="text-slate-450"> · {build.status}</span> : null}
                </p>
                <div className={`mt-3 flex items-center justify-center gap-4 ${split ? 'lg:justify-start' : ''}`}>
                  {icon && (
                    <Image
                      src={icon}
                      alt=""
                      width={64}
                      height={64}
                      unoptimized={icon.endsWith('.svg')}
                      className="h-12 w-12 shrink-0 rounded-2xl ring-1 ring-white/10 sm:h-14 sm:w-14"
                    />
                  )}
                  <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
                    <span className="bg-linear-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
                      {build.name}
                    </span>
                  </h1>
                </div>
                <p className={`mx-auto mt-2 max-w-2xl text-lg text-balance text-slate-300 md:text-xl ${split ? 'lg:mx-0' : ''}`}>{build.tagline}</p>

                <BuildActions build={build} caption={caption} left={split} />
                {copyMenu && (
                  <div className={`mt-4 flex justify-center ${split ? 'lg:justify-start' : ''}`}>
                    <CopyMenu
                      name={`${build.name} page`}
                      pageUrl={absoluteUrl(buildPath(slug))}
                      markdownUrl={buildMarkdownPath(slug)}
                      prompt={askPrompt(absoluteUrl(buildMarkdownPath(slug)), `tell me about ${build.name}.`)}
                    />
                  </div>
                )}
              </FadeIn>
            </header>

            {/* The product: a live demo on sample data (AppDemoFrame), its clip
                and Try it live (ProductStage), or for a build without them its
                first screenshot, large. */}
            {build.demo ? (
              <FadeIn
                delay={0.12}
                className={`mt-8 md:mt-10 lg:mt-0 ${onDemo ? 'lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1 lg:row-span-2' : ''}`}
                data-build-picture=""
              >
                <AppDemoFrame
                  id={build.demo.id}
                  name={build.name}
                  width={build.demo.width}
                  height={build.demo.height}
                  still={build.demo.still}
                  watch={build.demo.watch}
                />
                {build.demo.notices && <DemoNotices fonts={build.demo.notices.fonts} />}
              </FadeIn>
            ) : build.clip ? (
              <FadeIn delay={0.12} className="mt-8 md:mt-10 lg:mt-0" data-build-picture="">
                <ProductStage name={build.name} clip={build.clip} tryLive={build.tryLive} />
              </FadeIn>
            ) : build.images.length > 0 ? (
              <FadeIn delay={0.12} className="mt-8 md:mt-10 lg:mt-0" data-build-picture="">
                <LightboxThumb index={0} label={build.images[0].alt} className={`mx-auto w-full max-w-4xl rounded-2xl border border-white/8 bg-linear-to-br ${build.color}`}>
                  {/* A desktop app's picture is a small window capture: taller on a phone, so it is not tiny. */}
                  <span className={`relative block ${build.category === 'Desktop app' ? 'aspect-4/3 sm:aspect-video' : 'aspect-video'}`}>
                    <Image
                      src={build.images[0].src}
                      alt={build.images[0].alt}
                      fill
                      priority
                      sizes="(max-width: 1024px) 100vw, 680px"
                      className="object-scale-down p-3 transition-transform duration-500 group-hover/shot:scale-[1.02] motion-reduce:transition-none md:p-4"
                    />
                  </span>
                </LightboxThumb>
              </FadeIn>
            ) : null}

            {/* The features go with the demo they drive: under the header beside it from 1024px, under it on a phone. */}
            {onDemo && (
              <FadeIn delay={0.2} className="mt-10 lg:col-start-1 lg:row-start-2 lg:mt-8 lg:pb-44">
                <FeatureScenes name={build.name} features={build.highlights ?? []} />
              </FadeIn>
            )}
            </div>
            </DemoSceneProvider>

            <BuildFactsPanel facts={facts} />

            {/* The story, beside the sidebar from 1024px (owner, 2026-11-09). */}
            <div className="lg:mt-12 lg:grid lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-12 xl:grid-cols-[15rem_minmax(0,1fr)] xl:gap-16">
              <BuildSidebar facts={facts} parts={pageParts(build, features.length > 0, layers.length > 0, activity.length > 0)} />
              <div className="min-w-0">
                {/* What it does: a mark and a few words per feature, each beside its own screenshot when it has one */}
                {features.length > 0 && !onDemo && (
                  <Reveal>
                    <section id="features" aria-labelledby="highlights-heading" className="mt-10 scroll-mt-24 lg:mt-0">
                      <h2 id="highlights-heading" className={sectionHeading}>
                        <span className="sr-only">What {build.name} does</span>
                        <span aria-hidden>
                          What it{' '}
                          <span className="bg-linear-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">does</span>
                        </span>
                      </h2>
                      <div className="mt-4">
                        <FeatureShots features={features} images={build.images} tall={build.images.some((i) => i.tall)} />
                      </div>
                    </section>
                  </Reveal>
                )}
                <StoryParts build={build} layers={layers} />
                {/* Its whole build log, by month */}
                <div id="log" className="scroll-mt-24">
                  <BuildPageLog name={build.name} entries={activity} className="mt-12" />
                </div>
              </div>
            </div>
          </LightboxGallery>

          {/* Attribution a build's license asks for (Slint), a quiet row above the next builds */}
          {build.builtWith && <BuiltWith items={build.builtWith} />}

          {/* The next builds to look at */}
          <div id="more" className="scroll-mt-24">
            <MoreBuilds current={build.slug} className="mt-12" />
          </div>

          {/* Footer nav */}
          <footer className="mt-12 pt-6 border-t border-white/8 flex flex-wrap items-center justify-between gap-4">
            <Link
              href="/builds"
              className="-my-2.5 inline-flex items-center gap-2 py-2.5 text-sm font-semibold text-slate-400 hover:text-cyan-300 transition-colors"
            >
              <FiArrowLeft className="w-4 h-4" />
              All builds
            </Link>
            <a
              href="https://github.com/n8watkins"
              target="_blank"
              rel="noopener noreferrer"
              className="-my-2.5 inline-flex items-center gap-2 py-2.5 text-sm font-semibold text-slate-400 hover:text-cyan-300 transition-colors"
            >
              <FiGithub className="w-4 h-4" />
              github.com/n8watkins
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </footer>
        </div>
      </main>
    </>
  )
}

/**
 * The build's story under what it does: the problem and the build, any
 * invitation and credits, how it's built (a tab per layer) and the process
 * notes. Ids for the sidebar's links (pageParts).
 */
function StoryParts({
  build,
  layers,
  story = true,
}: {
  build: Build
  layers: ('Frontend' | 'Backend' | 'Cloud')[]
  /** Off where the page draws its own why and build (DesktopAppPage's BuildPitch). */
  story?: boolean
}) {
  return (
    <>
        {/* Why, and the build: a sentence each, in one card that reads in a
            few seconds (owner, 2026-12-10: "too wordy"). */}
        {story && build.problem && (
          <Reveal>
            <section
              id="story"
              className="mt-10 scroll-mt-24 divide-y divide-white/6 overflow-hidden rounded-2xl border border-white/8 bg-white/3"
              aria-label="Why I built it"
            >
              <div className="grid gap-1 px-5 py-4 sm:grid-cols-[6rem_minmax(0,1fr)] sm:gap-4">
                <h2 className="text-xs font-bold tracking-widest text-slate-400 uppercase sm:pt-1">Why</h2>
                <p className="leading-relaxed text-slate-200">{build.problem}</p>
              </div>
              <div className="grid gap-1 bg-linear-to-br from-cyan-500/[0.07] to-blue-600/[0.07] px-5 py-4 sm:grid-cols-[6rem_minmax(0,1fr)] sm:gap-4">
                <h2 className="text-xs font-bold tracking-widest text-cyan-400 uppercase sm:pt-1">The build</h2>
                <p className="leading-relaxed text-slate-200">{build.solution}</p>
              </div>
            </section>
          </Reveal>
        )}

        {/* An invitation to the visitor, for a door the header doesn't already open */}
        {build.cta && (
          <Reveal>
            <section
              aria-labelledby="cta-heading"
              className="mt-4 flex flex-col gap-4 rounded-2xl border border-cyan-400/25 bg-cyan-400/[0.06] p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <h2 id="cta-heading" className="text-lg font-bold text-slate-50">
                  {build.cta.heading}
                </h2>
                <p className="mt-1 text-slate-300">{build.cta.body}</p>
              </div>
              <a
                href={build.cta.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-linear-to-r from-blue-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:scale-[1.02] hover:from-blue-500 hover:to-cyan-400"
              >
                {build.cta.label}
                <FiArrowUpRight className="h-4 w-4" />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </section>
          </Reveal>
        )}

        {/* Who the build stands on */}
        {build.credits && build.credits.length > 0 && (
          <Reveal>
            <section
              className="mt-4 rounded-2xl border border-white/8 bg-white/3 px-5 py-4"
              aria-labelledby="credits-heading"
            >
              <h2
                id="credits-heading"
                className="text-xs font-bold uppercase tracking-widest text-slate-400"
              >
                Credits
              </h2>
              <ul className="mt-2 space-y-2">
                {build.credits.map((credit) => (
                  <li key={credit.href} className="text-slate-300 leading-relaxed">
                    <a
                      href={credit.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-cyan-300 underline decoration-cyan-300/30 underline-offset-4 hover:text-cyan-200"
                    >
                      {credit.name}
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                    : {credit.note}
                  </li>
                ))}
              </ul>
            </section>
          </Reveal>
        )}

        {/* How it's built: one section, a tab per layer, each with its stack
            cards and the one-line choice behind each (owner, 2026-11-08) */}
        {layers.length > 0 && (
          <Reveal>
            <section id="built" className="mt-12 scroll-mt-24" aria-labelledby="how-built-heading">
              <h2 id="how-built-heading" className={sectionHeading}>
                How it&apos;s{' '}
                <span className="bg-linear-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">built</span>
              </h2>
              {build.stackNote ? (
                <p className="mx-auto mt-2 max-w-2xl text-center text-sm text-slate-400" data-stack-note>
                  {build.stackNote}
                </p>
              ) : null}
              <div className="mt-4">
                <StackTabs
                  tabs={layers.map((layer) => ({
                    label: layer,
                    panel: (
                      // A lone card sits centred, not alone in a two-column grid.
                      <ul
                        aria-label={`${build.name}: ${layer}`}
                        className={`grid gap-3 ${build.stack.filter((item) => item.layer === layer).length > 1 ? 'sm:grid-cols-2' : 'mx-auto max-w-xl'}`}
                      >
                        {build.stack
                          .filter((item) => item.layer === layer)
                          .map((item) => (
                            <li
                              key={item.name}
                              className="flex gap-3.5 rounded-xl border border-white/8 bg-white/3 p-4 transition-[border-color,background-color,translate] duration-200 hover:-translate-y-0.5 hover:border-white/15 hover:bg-white/5 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                            >
                              {item.tech && item.tech.length > 0 && (
                                <span aria-hidden className="flex shrink-0 -space-x-1.5 pt-0.5">
                                  {item.tech.slice(0, 3).map((t) => (
                                    <span key={t} className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-[#0a1428]">
                                      <TechGlyph tech={t} className="h-[18px] w-[18px]" />
                                    </span>
                                  ))}
                                </span>
                              )}
                              <span className="min-w-0">
                                <span className="block text-sm font-bold text-slate-100">{item.name}</span>
                                <span className="mt-1 block text-sm leading-relaxed text-slate-400">{item.detail}</span>
                              </span>
                            </li>
                          ))}
                      </ul>
                    ),
                  }))}
                />
              </div>
            </section>
          </Reveal>
        )}

        {/* Process notes: the first few open, the rest folded under "more"
            (a native <details>, like the build log's "Earlier"). */}
        {build.process.length > 0 && (
          <Reveal>
            <section id="process" className="mt-12 scroll-mt-24" aria-label="Process notes">
              <h2 className={sectionHeading}>
                Process{' '}
                <span className="bg-linear-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
                  notes
                </span>
              </h2>
              <div className="mx-auto mt-4 max-w-3xl">
                <ProcessNotes notes={build.process.slice(0, OPEN_NOTES)} />
                {build.process.length > OPEN_NOTES && (
                  <details className="group/notes mt-2">
                    <summary className="mx-auto flex min-h-11 w-fit cursor-pointer list-none items-center gap-2 rounded-xl px-4 text-sm font-semibold text-slate-300 transition-colors hover:bg-white/[0.04] hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300 [&::-webkit-details-marker]:hidden">
                      <span className="group-open/notes:hidden">
                        {build.process.length - OPEN_NOTES} more {build.process.length - OPEN_NOTES === 1 ? 'note' : 'notes'}
                      </span>
                      <span className="hidden group-open/notes:inline">Fewer notes</span>
                      <FiChevronDown aria-hidden className="h-4 w-4 transition-transform group-open/notes:rotate-180 motion-reduce:transition-none" />
                    </summary>
                    <ProcessNotes notes={build.process.slice(OPEN_NOTES)} start={OPEN_NOTES} />
                  </details>
                )}
              </div>
            </section>
          </Reveal>
        )}
    </>
  )
}

/**
 * A desktop app's page in its new layout, on its preview page only
 * (/preview/builds/<slug>; owner, 2026-12-16), pending his look: the live
 * page is unchanged.
 *
 * - The app's identity (its icon, name, one line and a plain Download) and its
 *   basics (stack, license, version, source) live in the sidebar from 1024px,
 *   which stays in view as the page scrolls; the header no longer repeats
 *   them ("the hero is cannibalizing what should be sidebar-only"). Below
 *   1024px they head the page, and a slim bar with the icon, name and
 *   Download takes over once they scroll away (StickyAppBar).
 * - The live demo, its notices right under it, and the features that drive it.
 * - A short why and build (BuildPitch), then how it's built and process notes.
 * - A short build log: the homepage's build log card for this build, beside
 *   the month's days (BuildDayLog).
 */
async function DesktopAppPage({ build }: { build: Build }) {
  const slug = build.slug
  const shelf = shelfMeta[getShelf(build)]
  const activity = await getRecentActivity(slug, Infinity)
  const layers = (['Frontend', 'Backend', 'Cloud'] as const).filter((layer) => build.stack.some((item) => item.layer === layer))
  const facts = await buildFacts(build, activity)
  const log = buildDayLog(activity)
  const icon = BUILD_ICONS[slug]
  const demo = build.demo!
  const features = build.highlights ?? []
  const wideDemo = demo.width > 700
  const perOs = await desktopDownloads(build.tryIt!.download!)
  const identity = {
    name: build.name,
    icon,
    kind: build.status ? `${build.category} · ${build.status}` : build.category,
    tagline: build.tagline,
    download: { href: build.tryIt!.href, label: build.tryIt!.label, facts: perOs.windows?.facts },
    windowsOnly: build.availableOn ? isWindowsOnly(build.availableOn) : false,
  }
  const parts: PagePart[] = [
    features.length ? ({ id: 'features', label: 'What it does', icon: 'features' } as const) : null,
    { id: 'story', label: 'Why I built it', icon: 'story' } as const,
    layers.length ? ({ id: 'built', label: "How it's built", icon: 'built' } as const) : null,
    build.process.length ? ({ id: 'process', label: 'Process notes', icon: 'process' } as const) : null,
    log ? ({ id: 'log', label: 'Build log', icon: 'log' } as const) : null,
    { id: 'more', label: 'More builds', icon: 'more' } as const,
  ].filter((p) => p !== null)

  return (
    <>
      <Navbar />
      <StickyAppBar name={build.name} icon={icon} href={build.tryIt!.href} />
      <main id="main-content" tabIndex={-1} className="relative min-h-screen bg-darkBlue text-slate-100 focus:outline-none" data-desktop-layout>
        <div className="mx-auto max-w-6xl px-5 pt-24 pb-10 sm:px-8 md:pt-28 md:pb-14">
          <Link
            href={shelf.href}
            className="-my-2.5 inline-flex items-center gap-2 py-2.5 text-sm font-semibold text-slate-400 transition-colors hover:text-cyan-300"
          >
            <FiArrowLeft className="h-4 w-4" />
            Back to {shelf.label}
          </Link>

          <div className="mt-6 md:mt-8 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-10 xl:grid-cols-[15rem_minmax(0,1fr)] xl:gap-14">
            <BuildSidebar facts={facts} parts={parts} top={<AppIdentitySidebar {...identity} />} />
            <div className="min-w-0">
              <FadeIn>
                <AppIdentityPhone {...identity} facts={facts} />
              </FadeIn>

              {/* The demo and the features that drive it: side by side where both fit (768 to
                  1023px, and from 1280px beside the sidebar), the demo first otherwise. */}
              <DemoSceneProvider>
                <div
                  className={`mt-10 lg:mt-0 ${wideDemo ? '' : 'md:grid md:grid-cols-[minmax(0,1fr)_auto] md:items-start md:gap-8 lg:block xl:grid xl:gap-10'}`}
                  data-build-hero="desktop"
                >
                  <FadeIn
                    delay={0.12}
                    // Below 1024px a "Show me" scrolls the demo clear of the site's bar and the app's (StickyAppBar).
                    className={`[&_[data-build-demo]]:scroll-mt-36 lg:[&_[data-build-demo]]:scroll-mt-24 ${wideDemo ? '' : 'md:sticky md:top-36 md:col-start-2 md:row-start-1 lg:static xl:sticky xl:top-24'}`}
                    data-build-picture=""
                  >
                    <AppDemoFrame id={demo.id} name={build.name} width={demo.width} height={demo.height} still={demo.still} watch={demo.watch} />
                    {demo.notices && <DemoNotices fonts={demo.notices.fonts} />}
                  </FadeIn>
                  {features.length > 0 && (
                    <FadeIn
                      delay={0.2}
                      className={`mt-10 ${wideDemo ? '' : 'md:col-start-1 md:row-start-1 md:mt-0 lg:mt-10 xl:mt-0'}`}
                    >
                      <FeatureScenes name={build.name} features={features} />
                    </FadeIn>
                  )}
                </div>
              </DemoSceneProvider>

              <div className="mt-14">
                <Reveal>
                  <BuildPitch build={build} />
                </Reveal>
              </div>
              <StoryParts build={build} layers={layers} story={false} />

              {log ? (
                <div id="log" className="mt-14 scroll-mt-24">
                  <Reveal>
                    <BuildDayLog name={build.name} slug={slug} log={log} />
                  </Reveal>
                </div>
              ) : null}

              {build.builtWith && <BuiltWith items={build.builtWith} />}
              <div id="more" className="scroll-mt-24">
                <MoreBuilds current={slug} className="mt-12" />
              </div>
            </div>
          </div>

          <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/8 pt-6">
            <Link
              href="/builds"
              className="-my-2.5 inline-flex items-center gap-2 py-2.5 text-sm font-semibold text-slate-400 transition-colors hover:text-cyan-300"
            >
              <FiArrowLeft className="h-4 w-4" />
              All builds
            </Link>
            <a
              href="https://github.com/n8watkins"
              target="_blank"
              rel="noopener noreferrer"
              className="-my-2.5 inline-flex items-center gap-2 py-2.5 text-sm font-semibold text-slate-400 transition-colors hover:text-cyan-300"
            >
              <FiGithub className="h-4 w-4" />
              github.com/n8watkins
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </footer>
        </div>
      </main>
    </>
  )
}

/** How many process notes show before "more". */
const OPEN_NOTES = 2

/** The build page's section headings (What it does, How it's built, Process notes). */
const sectionHeading = 'text-center text-2xl font-bold tracking-tight md:text-[1.75rem]'

/** Numbered process notes, from `start` + 1. */
function ProcessNotes({ notes, start = 0 }: { notes: string[]; start?: number }) {
  return (
    <ol start={start + 1} className={`space-y-3 ${start > 0 ? 'mt-3' : ''}`}>
      {notes.map((note, i) => (
        <li key={start + i} className="flex gap-3">
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-cyan-400/20 bg-cyan-400/10 text-[0.7rem] font-bold text-cyan-300">
            {start + i + 1}
          </span>
          <p className="text-[0.95rem] leading-relaxed text-slate-300">{note}</p>
        </li>
      ))}
    </ol>
  )
}

/** The sidebar's links: the parts this build's page has, in order. */
function pageParts(build: Build, features: boolean, layers: boolean, log: boolean): PagePart[] {
  return [
    build.clip && !build.demo ? ({ id: 'demo', label: 'See it in use', icon: 'demo' } as const) : null,
    features ? ({ id: 'features', label: 'What it does', icon: 'features' } as const) : null,
    build.problem ? ({ id: 'story', label: 'Why I built it', icon: 'story' } as const) : null,
    layers ? ({ id: 'built', label: "How it's built", icon: 'built' } as const) : null,
    build.process.length > 0 ? ({ id: 'process', label: 'Process notes', icon: 'process' } as const) : null,
    log ? ({ id: 'log', label: 'Build log', icon: 'log' } as const) : null,
    { id: 'more', label: 'More builds', icon: 'more' } as const,
  ].filter((p) => p !== null)
}

const shippedFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: LOG_TIME_ZONE })

/**
 * The sidebar's basics: what it is, where it is live, its stack's marks (each
 * once, in the stack's order), its license (GitHub's), its newest release and
 * when it last shipped.
 *
 * A build with a download reads its version and date from the release its
 * Download button fetches (GitHub's latest published release, lib/downloads.ts),
 * so the sidebar and the button's caption can never disagree. Others read the
 * newest release in their build log, which counts published releases only, and
 * a build with no release at all its newest entry. A site's "last shipped" is
 * its newest log entry of any kind, since it ships every change it deploys.
 */
async function buildFacts(build: Build, activity: LogEntry[]): Promise<BuildFacts> {
  const repo = build.github ? repoFromUrl(build.github) : null
  const { license } = repo ? await repoFacts(repo) : { license: null }
  const download = build.tryIt?.download ? DOWNLOADS[build.tryIt.download] : undefined
  const asset = download ? await latestAsset(download) : null
  const release = activity.find((e) => e.kind === 'release')
  const version = asset?.version ?? (release ? /v\d+(?:\.\d+)*\S*/.exec(release.title)?.[0] : undefined)
  // A download ships when its release does; a site ships with every change it deploys.
  const newest = asset?.publishedAt ? { date: asset.publishedAt } : download ? (release ?? activity[0]) : activity[0]
  // A tryIt to the repo itself (release-kit's "Get release-kit") isn't a live site: Source already links it.
  const live =
    build.liveSite ??
    (build.tryIt && /^https?:/.test(build.tryIt.href) && !build.tryIt.href.startsWith('https://github.com/') ? build.tryIt.href : undefined)
  return {
    name: build.name,
    category: build.category,
    status: build.status,
    live: live ? { href: live, label: new URL(live).host } : undefined,
    tech: [...new Set(build.stack.flatMap((item) => item.tech ?? []))] as TechKey[],
    license: license ?? undefined,
    version,
    lastShipped: newest ? shippedFormat.format(new Date(newest.date)) : undefined,
    repo: build.github && repo ? { href: build.github, label: repo } : undefined,
  }
}

const outline =
  'inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 transition-colors duration-200 hover:bg-white/10'

/** Opens in a new tab when it leaves the site. */
const away = (href: string) =>
  /^https?:/.test(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {}

/**
 * The page's actions (owner, 2026-11-08): the build's one main action to the
 * live thing (the same as its Lab row's), then every other way in that the row
 * leaves out (OpenPing's free tools and install guide, the landing page beside
 * an app or a download), then the Star | GitHub split button. The live site
 * sits with them, never on the screenshot, where it covered the app's own
 * controls (round 5 of 2026-11-02), and never twice. The main action is on
 * a line of its own, larger; the rest share the next line, quieter. All
 * centred under the tagline since the header became one column (2026-11-09).
 */
async function BuildActions({ build, caption, left = false }: { build: Build; caption?: string; left?: boolean }) {
  // From 1024px, beside the picture: everything starts at the left edge.
  const start = left ? 'lg:items-start' : ''
  const justify = left ? 'lg:justify-start' : ''
  const main = build.tryIt
  const quiet = (build.moreActions ?? []).filter((a) => a.quiet)
  const more = (build.moreActions ?? []).filter((a) => !a.quiet)
  const sameAs = (a: string, b: string) => a.replace(/\/$/, '') === b.replace(/\/$/, '')
  const live =
    build.liveSite && !(main && sameAs(main.href, build.liveSite)) ? build.liveSite : undefined
  // A desktop app with a build per OS (Scribe, Pulse, Traybay) leads with the visitor's OS, the others quiet under it.
  const perOs = isDesktopApp(main?.download) ? await desktopDownloads(main.download) : null
  const windowsOnly = build.availableOn ? isWindowsOnly(build.availableOn) : false
  return (
    <div className={`mt-6 flex flex-col items-center ${start}`}>
      {perOs ? (
        <PlatformDownload name={build.name} downloads={perOs} availableOn={build.availableOn} left={left} />
      ) : main ? (
        // A download carries what it fetches close under it.
        <div className={`flex max-w-full flex-col items-center gap-1.5 ${start}`}>
          <a
            href={main.href}
            {...away(main.href)}
            {...(caption ? { 'aria-describedby': 'build-download-facts' } : {})}
            className="inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-blue-600 to-cyan-700 px-6 py-3 text-base font-semibold text-white shadow-lg shadow-blue-900/30 transition-colors duration-200 hover:from-blue-700 hover:to-cyan-800"
          >
            {main.download ? <FiDownload aria-hidden className="h-4 w-4" /> : null}
            <ActionLabel label={main.label} />
            {/^https?:/.test(main.href) ? (
              <>
                <FiArrowUpRight aria-hidden className="h-4 w-4" />
                <span className="sr-only"> (opens in a new tab)</span>
              </>
            ) : null}
          </a>
          {caption ? (
            <p id="build-download-facts" className="text-xs text-slate-400">
              {caption}
            </p>
          ) : null}
        </div>
      ) : null}
      <div className={`flex flex-wrap items-center justify-center gap-2.5 ${justify} ${main ? 'mt-4' : ''}`}>
        {more.map((action) => (
          <a key={action.href} href={action.href} {...away(action.href)} className={outline}>
            {action.label}
            <FiArrowUpRight aria-hidden className="h-4 w-4" />
            {/^https?:/.test(action.href) && <span className="sr-only"> (opens in a new tab)</span>}
          </a>
        ))}
        {live ? (
          <a href={live} {...away(live)} className={outline}>
            {build.liveSiteIsLanding ? 'Visit the landing page' : 'Visit live site'}
            <FiArrowUpRight aria-hidden className="h-4 w-4" />
            {/^https?:/.test(live) && <span className="sr-only"> (opens in a new tab)</span>}
          </a>
        ) : null}
        {build.github ? (
          <RepoButtons href={build.github} name={build.name} className="[&>a]:py-2.5" />
        ) : null}
        {windowsOnly ? <AvailableOn availableOn={build.availableOn!} /> : null}
      </div>
      {quiet.length > 0 && (
        // The quiet links share one line, wrapping on phones.
        <div className={`mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 ${justify}`}>
          {quiet.map((action) => (
            <a
              key={action.href}
              href={action.href}
              {...away(action.href)}
              className="inline-flex items-center gap-1.5 py-1 text-sm font-semibold text-slate-300 transition-colors hover:text-cyan-200"
            >
              {/* One underline under the whole label, marks included (a bottom border:
                  a text underline would break at each mark). */}
              <span className="border-b border-white/30 pb-px">
                <ActionLabel label={action.label} />
              </span>
              {/^https?:/.test(action.href) && <span className="sr-only"> (opens in a new tab)</span>}
            </a>
          ))}
        </div>
      )}
      {build.availableOn && !windowsOnly ? <AvailableOn availableOn={build.availableOn} left={left} /> : null}
    </div>
  )
}

/**
 * Which systems the app runs on (owner, 2026-11-29; made compact 2026-12-10:
 * "just say windows only"). An app that runs only on Windows gets one chip,
 * "Windows only", beside Star | GitHub (Scribe, Pulse, Traybay); one with
 * real support elsewhere would get one line with each system's mark and a few words, wrapping on
 * a phone. "Planned" is not available, and says so.
 */
function AvailableOn({ availableOn, left = false }: { availableOn: NonNullable<Build['availableOn']>; left?: boolean }) {
  if (isWindowsOnly(availableOn)) {
    return (
      <p
        data-available-on
        data-windows-only
        className="inline-flex items-center gap-2 rounded-xl border border-white/8 px-3.5 py-2.5 text-sm font-semibold text-slate-300"
      >
        <FaWindows aria-hidden className="h-3.5 w-3.5 text-cyan-300" />
        Windows only
      </p>
    )
  }
  const rows = [
    ['Windows', FaWindows, availableOn.windows],
    ['macOS', FaApple, availableOn.mac],
    ['Linux', FaLinux, availableOn.linux],
  ] as const
  return (
    <section aria-label="Available on" data-available-on className={`mt-4 flex max-w-xl flex-col items-center ${left ? 'lg:items-start' : ''}`}>
      <dl className={`flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-sm ${left ? 'lg:justify-start' : ''}`}>
        {rows.map(([os, Mark, support]) => (
          <div key={os} data-works={String(support.works)} className="flex items-center gap-1.5">
            <dt className="flex items-center gap-1.5 font-semibold text-slate-200">
              <Mark aria-hidden className="h-3.5 w-3.5" />
              {os}
            </dt>
            <dd className={support.works ? 'text-emerald-300' : 'text-slate-400'}>{support.short}</dd>
          </div>
        ))}
      </dl>
      {availableOn.note ? <p className={`mt-1.5 text-center text-xs text-slate-400 ${left ? 'lg:text-left' : ''}`}>{availableOn.note}</p> : null}
    </section>
  )
}
