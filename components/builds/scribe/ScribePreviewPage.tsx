import Image from 'next/image'
import Link from 'next/link'
import { FiArrowLeft, FiArrowUpRight, FiDownload, FiGithub } from 'react-icons/fi'
import Navbar from '@/components/layout/Navbar'
import type { Build } from '@/data/builds'
import { shelfMeta, getShelf } from '@/data/shelves'
import Reveal from '@/components/ui/Reveal'
import FadeIn from '@/components/ui/FadeIn'
import MoreBuilds from '@/components/builds/MoreBuilds'
import BuiltWith from '@/components/builds/BuiltWith'
import AppDemoFrame from '@/components/builds/demos/AppDemoFrame'
import { DemoSceneProvider } from '@/components/builds/demos/scene'
import { LightboxGallery, LightboxThumb } from '@/components/builds/Lightbox'
import StickyAppBar from '@/components/builds/desktop/StickyAppBar'
import SaidAndPasted, { PlaySampleButton } from '@/components/builds/scribe/SaidAndPasted'
import HoverFeatures from '@/components/builds/scribe/HoverFeatures'
import PaperLog from '@/components/builds/scribe/PaperLog'
import { newsreader } from '@/components/builds/scribe/fonts'
import { PAPER, primaryButton, secondaryButton, serifHeading } from '@/components/builds/scribe/paper'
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
} from '@/data/scribe-page'

