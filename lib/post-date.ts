/**
 * Whether a post's date has come. A post dated in the future is scheduled: the
 * site does not show it (lib/sanity.ts), its email does not go
 * (lib/newsletter/posts.ts), and the cron puts it on the site once the date
 * passes (lib/blog-release.ts). All three ask here, so they cannot disagree.
 * A post with no date is not scheduled.
 */
export function isDue(publishedAt: string | null | undefined, now: Date = new Date()): boolean {
  // NaN for a missing date, and NaN is never later than now.
  return !(Date.parse(publishedAt ?? '') > now.getTime())
}
