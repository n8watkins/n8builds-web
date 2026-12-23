import React from 'react'
import { FiArrowRight, FiCheck } from 'react-icons/fi'
import BubblingFlask from '@/components/ui/BubblingFlask'
import HeroV2 from '@/components/sections/HeroV2'
import Navbar from '@/components/layout/Navbar'
import SectionErrorBoundary from '@/components/SectionErrorBoundary'
import Reveal from '@/components/ui/Reveal'
import ScrollToTop from '@/components/ui/ScrollToTop'
import HomeEffects from '@/components/HomeEffects'
import NowBuilding from '@/components/sections/NowBuilding'
import BuildLogStrip from '@/components/sections/BuildLogStrip'
import FeaturedProjects from '@/components/sections/FeaturedProjects'
import GamesBandV2, { type GamesDecor } from '@/components/sections/GamesBandV2'
import UpcomingStrip from '@/components/sections/UpcomingStrip'
import NotionsStrip from '@/components/sections/NotionsStrip'
import ExtensionsShowcase from '@/components/sections/ExtensionsShowcase'
import HomeStack from '@/components/sections/HomeStack'
import HomePeople from '@/components/sections/HomePeople'
import HomeSidebar, { type SectionRowProps } from '@/components/sections/HomeSidebar'
import type { ButtonPart } from '@/components/ui/buttonPart'
import type PlayTabs from '@/components/wire/PlayTabs'
import { UPCOMING_LISTED } from '@/data/upcoming'
import { GAMES } from '@/data/games'
import type { Post } from '@/lib/sanity'

/**
 * What a preview puts in place of the live page's own parts. Each preview page imports what it
 * shows and hands it in here, because anything this file or a section imports is sent with `/` too,
 * shown or not. So a new preview part goes here, never behind a true or false switch.
 */
export interface HomeParts {
  /** The slimmer Lab (owner, 2026-12-13): Featured clip cards with a detail modal. */
  featured?: React.ReactNode
  /** The slimmer Lab's three What's cookin' rows. */
  upcoming?: React.ReactNode
  /** The interactive dev setup in the Loadout (owner, 2026-12-13): pick a piece to see what it is for. */
  setupPicker?: React.ReactNode
  /** The desktop apps: three equal cards (owner, 2026-12-13), or videos of their own windows (2026-12-21, /preview/app-tours-2). */
  apps?: React.ReactNode
  /** The games band's decoration (owner, 2026-12-13): each game's little character on its chip, and the robot and checkered flag around the words. */
  gamesDecor?: GamesDecor
  /** The newsletter sign-up at the end of the N8's Notions band (owner, 2026-12-13). */
  notionsCta?: React.ReactNode
  /** The page's glows, drifting slowly (owner, 2026-12-13). */
  glows?: React.ReactNode
  /** The build log's and notes' buttons (owner, 2026-12-16): they lift off a lit edge. */
  Button?: ButtonPart
  /** The template picker (owner, 2026-12-16): its icons play. */
  TemplateTabs?: typeof PlayTabs
  /** The section links (owner, 2026-12-21, /preview/section-row): a centered row under the navbar instead of the sidebar, from 1280px. */
  SectionRow?: React.ComponentType<SectionRowProps>
  /** The kit's buttons (owner, 2026-12-22, /preview/new-buttons): the ad's quote request, "See the full loadout", and "Send me a message" at the end. */
  quoteForm?: React.ReactNode
  loadoutButton?: React.ReactNode
  contactButton?: React.ReactNode
}

/**
 * Under "The Lab": true of its featured builds, extensions and templates (each
 * repo is public and MIT-licensed; "Tested on every pull request" left on 2026-11-09, round 8); the
 * upcoming projects are plans, some with no public repo yet.
 */
const LAB_POINTS = ['Public on GitHub', 'MIT-licensed', 'Star, fork or open an issue']

/**
 * A full-width homepage band. Alternating tones and a hairline between bands
 * separate the sections, which otherwise ran together on one flat background.
 * The band right under the hero uses `fadeIn` instead: no hairline, and its
 * tone eases in and out again, so the hero flows into it and it into the
 * build log. Its content fades up as it scrolls
 * into view; a tall band (the Lab) passes `reveal={false}` and reveals its
 * parts one by one instead.
 */
function Band({
  id,
  tone = 'base',
  fadeIn = false,
  reveal = true,
  as: Tag = 'div',
  children,
}: {
  id?: string
  tone?: 'base' | 'raised'
  fadeIn?: boolean
  reveal?: boolean
  as?: 'div' | 'section'
  children: React.ReactNode
}) {
  const background = fadeIn
    ? // Eases in under the hero and out again at its foot (round 5 of 2026-11-08), so the
      // build log below meets it with no edge.
      'bg-linear-to-b from-transparent via-white/[0.022] to-transparent'
    : tone === 'raised'
      ? 'border-t border-white/[0.06] bg-white/[0.022]'
      : 'border-t border-white/[0.06]'
  return (
    <Tag id={id} className={`relative z-10 ${background}`}>
      <div className="mx-auto max-w-site px-5 py-6 sm:px-8 tight:py-3">{reveal ? <Reveal>{children}</Reveal> : children}</div>
    </Tag>
  )
}

