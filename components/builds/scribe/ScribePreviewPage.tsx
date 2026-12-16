import Image from 'next/image'
import Link from 'next/link'
import { FiArrowLeft, FiArrowUpRight, FiDownload, FiGithub } from 'react-icons/fi'
import { FaWindows } from 'react-icons/fa6'
import Navbar from '@/components/layout/Navbar'
import type { Build } from '@/data/builds'
import { shelfMeta, getShelf } from '@/data/shelves'
import Reveal from '@/components/ui/Reveal'
import FadeIn from '@/components/ui/FadeIn'
import BuildPageLog from '@/components/log/BuildPageLog'
import MoreBuilds from '@/components/builds/MoreBuilds'
import BuiltWith from '@/components/builds/BuiltWith'
import AppDemoFrame from '@/components/builds/demos/AppDemoFrame'
import { DemoSceneProvider } from '@/components/builds/demos/scene'
import { LightboxGallery, LightboxThumb } from '@/components/builds/Lightbox'
import StickyAppBar from '@/components/builds/desktop/StickyAppBar'
import SaidAndPasted, { PlaySampleButton } from '@/components/builds/scribe/SaidAndPasted'
import HoverFeatures from '@/components/builds/scribe/HoverFeatures'
import { BUILD_ICONS } from '@/lib/build-meta'
import { getRecentActivity } from '@/lib/build-log'
import { desktopDownloads } from '@/lib/downloads'
import { repoFacts, repoFromUrl } from '@/lib/github-stars'
import {
  SCRIBE_CAPTIONS,
  SCRIBE_CLOSING,
  SCRIBE_HEADLINE,
  SCRIBE_PLATFORMS,
  SCRIBE_PRIVACY,
  SCRIBE_SUBLINE,
  type PlatformStatus,
} from '@/data/scribe-page'

/** How many of the newest log entries the page shows; "See all" opens the rest on /builds. */
const LOG_SHOWN = 5

/**
 * Scribe's page in a new direction, on its preview only (/preview/builds/scribe;
 * owner, 2026-12-16: "I just don't like our build page. I like the aesthetics
 * and the delivery of Cantrip's information"), pending his look. The live page
 * (/builds/scribe) is unchanged, and Pulse and Traybay keep the desktop app
 * layout (DesktopAppPage).
 *
 * One idea per section, in plain statements, with room around each:
 * a promise and Download beside Play sample; what you said and what Scribe
 * pastes; the real window, live, beside what it does (hover drives it); the
 * screens with captions; what ships where; one privacy sentence; why and how
 * it is built; a short build log; one closing call to action.
 *
 * Wide on large screens (owner, 2026-12-16: "much wider"): up to 88rem at
 * 1280px and 104rem at 1536px, with prose held to a readable measure.
 */
