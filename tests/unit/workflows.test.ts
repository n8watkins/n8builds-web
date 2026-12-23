// The parts of the workflows that decide whether anyone finds out about a failure, run as GitHub runs them.
import { spawnSync } from 'node:child_process'
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { parse } from 'yaml'

type Step = { run?: string; env?: Record<string, string> }
type Job = { name?: string; if?: string; needs?: string | string[]; permissions?: Record<string, string>; 'timeout-minutes'?: number; uses?: string; steps?: Step[] }
type Workflow = { on: Record<string, { paths?: string[]; 'paths-ignore'?: string[]; branches?: string[] } | null>; permissions: Record<string, string>; jobs: Record<string, Job> }
const workflow = (name: string): Workflow => parse(readFileSync(`.github/workflows/${name}.yml`, 'utf8'))
const bash = (script: string, env: Record<string, string>) => spawnSync('bash', ['-e', '-c', script], { encoding: 'utf8', env: { PATH: process.env.PATH ?? '', ...env } as unknown as NodeJS.ProcessEnv })

const ci = workflow('ci')

describe('"CI result", the check branch protection requires', () => {
  const { result } = ci.jobs
  const passes = (over: Record<string, string>) => {
    const env = { EVENT: 'pull_request', CODE: 'true', PAGES: 'all', CHANGES: 'success', CHECKS: 'success', E2E: 'success', LIGHTHOUSE: 'success', WORKER: 'success', ...over }
    expect(Object.keys(env).sort()).toEqual(Object.keys(result.steps![0].env!).sort())
    return bash(result.steps![0].run!, env).status === 0
  }
  const docsOnly = { CODE: 'false', PAGES: 'none', E2E: 'skipped', LIGHTHOUSE: 'skipped', WORKER: 'skipped' }

  it('is reported on every pull request, whatever changed and whatever failed', () => {
    expect(result.name).toBe('CI result')
    expect(result.if).toBe('always()')
    expect(Object.keys(ci.on)).toContain('pull_request')
    expect(ci.on.pull_request, 'no path or branch filter').toBeNull()
    expect([...(result.needs as string[]), 'result'].sort(), 'it waits for every other job').toEqual(Object.keys(ci.jobs).sort())
    // The other required check, from release-kit.
    const commits = workflow('commits')
    expect(commits.jobs.check.uses).toContain('/commits.yml@')
    expect(commits.jobs.check.if).toBeUndefined()
    for (const filter of ['paths', 'paths-ignore', 'branches'] as const) expect(commits.on.pull_request?.[filter]).toBeUndefined()
  })

  it('passes a docs-only change, a small change and a full run', () => {
    expect(passes(docsOnly)).toBe(true)
    expect(passes({ PAGES: 'none', LIGHTHOUSE: 'skipped' })).toBe(true)
    expect(passes({ PAGES: '/,/builds' })).toBe(true)
    expect(passes({})).toBe(true)
  })

  it('fails when any job failed, was cancelled (a timeout too) or never said how it ended', () => {
    for (const job of ['CHANGES', 'CHECKS', 'E2E', 'LIGHTHOUSE', 'WORKER'])
      for (const end of ['failure', 'cancelled', '']) expect(passes({ [job]: end }), `${job} ${end}`).toBe(false)
    expect(passes({ ...docsOnly, CHECKS: 'failure' })).toBe(false)
  })

  it('fails when a job was skipped that should have run', () => {
    for (const job of ['CHANGES', 'CHECKS', 'E2E', 'LIGHTHOUSE', 'WORKER']) expect(passes({ [job]: 'skipped' }), job).toBe(false)
    // "What changed" crashed before it said whether there was code.
    expect(passes({ ...docsOnly, CODE: '', PAGES: '' })).toBe(false)
    expect(passes({ ...docsOnly, CHECKS: 'skipped' })).toBe(false)
  })

  it('passes a push to main that left the Cloudflare build and Lighthouse to the pull request', () => {
    const push = { EVENT: 'push', LIGHTHOUSE: 'skipped', WORKER: 'skipped' }
    expect(passes(push)).toBe(true)
    expect(passes({ ...push, ...docsOnly })).toBe(true)
    // Only those two: everything else must still have run.
    for (const job of ['CHANGES', 'CHECKS', 'E2E']) expect(passes({ ...push, [job]: 'skipped' }), job).toBe(false)
    for (const job of ['LIGHTHOUSE', 'WORKER'])
      for (const end of ['failure', 'cancelled', '']) expect(passes({ ...push, [job]: end }), `${job} ${end}`).toBe(false)
  })

  it('runs both on everything but a push: pull requests, "Run workflow" and the nightly call', () => {
    // In a reusable workflow github.event_name is the caller's, so the nightly reads "schedule" or "workflow_dispatch".
    for (const job of [ci.jobs.lighthouse, ci.jobs.worker]) expect(job.if).toMatch(/^github\.event_name != 'push' && needs\.changes\.outputs\.code == 'true'/)
    expect(ci.jobs.e2e.if).toBe("needs.changes.outputs.code == 'true'")
    expect(Object.keys(workflow('nightly').on)).not.toContain('push')
  })

  it('gives every job a time limit, so a stuck one ends', () => {
    for (const [id, job] of Object.entries(ci.jobs)) expect(job['timeout-minutes'], id).toBeGreaterThan(0)
  })
})

