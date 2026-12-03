import type { Build } from '@/data/builds'
import { UNLISTED_SLUGS } from '@/data/upcoming'

/**
 * A project the build log follows. Every build in data/builds.tsx with a
 * `repo` is one (its name links its build page); the projects below are the
 * others the site features without a build page of their own, so their name
 * in the log links where the site shows them (`href`).
 */
export type LogBuild = Pick<Build, 'slug' | 'name' | 'tagline' | 'category' | 'color' | 'repo' | 'github' | 'log' | 'logHide'> & {
  /** Where the project's name links in the log: its build page (`/builds/<slug>`) unless set. */
  href?: string
  /**
   * An unlisted upcoming project (`unlisted` in data/upcoming.ts): the log still
   * reads its repo, and its work counts in the "changes shipped" totals, but
   * the log never names it, links it or shows its entries.
   */
  unlisted?: boolean
}

/**
 * Projects the log follows that have no build page (round 5 of 2026-11-02):
 *
 * - The upcoming projects (data/upcoming.ts), each with a public repo and
 *   adopting release-kit; their name links their card on /upcoming. A repo
 *   with no commits or releases yet just shows "Nothing logged yet".
 * - The tools I built that /loadout and the homepage's Loadout feature
 *   (`toolsIBuilt` in data/loadout.tsx); their name links their card on
 *   /loadout (PR Post's, The Pull Request Post's card on the homepage).
 *   Their tiles are made by scripts/gen-tool-tiles.mjs.
 *
 * The slugs are the projects' anchors on those pages and their `?build=` on
 * /builds. Every `repo` here is also read by scripts/build-log-fixture.mjs
 * and scripts/check-build-repos.mjs (one per line, as written).
 */