/**
 * The homepage, rendered on the server. Only its interactive parts are client
 * components (islands): the navbar, the hero's grid and wire meter, the
 * carousels, the Lab rows' gallery, the scroll reveals, and HomeEffects
 * (analytics and the ambient glows). The contact form is not on the page: it
 * opens as a panel from the root layout, loaded when wanted. A phone
 * downloads and hydrates those, not every section's code.
 */
export default async function HomePage({
  posts,
  parts = {},
  extensionsSlim = false,
  tight = false,
  appTours = false,
  headings = false,
}: {
  /** A preview's own parts (HomeParts). */
  parts?: HomeParts
  /** The preview's section headings (/preview/headings): the four odd ones take the shared size and weight (SectionMark). */
  headings?: boolean
  /**
   * The earlier round of the desktop apps' videos (owner, 2026-12-20, /preview/app-tours): Scribe's row over
   * Pulse and Traybay, each showing its tour. The live page shows each app's own window (DesktopAppsClips).
   */
  appTours?: boolean
  /**
   * The preview's tighter phone page (owner, 2026-12-16: "dramatically tighter" on phones, /preview/tight):
   * marks <main> with data-tight, which turns on every `tight:` class (app/globals.css) under 640px,
   * and swaps the Chrome extensions' phone cards for rows. Desktop is unchanged.
   */
  tight?: boolean
  posts: Post[]
  /** The preview's slimmer Chrome extensions on a phone (owner, 2026-12-13): compact cards; stars on the name's line at every width. */
  extensionsSlim?: boolean
}) {
  return (
    <>
      <Navbar />
      <main
        id="main-content"
        tabIndex={-1}
        data-tight={tight || undefined}
        className="relative w-full min-h-screen bg-linear-to-b from-darkBlue via-[#06101f] to-darkBlue focus:outline-none"
      >
        <HomeEffects glows={parts.glows} />
        {/* The whole-page sidebar, from the first paint. */}
        <HomeSidebar counts={{ upcoming: UPCOMING_LISTED.length, games: GAMES.length, notions: posts.length }} Row={parts.SectionRow} />

        <SectionErrorBoundary sectionName="Hero Section">
          {/* The redesigned hero, the home page's own since 2026-12-13. */}
          <HeroV2 />
        </SectionErrorBoundary>

        {/* What I'm working on: flows straight out of the hero. */}
        <Band fadeIn>
          <SectionErrorBoundary sectionName="Currently Building">
            <NowBuilding Tabs={parts.TemplateTabs} unifiedHeading={headings} quoteForm={parts.quoteForm} />
          </SectionErrorBoundary>
        </Band>

        {/* What shipped lately, right under what I'm working on (owner, 2026-11-08;
             the Lab's first part from 2026-11-02). Hidden if the log can't load. */}
        <SectionErrorBoundary sectionName="Build Log">
          <BuildLogStrip Button={parts.Button} />
        </SectionErrorBoundary>

        {/* ===== THE LAB: one section in parts, each in its own colour wash
             (app/globals.css, "The Lab's colour washes"): Featured
             (FeaturedProjects), the Chrome extensions,
             then What's cookin'. The template offer moved to the footer (2026-12-12). No tools part: the owner's daily drivers
             (Scribe) are on /loadout (2026-11-01). The parts are full-bleed, so the
             Lab sets its own content width instead of using a Band. The navbar
             "Lab" menu and the sidebar scroll to #lab and the part ids. ===== */}
        {/* Jumping to #lab (the navbar's Lab menu) lands its top edge right under the
             69px navbar, not 11px lower (html scroll-padding-top is 80px), so no strip
             of the band above shows between the two. */}
        <div id="lab" className="relative z-10 scroll-mt-[-11px]">
          {/* No line into the Lab (round 5 of 2026-11-08): the build log's wash fades out
               above and the glow behind "The Lab" fades in, so one flows into the other. */}
          {/* The intro: a faint cyan glow behind the heading, drawn by its own layer that
               fades to nothing well inside its edges and reaches past the intro both
               ways, so there is no band and no seam above or below it (2026-11-08: a
               background on the short intro itself ended in hard edges). Centred
               across the full content width. */}
          <div className="relative">
            <div
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-[20rem] w-[min(64rem,100%)] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(closest-side,rgb(34_211_238/0.075),rgb(34_211_238/0.03)_55%,transparent)]"
            />
            {/* The flask and "The Lab" (owner, 2026-11-08: no eyebrow, subtitle or pills), and its checks (2026-11-09). */}
            <Reveal className="relative mx-auto flex max-w-site flex-col items-center px-5 pt-14 pb-2 text-center sm:px-8 sm:pt-16 tight:pt-7 tight:pb-0">
              {/* The Lab's mark (the owner's pick, 2026-10-26): a flask in a chip like the rows' app icons. */}
              <div className="flex items-center gap-4 sm:gap-5 tight:gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-300 ring-1 ring-cyan-300/30 sm:h-16 sm:w-16 tight:size-9 tight:rounded-xl">
                  <BubblingFlask className="h-7 w-7 sm:h-9 sm:w-9 tight:size-5" />
                </span>
                <h2 className="text-5xl font-bold tracking-tight text-slate-50 sm:text-6xl lg:text-7xl tight:text-[2rem]">The Lab</h2>
              </div>
              {/* What holds for everything in it, said once here (owner, 2026-11-09), not under
                   Featured and again under the template offer: cyan checks, one line from 1024px. */}
              <ul
                aria-label="Open source"
                className="mt-5 flex max-w-xl flex-wrap items-center justify-center gap-x-5 gap-y-1.5 sm:mt-6 lg:max-w-none lg:flex-nowrap tight:mt-2 tight:gap-x-3 tight:gap-y-1"
              >
                {LAB_POINTS.map((point) => (
                  <li key={point} className="flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap text-slate-200 tight:gap-1 tight:text-xs">
                    <FiCheck className="h-3.5 w-3.5 shrink-0 text-cyan-300" aria-hidden="true" />
                    {point}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>

          <SectionErrorBoundary sectionName="Featured Projects">
            {parts.featured ?? <FeaturedProjects />}
          </SectionErrorBoundary>

          <SectionErrorBoundary sectionName="Extensions">
            <Reveal>
              <ExtensionsShowcase slimPhone={extensionsSlim} tightPhone={tight} />
            </Reveal>
          </SectionErrorBoundary>

          {/* The Lab's last part: what's cooking next, each with its landing page and
               waitlist (owner, 2026-11-01). The full detail lives on /upcoming. */}
          <SectionErrorBoundary sectionName="Upcoming">
            <Reveal>
              {parts.upcoming ?? <UpcomingStrip />}
            </Reveal>
          </SectionErrorBoundary>
        </div>

        {/* ===== THE AD: n8games (owner, 2026-11-16: come play the games I've been
             making; switched off or swapped in data/n8games/index.ts). The portfolio
             "Hiring?" ad below it was removed on 2026-12-12. ===== */}
        <Band id="games">
          <SectionErrorBoundary sectionName="n8games Ad">
            <div className="py-10 tight:py-2">
              <GamesBandV2 decor={parts.gamesDecor} />
            </div>
          </SectionErrorBoundary>
        </Band>

        {/* N8's Notions: latest blog posts */}
        <Band tone="raised">
          <SectionErrorBoundary sectionName="N8's Notions">
            <NotionsStrip posts={posts} cta={parts.notionsCta} Button={parts.Button} />
          </SectionErrorBoundary>
        </Band>

        {/* People I follow, and The Pull Request Post right under them (moved from /loadout, 2026-11-01) */}
        <Band>
          <SectionErrorBoundary sectionName="People I Follow">
            <HomePeople />
          </SectionErrorBoundary>
        </Band>

        {/* Homepage stack, the homepage's Loadout (owner's order, 2026-12-13): the AI kit,
             the tech stacks, the tools I built and use, and the dev setup teaser -> /loadout. */}
        <Band id="loadout-band" tone="raised">
          <SectionErrorBoundary sectionName="My Stack">
            <HomeStack action={parts.loadoutButton} setupPicker={parts.setupPicker} apps={parts.apps} tight={tight} appTours={appTours} />
          </SectionErrorBoundary>
        </Band>

        {/* The way in to the contact panel at the page's end (owner, 2026-12-16): the form
             itself opens over the page from any link to #contact (ContactPanelLoader). */}
        <Band id="get-in-touch" as="section">
          {/* data-scroll-top-avoid: the scroll-to-top button steps aside while it would cover the button or the email. */}
          <div data-scroll-top-avoid className="flex flex-col items-center gap-5 py-8 text-center sm:py-12 tight:gap-3 tight:py-4">
            <h2
              className={`max-w-2xl tracking-tight text-balance text-slate-50 tight:text-2xl ${
                headings ? 'text-4xl font-bold sm:text-5xl' : 'text-3xl font-extrabold md:text-4xl'
              }`}
            >
              Want to work together or{' '}
              <span className="bg-linear-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">follow the build?</span>
            </h2>
            {parts.contactButton ?? (
            <a
              href="#contact"
              aria-haspopup="dialog"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-linear-to-r from-blue-600 to-cyan-500 px-6 text-base font-bold text-white shadow-lg shadow-cyan-950/50 transition-all duration-200 hover:scale-[1.02] hover:from-blue-500 hover:to-cyan-400 focus-visible:focus-ring motion-reduce:hover:scale-100"
            >
              Send me a message
              <FiArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
            )}
            <p className="text-sm text-slate-400">
              It goes straight to my inbox. Or email me at{' '}
              <a href="mailto:contact@n8builds.dev" className="text-cyan-400 underline underline-offset-2 hover:text-cyan-300">
                contact@n8builds.dev
              </a>
            </p>
          </div>
        </Band>

        <ScrollToTop />
      </main>
    </>
  )
}
