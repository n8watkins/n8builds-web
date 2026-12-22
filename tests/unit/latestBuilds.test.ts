import { describe, expect, it, vi } from 'vitest'

const getBuildLog = vi.fn()
vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }))
vi.mock('@/lib/build-log', () => ({ getBuildLog: () => getBuildLog() }))

import { latestBuilds } from '@/lib/latest-builds'

const row = (slug: string) => ({ slug, name: slug, tagline: 't' })

describe('latestBuilds', () => {
  it('keeps the order of /builds, skipping projects with no page here', async () => {
    getBuildLog.mockResolvedValue({ activity: ['solara', 'not-a-build', 'pulse', 'scribe', 'tldw'].map(row) })
    expect((await latestBuilds()).map((b) => b.slug)).toEqual(['solara', 'pulse', 'scribe'])
  })

  it('is empty when the build log cannot load', async () => {
    getBuildLog.mockRejectedValue(new Error('GitHub is down'))
    expect(await latestBuilds()).toEqual([])
  })
})
