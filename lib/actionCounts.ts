/**
 * What the anonymous daily counts of the actions that matter are called (docs/DATABASE.md):
 * newsletter sign-ups by page, downloads by app, clicks out to GitHub and LinkedIn by part of
 * the site. Safe for client components: the counting itself is on the server
 * (lib/countAction.ts, lib/analyticsStore.ts).
 */

/** The parts of the site a click is counted under; anything else is "other". */
const AREAS = ['blog', 'builds', 'card', 'games', 'live', 'loadout', 'newsletter', 'preview', 'privacy', 'upcoming']

/** The part of the site a path is in: "/" is "home", "/blog/a-post" is "blog". */
export function pageArea(path: string): string {
  if (path === '/') return 'home'
  const first = /^\/([a-z0-9-]+)(?:\/|$)/.exec(path)?.[1]
  return first && AREAS.includes(first) ? first : 'other'
}

/** analytics_daily's longest `field`. */
const FIELD_MAX = 40

/**
 * The page a newsletter sign-up came from: its part of the site, and for a post or a build which
 * one ("blog/a-post", cut to the column's 40 characters). A path of any other shape is its part.
 */
export function signupPage(path: string | undefined): string {
  if (!path) return 'other'
  const page = /^\/((?:blog|builds)\/[a-z0-9-]+)\/?$/.exec(path)?.[1]
  return page ? page.slice(0, FIELD_MAX) : pageArea(path)
}

export const OUT_TARGETS = ['github', 'linkedin'] as const
export type OutTarget = (typeof OUT_TARGETS)[number]

/** Which counted site a link opens, if one: github.com or linkedin.com. */
export function outTarget(hostname: string): OutTarget | null {
  const host = hostname.toLowerCase().replace(/^www\./, '')
  if (host === 'github.com') return 'github'
  if (host === 'linkedin.com') return 'linkedin'
  return null
}
