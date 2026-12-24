// When an update breaks the live site, the previous version is put back
// (scripts/undo-bad-deploy.mjs). wrangler, Cloudflare and the site are stand-ins here.
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { parse } from 'yaml'
import { checkAndUndo, decide, deployedVersion } from '@/scripts/undo-bad-deploy.mjs'

type Page = { path: string; state: string; why: string }
type Deployment = { created_on: string; versions: { version_id: string; percentage: number }[] }

let minute = 0
const deployment = (...versions: [string, number][]): Deployment => ({
  created_on: `2026-12-24T09:${String(minute++).padStart(2, '0')}:00.000Z`,
  versions: versions.map(([version_id, percentage]) => ({ version_id, percentage })),
})

beforeEach(() => {
  minute = 0
  vi.spyOn(console, 'log').mockImplementation(() => {})
})

describe('decide', () => {
  const broken: Page = { path: '/', state: 'broken', why: 'it answered with error 500' }
  type Facts = {
    pages: Page[]
    deployments: Deployment[] | null
    deployed: string | null
    liveBuildId: string | undefined
    newBuildId: string
    previousBuildId: string
  }
  const certain = (): Facts => ({
    pages: [broken],
    // As wrangler lists them, oldest first.
    deployments: [deployment(['older', 100]), deployment(['before', 100]), deployment(['ours', 100])],
    deployed: 'ours',
    liveBuildId: 'new-build',
    newBuildId: 'new-build',
    previousBuildId: 'old-build',
  })

  it('puts back the version from just before this one, whatever order they are listed in', () => {
    expect(decide(certain())).toEqual({ undo: true, to: 'before' })
    const facts = certain()
    expect(decide({ ...facts, deployments: facts.deployments!.reverse() })).toEqual({ undo: true, to: 'before' })
  })

  it('still undoes when the site does not say which build it serves: Cloudflare says which version is live', () => {
    expect(decide({ ...certain(), liveBuildId: undefined })).toEqual({ undo: true, to: 'before' })
  })

  it.each<[string, () => Partial<Facts>, RegExp]>([
    ['no page was broken twice', () => ({ pages: [{ ...broken, state: 'recovered' }, { ...broken, state: 'unclear' }] }), /no reason to undo/],
    ['the site still serves the old build', () => ({ liveBuildId: 'old-build' }), /nothing to undo/],
    ['the deploy did not say what it deployed', () => ({ deployed: null }), /did not say which version it deployed/],
    ['Cloudflare does not answer', () => ({ deployments: null }), /did not say which version is live/],
    [
      'someone deployed in the meantime',
      () => ({ deployments: [deployment(['before', 100]), deployment(['ours', 100]), deployment(['theirs', 100])] }),
      /no longer the one this run deployed/,
    ],
    ['visitors are split between two versions', () => ({ deployments: [deployment(['before', 100]), deployment(['ours', 50], ['before', 50])] }), /split between two versions/],
    ['visitors were split before the update', () => ({ deployments: [deployment(['a', 50], ['b', 50]), deployment(['ours', 100])] }), /not certain which version was live before/],
    ['there was no version before', () => ({ deployments: [deployment(['ours', 100])] }), /not certain which version was live before/],
    ['the same version was live before', () => ({ deployments: [deployment(['ours', 100]), deployment(['ours', 100])] }), /not certain which version was live before/],
    ['the build before could not be read', () => ({ previousBuildId: '' }), /not certain which version was live before/],
    ['the build before is this one', () => ({ previousBuildId: 'new-build' }), /not certain which version was live before/],
  ])('leaves the site alone when %s', (_, change, why) => {
    expect(decide({ ...certain(), ...change() })).toEqual({ undo: false, why: expect.stringMatching(why) })
  })
})

