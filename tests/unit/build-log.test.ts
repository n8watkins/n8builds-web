import { afterEach, describe, expect, it, vi } from 'vitest'
import fixture from '@/tests/fixtures/build-log-github.json'
import { builds, getBuild, hiddenBuilds, type Build } from '@/data/builds'
import { shippedStats, weight } from '@/lib/log-stats'
import {
  ALSO_SHOWN,
  allBuilds,
  assembleLog,
  buildActivity,
  classifyCommit,
  cleanTitle,
  collectCommits,
  COMMIT_PAGE_SIZE,
  dayKey,
  entriesForBuild,
  parseReleaseNotes,
  normalizeRelease,
  getBuildLog,
  getRecentActivity,
  highlightEntry,
  historyCutoff,
  isWholeMonth,
  MAX_COMMIT_PAGES,
  monthYearLabel,
  normalizeCommit,
  recentFrom,
  sortEntries,
  type Highlight,
  type LogEntry,
  type RepoSnapshot,
  type SnapshotCommit,
} from '@/lib/build-log'

/**
 * The build log's rules, against commits and releases recorded from the real
 * repos (tests/fixtures/build-log-github.json, captured by
 * scripts/build-log-fixture.mjs).
 */

const snapshots = fixture.snapshots as RepoSnapshot[]
const highlights = fixture.highlights as Highlight[]
const snapshot = (repo: string) => snapshots.find((s) => s.repo === `n8watkins/${repo}`)!
const build = (slug: string) => getBuild(slug)!

/** A commit from the fixture, by its exact message, so every case is a real one. */
function real(message: string): SnapshotCommit {
  for (const s of snapshots) {
    const found = s.commits.find((c) => c.message === message)
    if (found) return found
  }
  throw new Error(`Not in the fixture: ${message}`)
}

const commit = (message: string, date = '2026-08-01T18:00:00Z', extra: Partial<SnapshotCommit> = {}): SnapshotCommit => ({
  sha: `${message.length}${date}`,
  message,
  date,
  author: 'n8watkins',
  parents: 1,
  url: `https://github.com/n8watkins/example/commit/${message.length}`,
  ...extra,
})

const repoOf = (commits: SnapshotCommit[], releases: RepoSnapshot['releases'] = []): RepoSnapshot => ({
  repo: 'n8watkins/example',
  pushedAt: null,
  releases,
  commits,
})

const testBuild = (extra: Partial<Build> = {}) =>
  ({ slug: 'example', log: undefined, github: 'https://github.com/n8watkins/example', ...extra }) as Build

describe('the commit filter', () => {
  it.each([
    ['chore: sync portfolios from upstream', 'bot'],
    ['chore(deps-dev): bump typescript', 'bot'],
    ['Merge pull request #7 from n8watkins/dependabot/github_actions/safe-updates-f68f065c7c', 'merge'],
    ["Merge branch 'main' into dependabot/github_actions/safe-updates-f68f065c7c", 'merge'],
  ])('drops bot and merge commits: %s', (message, reason) => {
    expect(classifyCommit(real(message))).toEqual({ kind: 'drop', reason })
  })

  it.each([
    'docs: HANDOFF — PSI key resolved (new key set + verified)',
    'docs: consolidate authoritative product contracts',
    'chore: redeploy to pick up the new PSI_API_KEY',
    'test(tube-vault): add helper unit tests; harden yt-dlp arg passing',
    'ci: enforce the full extension quality gate',
    'refactor: remove orphaned watch-time/engagement dead code (post-decoupling)',
    'build(tube-vault): sync helper package.json so ping version stays fresh',
    'release: prepare unlisted 1.0.0 package assets',
    'README: point the writeup at the N8 Notions post; drop the in-repo draft',
    'Fix code-review findings: drop dead TopFive, FAQ accordion a11y',
    'fix(review): stuck-Analyzing on host miss, broken channel-tag lookup, search dead-end',
    'Fix the signed-in e2e and harness clock flakes (#69)',
    'Add a Google user data section to the privacy policy (#48)',
    'Add .gitignore and MIT LICENSE for GitHub',
    'Upgrade Stripe to 23 and pin the Stripe API version (#58)',
    'Ignore local ops metadata',
    'judge: apply adversarial-review fixes to R2 grading',
    'mobile polish: declutter header + icon-only socials on small screens',
  ])('drops upkeep: %s', (message) => {
    expect(classifyCommit(real(message)).kind).toBe('drop')
  })

  it.each([
    ['feat: surface actionable Gemini API failures', 'Surface actionable Gemini API failures', 3],
    ['perf(options): virtualize the expanded channel video list', 'Virtualize the expanded channel video list', 2],
    ['fix(tube-vault): accept youtu.be short links in URL validation', 'Accept youtu.be short links in URL validation', 1],
    ['Add one-command adaptive setup script', 'Add one-command adaptive setup script', 3],
    ['Lower first-sentence latency: small first chunk + prefetch pipeline', 'Lower first-sentence latency: small first chunk + prefetch pipeline', 2],
    ['Restyle and split the dashboard (W4-A) (#67)', 'Restyle and split the dashboard', 2],
    [
      'Scheduled activities: see, open, move and remove the Google Calendar events Solara created (#55)',
      'Scheduled activities: see, open, move and remove the Google Calendar events Solara created',
      3,
    ],
    [
      'feat: stop imposing an AI verdict — TL;DW is less opinionated, summaries only',
      'Stop imposing an AI verdict - TL;DW is less opinionated, summaries only',
      3,
    ],
  ])('keeps features, fixes and plain-sentence changes: %s', (message, title, score) => {
    expect(classifyCommit(real(message))).toEqual({ kind: 'change', title, score })
  })

  it('reads version-bump commits as releases', () => {
    expect(classifyCommit(real('build(tube-vault): v0.3.80'))).toEqual({ kind: 'version', version: 'v0.3.80' })
    expect(classifyCommit(real('Bump to v0.4.0; show version in popup header'))).toEqual({ kind: 'version', version: 'v0.4.0' })
    expect(classifyCommit(real('v1.0.6: fix Alt+Shift+R tab-isolation bug, add Stop shortcut, volume rocker'))).toEqual({
      kind: 'version',
      version: 'v1.0.6',
      notes: 'Fix Alt+Shift+R tab-isolation bug, add Stop shortcut, volume rocker',
    })
    // The release-kit standard's release commit.
    expect(classifyCommit(commit('chore(release): v1.2.0'))).toEqual({ kind: 'version', version: 'v1.2.0' })
    expect(classifyCommit(real('v1.0.1: fix all code review findings'))).toEqual({ kind: 'version', version: 'v1.0.1', notes: undefined })
  })

  it('treats any author ending in [bot] as a bot', () => {
    expect(classifyCommit(commit('feat: add a thing people would see', undefined, { author: 'renovate[bot]' })).kind).toBe('drop')
  })
})