describe('a failed nightly run', () => {
  const nightly = workflow('nightly')
  const { report } = nightly.jobs
  const dir = mkdtempSync(join(tmpdir(), 'gh-'))
  afterAll(() => rmSync(dir, { recursive: true }))
  // A stand-in for gh: it prints the open issue's number, if there is one, and logs every call.
  writeFileSync(join(dir, 'gh'), '#!/bin/bash\necho "$*" >> "$LOG"\nif [ "$2" = list ]; then printf "%s" "$OPEN_ISSUE"; fi\n')
  chmodSync(join(dir, 'gh'), 0o755)
  const run = (name: string, openIssue: string) => {
    const env = { PATH: `${dir}:${process.env.PATH}`, LOG: join(dir, name), OPEN_ISSUE: openIssue, URL: 'https://example.com/run/1', BUILD_REPOS: 'success', FULL_CI: 'failure' }
    expect(bash(report.steps![0].run!, env)).toMatchObject({ status: 0, stderr: '' })
    return readFileSync(join(dir, name), 'utf8').trim().split('\n').slice(1)
  }

  it('is reported after every other job, only on a schedule, with leave to write issues and nothing else', () => {
    expect([...(report.needs as string[]), 'report'].sort()).toEqual(Object.keys(nightly.jobs).sort())
    expect(report.if).toMatch(/^always\(\) && github\.event_name == 'schedule' && /)
    for (const end of ['failure', 'cancelled']) expect(report.if).toContain(`contains(needs.*.result, '${end}')`)
    expect(report.permissions).toEqual({ issues: 'write' })
    expect(nightly.permissions).toEqual({ contents: 'read' })
  })

  it('opens an issue, or adds to the one still open', () => {
    const [opened, ...more] = run('new', '')
    expect(opened).toMatch(/^issue create --title Nightly run failed --body .*https:\/\/example\.com\/run\/1.*Full CI: failure/)
    expect(more).toEqual([])
    const [commented, ...rest] = run('again', '12\n')
    expect(commented).toMatch(/^issue comment 12 --body Failed again: https:\/\/example\.com\/run\/1/)
    expect(rest).toEqual([])
  })
})

it('serves www from the Worker, so its redirect (next.config.mjs) can answer', () => {
  const config = readFileSync('wrangler.jsonc', 'utf8')
  for (const host of ['n8builds.dev', 'www.n8builds.dev']) expect(config).toContain(`{ "pattern": "${host}", "custom_domain": true }`)
})
