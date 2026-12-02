import { builds } from '@/data/builds'
import { UPCOMING_LISTED } from '@/data/upcoming'
import { BUILD_ICONS } from '@/lib/build-meta'

/**
 * The apps the site-wide share card (app/og.png/route.tsx) draws, taken from
 * the same data as the pages: the apps in `builds` that the homepage shows,
 * then the projects listed in "What's cookin'" (`UPCOMING_LISTED`), each with
 * the mark the site already uses (`BUILD_ICONS`, or the project's own `icon`).
 * A retired build or an unlisted project leaves the card by itself.
 */

/** Builds that are not apps (the site, the kit, the portfolio, the games hub): no mark on the card. */
export const NOT_SHARE_APPS = ['n8games', 'release-kit', 'portfolio', 'n8builds']

/**
 * Marks drawn inside a transparent margin (Pulse, Traybay) are enlarged so
 * their tile fills the card's tile like the others.
 */
const MARK_ZOOM: Record<string, number> = { pulse: 1.14, traybay: 1.14 }

export type ShareApp = { name: string; mark: string | undefined; zoom?: number }

export function shareApps(): ShareApp[] {
  const fromBuilds = builds
    .filter((b) => b.homepage !== false && !NOT_SHARE_APPS.includes(b.slug))
    .map((b) => ({ name: b.name, mark: BUILD_ICONS[b.slug], zoom: MARK_ZOOM[b.slug] }))
  const fromUpcoming = UPCOMING_LISTED.map((p) => ({ name: p.name, mark: p.icon }))
  return [...fromBuilds, ...fromUpcoming]
}