describe('checkAndUndo', () => {
  type World = {
    /** The pages that are broken while each version is live. */
    broken?: Record<string, string[]>
    /** How wrangler answers the undo; "called off" ends with exit code 0, as it really does. */
    undo?: 'ok' | 'refused' | 'called off' | 'someone else'
    /** What the site says instead of serving the previous build. */
    notServed?: string | null
    noBrowserAfter?: boolean
    /** How many times Cloudflare's API fails first, for the list and for the undo. */
    listFails?: number
    undoFails?: number
  }
  function world({ broken = {}, undo = 'ok', notServed = null, noBrowserAfter = false, listFails = 0, undoFails = 0 }: World = {}) {
    const deployments = [deployment(['before', 100]), deployment(['ours', 100])]
    const live = () => deployments.at(-1)!.versions[0].version_id
    const calls: string[][] = []
    const site = {
      look: vi.fn(async (paths: string[]): Promise<Page[]> => {
        if (noBrowserAfter && live() === 'before') throw new Error('no browser')
        const bad = broken[live()] ?? []
        return paths.map((path) => (bad.includes(path) ? { path, state: 'broken', why: 'it answered with error 500' } : { path, state: 'fine', why: '' }))
      }),
      wrangler: vi.fn(async (args: string[]) => {
        calls.push(args)
        if (args[0] === 'deployments' ? listFails-- > 0 : undoFails-- > 0) return { ok: false, out: '', err: 'An unknown error has occurred. [code: 10013]' }
        if (args[0] === 'deployments') return { ok: true, out: JSON.stringify(deployments), err: '' }
        if (undo === 'ok') deployments.push(deployment([args[1], 100]))
        if (undo === 'someone else') deployments.push(deployment(['theirs', 100]))
        return undo === 'refused' ? { ok: false, out: '', err: 'The class DOQueueHandler changed' } : { ok: true, out: 'done', err: '' }
      }),
      buildId: async (): Promise<string | undefined> => (live() === 'ours' ? 'new-build' : 'old-build'),
      waitForBuild: vi.fn(async (_id: string): Promise<string | null> => notServed),
      sleep: vi.fn(async (_ms: number) => {}),
    }
    return { site, live, undos: () => calls.filter(([first]) => first !== 'deployments') }
  }
  const run = async (w: ReturnType<typeof world>, rehearsal = false) => {
    const result = await checkAndUndo(w.site, { deployed: 'ours', newBuildId: 'new-build', previousBuildId: 'old-build', rehearsal, reason: 'Automatic undo by run 1' })
    return result && { headline: result.headline, text: result.lines.join('\n'), passed: result.passed }
  }

  it('says nothing and touches nothing when every page is fine', async () => {
    const w = world()
    expect(await run(w)).toBeNull()
    expect(w.site.wrangler).not.toHaveBeenCalled()
  })

  it('undoes an update that broke a page, waits for the previous build and looks again', async () => {
    const w = world({ broken: { ours: ['/blog'] } })
    const result = await run(w)
    expect(w.undos()).toEqual([['rollback', 'before', '--message', 'Automatic undo by run 1', '--yes']])
    expect(w.site.waitForBuild.mock.calls).toEqual([['old-build']])
    expect(result!.headline).toBe('The update was undone. The previous version is live and works.')
    expect(result!.passed).toBe(false)
    expect(result!.text).toContain('/blog: broken, twice. it answered with error 500')
    expect(result!.text).toContain('Live now: before (build old-build)')
    expect(result!.text).toMatch(/Not undone: database changes and cron schedules/)
    expect(result!.text).toMatch(/fix or revert the update on main\. Until then every later deploy brings the same fault back/)
  })

  it.each([false, true])('does not blame the update when the previous version is broken too (rehearsal: %s)', async (rehearsal) => {
    const result = await run(world({ broken: { ours: ['/'], before: ['/'] } }), rehearsal)
    expect(result!.headline).toMatch(/previous version is broken too, so the cause is probably not this update/)
    expect(result!.text).toMatch(/still broken, now on the previous version\. Look for what both versions share/)
    expect(result!.text).not.toMatch(/fix or revert/)
  })

  it('calls the previous version fine when a page of it failed only once', async () => {
    const w = world({ broken: { ours: ['/'], before: ['/blog'] } })
    const look = w.site.look.getMockImplementation()!
    let looks = 0
    w.site.look.mockImplementation(async (paths) => (++looks < 4 ? look(paths) : paths.map((path) => ({ path, state: 'fine', why: '' }))))
    const result = await run(w)
    expect(looks, 'two rounds before the undo, two after').toBe(4)
    expect(result!.headline).toBe('The update was undone. The previous version is live and works.')
    expect(result!.text).toContain('/blog: failed the first time, fine two minutes later')
  })

  it('does not call the previous version fine when it could not tell', async () => {
    const unserved = world({ broken: { ours: ['/'] }, notServed: '/BUILD_ID is new-build' })
    expect((await run(unserved))!.headline).toMatch(/does not serve the previous version yet/)
    expect((await run(world({ broken: { ours: ['/'] }, noBrowserAfter: true })))!.headline).toMatch(/was not clear/)
  })

  it('is loud when Cloudflare refuses the undo, passes on why, and says to fix main first', async () => {
    const w = world({ broken: { ours: ['/'] }, undo: 'refused' })
    const result = await run(w)
    expect(w.undos(), 'sent once more, no further').toHaveLength(2)
    expect(result!.headline).toBe('THE BROKEN UPDATE IS STILL LIVE. Cloudflare did not undo it.')
    expect(result!.text).toContain('The class DOQueueHandler changed')
    expect(result!.text).toMatch(/Fix main now.* by hand .*refuses that too when a Durable Object class changed/)
  })

  it('gets past a passing failure of the Cloudflare API', async () => {
    const list = world({ broken: { ours: ['/'] }, listFails: 2 })
    expect((await run(list))!.headline).toMatch(/^The update was undone\./)
    const undo = world({ broken: { ours: ['/'] }, undoFails: 1 })
    expect((await run(undo))!.headline).toMatch(/^The update was undone\./)
    expect(undo.undos()).toHaveLength(2)
  })

  it('believes what is live, not what wrangler says', async () => {
    expect((await run(world({ broken: { ours: ['/'] }, undo: 'called off' })))!.headline).toMatch(/STILL LIVE/)
    expect((await run(world({ broken: { ours: ['/'] }, undo: 'someone else' })))!.text).toMatch(/theirs, which is neither/)
  })

  it.each(['broken', 'unclear'])('passes, and only warns, when a page was %s once and then fine', async (state) => {
    const w = world()
    w.site.look.mockResolvedValueOnce([{ path: '/', state, why: 'it answered with error 500' }])
    const result = await run(w)
    expect(result!.passed).toBe(true)
    expect(result!.text).toContain('- /: failed the first time, fine two minutes later. it answered with error 500')
    expect(w.site.wrangler).not.toHaveBeenCalled()
  })

  it('stays red but undoes nothing when nobody has seen one of the pages', async () => {
    const w = world()
    const round = (blog: string) => [
      { path: '/', state: 'unclear', why: 'Cloudflare turned our check away' },
      { path: '/blog', state: blog, why: '' },
    ]
    w.site.look.mockResolvedValueOnce(round('broken')).mockResolvedValueOnce(round('fine'))
    const result = await run(w)
    expect(result).toMatchObject({ passed: false, headline: 'The check of the live site did not pass, and nothing was undone.' })
    expect(w.undos()).toEqual([])
  })

  it('undoes nothing when Cloudflare does not say what is live, asked three times', async () => {
    const w = world({ broken: { ours: ['/'] }, listFails: 3 })
    expect((await run(w))!.headline).toBe('The live site looks broken, and nothing was undone.')
    expect(w.site.wrangler).toHaveBeenCalledTimes(3)
  })

  it('rehearses on a site that works: undoes, checks the previous version, and calls it a rehearsal', async () => {
    const w = world()
    const result = await run(w, true)
    expect(w.live()).toBe('before')
    expect(w.site.look, 'only after the undo').toHaveBeenCalledTimes(1)
    expect(result!.headline).toMatch(/^REHEARSAL \(the site was not really broken\): The update was undone\./)
    expect(result!.text).toContain('pretended, for the rehearsal')
    expect(result!.text).not.toMatch(/fix or revert/)
  })

  it('raises no alarm about the site when a rehearsal is refused', async () => {
    const result = await run(world({ undo: 'refused' }), true)
    expect(result).toMatchObject({ passed: false, headline: 'REHEARSAL (the site was not really broken): the undo did not work.' })
    expect(result!.text).toContain('The class DOQueueHandler changed')
    expect(result!.text).toMatch(/nothing to do on the site[^]*before rehearsing again/)
    expect(result!.text).not.toMatch(/Fix main|by hand|STILL LIVE/)
  })
})