describe('cleanTitle', () => {
  it('capitalises, drops the trailing period and never shows an em dash', () => {
    expect(cleanTitle('launch tray windowless — no CMD flash.')).toBe('Launch tray windowless - no CMD flash')
  })

  it('cuts long messages at a word boundary', () => {
    const title = cleanTitle(`add ${'a very long change description '.repeat(6)}`)
    expect(title.length).toBeLessThanOrEqual(110)
    expect(title).toMatch(/\w…$/)
  })
})

describe('entries for a build', () => {
  it('uses Los Angeles days, so an evening commit stays on its day', () => {
    expect(dayKey('2026-10-24T05:57:03Z')).toBe('2026-10-23')
    expect(monthYearLabel('2026-11-01T06:00:00Z')).toBe('Oct 2026')
  })

  it("collapses a day's commits into its strongest change, plus a count", () => {
    const entries = entriesForBuild(build('solara'), snapshot('solara'))
    const day = entries.filter((e) => e.day === '2026-10-23')
    expect(day).toHaveLength(1)
    expect(day[0]).toMatchObject({
      kind: 'change',
      title: 'Scheduled activities: see, open, move and remove the Google Calendar events Solara created',
      more: 13,
      dayLabel: 'Oct 23',
    })
    // One entry per day, newest first.
    expect(new Set(entries.map((e) => e.day)).size).toBe(entries.length)
    expect(entries.map((e) => e.date)).toEqual([...entries.map((e) => e.date)].sort().reverse())
  })

  /**
   * What "changes shipped" counts (owner, 2026-11-25: "I don't even know if
   * these numbers are accurate"): on a day, every commit of the owner's on the
   * default branch that reads as news (feat, fix, perf, security or a plain
   * verb like "Add"), never upkeep (docs, tests, chore, ci, refactor, deps),
   * merges or bots, plus one on a day with a release (once, however many
   * versions); days run in Los Angeles time. A release used to count only when
   * it had notes.
   */
  it('counts a day as its user-facing commits plus one for a release, the same with or without notes', () => {
    const day = '2026-08-01T'
    const commits = [
      commit('feat: add the trophy room', `${day}18:00:00Z`),
      commit('fix: the trophy room loads on a phone', `${day}19:00:00Z`),
      commit('docs: how the trophy room works', `${day}19:10:00Z`),
      commit('test: cover the trophy room', `${day}19:20:00Z`),
      commit('chore(deps): bump next', `${day}19:30:00Z`, { author: 'dependabot[bot]' }),
      commit('Merge pull request #9 from n8watkins/x', `${day}19:40:00Z`, { parents: 2 }),
      commit('chore(release): v1.2.0', `${day}20:00:00Z`),
      commit('chore(release): v1.2.1', `${day}21:00:00Z`),
    ]
    const [plain] = entriesForBuild(testBuild(), repoOf(commits))
    // Two news commits and the day's release (two versions, counted once); the docs, test,
    // bot and merge commits count nothing.
    expect(plain).toMatchObject({ kind: 'release', title: 'Shipped v1.2.1', count: 3, releases: 2 })
    expect(weight(plain)).toBe(3)
    // The same day with release notes on GitHub counts the same.
    const release = (tag: string, at: string) => ({
      tag,
      name: tag,
      publishedAt: `${day}${at}`,
      url: '',
      draft: false,
      prerelease: false,
      notes: [{ section: 'new' as const, text: 'A trophy room' }],
    })
    const [noted] = entriesForBuild(testBuild(), repoOf(commits, [release('v1.2.0', '20:01:00Z'), release('v1.2.1', '21:01:00Z')]))
    expect(weight(noted)).toBe(3)
    // A day with no release: its news commits.
    const [quiet] = entriesForBuild(testBuild(), repoOf(commits.slice(0, 4)))
    expect(quiet).toMatchObject({ kind: 'change', count: 2, releases: 0 })
    expect(weight(quiet)).toBe(2)
  })

  it('puts a commit on its Los Angeles day, so a late evening counts on that evening', () => {
    const [late] = entriesForBuild(testBuild(), repoOf([commit('feat: add a night mode', '2026-11-25T07:30:00Z')]))
    expect(late.day).toBe('2026-11-24')
  })

  it('breaks a tie between equally strong changes in favour of the newest', () => {
    const [entry] = entriesForBuild(testBuild(), repoOf([commit('feat: add the newer thing', '2026-08-01T20:00:00Z'), commit('feat: add the older thing', '2026-08-01T16:00:00Z')]))
    expect(entry).toMatchObject({ title: 'Add the newer thing', more: 1 })
  })

  it("gives a bot-heavy repo its owner's changes and nothing from the bot", () => {
    const entries = entriesForBuild(build('portfolio-rank'), snapshot('portfolio-rank'))
    expect(snapshot('portfolio-rank').commits.filter((c) => c.author === 'github-actions[bot]').length).toBeGreaterThan(5)
    expect(entries.length).toBeGreaterThan(0)
    // The bot synced every day in October; none of that is news.
    expect(entries.filter((e) => e.month === '2026-10')).toEqual([])
  })

  it('folds version-bump commits into one release entry per day, detailed by the strongest change', () => {
    const entries = entriesForBuild(build('tubevault'), snapshot('tube-vault'))
    expect(entries.every((e) => e.kind === 'release' || e.kind === 'change')).toBe(true)
    expect(entries.find((e) => e.day === '2026-06-06')).toMatchObject({
      kind: 'release',
      title: 'Shipped v0.3.80',
      detail: 'Cross-platform native-host setup (macOS/Linux), no hardcoded user',
      more: 2,
    })
    expect(entries.some((e) => /^Shipped v0\.3\.79$/.test(e.title))).toBe(false)
  })

  it('details a release by its own notes when the version commit has them', () => {
    const piper = entriesForBuild(build('voicedock'), snapshot('voicedock'))
    expect(piper.find((e) => e.title === 'Shipped v1.0.6')).toMatchObject({
      kind: 'release',
      detail: 'Fix Alt+Shift+R tab-isolation bug, add Stop shortcut, volume rocker',
    })
  })

  it('counts only published releases once a repo has them: a tag whose release run failed is not a release', () => {
    const published = (tag: string, at: string) => ({ tag, name: tag, publishedAt: at, url: '', draft: false, prerelease: false, notes: [] })
    const entries = entriesForBuild(
      { slug: 'example', log: 'releases', github: 'https://github.com/n8watkins/example' },
      repoOf(
        [
          // Before the repo published releases: a version commit is still a release.
          commit('chore(release): v0.1.0', '2026-06-01T18:00:00Z'),
          commit('chore(release): v0.2.0', '2026-12-08T19:40:00Z'),
          // Tagged after it, but its release run failed: no published release.
          commit('chore(release): v0.21.0', '2026-12-16T18:00:00Z'),
          commit('chore(release): v0.21.1', '2026-12-16T19:00:00Z'),
        ],
        [published('v0.2.0', '2026-12-08T19:44:40Z'), { ...published('v0.3.0-beta', '2026-12-10T04:00:00Z'), prerelease: true }],
      ),
    )
    expect(entries.map((e) => e.title)).toEqual(['Shipped v0.2.0', 'Shipped v0.1.0'])
  })

  it("gives a release the build's own line and aside where its GitHub page says nothing readable", () => {
    const published = (tag: string, at: string, notes: { section: 'new'; text: string }[] = []) => ({ tag, name: tag, publishedAt: at, url: '', draft: false, prerelease: false, notes })
    const [withNotes, bare] = entriesForBuild(
      {
        slug: 'example',
        log: 'releases',
        github: 'https://github.com/n8watkins/example',
        logReleases: { 'v0.1.0': { line: 'The first build' }, 'v0.2.0': { line: 'Never shown', aside: 'Linux is paused.' } },
      },
      repoOf([], [published('v0.1.0', '2026-06-01T18:00:00Z'), published('v0.2.0', '2026-07-01T18:00:00Z', [{ section: 'new', text: 'Linux support' }])]),
    )
    // The release's own notes win over the site's line; the aside still shows.
    expect(withNotes).toMatchObject({ title: 'Shipped v0.2.0', detail: undefined, aside: 'Linux is paused.' })
    expect(bare).toMatchObject({ title: 'Shipped v0.1.0', detail: 'The first build', more: 0 })
    expect(bare.aside).toBeUndefined()
  })

  it('shows only releases for a releases-only build, newest version per day', () => {
    const scribe = build('scribe')
    expect(scribe.log).toBe('releases')
    const entries = entriesForBuild(scribe, snapshot('scribe'))
    // No commit details: a release says only its own notes, or the site's line where GitHub has none.
    const own = (e: (typeof entries)[number]) => scribe.logReleases?.[e.title.replace('Shipped ', '')]?.line
    expect(entries.every((e) => e.kind === 'release' && /^Shipped v\d+\.\d+\.\d+$/.test(e.title) && e.detail === own(e))).toBe(true)
    expect(entries.find((e) => e.day === '2026-06-14')).toMatchObject({ title: 'Shipped v0.5.22', detail: own({ title: 'Shipped v0.5.22' } as LogEntry) })
    expect(entries.find((e) => e.day === '2026-06-14')?.title).toBe('Shipped v0.5.22')
    expect(entries.find((e) => e.day === '2026-06-13')?.title).toBe('Shipped v0.5.7')
    expect(entries[0]).toMatchObject({ title: 'Shipped v0.8.0', url: 'https://github.com/n8watkins/scribe/releases/tag/v0.8.0' })
  })

  it('counts a GitHub release and its release commit once, and skips drafts and prereleases', () => {
    const release = (tag: string, extra = {}) => ({
      tag,
      name: tag,
      publishedAt: '2026-08-01T19:00:00Z',
      url: `https://github.com/n8watkins/example/releases/tag/${tag}`,
      draft: false,
      prerelease: false,
      ...extra,
    })
    const entries = entriesForBuild(
      testBuild(),
      repoOf(
        [commit('chore(release): v1.2.0', '2026-08-01T18:00:00Z'), commit('feat: add dark mode', '2026-08-01T17:00:00Z')],
        [release('v1.2.0'), release('v1.3.0-beta.1', { prerelease: true }), release('v1.3.0', { draft: true })],
      ),
    )
    expect(entries).toHaveLength(1)
    expect(entries[0]).toMatchObject({
      kind: 'release',
      title: 'Shipped v1.2.0',
      detail: 'Add dark mode',
      more: 0,
      url: 'https://github.com/n8watkins/example/releases/tag/v1.2.0',
    })
  })

  it('drops internal work: sprints, audits, batches, phase codes and number-heavy logs', () => {
    for (const message of [
      'feat: tag type + tag storage keys for the feature sprint',
      'Capture batch complete: 1692 live, 44 dead, 43 error (full 1779 coverage)',
      'fix: apply pre-submission hardenings from the compliance audit',
      'V2 P7a: client-side ICS export',
      'Wire P7b live calendar-feed client side',
      'feat: harden imported events: bounded parsing, per-account caps (REVIEW4 M2 M3 M4 L1-L3)',
      'Review fix: report slot-occupancy UV, not window UV; dedupe now()',
      'feat: add outbound notification pipeline (Phase 4a)',
      'feat: add embed-code generator to /share (the G4 front door)',
      'feat: mark requested stops in last_stop',
      'feat: add research_person.py to draft a profile for someone new',
    ]) {
      expect(classifyCommit({ message, author: 'n8watkins', parents: 1 }), message).toMatchObject({ kind: 'drop', reason: 'internal' })
    }
    // Real features still pass, including ones with a single number.
    expect(classifyCommit({ message: 'feat: add a 30-day history', author: 'n8watkins', parents: 1 })).toMatchObject({ kind: 'change' })
    expect(classifyCommit({ message: 'Scheduled activities: see, open and move calendar events', author: 'n8watkins', parents: 1 })).toMatchObject({ kind: 'change' })
  })

  it('hides entries the owner lists in logHide', () => {
    const all = entriesForBuild(build('tldw'), snapshot('tl-dw'))
    const target = all.find((e) => e.kind === 'change')!
    const hiddenTitle = target.title.slice(0, 20)
    const filtered = entriesForBuild({ ...build('tldw'), logHide: [hiddenTitle.toUpperCase()] }, snapshot('tl-dw'))
    expect(filtered.some((e) => e.title.includes(hiddenTitle))).toBe(false)
    expect(filtered.length).toBeGreaterThan(0)
  })

  it('keeps a release but drops a note that names something in logHide (round 8: T-Hub)', () => {
    const repo = repoOf([commit('v0.6.1: on-disk dictation status file for T-Hub', '2026-07-06T18:00:00Z')])
    const open = entriesForBuild(testBuild(), repo)
    expect(open).toMatchObject([{ title: 'Shipped v0.6.1', detail: expect.stringContaining('T-Hub') }])
    const hidden = entriesForBuild(testBuild({ logHide: ['t-hub'] }), repo)
    expect(hidden).toMatchObject([{ title: 'Shipped v0.6.1' }])
    expect(JSON.stringify(hidden)).not.toContain('T-Hub')
    // Scribe hides it on the live site.
    expect(build('scribe').logHide).toContain('T-Hub')
  })

  it('never links into a repo the build has no public GitHub link for', () => {
    const privateRepo = { ...build('solara'), github: undefined }
    expect(entriesForBuild(privateRepo, snapshot('solara')).every((e) => e.url === undefined)).toBe(true)
    // Solara's repo went public, so its entries now link into it.
    expect(entriesForBuild(build('solara'), snapshot('solara')).some((e) => e.url?.startsWith('https://github.com/n8watkins/solara/'))).toBe(true)
    expect(entriesForBuild(build('tldw'), snapshot('tl-dw')).every((e) => e.url?.startsWith('https://github.com/n8watkins/tl-dw/commit/'))).toBe(true)
  })

  it("shows nothing for a build whose log is 'off'", () => {
    expect(entriesForBuild(testBuild({ log: 'off' }), snapshot('tl-dw'))).toEqual([])
  })
})

