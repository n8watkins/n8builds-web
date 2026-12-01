// Reader comments under a blog post: giscus (https://giscus.app) stores them as
// GitHub Discussions in n8watkins/n8builds-comments. The category is of the
// announcement type, so only giscus and the owner can start a thread.

export const GISCUS = {
  origin: 'https://giscus.app',
  repo: 'n8watkins/n8builds-comments',
  repoId: 'R_kgDOWCeDSA',
  category: 'Announcements',
  categoryId: 'DIC_kwDOWCeDSM4DMYFF',
  // One discussion per post, found by its path; strict matching makes a changed
  // title never open a second thread.
  mapping: 'pathname',
  theme: 'transparent_dark',
  lang: 'en',
} as const

/**
 * Posts that have comments. To turn comments on for every post, replace the body
 * of `commentsEnabledFor` with `return true` (and delete this list).
 */
const COMMENTS_ENABLED_SLUGS: readonly string[] = ['why-i-build-my-desktop-apps-native-first']

export function commentsEnabledFor(slug: string): boolean {
  return COMMENTS_ENABLED_SLUGS.includes(slug)
}
