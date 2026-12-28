import Image from 'next/image'
import Link from 'next/link'
import { FiArrowLeft, FiArrowRight, FiArrowUpRight, FiDownload, FiGithub } from 'react-icons/fi'
import JsonLd from '@/components/JsonLd'
import Navbar from '@/components/layout/Navbar'
import type { Build } from '@/data/builds'
import { shelfMeta, getShelf } from '@/data/shelves'
import Reveal from '@/components/ui/Reveal'
import FadeIn from '@/components/ui/FadeIn'
import { BUILT_WITH } from '@/components/builds/BuiltWith'
import AppDemoFrame from '@/components/builds/demos/AppDemoFrame'
import { DemoSceneProvider } from '@/components/builds/demos/scene'
import StickyAppBar from '@/components/builds/desktop/StickyAppBar'
import BuildPageLog from '@/components/log/BuildPageLog'
import SaidAndPasted, { PlaySampleButton } from '@/components/builds/scribe/SaidAndPasted'
import HoverFeatures from '@/components/builds/scribe/HoverFeatures'
import TryCue from '@/components/builds/scribe/TryCue'
import AtAGlance from '@/components/builds/scribe/AtAGlance'
import ScribeMoreBuilds from '@/components/builds/scribe/ScribeMoreBuilds'
import VoicePaste from '@/components/builds/scribe/VoicePaste'
import { newsreader } from '@/components/builds/scribe/fonts'
import { THEME, focusRing, primaryButton, secondaryButton, serifHeading } from '@/components/builds/scribe/theme'
import { BUILD_ICONS } from '@/lib/build-meta'
import { buildFacts } from '@/lib/build-facts'
import { getRecentActivity } from '@/lib/build-log'
import { desktopDownloads } from '@/lib/downloads'
import { windowsAppJsonLd } from '@/lib/seo'
import { TechGlyph, type TechKey } from '@/lib/tech-icons'
import {
  SCRIBE_BUILT,
  SCRIBE_CLOSING,
  SCRIBE_SMARTSCREEN,
  SCRIBE_TODAY,
  SCRIBE_VOICE_PASTE_SHIPPED,
  SCRIBE_WITH_VOICE,
} from '@/data/scribe-page'
import './page.css'

/**
 * Scribe's page, /builds/scribe (app/builds/[slug]/BuildPageView.tsx). Its own
 * layout (owner, 2026-12-16: "I just don't like our build page. I like the
 * aesthetics and the delivery of Cantrip's information", then "like Cantrip,
 * aesthetic-wise"), worked out on a preview and made the real page on
 * 2026-12-21 (owner: "yes make the preview the real Scribe page").
 *
 * Calm and editorial, and dark (owner, 2026-12-20: "the redesign is improved
 * but its light themed"; the paper look became Cantrip's dark mode, ./theme.ts):
 * a cool near-black page that runs up under the site's bar, a serif for the
 * headings with one italic phrase each, the site's sans for the rest,
 * hairlines instead of boxes, pill buttons, and room around one idea per
 * section: a promise and Download beside Play sample; what you said and what
 * Scribe pastes; a working copy of the window beside what it does (hover previews a
 * feature, a click puts the visitor into the window doing it); one privacy sentence; why and how it is built, each part of the stack
 * with its mark; a short build log; one closing call to action, on a dark band
 * that runs into the site's footer.
 *
 * Owner, 2026-12-20: the window sits on the page's own color with a shadow,
 * not on a band of its own; a small "Try it" line says it is usable; no
 * screenshots section; voice paste is listed as coming, with nothing to try.
 * Then: the build's facts at a glance just under the promise; the sample
 * to play with, landing in a message box; the Slint badge under How it's
 * built; and the site's own build log.
 *
 * Owner, 2026-12-21: the demo is called what it is, a working copy (a React
 * one, components/builds/demos/scribe); the unsigned installer, updates and
 * paused Mac and Linux are said plainly; How it runs is part of How it's
 * built; and the page ends on three more builds that run on your PC.
 *
 * Wide on large screens (owner, 2026-12-16: "much wider"), with prose held to
 * a readable measure. The column is the site's own (`max-w-site`), widened for
 * this page only (./page.css), so the header, the page and the footer share
 * their edges at every width.
 *
 * `voicePaste` is the page for the day Scribe can paste your voice (0.22.0;
 * owner, 2026-12-27): a sample that can go out as a recording, a section on
 * who can listen, and the words that are true then. Until that day only
 * /preview/builds/scribe-voice asks for it; SCRIBE_VOICE_PASTE_SHIPPED turns
 * it on here.
 */