describe('merging, sorting and the builds index', () => {
  // The Lab's builds: release-kit's page (round 9 of 2026-11-09) is a build too, but the
  // recorded fixture captured its repo with nothing logged, so it stays out of these.
  // The developer portfolio's page (round 12 of 2026-11-09) has none in the fixture either.
  const inFixture = builds.filter((b) => b.slug !== 'release-kit' && b.slug !== 'portfolio')
  /** Tracked builds whose repos had no commits yet at the fixture's capture. */
  const NO_ENTRIES = ['n8games', 'pulse', 'traybay']
  const log = assembleLog(inFixture, snapshots, highlights)

  it('tracks the visible builds with a repo, and none of the hidden ones', () => {
    const tracked = builds.filter((b) => b.repo)
    // n8games since 2026-11-26 (owner: "we should add n8games and nettrailers"); Pulse and Traybay since 2026-11-30.
    expect(tracked.map((b) => b.slug)).toEqual(['voicedock', 'tldw', 'tubevault', 'scribe', 'pulse', 'traybay', 'openping', 'solara', 'n8games', 'portfolio-rank', 'release-kit', 'portfolio', 'n8builds'])
    expect(tracked.every((b) => /^n8watkins\/[\w-]+$/.test(b.repo!))).toBe(true)
    expect(hiddenBuilds.every((b) => !b.repo)).toBe(true)
    // Every tracked build has entries, but n8games, Pulse and Traybay: their repos had none yet at the fixture's capture.
    expect(new Set(log.entries.map((e) => e.build))).toEqual(new Set(inFixture.filter((b) => b.repo && !NO_ENTRIES.includes(b.slug)).map((b) => b.slug)))
  })

  it("keeps this site's own busy repo to its releases and user-facing changes", () => {
    const site = snapshot('n8builds-web')
    const entries = entriesForBuild(build('n8builds'), site)
    // One entry a day at most, however many commits landed.
    expect(new Set(entries.map((e) => e.day)).size).toBe(entries.length)
    expect(entries.length).toBeLessThan(site.commits.length / 10)
    expect(entries.filter((e) => e.kind === 'release').map((e) => e.title)).toEqual(['Shipped v1.1.1', 'Shipped v1.1.0'])
    // Only feat, fix and perf commits (or plain news sentences) reach it: never chores, docs, tests or CI.
    const kept = site.commits.map(classifyCommit).filter((v) => v.kind === 'change')
    const keptMessages = site.commits.filter((c) => classifyCommit(c).kind === 'change').map((c) => c.message)
    expect(kept.length).toBeGreaterThan(0)
    expect(keptMessages.every((m) => !/^(chore|docs|test|ci|build|refactor|style)(\(|:|!)/.test(m))).toBe(true)
    // The owner's hide list drops CI plumbing that reads like a fix.
    expect(entries.some((e) => /debugging port/i.test(e.title))).toBe(false)
  })

  it("names the day's next strongest changes an entry folds in, never more than ALSO_SHOWN", () => {
    const entries = entriesForBuild(build('n8builds'), snapshot('n8builds-web'))
    const busy = entries.filter((e) => e.kind === 'change' && e.more > 0)
    expect(busy.length).toBeGreaterThan(0)
    for (const e of busy) {
      expect(e.also?.length).toBe(Math.min(e.more, ALSO_SHOWN))
      expect(e.also).not.toContain(e.title)
    }
    for (const e of entries.filter((x) => x.more === 0 && x.kind === 'change')) expect(e.also).toBeUndefined()
  })

  it('leaves untracked builds out of the index, rather than showing them as empty', () => {
    // A build page without a repo (n8builds was one until 2026-10-26).
    const untracked = { ...build('tldw'), slug: 'untracked', repo: undefined }
    expect(assembleLog([...builds, untracked], snapshots, highlights).activity.map((a) => a.slug)).not.toContain('untracked')
    const off = { ...build('tldw'), log: 'off' as const }
    const without = assembleLog([...builds.filter((b) => b.slug !== 'tldw'), off], snapshots, highlights)
    expect(without.activity.map((a) => a.slug)).not.toContain('tldw')
    // Nor its highlights: the feed has no chip or name for it.
    expect(without.entries.some((e) => e.build === 'tldw')).toBe(false)
  })

  it('shows a followed repo with no commits or releases yet as a quiet card, and links it where the site shows it', () => {
    // The upcoming projects and my tools were adopting release-kit (round 5 of 2026-11-02): some had nothing yet.
    const empty = (repo: string) => ({ repo, pushedAt: null, releases: [], commits: [] })
    const feelium = allBuilds.find((b) => b.slug === 'feelium')!
    const quiet = assembleLog([...builds, feelium], [...snapshots, empty('n8watkins/feelium')], highlights)
    const card = quiet.activity.find((a) => a.slug === 'feelium')!
    expect(card).toMatchObject({ href: '/upcoming#feelium', lastShipped: null, lastShippedLabel: null, latest: [] })
    // After every build that has shipped something.
    expect(quiet.activity.at(-1)?.slug).toBe('feelium')
    expect(quiet.entries.some((e) => e.build === 'feelium')).toBe(false)
    // A build page's card still links its page.
    expect(quiet.activity.find((a) => a.slug === 'scribe')?.href).toBe('/builds/scribe')
  })

  it("counts an unlisted project's work in the totals without ever naming it", () => {
    // Taken off the waitlist on 2026-11-26 (data/upcoming.ts): FitFlow 7, Strollz and VibeLog are followed, never shown.
    const unlisted = allBuilds.filter((b) => b.unlisted)
    expect(unlisted.map((b) => b.slug).sort()).toEqual(['fitflow7', 'strollz', 'vibelog'])
    expect(allBuilds.find((b) => b.slug === 'feelium')?.unlisted).toBeUndefined()
    const work = (repo: string) => ({
      repo,
      pushedAt: '2026-10-20T18:00:00Z',
      releases: [{ tag: 'v0.2.0', name: 'v0.2.0', publishedAt: '2026-10-20T18:00:00Z', url: `https://github.com/${repo}/releases/tag/v0.2.0`, draft: false, prerelease: false }],
      commits: [
        { sha: 'a'.repeat(40), message: 'feat: a secret feature', date: '2026-10-20T17:00:00Z', author: 'n8watkins', parents: 1, url: `https://github.com/${repo}/commit/a` },
        { sha: 'b'.repeat(40), message: 'fix: a secret fix', date: '2026-10-19T17:00:00Z', author: 'n8watkins', parents: 1, url: `https://github.com/${repo}/commit/b` },
      ],
    })
    const strollz = unlisted.find((b) => b.slug === 'strollz')!
    const quiet = assembleLog([...inFixture, strollz], snapshots.filter((s) => s.repo !== strollz.repo), highlights)
    const busy = assembleLog([...inFixture, strollz], [...snapshots.filter((s) => s.repo !== strollz.repo), work(strollz.repo!)], [
      ...highlights,
      { ...highlights[0], id: 'unlisted-highlight', date: '2026-10-21', build: 'strollz', title: 'Strollz takes its first booking' },
    ])
    // Nothing a visitor sees changes: the feed, the builds index and the months are the same.
    expect(busy.entries).toEqual(quiet.entries)
    expect(busy.activity).toEqual(quiet.activity)
    expect(busy.activity.map((a) => a.slug)).not.toContain('strollz')
    // The work is counted: two days of changes, a release among them, and the highlight.
    const added = busy.counted.filter((e) => e.unnamed)
    expect(busy.counted.length).toBe(quiet.counted.length + 3)
    expect(busy.counted.filter((e) => !e.unnamed)).toEqual(quiet.entries)
    expect(added.map((e) => e.kind).sort()).toEqual(['change', 'highlight', 'release'])
    // ... with everything that names the project taken off.
    for (const e of added) {
      // (`count` and `releases` are numbers only: what it counts for, never what it was.)
      const keys = Object.keys(e).filter((k) => k !== 'count' && k !== 'releases').sort()
      expect(keys).toEqual(['build', 'date', 'day', 'dayLabel', 'id', 'kind', 'month', 'more', 'title', 'unnamed'])
      expect(JSON.stringify(e)).not.toMatch(/strollz|Strollz|secret|github/i)
    }
    // The month's figures: more changes and one more release, the same builds, and never the busiest.
    const names = Object.fromEntries(allBuilds.map((b) => [b.slug, b.name]))
    const stat = (log: typeof busy, id: string) => shippedStats(log.counted.filter((e) => e.month === '2026-10'), log.counted, '2026-10-26T20:00:00Z', names).find((s) => s.id === id)?.value
    expect(Number(stat(busy, 'changes'))).toBe(Number(stat(quiet, 'changes')) + added.reduce((n, e) => n + weight(e), 0))
    expect(Number(stat(busy, 'releases') ?? 0)).toBe(Number(stat(quiet, 'releases') ?? 0) + 1)
    expect(stat(busy, 'builds')).toBe(stat(quiet, 'builds'))
    expect(stat(busy, 'busiest')).toBe(stat(quiet, 'busiest'))
    const loud = assembleLog([strollz], [work(strollz.repo!)], [])
    expect(loud.entries).toEqual([])
    expect(shippedStats(loud.counted, loud.counted, '2026-10-26T20:00:00Z', names).map((s) => s.id)).toEqual(['changes', 'builds', 'releases', 'days', 'streak'].filter((id) => id !== 'streak'))
  })

  it('pins highlights above the automatic entries of their month', () => {
    const july = log.entries.filter((e) => e.month === '2026-07')
    expect(july[0]).toMatchObject({ kind: 'highlight', build: 'tldw', title: 'TL;DW 1.0 is packaged for the Chrome Web Store' })
    expect(july.slice(1).every((e) => e.kind !== 'highlight')).toBe(true)

    const early = highlightEntry({ ...highlights[0], id: 'early', date: '2026-07-01' })
    const sorted = sortEntries([...log.entries, early])
    // Even an early-July highlight sits above every automatic July entry.
    expect(sorted.filter((e) => e.month === '2026-07').slice(0, 2).map((e) => e.id)).toEqual(['highlight:fixture-highlight-tldw', 'highlight:early'])
  })

  it('orders the feed by month, newest first', () => {
    const months = log.entries.map((e) => e.month)
    expect(months).toEqual([...months].sort().reverse())
    expect(log.months['2026-10']).toBe('October 2026')
  })

  it('drops highlights for builds that are not on the site', () => {
    const merged = assembleLog(builds, snapshots, [{ ...highlights[0], id: 'hidden', build: 'not-on-the-site' }])
    expect(merged.entries.some((e) => e.kind === 'highlight')).toBe(false)
  })

  it('works with no highlights at all', () => {
    const plain = assembleLog(builds, snapshots, [])
    expect(plain.entries.length).toBe(log.entries.length - highlights.length)
    expect(plain.entries.some((e) => e.kind === 'highlight')).toBe(false)
  })

  it('sorts builds by their latest activity and labels it as a month, never "ago"', () => {
    // n8games', Pulse's and Traybay's repos had nothing yet at the fixture's capture (2026-10-26), so they come last, quiet.
    expect(log.activity.map((a) => a.slug)).toEqual(['n8builds', 'solara', 'tldw', 'openping', 'scribe', 'portfolio-rank', 'tubevault', 'voicedock', 'pulse', 'traybay', 'n8games'])
    expect(log.activity.map((a) => a.lastShippedLabel)).toEqual(['Oct 2026', 'Oct 2026', 'Jul 2026', 'Jul 2026', 'Jul 2026', 'Jun 2026', 'Jun 2026', 'Jun 2026', null, null, null])
    expect(log.activity.filter((a) => a.lastShipped).every((a) => a.latest.length === 2)).toBe(true)
  })

  it('sorts a build with no entries by its last push, after the active ones', () => {
    const quiet = { ...build('voicedock'), slug: 'quiet', repo: 'n8watkins/quiet' }
    // (n8games, Pulse and Traybay, with no push at all in the fixture, sort after it.)
    const rows = buildActivity([quiet, ...inFixture.filter((b) => b.repo && !NO_ENTRIES.includes(b.slug))], log.entries, { 'n8watkins/quiet': '2026-01-01T00:00:00Z' })
    expect(rows.at(-1)).toMatchObject({ slug: 'quiet', lastShipped: null, lastShippedLabel: null, latest: [] })
  })

  it('opens the feed on the 12 months up to the newest entry', () => {
    const at = (month: string) => ({ month }) as LogEntry
    expect(recentFrom([at('2026-10'), at('2024-01')])).toBe('2025-11')
    expect(recentFrom([at('2026-01')])).toBe('2025-02')
    expect(recentFrom([])).toBeNull()
    expect(log.recentFrom).toBe('2025-11')
  })
})

describe('normalizing the GitHub API', () => {
  it('keeps the header line, the committer date and the login', () => {
    expect(
      normalizeCommit({
        sha: 'abc',
        html_url: 'https://github.com/n8watkins/tl-dw/commit/abc',
        parents: [{}],
        author: { login: 'n8watkins' },
        commit: {
          message: 'feat: cache prompt-aware summary variants\n\nLonger body.',
          author: { name: 'Nathan Watkins', date: '2026-07-19T10:00:00Z' },
          committer: { date: '2026-07-20T08:00:00Z' },
        },
      }),
    ).toEqual({
      sha: 'abc',
      message: 'feat: cache prompt-aware summary variants',
      date: '2026-07-20T08:00:00Z',
      author: 'n8watkins',
      parents: 1,
      url: 'https://github.com/n8watkins/tl-dw/commit/abc',
    })
  })
})

describe('getBuildLog', () => {
  afterEach(() => vi.unstubAllGlobals())

  const offline = () => {
    vi.stubEnv('BUILD_LOG_FIXTURE', '')
    vi.stubEnv('GITHUB_TOKEN', 'test-token')
    vi.stubEnv('NEXT_PUBLIC_SANITY_PROJECT_ID', '')
    const fetch = vi.fn(async () => new Response('rate limited', { status: 403 }))
    vi.stubGlobal('fetch', fetch)
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    return fetch
  }

  it('reads the fixture, and never GitHub, under BUILD_LOG_FIXTURE=1', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    vi.stubEnv('BUILD_LOG_FIXTURE', '1')
    const log = await getBuildLog()
    expect(fetch).not.toHaveBeenCalled()
    expect(log.entries.length).toBeGreaterThan(20)
    expect(log.entries.some((e) => e.kind === 'highlight')).toBe(true)
    expect((await getRecentActivity('scribe')).map((e) => e.title)).toEqual([
      'Shipped v0.8.0',
      'Shipped v0.7.0',
      'Shipped v0.6.0',
      'Shipped v0.5.22',
      'Shipped v0.5.7',
    ])
  })

  it('sends the token and asks for the owner’s commits', async () => {
    const fetch = offline()
    await expect(getBuildLog()).rejects.toThrow()
    const calls = fetch.mock.calls as unknown as [string, RequestInit][]
    // Only the window's commits (`since` its first day), so GitHub does the filtering (2026-11-26).
    expect(calls.map(([url]) => url)).toContain(
      `https://api.github.com/repos/n8watkins/portfolio-rank/commits?per_page=100&author=n8watkins&since=${historyCutoff()}`
    )
    expect(new Headers(calls[0][1].headers).get('Authorization')).toBe('Bearer test-token')
  })

  it('still builds the page when GitHub is down, with an empty log', async () => {
    offline()
    vi.stubEnv('NEXT_PHASE', 'phase-production-build')
    const log = await getBuildLog()
    expect(log.entries).toEqual([])
    expect(log.activity).toHaveLength(allBuilds.filter((b) => b.repo && !b.unlisted).length)
  })

  it('throws on a revalidation where GitHub serves nothing, so ISR keeps the last good page', async () => {
    offline()
    await expect(getBuildLog()).rejects.toThrow(/GitHub returned nothing/)
  })

  it('renders the repos it has when only some fail', async () => {
    offline()
    const real = (path: string) => {
      const s = snapshot('scribe')
      if (path.endsWith('/repos/n8watkins/scribe')) return { pushed_at: s.pushedAt }
      if (path.includes('/scribe/releases')) return s.releases.map((r) => ({ tag_name: r.tag, name: r.name, published_at: r.publishedAt, html_url: r.url, draft: r.draft, prerelease: r.prerelease }))
      if (path.includes('/scribe/commits')) return []
      return null
    }
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      const body = real(url)
      return body ? Response.json(body) : new Response('nope', { status: 500 })
    }))
    const log = await getBuildLog()
    expect(new Set(log.entries.map((e) => e.build))).toEqual(new Set(['scribe']))
  })

  it('refuses anonymous GitHub requests in production', async () => {
    const fetch = offline()
    vi.stubEnv('GITHUB_TOKEN', '')
    vi.stubEnv('NODE_ENV', 'production')
    await expect(getBuildLog()).rejects.toThrow()
    expect(fetch).not.toHaveBeenCalled()
  })
})

