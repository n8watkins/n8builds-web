import { describe, expect, it } from 'vitest'
import type { RunReport } from '@/lib/announce/service'
import type { PostRunReport } from '@/lib/newsletter/posts'
import { announcementAlerts, postEmailAlerts } from '../../worker/alerts.js'

/** What the scheduled jobs tell the owner (worker/index.js sends each message to Sentry). */

const run = { since: '2026-12-03T00:00:00.000Z', skipped: [], stuck: [] }

describe('postEmailAlerts', () => {
  it.each<[string, PostRunReport]>([
    ['nothing to do', { state: 'idle', ...run }],
    ['a post drafted and the owner told', { state: 'drafted', ...run, postId: 'p', slug: 'p', broadcastId: '1', noticeError: null }],
    ['a post waiting for the daily cap', { state: 'capped', ...run }],
    ['the newsletter turned off by the owner', { state: 'off', reason: 'switch_off' }],
  ])('says nothing for %s', (_, report) => {
    expect(postEmailAlerts(report)).toEqual([])
  })

  it.each<[string, PostRunReport, RegExp]>([
    ['a missing Kit key', { state: 'off', reason: 'no_key' }, /Kit key is missing/],
    ['an unreadable switch', { state: 'off', reason: 'switch_unreadable' }, /switch can't be read/],
    ['a failed read', { state: 'error', ...run, error: 'sanity query 500' }, /run failed: sanity query 500/],
    ['a refusal from Kit', { state: 'failed', ...run, postId: 'p', slug: 'my-post', error: '403: no' }, /my-post not drafted: 403: no/],
    ['a draft the owner could not be told about', { state: 'drafted', ...run, postId: 'p', slug: 'my-post', broadcastId: '1', noticeError: 'mailroom refused the email: cap_app_day' }, /my-post is ready in Kit, but the email telling you failed: mailroom refused/],
    ['a post stuck halfway', { state: 'idle', ...run, stuck: ['my-post'] }, /my-post is stuck halfway/],
  ])('reports %s', (_, report, message) => {
    expect(postEmailAlerts(report)).toEqual([expect.stringMatching(message)])
  })

  it('reports every skipped post, with why, whatever else the run did', () => {
    const skipped = (['existing', 'before_start', 'too_old', 'same_address', 'no_audience'] as const).map((reason) => ({ postId: reason, slug: `post-${reason}`, reason }))
    const alerts = postEmailAlerts({ state: 'capped', ...run, skipped })
    expect(alerts).toHaveLength(5)
    for (const [i, alert] of alerts.entries()) expect(alert).toMatch(new RegExp(`skipped for post ${skipped[i].slug}: \\w`))
    expect(alerts.join()).not.toContain('undefined')
  })
})

describe('announcementAlerts', () => {
  const report = (change: Partial<RunReport>): RunReport => ({ id: 'a1', state: 'sending', sent: 3, failed: 0, skipped: 0, stoppedAt: null, ...change }) as RunReport

  it('says nothing for a clean batch, or one waiting for the next budget', () => {
    expect(announcementAlerts(report({}))).toEqual([])
    expect(announcementAlerts(report({ stoppedAt: 'budget_day' as RunReport['stoppedAt'] }))).toEqual([])
  })

  it('reports a pause and refused emails, without the error text (it can name an address)', () => {
    expect(announcementAlerts(report({ stoppedAt: 'cap_app_day' as RunReport['stoppedAt'], failed: 2 }))).toEqual(['Announcement a1 paused: cap_app_day', 'Announcement a1: 2 emails refused'])
    expect(announcementAlerts(report({ stoppedAt: 'error: no route to reader@example.com' as RunReport['stoppedAt'] })).join()).not.toContain('@')
  })
})