export default async function ScribePage({ build, voicePaste = SCRIBE_VOICE_PASTE_SHIPPED }: { build: Build; voicePaste?: boolean }) {
  const words = voicePaste ? SCRIBE_WITH_VOICE : SCRIBE_TODAY
  const slug = build.slug
  const shelf = shelfMeta[getShelf(build)]
  const icon = BUILD_ICONS[slug]
  const demo = build.demo!
  const activity = await getRecentActivity(slug, Infinity)
  const windows = (await desktopDownloads(build.tryIt!.download!)).windows
  const download = { href: build.tryIt!.href, label: build.tryIt!.label, facts: windows?.facts }
  // The same facts as every build page's sidebar (lib/build-facts.ts), with Slint's mark first: the native window is drawn with it (build.builtWith).
  const facts = await buildFacts(build, activity)
  const glance = build.builtWith?.includes('slint') ? { ...facts, tech: ['slint' as const, ...facts.tech.filter((t) => t !== 'slint')] } : facts

  const wrap = 'mx-auto w-full max-w-site px-5 sm:px-8'
  const gap = 'py-24 sm:py-32'
  // A heading on the left, what it says on the right.
  const split = 'lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-16'
  const h2 = `${serifHeading} text-[2.6rem] leading-none sm:text-6xl`
  // Each part of the stack with its marks: its own `tech`, and Slint's mark for the native window,
  // which data/builds.tsx files under Rust.
  const marks = (item: Build['stack'][number]): TechKey[] => [
    ...(item.name.startsWith('Slint') ? (['slint'] as const) : []),
    ...(item.tech ?? []),
  ]

  const app = windowsAppJsonLd({
    name: build.name,
    description: build.solution,
    path: `/builds/${slug}`,
    image: `/builds/${slug}/og.png`,
    download: download.href,
    version: facts.version,
    category: 'UtilitiesApplication',
    systems: 'Windows 10, Windows 11',
    license: `${build.github}/blob/main/LICENSE`,
    source: build.github!,
  })

  return (
    <>
      <JsonLd data={app} />
      <Navbar />
      <StickyAppBar name={build.name} icon={icon} href={download.href} buttonClassName={primaryButton} />
      {/* The page's own dark runs up under the site's bar, which is clear at the top and turns to its own dark, with a hairline, once scrolled. */}
      <main id="main-content" tabIndex={-1} className={`${newsreader.variable} relative min-h-screen ${THEME.bg} pt-[68px] focus:outline-none`} data-scribe-page>
        <div className={`${THEME.bg} ${THEME.ink}`}>
          <div className={`${wrap} pt-6`}>
            <Link href={shelf.href} className={`-my-2.5 inline-flex items-center gap-2 py-2.5 text-sm font-semibold ${THEME.quiet} transition-colors hover:text-scribe-accent`}>
              <FiArrowLeft className="h-4 w-4" />
              Back to {shelf.label}
            </Link>

            {/* 1. The promise */}
            <FadeIn>
              {/* The longer promise needs more room at its larger sizes, to stay on two lines. */}
              <header className={`mx-auto max-w-5xl pt-14 pb-12 text-center sm:pt-20 sm:pb-16 ${voicePaste ? 'xl:max-w-6xl 2xl:max-w-7xl' : ''}`} data-scribe-hero>
                <div className="flex items-center justify-center gap-2.5">
                  {icon ? <Image src={icon} alt="" width={36} height={36} className="h-9 w-9 rounded-[10px]" priority /> : null}
                  <h1 className="text-lg font-semibold tracking-tight">{build.name}</h1>
                  <span className={`text-sm ${THEME.quiet}`}>for Windows</span>
                </div>
                <p
                  className={`${serifHeading} mt-8 text-[3.4rem] leading-[0.95] text-balance sm:text-[5.5rem] lg:text-[7rem] 2xl:text-[8.5rem]`}
                  data-headline
                >
                  {/* Its italic phrase starts a line of its own from 640px, never "As" alone at the end of the first. */}
                  {words.headline.lead} <em className={`text-scribe-accent ${voicePaste ? 'sm:inline-block' : ''}`}>{words.headline.accent}</em>
                </p>
                <p className={`mx-auto mt-8 max-w-[34rem] text-lg leading-relaxed text-pretty sm:text-xl ${THEME.body}`}>{words.subline}</p>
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
                <p id="scribe-download-facts" className={`mt-4 text-sm ${THEME.quiet}`}>
                  {download.facts}
                </p>
                <p className={`mx-auto mt-1.5 max-w-[34rem] text-sm text-balance ${THEME.quiet}`} data-smartscreen>
                  {SCRIBE_SMARTSCREEN}
                </p>
              </header>
            </FadeIn>

            {/* 1b. At a glance: the build's facts, in context right under the promise */}
            <div className="mb-24 sm:mb-32">
              <AtAGlance facts={glance} />
            </div>

            {/* 2. What you said, what Scribe pastes */}
            <div className="pb-24 sm:pb-32">
              <SaidAndPasted voicePaste={voicePaste} />
            </div>

            {/* 2b. Why paste a recording, and how */}
            {voicePaste ? (
              <Reveal>
                <VoicePaste />
              </Reveal>
            ) : null}
          </div>

          {/* 3. A working copy of the window beside what it does: hover previews a feature, a click hands it to the visitor. */}
          <div className={`relative ${wrap}`} data-scribe-band>
            {/* Where the homepage's "Try it in your browser" lands (AppTurnsRows). A mark of its own that takes no room,
                not the demo's box, which rises 40px as it is revealed. It sits partway down `gap`'s space over the demo, so the
                "Try it" line shows right under the site's bar and, below 1024px, the app's (StickyAppBar). */}
            <span id="live-demo" aria-hidden className="absolute top-9 sm:top-17 lg:top-28" />
            <Reveal>
              <DemoSceneProvider>
                <div
                  className={`border-t ${THEME.line} ${gap} lg:grid lg:grid-cols-[21rem_minmax(0,1fr)] lg:items-start lg:gap-12 xl:grid-cols-[22rem_minmax(0,1fr)] min-[90rem]:grid-cols-[minmax(0,1fr)_50rem] min-[90rem]:gap-20`}
                  data-build-hero="scribe"
                >
                  {/* The demo first in the markup and on a phone; beside the list, sticky, from 1024px. */}
                  <figure className="lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1 [&_[data-build-demo]]:scroll-mt-36" data-build-picture="">
                    <TryCue />
                    {/* On the page's own color (owner, 2026-12-20: no band or panel around it): the window itself
                        stands apart, with a hairline edge, a deep shadow and a faint glow of the accent
                        (--sd-shadow, read by the demo's own stylesheet). */}
                    <div
                      className="[--sd-shadow:0_0_0_1px_rgba(236,232,222,0.14),0_30px_80px_-20px_rgba(0,0,0,0.85),0_20px_110px_-30px_rgba(142,162,255,0.32)]"
                      data-demo-panel
                    >
                      <AppDemoFrame id={demo.id} name={build.name} width={demo.width} height={demo.height} still={demo.still} watch={demo.watch} />
                    </div>
                    <figcaption className={`mt-4 text-center text-sm ${THEME.quiet}`}>
                      A working copy of Scribe, running on sample data. Nothing you do here is recorded.
                    </figcaption>
                  </figure>
                  <div className="mt-16 lg:col-start-1 lg:row-start-1 lg:mt-0">
                    <HoverFeatures name={build.name} features={build.highlights ?? []} voice={words.feature} coming={words.coming} />
                  </div>
                </div>
              </DemoSceneProvider>
            </Reveal>
          </div>

          <div className={wrap}>
            {/* 4. One privacy sentence */}
            <Reveal>
              <section className={`border-t ${THEME.line} ${gap} text-center`} aria-labelledby="privacy-heading" data-privacy>
                <h2 id="privacy-heading" className={`font-mono text-xs tracking-[0.2em] uppercase ${THEME.quiet}`}>
                  Privacy
                </h2>
                <p className={`${serifHeading} mx-auto mt-6 max-w-4xl text-4xl leading-[1.08] text-balance sm:text-[3.5rem]`}>{words.privacy.sentence}</p>
                <p className={`mx-auto mt-7 max-w-[38rem] text-base leading-relaxed ${THEME.body}`}>{words.privacy.detail}</p>
              </section>
            </Reveal>

            {/* 5. Why, in a breath */}
            <Reveal>
              <section id="story" className={`scroll-mt-20 border-t ${THEME.line} ${gap} ${split}`} aria-labelledby="story-heading">
                <h2 id="story-heading" className={h2}>
                  Why I <em className="text-scribe-accent">built it.</em>
                </h2>
                <p className={`mt-7 max-w-[38rem] text-lg leading-relaxed text-pretty sm:text-xl lg:mt-1 ${THEME.body}`}>{build.problem}</p>
              </section>
            </Reveal>

            {/* 6. How it is built, and what that means for the download */}
            <Reveal>
              <section id="built" className={`scroll-mt-20 border-t ${THEME.line} ${gap} ${split}`} aria-labelledby="built-heading">
                <div>
                  <h2 id="built-heading" className={h2}>
                    How it&apos;s <em className="text-scribe-accent">built.</em>
                  </h2>
                  <p className={`mt-6 max-w-[28rem] text-[0.95rem] leading-relaxed ${THEME.body}`} data-stack-note>
                    {words.download}
                  </p>
                  <dl className="mt-6 max-w-[28rem] space-y-4 text-[0.95rem] leading-relaxed" data-runs>
                    <div>
                      <dt className="font-semibold">Updates</dt>
                      <dd className={THEME.body}>{SCRIBE_BUILT.updates}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold">Mac and Linux</dt>
                      <dd className={THEME.body}>
                        {SCRIBE_BUILT.otherSystems.body}{' '}
                        <a
                          href={SCRIBE_BUILT.otherSystems.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`rounded-sm font-semibold whitespace-nowrap text-scribe-accent underline decoration-scribe-accent/40 underline-offset-4 transition-colors hover:text-scribe-paper ${focusRing}`}
                        >
                          {SCRIBE_BUILT.otherSystems.link}
                          <span className="sr-only"> (opens in a new tab)</span>
                        </a>
                      </dd>
                    </div>
                  </dl>
                  {/* Built with: Slint's own badge, unchanged (its license asks for it; components/builds/BuiltWith.tsx). */}
                  {build.builtWith?.length ? (
                    <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3" data-built-with="">
                      <h3 className={`font-mono text-[0.7rem] tracking-label uppercase ${THEME.quiet}`}>Built with</h3>
                      <ul className="flex items-center gap-4">
                        {build.builtWith.map((key) => {
                          const item = BUILT_WITH[key]
                          return (
                            <li key={key}>
                              <a
                                href={item.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="-m-1 block rounded-full p-1 transition-transform hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-scribe-accent motion-reduce:transition-none"
                              >
                                <Image src={item.src} alt={item.alt} width={item.width} height={item.height} unoptimized className="h-10 w-auto" />
                                <span className="sr-only"> (opens in a new tab)</span>
                              </a>
                            </li>
                          )
                        })}
                      </ul>
                      <p className={`basis-full text-sm ${THEME.quiet}`}>The native Windows app is drawn with Slint.</p>
                    </div>
                  ) : null}
                </div>
                {/* `process`: old links to this page's Process notes (until 2026-12-21) land on the parts it is made of. */}
                <dl id="process" className={`mt-10 scroll-mt-28 self-start border-t ${THEME.line} lg:mt-2`}>
                  {build.stack.map((item) => (
                    <div key={item.name} className={`grid gap-1.5 border-b ${THEME.line} py-4 sm:grid-cols-[14.5rem_minmax(0,1fr)] sm:gap-6`} data-stack-row>
                      <dt className="flex items-start gap-2.5 text-sm font-semibold">
                        {/* Each part's marks (lib/tech-icons.tsx), in a fixed slot so the names line up. */}
                        <span className="mt-px flex w-9 shrink-0 items-center gap-1" data-stack-marks>
                          {marks(item).map((t) => (
                            <TechGlyph key={t} tech={t} className="h-4 w-4" />
                          ))}
                        </span>
                        <span className="min-w-0">{item.name}</span>
                      </dt>
                      <dd className={`text-sm leading-relaxed ${THEME.body}`}>{item.detail}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            </Reveal>

            {/* 7. The site's own build log (owner, 2026-12-20: he prefers it), the newest few, then all of it on /builds */}
            <div id="log" className={`scroll-mt-28 border-t ${THEME.line} pb-24 sm:pb-32`}>
              <BuildPageLog
                name={build.name}
                entries={activity}
                slug={slug}
                limit={4}
                intro={`The latest shipped to ${build.name}, pulled from GitHub.`}
                className="mx-auto max-w-4xl pt-24 sm:pt-32"
                headingClassName={`${serifHeading} text-[2.6rem] leading-none sm:text-6xl [&_em]:text-scribe-accent`}
              />
            </div>
          </div>
        </div>

        {/* 8. One closing call to action, on the site's own deeper dark, running into its footer */}
        <div className={`border-t ${THEME.line} bg-darkBlue text-slate-100`}>
          <div className={`${wrap} pt-24 pb-14 sm:pt-32`}>
            <section aria-labelledby="closing-heading" className="text-center" data-closing>
              <h2 id="closing-heading" className={`${serifHeading} text-5xl leading-none text-balance sm:text-7xl`}>
                {SCRIBE_CLOSING.lead} <em className={THEME.accent}>{SCRIBE_CLOSING.accent}</em>
              </h2>
              <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
                <a href={download.href} className={primaryButton}>
                  <FiDownload aria-hidden className="h-4 w-4" />
                  {download.label}
                </a>
                {build.github ? (
                  <a
                    href={build.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={secondaryButton}
                  >
                    <FiGithub aria-hidden className="h-4 w-4" />
                    Source on GitHub
                    <FiArrowUpRight aria-hidden className="h-4 w-4" />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ) : null}
              </div>
              {download.facts ? <p className={`mt-4 text-sm ${THEME.quiet}`}>{download.facts}</p> : null}
              <p className={`mx-auto mt-1.5 max-w-[34rem] text-sm text-balance ${THEME.quiet}`}>{SCRIBE_SMARTSCREEN}</p>
            </section>

            <div id="more" className="mt-24 scroll-mt-24 border-t border-white/8 pt-16 sm:mt-32">
              <ScribeMoreBuilds />
            </div>

            <div className="mt-12 flex justify-center">
              <Link href="/builds" className={secondaryButton} data-all-builds>
                All builds
                <FiArrowRight aria-hidden className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </main>
    </>
  )
}