describe('reading each repo far enough back', () => {
  /** A fetcher serving `commits` in pages, counting its requests. */
  const pager = (commits: SnapshotCommit[], size = COMMIT_PAGE_SIZE) => {
    const requests: number[] = []
    const fetchPage = async (page: number) => {
      requests.push(page)
      return commits.slice((page - 1) * size, page * size)
    }
    return { fetchPage, requests }
  }
  const cutoff = '2025-11-01T00:00:00.000Z'

  it('covers the 12 months up to now, from the first of the month', () => {
    expect(historyCutoff(new Date('2026-10-26T12:00:00Z'))).toBe(cutoff)
    expect(historyCutoff(new Date('2026-01-01T03:00:00Z'))).toBe('2025-02-01T00:00:00.000Z')
    // The six-month chart sits well inside it.
    expect(historyCutoff(new Date('2026-10-26T12:00:00Z'), 6)).toBe('2026-05-01T00:00:00.000Z')
  })

  it("pages back through this site's busy repo to the start of the window", async () => {
    const site = snapshot('n8builds-web').commits
    expect(site.length).toBeGreaterThan(COMMIT_PAGE_SIZE)
    const { fetchPage, requests } = pager(site)
    const result = await collectCommits(fetchPage, cutoff)
    expect(requests).toEqual([1, 2, 3, 4])
    expect(result).toMatchObject({ pages: 4, truncated: false })
    expect(result.commits.map((c) => c.sha)).toEqual(site.map((c) => c.sha))

    // Its whole October now reaches the log, not only the newest 100 commits' four days.
    const days = entriesForBuild(build('n8builds'), { ...snapshot('n8builds-web'), commits: result.commits })
      .filter((e) => e.month === '2026-10')
      .map((e) => e.day)
    const firstPage = entriesForBuild(build('n8builds'), { ...snapshot('n8builds-web'), commits: site.slice(0, COMMIT_PAGE_SIZE) })
    expect(days.length).toBeGreaterThan(firstPage.filter((e) => e.month === '2026-10').length)
    expect(days.sort()[0] < '2026-10-23').toBe(true)
  })

  it('reads a quiet repo in one request, as before', async () => {
    const quiet = snapshot('voicedock').commits
    expect(quiet.length).toBeLessThan(COMMIT_PAGE_SIZE)
    const { fetchPage, requests } = pager(quiet)
    expect((await collectCommits(fetchPage, cutoff)).commits).toEqual(quiet)
    expect(requests).toEqual([1])
  })

  it('stops once a page reaches back past the window', async () => {
    const tldw = snapshot('tl-dw').commits.slice(0, COMMIT_PAGE_SIZE)
    const oldest = tldw.map((c) => c.date).sort()[0]
    const { fetchPage, requests } = pager([...tldw, ...tldw.map((c) => ({ ...c, sha: `older-${c.sha}` }))])
    await collectCommits(fetchPage, new Date(Date.parse(oldest) + 1).toISOString())
    expect(requests).toEqual([1])
  })

  /**
   * NetTrailers made 1,111 commits in November 2025 (owner, 2026-11-26: "why does November
   * not have anything in the entirety of the month"): the old cap of 10 pages read only its
   * last two days. Every page inside the window is read now, and every day counts.
   */
  it('reads every page of a very busy repo, so every day of a busy month counts', async () => {
    const busy: SnapshotCommit[] = []
    for (let day = 30; day >= 1; day--)
      for (let i = 0; i < 50; i++)
        busy.push(commit(`feat: add part ${i} of day ${day}`, `2025-11-${String(day).padStart(2, '0')}T20:${String(i).padStart(2, '0')}:00Z`, { sha: `${day}-${i}` }))
    const { fetchPage, requests } = pager(busy)
    const result = await collectCommits(fetchPage, cutoff)
    // 1,500 commits: 15 full pages (and an empty 16th that ends it), past the old cap of 10, none cut.
    expect(result).toMatchObject({ pages: 16, truncated: false })
    expect(requests).toHaveLength(16)
    expect(result.commits).toHaveLength(1500)
    expect(MAX_COMMIT_PAGES).toBeGreaterThanOrEqual(100)
    const days = entriesForBuild(testBuild(), repoOf(result.commits)).filter((e) => e.month === '2025-11')
    expect(days).toHaveLength(30)
    expect(days.reduce((n, e) => n + weight(e), 0)).toBe(1500)
  })

  it('stops at the page cap and says so', async () => {
    const endless = async (page: number) =>
      Array.from({ length: COMMIT_PAGE_SIZE }, (_, i) => ({ ...snapshot('tl-dw').commits[0], sha: `${page}-${i}`, date: '2026-10-01T00:00:00Z' }))
    const result = await collectCommits(endless, cutoff)
    expect(result).toMatchObject({ pages: MAX_COMMIT_PAGES, truncated: true })
    expect(result.commits).toHaveLength(MAX_COMMIT_PAGES * COMMIT_PAGE_SIZE)
  })

  it('marks a cut history, and no month it reaches is shown as whole', () => {
    const inFixture = builds.filter((b) => b.slug !== 'release-kit' && b.slug !== 'portfolio')
    const cut = { ...repoOf([commit('feat: add a thing', '2026-03-10T20:00:00Z')]), repo: 'n8watkins/tl-dw', truncatedBefore: '2026-03-10T20:00:00Z' }
    const whole = assembleLog(inFixture, fixture.snapshots as RepoSnapshot[], [])
    expect(whole.incompleteBefore).toBeNull()
    const log = assembleLog(inFixture, [...(fixture.snapshots as RepoSnapshot[]).filter((s) => s.repo !== 'n8watkins/tl-dw'), cut], [])
    expect(log.incompleteBefore).toBe('2026-03-10')
    // The month the reading stopped in, and every month before it, are not whole; later ones are.
    expect(isWholeMonth('2026-03', log.incompleteBefore)).toBe(false)
    expect(isWholeMonth('2026-02', log.incompleteBefore)).toBe(false)
    expect(isWholeMonth('2026-04', log.incompleteBefore)).toBe(true)
    expect(isWholeMonth('2025-11', null)).toBe(true)
  })

  it('counts a commit once when a new one shifts the pages', async () => {
    const site = snapshot('n8builds-web').commits
    // Page 2 starts with page 1's last commit, as after a push between the two reads.
    const pages = [site.slice(0, 100), site.slice(99, 199), site.slice(199, 230)]
    const result = await collectCommits(async (page) => pages[page - 1] ?? [], cutoff)
    expect(result.commits.map((c) => c.sha)).toEqual(site.slice(0, 230).map((c) => c.sha))
  })
})