/**
 * Scribe's page in a new direction, on its preview only (/preview/builds/scribe;
 * owner, 2026-12-16: "I just don't like our build page. I like the aesthetics
 * and the delivery of Cantrip's information", then "like Cantrip,
 * aesthetic-wise"), pending his look. The live page (/builds/scribe) is
 * unchanged, and Pulse and Traybay keep the desktop app layout (DesktopAppPage).
 *
 * Calm and editorial: warm paper under the site's dark bar, a serif for the
 * headings with one italic phrase each, the site's sans for the rest,
 * hairlines instead of boxes, pill buttons, and room around one idea per
 * section: a promise and Download beside Play sample; what you said and what
 * Scribe pastes; the real window, live, beside what it does (hover drives it);
 * the screens with captions; what ships where; one privacy sentence; why and
 * how it is built; a short build log; one closing call to action, on a dark
 * band that runs into the site's footer.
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
  const version = windows?.facts?.split(' · ')[1]

  const wrap = 'mx-auto w-full max-w-6xl px-5 sm:px-8 xl:max-w-[88rem] 2xl:max-w-[104rem] 2xl:px-12'
  const gap = 'py-24 sm:py-32'
  const h2 = `${serifHeading} text-[2.6rem] leading-none sm:text-6xl`

  return (
    <>
      <Navbar />
      <StickyAppBar name={build.name} icon={icon} href={download.href} />
      {/* The site's bar sits on a strip of its own dark; the page below it is paper. */}
      <main id="main-content" tabIndex={-1} className={`${newsreader.variable} relative min-h-screen bg-darkBlue pt-[68px] focus:outline-none`} data-scribe-preview>
        <div className={`${PAPER.bg} ${PAPER.ink}`}>
          <div className={`${wrap} pt-6`}>
            <Link href={shelf.href} className={`-my-2.5 inline-flex items-center gap-2 py-2.5 text-sm font-semibold ${PAPER.quiet} transition-colors hover:text-[#2747C9]`}>
              <FiArrowLeft className="h-4 w-4" />
              Back to {shelf.label}
            </Link>

            {/* 1. The promise */}
            <FadeIn>
              <header className="mx-auto max-w-5xl pt-14 pb-20 text-center sm:pt-20 sm:pb-28" data-scribe-hero>
                <div className="flex items-center justify-center gap-2.5">
                  {icon ? <Image src={icon} alt="" width={36} height={36} className="h-9 w-9 rounded-[10px]" priority /> : null}
                  <h1 className="text-lg font-semibold tracking-tight">{build.name}</h1>
                  <span className={`text-sm ${PAPER.quiet}`}>for Windows</span>
                </div>
                <p
                  className={`${serifHeading} mt-8 text-[3.4rem] leading-[0.95] text-balance sm:text-[5.5rem] lg:text-[7rem] 2xl:text-[8.5rem]`}
                  data-headline
                >
                  {SCRIBE_HEADLINE.lead} <em className="text-[#2747C9]">{SCRIBE_HEADLINE.accent}</em>
                </p>
                <p className={`mx-auto mt-8 max-w-[34rem] text-lg leading-relaxed text-pretty sm:text-xl ${PAPER.body}`}>{SCRIBE_SUBLINE}</p>
                <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
                  <a
                    id="app-download-phone"
                    href={download.href}
                    aria-describedby={download.facts ? 'scribe-download-facts' : undefined}
                    className={primaryButton}
                    data-app-download
                  >
                    <FiDownload aria-hidden className="h-4 w-4" />
                    {/* "Download" on a phone, so Play sample fits beside it; screen readers always hear the platform. */}
                    {download.label === 'Download for Windows' ? (
                      <span>
                        Download<span className="sr-only sm:not-sr-only"> for Windows</span>
                      </span>
                    ) : (
                      download.label
                    )}
                  </a>
                  <PlaySampleButton className={secondaryButton} />
                </div>
                <p id="scribe-download-facts" className={`mt-4 text-sm ${PAPER.quiet}`}>
                  {download.facts}
                  {license ? ` · ${license}, free and open source` : ''}
                </p>
              </header>
            </FadeIn>

            {/* 2. What you said, what Scribe pastes */}
            <div className={`border-t ${PAPER.line} ${gap}`}>
              <SaidAndPasted />
            </div>
          </div>

          {/* 3. The real window, live, beside what it does: hover or focus a feature to play it. */}
          <div className={PAPER.band}>
            <Reveal>
              <DemoSceneProvider>
                <div
                  className={`${wrap} ${gap} lg:grid lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start lg:gap-14 xl:grid-cols-[22rem_minmax(0,1fr)] xl:gap-20`}
                  data-build-hero="scribe"
                >
                  {/* The demo first in the markup and on a phone; beside the list, sticky, from 1024px. */}
                  <figure className="lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1 [&_[data-build-demo]]:scroll-mt-36" data-build-picture="">
                    {/* A dark panel, so the demo's own controls read as they do on the rest of the site. Below
                        640px the demo takes back the page's side padding to fill the screen (AppDemoFrame's
                        bleed), so the panel runs edge to edge too, with that same padding inside it. */}
                    <div className="-mx-5 bg-[#141519] px-5 pt-3 pb-5 sm:mx-0 sm:rounded-[1.25rem] sm:pt-4 sm:pb-6 sm:shadow-[0_30px_60px_-30px_rgba(24,25,29,0.45)]">
                      <AppDemoFrame id={demo.id} name={build.name} width={demo.width} height={demo.height} still={demo.still} watch={demo.watch} />
                    </div>
                    <figcaption className={`mt-4 text-center text-sm ${PAPER.quiet}`}>
                      Scribe&apos;s window, working on sample data. Nothing you do here is recorded.
                    </figcaption>
                  </figure>
                  <div className="mt-16 lg:col-start-1 lg:row-start-1 lg:mt-0">
                    <HoverFeatures name={build.name} features={build.highlights ?? []} />
                  </div>
                </div>
              </DemoSceneProvider>
            </Reveal>
          </div>

          <div className={wrap}>
            {/* 4. The screens, each with a caption */}
            <Reveal>
              <section className={gap} aria-labelledby="screens-heading">
                <h2 id="screens-heading" className={h2}>
                  Inside the <em className="text-[#2747C9]">app.</em>
                </h2>
                <LightboxGallery images={build.images} title={build.name}>
                  {/* A phone swipes through them in one row; from 640px they sit in a grid. */}
                  <ul
                    className="-mx-5 mt-10 flex snap-x snap-mandatory scroll-px-5 gap-5 overflow-x-auto px-5 pb-3 [scrollbar-width:thin] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-x-8 sm:gap-y-12 sm:overflow-visible sm:px-0 sm:pb-0 xl:grid-cols-4"
                    data-screens
                  >
                    {build.images.map((img, i) => (
                      <li key={img.src} className="w-[84%] shrink-0 snap-start sm:w-auto">
                        <figure>
                          <LightboxThumb index={i} label={img.alt} className="w-full rounded-2xl border border-[#18191D]/10 bg-[#E4DFD3] p-2.5">
                            <span className="relative block aspect-[8/5] overflow-hidden rounded-lg">
                              <Image src={img.src} alt={img.alt} fill sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 84vw" className="object-cover" />
                            </span>
                          </LightboxThumb>
                          <figcaption className={`mt-3.5 text-sm leading-snug text-pretty ${PAPER.body}`}>{SCRIBE_CAPTIONS[img.src] ?? img.alt}</figcaption>
                        </figure>
                      </li>
                    ))}
                  </ul>
                </LightboxGallery>
              </section>
            </Reveal>

            {/* 5. What ships, plainly: one row each, between hairlines */}
            <Reveal>
              <section className={`border-t ${PAPER.line} ${gap} lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-20`} aria-labelledby="ships-heading">
                <div>
                  <h2 id="ships-heading" className={h2}>
                    Where it <em className="text-[#2747C9]">runs.</em>
                  </h2>
                  <p className={`mt-5 max-w-[26rem] text-[0.95rem] leading-relaxed ${PAPER.body}`}>
                    Scribe is Windows only for now. Every release is built and signed in CI, and the app updates itself.
                  </p>
                </div>
                <ul className={`mt-10 border-t ${PAPER.line} lg:mt-2`} data-platforms>
                  {SCRIBE_PLATFORMS.map((p) => (
                    <li key={p.name} className={`border-b ${PAPER.line} py-5`} data-platform={p.state}>
                      <div className="flex items-baseline justify-between gap-4">
                        <h3 className="text-base font-semibold">{p.name}</h3>
                        <span className={`font-mono text-xs tracking-wider uppercase ${p.state === 'Ships' ? 'text-[#2747C9]' : PAPER.quiet}`}>{p.state}</span>
                      </div>
                      <p className={`mt-2 max-w-[40rem] text-[0.95rem] leading-relaxed ${PAPER.body}`}>
                        {p.body}
                        {p.state === 'Ships' && version ? ` Now ${version}.` : ''}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            </Reveal>

            {/* 6. One privacy sentence */}
            <Reveal>
              <section className={`border-t ${PAPER.line} ${gap} text-center`} aria-labelledby="privacy-heading" data-privacy>
                <h2 id="privacy-heading" className={`font-mono text-xs tracking-[0.2em] uppercase ${PAPER.quiet}`}>
                  Privacy
                </h2>
                <p className={`${serifHeading} mx-auto mt-6 max-w-4xl text-4xl leading-[1.08] text-balance sm:text-[3.5rem]`}>{SCRIBE_PRIVACY.sentence}</p>
                <p className={`mx-auto mt-7 max-w-[38rem] text-base leading-relaxed ${PAPER.body}`}>{SCRIBE_PRIVACY.detail}</p>
              </section>
            </Reveal>

            {/* 7. Why, and how it is built */}
            <Reveal>
              <section className={`border-t ${PAPER.line} ${gap} grid gap-16 lg:grid-cols-2 lg:gap-20`} aria-label="Why I built it, and how">
                <div id="story" className="scroll-mt-28">
                  <h2 className={h2}>
                    Why I <em className="text-[#2747C9]">built it.</em>
                  </h2>
                  <p className={`mt-7 max-w-[34rem] text-lg leading-relaxed text-pretty ${PAPER.body}`}>{build.problem}</p>
                  <p className={`mt-4 max-w-[34rem] text-lg leading-relaxed text-pretty ${PAPER.body}`}>{build.solution}</p>
                </div>
                <div id="built" className="scroll-mt-28">
                  <h2 className={h2}>
                    How it&apos;s <em className="text-[#2747C9]">built.</em>
                  </h2>
                  {build.stackNote ? (
                    <p className={`mt-5 text-[0.95rem] ${PAPER.body}`} data-stack-note>
                      {build.stackNote}
                    </p>
                  ) : null}
                  <dl className={`mt-7 border-t ${PAPER.line}`}>
                    {build.stack.map((item) => (
                      <div key={item.name} className={`grid gap-1 border-b ${PAPER.line} py-4 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-6`}>
                        <dt className="text-sm font-semibold">{item.name}</dt>
                        <dd className={`text-sm leading-relaxed ${PAPER.body}`}>{item.detail}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </section>
            </Reveal>

            {/* 8. A short build log */}
            <Reveal>
              {/* No rule above: the stack's list ends in one. */}
              <div id="log" className="scroll-mt-28 pt-8 pb-24 sm:pb-32">
                <div className="max-w-4xl">
                  <PaperLog name={build.name} slug={slug} entries={activity} />
                </div>
              </div>
            </Reveal>
          </div>
        </div>

        {/* 9. One closing call to action, on dark, running into the site's footer */}
        <div className="bg-darkBlue text-slate-100">
          <div className={`${wrap} pt-24 pb-14 sm:pt-32`}>
            <section aria-labelledby="closing-heading" className="text-center" data-closing>
              <h2 id="closing-heading" className={`${serifHeading} text-5xl leading-none text-balance text-[#F6F3EC] sm:text-7xl`}>
                {SCRIBE_CLOSING.lead} <em className="text-[#8EA2FF]">{SCRIBE_CLOSING.accent}</em>
              </h2>
              <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
                <a
                  href={download.href}
                  className="inline-flex items-center gap-2 rounded-full bg-[#F6F3EC] px-5 py-2.5 text-[0.95rem] font-semibold text-[#18191D] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8EA2FF]"
                >
                  <FiDownload aria-hidden className="h-4 w-4" />
                  {download.label}
                </a>
                {build.github ? (
                  <a
                    href={build.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[0.95rem] font-semibold text-[#F6F3EC] ring-1 ring-white/20 ring-inset transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8EA2FF]"
                  >
                    <FiGithub aria-hidden className="h-4 w-4" />
                    Source on GitHub
                    <FiArrowUpRight aria-hidden className="h-4 w-4" />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ) : null}
              </div>
              {download.facts ? <p className="mt-4 text-sm text-slate-400">{download.facts}</p> : null}
            </section>

            {build.builtWith && <BuiltWith items={build.builtWith} />}
            {build.builtWith?.includes('slint') ? <p className="mt-2 text-xs text-slate-450">The native Windows app is drawn with Slint.</p> : null}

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
        </div>
      </main>
    </>
  )
}