const followed: LogBuild[] = [
  {
    slug: 'strollz',
    name: 'Strollz',
    tagline: 'Walk the streets you have never walked',
    category: 'Upcoming',
    color: 'from-emerald-500/20 to-teal-600/20',
    github: 'https://github.com/n8watkins/strollz',
    repo: 'n8watkins/strollz',
    href: '/upcoming#strollz',
    // Off the waitlist since 2026-11-26: followed for the totals, never shown.
    unlisted: true,
  },
  {
    slug: 'keysready',
    name: 'KeysReady',
    tagline: 'Stop wondering when your car is ready.',
    category: 'Upcoming',
    color: 'from-sky-500/20 to-blue-600/20',
    github: 'https://github.com/n8watkins/keysready',
    repo: 'n8watkins/keysready',
    href: '/upcoming#keysready',
  },
  {
    slug: 'feelium',
    name: 'Feelium',
    tagline: 'Find out what actually makes your days better.',
    category: 'Upcoming',
    color: 'from-neutral-400/20 to-neutral-600/20',
    github: 'https://github.com/n8watkins/feelium',
    repo: 'n8watkins/feelium',
    href: '/upcoming#feelium',
  },
  {
    slug: 'vibelog',
    name: 'VibeLog',
    tagline: 'Live coding telemetry for vibe-coding streams',
    category: 'Upcoming',
    color: 'from-pink-500/20 to-fuchsia-600/20',
    github: 'https://github.com/n8watkins/vibelog',
    repo: 'n8watkins/vibelog',
    href: '/upcoming#vibelog',
    // Off the waitlist since 2026-11-26: followed for the totals, never shown.
    unlisted: true,
  },
  {
    slug: 'cutelyaskme',
    name: 'Cutely Ask Me',
    tagline: "Finding a date is hard enough. Asking shouldn't be.",
    category: 'Upcoming',
    color: 'from-pink-400/20 to-rose-600/20',
    github: 'https://github.com/n8watkins/cutelyaskme',
    repo: 'n8watkins/cutelyaskme',
    href: '/upcoming#cutelyaskme',
  },
  {
    slug: 'fitflow7',
    name: 'FitFlow 7',
    tagline: 'The no-excuses 7-minute workout timer',
    category: 'Upcoming',
    color: 'from-cyan-400/20 to-sky-600/20',
    github: 'https://github.com/n8watkins/fitflow7',
    repo: 'n8watkins/fitflow7',
    href: '/upcoming#fitflow7',
    // Off the waitlist since 2026-11-26 (both are live): followed for the totals, never shown.
    unlisted: true,
  },
  {
    slug: 'pivot',
    name: 'Pivot',
    tagline: "Who you were isn't who you are now.",
    category: 'Upcoming',
    color: 'from-emerald-500/20 to-green-700/20',
    github: 'https://github.com/n8watkins/pivot',
    repo: 'n8watkins/pivot',
    href: '/upcoming#pivot',
  },
  {
    // On What's cookin' since 2026-12-02; it releases with release-kit.
    slug: 'tend',
    name: 'Tend',
    tagline: 'Stay close to the people you love.',
    category: 'Upcoming',
    color: 'from-emerald-600/20 to-green-800/20',
    github: 'https://github.com/n8watkins/tend',
    repo: 'n8watkins/tend',
    href: '/upcoming#tend',
  },
  {
    slug: 'whoami',
    name: 'Who Am I?',
    tagline: 'A two-player guessing game: only your opponent sees who you are',
    category: 'Upcoming',
    color: 'from-violet-500/20 to-indigo-600/20',
    github: 'https://github.com/n8watkins/who-am-i',
    repo: 'n8watkins/who-am-i',
    href: '/upcoming#whoami',
    // Off the waitlist since 2026-11-26 (both are live): followed for the totals, never shown.
    unlisted: true,
  },
  {
    slug: 'pass-env',
    name: 'pass-env',
    tagline: 'Your AI agents use your API keys without seeing them',
    category: 'Dev tool',
    color: 'from-cyan-500/20 to-blue-600/20',
    github: 'https://github.com/n8watkins/pass-env',
    repo: 'n8watkins/pass-env',
    href: '/loadout#pass-env',
  },
  {
    slug: 'devguard',
    name: 'devguard',
    tagline: 'Many AI coding agents on one machine, without running out',
    category: 'Dev tool',
    color: 'from-cyan-500/20 to-blue-600/20',
    github: 'https://github.com/n8watkins/devguard',
    repo: 'n8watkins/devguard',
    href: '/loadout#devguard',
  },
  {
    // Dev tools I rely on daily (2026-12-02).
    slug: 'demo-kit',
    name: 'demo-kit',
    tagline: 'Product demo clips recorded from a script',
    category: 'Dev tool',
    color: 'from-cyan-500/20 to-blue-600/20',
    github: 'https://github.com/n8watkins/demo-kit',
    repo: 'n8watkins/demo-kit',
    href: '/loadout#demo-kit',
  },
  {
    slug: 'dotfiles',
    name: 'dotfiles',
    tagline: 'How my coding agents are set up, and the guards around them',
    category: 'Dev tool',
    color: 'from-cyan-500/20 to-blue-600/20',
    github: 'https://github.com/n8watkins/dotfiles',
    repo: 'n8watkins/dotfiles',
    href: '/loadout#dotfiles',
  },
  {
    slug: 'pr-post',
    name: 'PR Post',
    tagline: 'Follow what your favorite builders ship',
    category: 'Web tool',
    color: 'from-amber-500/20 to-orange-600/20',
    github: 'https://github.com/n8watkins/pr-post',
    repo: 'n8watkins/pr-post',
    // Its paper's card under People I follow on the homepage, its one placement since round 5.
    href: '/#pr-post-edition',
  },
  {
    // Followed for the log (owner, 2026-11-26: "we should add n8games and nettrailers"). It has
    // no page here: its page is on the portfolio, where the site already links for it
    // (`stackLinkHref` in data/stack.tsx).
    slug: 'net-trailers',
    name: 'NetTrailers',
    tagline: 'A Netflix-style streaming app with an AI brain',
    category: 'Web app',
    color: 'from-red-500/20 to-rose-700/20',
    github: 'https://github.com/n8watkins/net_trailers',
    repo: 'n8watkins/net_trailers',
    href: 'https://portfolio.n8builds.dev/projects/net-trailers',
  },
]

/** The projects above, the unlisted upcoming ones marked as such (the one place that decides it is data/upcoming.ts). */
export const logOnlyBuilds: LogBuild[] = followed.map((build) => (UNLISTED_SLUGS.has(build.slug) ? { ...build, unlisted: true } : build))