describe('parseReleaseNotes', () => {
  it("reads release-kit's plain and classic sections as patch notes", () => {
    const body = [
      'A quieter Lab and a faster homepage.',
      '',
      '### New',
      '',
      '- Seven themes, including a light one ([#48](https://github.com/n8watkins/n8builds-web/pull/48))',
      '- **loadout:** the Loadout rebuilt (#61) (ff3d872)',
      '',
      '### Fixes',
      '',
      '- `dino` drops its walk-in target once it turns',
      '',
      '### Performance',
      '- lazy [Sentry](https://sentry.io) loading',
    ].join('\n')
    expect(parseReleaseNotes(body)).toEqual([
      { section: 'new', text: 'Seven themes, including a light one' },
      { section: 'new', text: 'The Loadout rebuilt' },
      { section: 'fixed', text: 'Dino drops its walk-in target once it turns' },
      { section: 'faster', text: 'Lazy Sentry loading' },
    ])
  })

  it('leaves out notes with internal codes or code jargon', () => {
    const body = ['### New', '- Add embed-code generator to /share (the G4 front door)', '- Mark requested stops in last_stop', '- A share card for every page'].join('\n')
    expect(parseReleaseNotes(body)).toEqual([{ section: 'new', text: 'A share card for every page' }])
  })

  it("leaves out GitHub's generated lists, so an older release shows no notes", () => {
    const body = "## What's Changed\n* Prepare 0.8.0 by @n8watkins in https://github.com/n8watkins/scribe/pull/6\n\n**Full Changelog**: https://github.com/n8watkins/scribe/compare/v0.7.0...v0.8.0"
    expect(parseReleaseNotes(body)).toEqual([])
    expect(parseReleaseNotes(null)).toEqual([])
  })

  it('carries the notes from the release onto its log entry', () => {
    const release = normalizeRelease({
      tag_name: 'v1.3.0',
      name: 'v1.3.0',
      published_at: '2026-10-28T18:00:00Z',
      html_url: 'https://github.com/n8watkins/scribe/releases/tag/v1.3.0',
      draft: false,
      prerelease: false,
      body: '### Fixed\n- The pill no longer flickers',
    })
    const [entry] = entriesForBuild({ slug: 'scribe', log: 'releases', github: 'https://github.com/n8watkins/scribe' }, { repo: 'n8watkins/scribe', pushedAt: null, releases: [release], commits: [] })
    expect(entry.kind).toBe('release')
    expect(entry.notes).toEqual([{ section: 'fixed', text: 'The pill no longer flickers' }])
    expect(entry.detail).toBeUndefined()
  })
})
