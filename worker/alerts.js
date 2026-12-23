// What a scheduled job tells the owner about its run, as the messages Sentry
// gets (worker/index.js). No personal data: slugs, ids, counts and codes only.

/** @type {Record<import('../lib/newsletter/posts').SkipReason, string>} */
const WHY_SKIPPED = {
  existing: 'it was already live when the newsletter started watching for new posts',
  before_start: 'it was created or dated before the newsletter emails began',
  too_old: 'it is dated, or has been live, for more than three days',
  same_address: 'another post had the same address before',
  no_audience: 'nobody has picked posts in Kit yet',
}

/**
 * The per-post newsletter draft (lib/newsletter/posts.ts).
 * @param {import('../lib/newsletter/posts').PostRunReport} report
 * @returns {string[]}
 */
export function postEmailAlerts(report) {
  if (report.state === 'off') {
    // Off because the owner turned it off is not a problem; the other two are.
    if (report.reason === 'no_key') return ['Newsletter is on, but its Kit key is missing: new posts get no draft']
    if (report.reason === 'switch_unreadable') return ["Newsletter post run failed: its on/off switch can't be read"]
    return []
  }
  const alerts = report.stuck.map(
    (slug) => `Newsletter draft for post ${slug} is stuck halfway: check in Kit whether it is there, it is not tried again`
  )
  for (const { slug, reason } of report.skipped) {
    alerts.push(`Newsletter draft skipped for post ${slug}: ${WHY_SKIPPED[reason]}. To send it anyway, make a broadcast in Kit`)
  }
  if (report.state === 'failed') alerts.push(`Newsletter post ${report.slug} not drafted: ${report.error}`)
  if (report.state === 'drafted' && report.noticeError) {
    alerts.push(`Newsletter draft for post ${report.slug} is ready in Kit, but the email telling you failed: ${report.noticeError}`)
  }
  if (report.state === 'error') alerts.push(`Newsletter post run failed: ${report.error}`)
  return alerts
}

/**
 * One announcement's run (lib/announce/service.ts). Waiting for tomorrow's or
 * next month's budget is the plan, not a problem.
 * @param {import('../lib/announce/service').RunReport} report
 * @returns {string[]}
 */
export function announcementAlerts(report) {
  const alerts = []
  if (report.stoppedAt && !report.stoppedAt.startsWith('budget_')) {
    // An unexpected error's own text stays in the logs.
    const code = report.stoppedAt.startsWith('error') ? 'the mail service did not answer' : report.stoppedAt
    alerts.push(`Announcement ${report.id} paused: ${code}`)
  }
  if (report.failed > 0) alerts.push(`Announcement ${report.id}: ${report.failed} email${report.failed === 1 ? '' : 's'} refused`)
  return alerts
}