it('reads the deployed version from what wrangler wrote', () => {
  const line = (entry: object) => JSON.stringify(entry) + '\n'
  expect(deployedVersion(line({ type: 'wrangler-session', version: 1 }) + line({ type: 'deploy', version: 1, version_id: 'abc' }))).toBe('abc')
  expect(deployedVersion(line({ type: 'wrangler-session' }))).toBeNull()
  expect(deployedVersion('')).toBeNull()
})

describe('the deploy workflow', () => {
  type Step = { id?: string; name?: string; if?: string; run?: string; env?: Record<string, string> }
  const workflow = parse(readFileSync('.github/workflows/deploy.yml', 'utf8'))
  const steps: Step[] = workflow.jobs.deploy.steps
  const at = (run: string) => {
    const i = steps.findIndex((step) => step.run?.includes(run))
    expect(i, run).toBeGreaterThan(-1)
    return i
  }
  const undo = steps[at('undo-bad-deploy.mjs')]

  it('has the browser and the previous build ready before it deploys, and removes old page caches last', () => {
    const order = [
      'playwright install',
      'db:migrate',
      'previous-build-id',
      'opennextjs-cloudflare deploy',
      'wait-for-deploy.mjs',
      'undo-bad-deploy.mjs',
      'check-live-share-images.mjs',
      'prune-build-cache.mjs',
    ].map(at)
    expect(order).toEqual([...order].sort((a, b) => a - b))
    expect(order.at(-1)).toBe(steps.length - 1)
  })

  it('checks whenever the deploy step ran, also when it or the wait failed: the update can be live either way', () => {
    expect(undo.if).toBe("${{ !cancelled() && steps.deploy.outcome != 'skipped' }}")
    expect(steps[at('opennextjs-cloudflare deploy')].id).toBe('deploy')
    // No status function: these do not run once a check has failed, so an undone site keeps its page cache.
    for (const run of ['check-live-share-images.mjs', 'prune-build-cache.mjs']) expect(steps[at(run)].if).not.toMatch(/always|cancelled|failure/)
  })

  it('rehearses only when asked to', () => {
    expect(workflow.on.workflow_dispatch.inputs.rehearse_undo).toMatchObject({ type: 'boolean', default: false })
    expect(undo.env!.REHEARSE_UNDO).toBe('${{ inputs.rehearse_undo }}')
    expect(undo.env!.WRANGLER_OUTPUT_FILE_PATH).toBe(steps[at('opennextjs-cloudflare deploy')].env!.WRANGLER_OUTPUT_FILE_PATH)
  })
})
