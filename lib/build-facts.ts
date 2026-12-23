import type { BuildFacts } from '@/components/builds/BuildSidebar'
import type { Build } from '@/data/builds'
import { LOG_TIME_ZONE, type LogEntry } from '@/lib/build-log'
import { DOWNLOADS, latestAsset } from '@/lib/downloads'
import { repoFacts, repoFromUrl } from '@/lib/github-stars'
import type { TechKey } from '@/lib/tech-icons'

const shippedFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: LOG_TIME_ZONE })

/**
 * A build page's basics (its sidebar, or the "at a glance" strip on
 * Scribe's page): what it is, where it is live, its stack's marks
 * (each once, in the stack's order), its license (GitHub's), its newest
 * release and when it last shipped.
 *
 * A build with a download reads its version and date from the release its
 * Download button fetches (GitHub's latest published release, lib/downloads.ts),
 * so the facts and the button's caption can never disagree. Others read the
 * newest release in their build log, which counts published releases only, and
 * a build with no release at all its newest entry. A site's "last shipped" is
 * its newest log entry of any kind, since it ships every change it deploys.
 */
export async function buildFacts(build: Build, activity: LogEntry[]): Promise<BuildFacts> {
  const repo = build.github ? repoFromUrl(build.github) : null
  const { license } = repo ? await repoFacts(repo) : { license: null }
  const download = build.tryIt?.download ? DOWNLOADS[build.tryIt.download] : undefined
  const asset = download ? await latestAsset(download) : null
  const release = activity.find((e) => e.kind === 'release')
  const version = asset?.version ?? (release ? /v\d+(?:\.\d+)*\S*/.exec(release.title)?.[0] : undefined)
  // A download ships when its release does; a site ships with every change it deploys.
  const newest = asset?.publishedAt ? { date: asset.publishedAt } : download ? (release ?? activity[0]) : activity[0]
  // A tryIt to the repo itself (release-kit's "Get release-kit") isn't a live site: Source already links it.
  const live =
    build.liveSite ??
    (build.tryIt && /^https?:/.test(build.tryIt.href) && !build.tryIt.href.startsWith('https://github.com/') ? build.tryIt.href : undefined)
  return {
    name: build.name,
    category: build.category,
    status: build.status,
    live: live ? { href: live, label: new URL(live).host } : undefined,
    tech: [...new Set(build.stack.flatMap((item) => item.tech ?? []))] as TechKey[],
    license: license ?? undefined,
    version,
    lastShipped: newest ? shippedFormat.format(new Date(newest.date)) : undefined,
    privacy: build.privacy,
    repo: build.github && repo ? { href: build.github, label: repo } : undefined,
  }
}