export default async function ScribePreviewPage({ build }: { build: Build }) {
  const slug = build.slug
  const shelf = shelfMeta[getShelf(build)]
  const icon = BUILD_ICONS[slug]
  const demo = build.demo!
  const activity = await getRecentActivity(slug, Infinity)
  const windows = (await desktopDownloads(build.tryIt!.download!)).windows
  const repo = build.github ? repoFromUrl(build.github) : null
  const { license } = repo ? await repoFacts(repo) : { license: null }
  const download = { href: build.tryIt!.href, label: build.tryIt!.label, facts: windows?.facts }

  const wrap = 'mx-auto w-full max-w-6xl px-5 sm:px-8 xl:max-w-[88rem] 2xl:max-w-[104rem] 2xl:px-12'
  const section = 'mt-24 sm:mt-32'

  return (
    <>
      <Navbar />
      <StickyAppBar name={build.name} icon={icon} href={download.href} />
      <main id="main-content" tabIndex={-1} className="relative min-h-screen bg-darkBlue text-slate-100 focus:outline-none" data-scribe-preview>
        <div className={`${wrap} pt-24 pb-12 md:pt-28`}>
          <Link
            href={shelf.href}
            className="-my-2.5 inline-flex items-center gap-2 py-2.5 text-sm font-semibold text-slate-400 transition-colors hover:text-cyan-300"
          >
            <FiArrowLeft className="h-4 w-4" />
            Back to {shelf.label}
          </Link>

          {/* 1. The promise */}
          <FadeIn>
            <header className="mt-10 max-w-5xl sm:mt-16" data-scribe-hero>
              <div className="flex items-center gap-3">
                {icon ? <Image src={icon} alt="" width={44} height={44} className="h-11 w-11 rounded-xl ring-1 ring-white/10" priority /> : null}
                <h1 className="text-2xl font-bold tracking-tight text-slate-100">{build.name}</h1>
                <span className="ml-1 inline-flex items-center gap-1.5 rounded-full border border-white/10 px-2.5 py-1 text-xs font-semibold text-slate-300">
                  <FaWindows aria-hidden className="h-3 w-3 text-cyan-300" />
                  Windows
                </span>
              </div>
              <p className="mt-8 text-[2.6rem] leading-[1.04] font-bold tracking-[-0.03em] text-balance text-slate-50 sm:text-6xl lg:text-7xl 2xl:text-[5.5rem]" data-headline>
                {SCRIBE_HEADLINE}
              </p>
              <p className="mt-6 max-w-[38rem] text-lg leading-relaxed text-pretty text-slate-300 sm:text-xl">{SCRIBE_SUBLINE}</p>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <a
                  id="app-download-phone"
                  href={download.href}
                  aria-describedby={download.facts ? 'scribe-download-facts' : undefined}
                  className={primaryButton}
                  data-app-download
                >
                  <FiDownload aria-hidden className="h-4 w-4" />
                  {download.label}
                </a>
                <PlaySampleButton className={secondaryButton} />
              </div>
              <p id="scribe-download-facts" className="mt-3 text-sm text-slate-400">
                {download.facts}
                {license ? ` · ${license}, free and open source` : ''}
              </p>
            </header>
          </FadeIn>

          {/* 2. What you said, what Scribe pastes */}
          <div className="mt-16 sm:mt-24">
            <SaidAndPasted />
          </div>

          {/* 3. The real window, live, beside what it does: hover or focus a feature to play it. */}
          <Reveal>
            <DemoSceneProvider>
              <div className={`${section} lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start lg:gap-12 xl:grid-cols-[19rem_minmax(0,1fr)] xl:gap-16`} data-build-hero="scribe">
                {/* The demo first in the markup and on a phone; beside the list, sticky, from 1024px. */}
                <figure className="lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1 [&_[data-build-demo]]:scroll-mt-36" data-build-picture="">
                  <AppDemoFrame id={demo.id} name={build.name} width={demo.width} height={demo.height} still={demo.still} watch={demo.watch} />
                  {/* Centered under the window, which keeps its real size and sits centered in a wide column. */}
                  <figcaption className="mt-3 text-center text-sm text-slate-400">
                    Scribe&apos;s window, working on sample data. Nothing you do here is recorded.
                  </figcaption>
                </figure>
                <div className="mt-12 lg:col-start-1 lg:row-start-1 lg:mt-0">
                  <HoverFeatures name={build.name} features={build.highlights ?? []} />
                </div>
              </div>
            </DemoSceneProvider>
          </Reveal>

          {/* 4. The screens, each with a caption */}
          <Reveal>
            <section className={section} aria-labelledby="screens-heading">
              <h2 id="screens-heading" className={heading}>
                Inside the app
              </h2>
              <LightboxGallery images={build.images} title={build.name}>
                {/* A phone swipes through them in one row; from 640px they sit in a grid. */}
                <ul className="-mx-5 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-3 [scrollbar-width:thin] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:gap-y-10 sm:overflow-visible sm:px-0 sm:pb-0 xl:grid-cols-4" data-screens>
                  {build.images.map((img, i) => (
                    <li key={img.src} className="w-[82%] shrink-0 snap-start sm:w-auto">
                      <figure>
                        <LightboxThumb index={i} label={img.alt} className="w-full rounded-2xl border border-white/8 bg-[#0a1428]">
                          <span className="relative block aspect-[8/5]">
                            <Image src={img.src} alt={img.alt} fill sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 82vw" className="object-contain" />
                          </span>
                        </LightboxThumb>
                        <figcaption className="mt-3 text-sm leading-snug text-pretty text-slate-300">{SCRIBE_CAPTIONS[img.src] ?? img.alt}</figcaption>
                      </figure>
                    </li>
                  ))}
                </ul>
              </LightboxGallery>
            </section>
          </Reveal>

          {/* 5. What ships, plainly */}
          <Reveal>
            <section className={section} aria-labelledby="ships-heading">
              <h2 id="ships-heading" className={heading}>
                Where it runs
              </h2>
              <ul className="mt-8 grid gap-4 md:grid-cols-3" data-platforms>
                {SCRIBE_PLATFORMS.map((p) => (
                  <PlatformCard key={p.name} platform={p} version={windows?.facts?.split(' · ')[1]} />
                ))}
              </ul>
            </section>
          </Reveal>

          {/* 6. One privacy sentence */}
          <Reveal>
            <section className={`${section} max-w-4xl`} aria-labelledby="privacy-heading" data-privacy>
              <h2 id="privacy-heading" className="font-mono text-[0.7rem] font-semibold tracking-[0.18em] text-slate-400 uppercase">
                Privacy
              </h2>
              <p className="mt-4 text-3xl leading-tight font-semibold tracking-tight text-balance text-slate-50 sm:text-4xl">{SCRIBE_PRIVACY.sentence}</p>
              <p className="mt-5 max-w-[40rem] text-base leading-relaxed text-slate-400">{SCRIBE_PRIVACY.detail}</p>
            </section>
          </Reveal>

          {/* 7. Why, and how it is built */}
          <Reveal>
            <section className={`${section} grid gap-12 lg:grid-cols-2 lg:gap-16`} aria-label="Why I built it, and how">
              <div id="story" className="scroll-mt-28">
                <h2 className={heading}>Why I built it</h2>
                <p className="mt-5 max-w-[36rem] text-lg leading-relaxed text-pretty text-slate-300">{build.problem}</p>
                <p className="mt-4 max-w-[36rem] text-lg leading-relaxed text-pretty text-slate-300">{build.solution}</p>
              </div>
              <div id="built" className="scroll-mt-28">
                <h2 className={heading}>How it&apos;s built</h2>
                <dl className="mt-5 divide-y divide-white/[0.07] border-y border-white/[0.07]">
                  {build.stack.map((item) => (
                    <div key={item.name} className="grid gap-1 py-3.5 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-5">
                      <dt className="text-sm font-semibold text-slate-100">{item.name}</dt>
                      <dd className="text-sm leading-relaxed text-slate-400">{item.detail}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </section>
          </Reveal>

          {/* 8. A short build log */}
          <div id="log" className="scroll-mt-28">
            <BuildPageLog name={build.name} entries={activity} slug={slug} limit={LOG_SHOWN} className={`${section} mx-auto max-w-4xl`} />
          </div>

          {/* 9. One closing call to action */}
          <Reveal>
            <section className={`${section} rounded-3xl border border-white/8 bg-linear-to-br from-cyan-400/[0.08] via-white/[0.02] to-blue-600/[0.08] px-6 py-14 text-center sm:px-10 sm:py-20`} aria-labelledby="closing-heading" data-closing>
              <h2 id="closing-heading" className="text-4xl font-bold tracking-[-0.02em] text-balance text-slate-50 sm:text-5xl">
                {SCRIBE_CLOSING}
              </h2>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <a href={download.href} className={primaryButton}>
                  <FiDownload aria-hidden className="h-4 w-4" />
                  {download.label}
                </a>
                {build.github ? (
                  <a href={build.github} target="_blank" rel="noopener noreferrer" className={secondaryButton}>
                    <FiGithub aria-hidden className="h-4 w-4" />
                    Source on GitHub
                    <FiArrowUpRight aria-hidden className="h-4 w-4" />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ) : null}
              </div>
              {download.facts ? <p className="mt-4 text-sm text-slate-400">{download.facts}</p> : null}
            </section>
          </Reveal>

          {build.builtWith && <BuiltWith items={build.builtWith} />}
          {build.builtWith?.includes('slint') ? (
            <p className="mt-2 text-xs text-slate-450">The Slint badge is for the native Windows app that is coming; today&apos;s download is built with Tauri.</p>
          ) : null}

          <div id="more" className="scroll-mt-24">
            <MoreBuilds current={slug} className="mt-16" />
          </div>

          <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/8 pt-6">
            <Link href="/builds" className="-my-2.5 inline-flex items-center gap-2 py-2.5 text-sm font-semibold text-slate-400 transition-colors hover:text-cyan-300">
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

const heading = 'text-2xl font-semibold tracking-tight text-slate-50 sm:text-3xl'

const primaryButton =
  'inline-flex items-center gap-2 rounded-full bg-slate-50 px-6 py-3 text-base font-semibold text-darkBlue transition-colors hover:bg-cyan-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300'

const secondaryButton =
  'inline-flex items-center gap-2 rounded-full border border-white/15 px-6 py-3 text-base font-semibold text-slate-100 transition-colors hover:border-white/30 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300'

const STATE_STYLE: Record<PlatformStatus['state'], string> = {
  Ships: 'bg-emerald-400/15 text-emerald-200 ring-emerald-300/25',
  Coming: 'bg-cyan-400/15 text-cyan-200 ring-cyan-300/25',
  Paused: 'bg-white/5 text-slate-300 ring-white/10',
}

function PlatformCard({ platform, version }: { platform: PlatformStatus; version?: string }) {
  return (
    <li className="rounded-2xl border border-white/8 bg-white/[0.025] p-5 sm:p-6" data-platform={platform.state}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold text-slate-100">{platform.name}</h3>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${STATE_STYLE[platform.state]}`}>{platform.state}</span>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-slate-400">
        {platform.body}
        {platform.state === 'Ships' && version ? <span className="text-slate-300"> Now {version}.</span> : null}
      </p>
    </li>
  )
}
