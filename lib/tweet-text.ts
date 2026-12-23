/** Date formats of the X post card (components/blog/tweet-card.tsx), pure so the unit tests need no renderer. */

/** "Nov 25, 2026" in UTC: the server does not know the reader's time zone, so no clock time. */
export function formatPostDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

/** "Nov 24", or "Nov 24, 2025" when the post is not from the current year (as x.com shows a quoted post). */
export function formatShortDate(iso: string, now: Date = new Date()): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const sameYear = d.getUTCFullYear() === now.getUTCFullYear()
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }), timeZone: 'UTC' })
}
