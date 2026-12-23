import { unstable_cache } from 'next/cache'
import { builds } from '@/data/builds'
import { getBuildLog, type BuildActivity } from '@/lib/build-log'
import { logger } from '@/lib/logger'

export interface LatestBuild {
  slug: string
  name: string
  tagline: string
}

/** The builds with a page here, in the order of /builds: most recently active first. */
export function latestFrom(activity: Pick<BuildActivity, 'slug' | 'name' | 'tagline'>[], limit = 3): LatestBuild[] {
  return activity
    .filter((a) => builds.some((b) => b.slug === a.slug))
    .slice(0, limit)
    .map(({ slug, name, tagline }) => ({ slug, name, tagline }))
}

// /live renders on every visit, so it keeps this short answer and not the
// whole log, for as long as /builds keeps its page.
const cached = unstable_cache(async () => latestFrom((await getBuildLog()).activity), ['latest-builds'], { revalidate: 21600 })

/** The three newest builds, or none when the log can't load: a page never calls something else "latest". */
export async function latestBuilds(): Promise<LatestBuild[]> {
  try {
    return await cached()
  } catch (error) {
    logger.warn('[latest-builds] build log unavailable:', error)
    return []
  }
}
