#!/usr/bin/env node
// After a deploy: looks at the live site in a real browser, and puts the previous
// version back when the update broke it (.github/workflows/deploy.yml; DEPLOY.md,
// "Roll back"; approved by the owner on 2026-12-24).
//
// scripts/look-at-live-site.mjs says what counts as broken: one page, broken in
// two rounds a minute apart, by something the site itself served. Then `decide`
// undoes only when it is certain what is live and what was live before. In every
// other case nothing changes on the site and the run goes red, as it always did.
//
// An undo is not a repair: the run stays red, and the next deploy brings the same
// fault back unless main is fixed. Database changes and cron schedules are not
// part of a Worker version, so they are not undone.
//
// Usage: node scripts/undo-bad-deploy.mjs
// Env:   E2E_REMOTE_URL (default https://n8builds.dev)
//        WRANGLER_OUTPUT_FILE_PATH  what the deploy step's wrangler wrote: the version it deployed
//        PREVIOUS_BUILD_ID_FILE     /BUILD_ID as it was before the deploy
//        REHEARSE_UNDO=true         pretend the pages were broken, to try the undo out
//        CLOUDFLARE_API_TOKEN       for wrangler

import { execFile } from 'node:child_process'
import { appendFileSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { PAGES, lookAtLiveSite, lookTwice } from './look-at-live-site.mjs'
import { checkBuild, liveBuild, waitUntil } from './wait-for-deploy.mjs'

/** The version `wrangler deploy` says it deployed (its output file has one JSON object per line). */
export function deployedVersion(output) {
  const lines = output.split('\n').filter(Boolean).map((line) => JSON.parse(line))
  return lines.findLast((line) => line.type === 'deploy')?.version_id ?? null
}

/** The one version a deployment sends all visitors to, or null when it is split between versions. */
const onlyVersion = (deployment) =>
  deployment?.versions?.length === 1 && deployment.versions[0].percentage === 100 ? deployment.versions[0].version_id : null

/** What is live, and what was live just before it, from `wrangler deployments list --json`. */
export function liveAndPrevious(deployments) {
  const [live, previous] = [...deployments].sort((a, b) => (a.created_on < b.created_on ? 1 : -1))
  return { live: onlyVersion(live), previous: onlyVersion(previous) }
}

/**
 * Whether to undo: { undo: true, to } or { undo: false, why }.
 * `deployments` is null when Cloudflare didn't say; `liveBuildId` is undefined when the site didn't.
 */
export function decide({ pages, deployments, deployed, liveBuildId, newBuildId, previousBuildId }) {
  const no = (why) => ({ undo: false, why })
  if (!pages.some((page) => page.state === 'broken')) return no('No page was broken by the site itself in both rounds, so there was no reason to undo.')
  if (liveBuildId && liveBuildId !== newBuildId) return no('The live site is not serving this update (it still serves another build), so there is nothing to undo.')
  if (!deployed) return no('The deploy step did not say which version it deployed.')
  if (!deployments) return no('Cloudflare did not say which version is live.')
  const { live, previous } = liveAndPrevious(deployments)
  if (!live) return no('Visitors are split between two versions, so someone is working on the live site by hand.')
  if (live !== deployed) return no('The live version is no longer the one this run deployed: someone deployed or changed a setting in the meantime.')
  if (!previous || previous === deployed || !previousBuildId || previousBuildId === newBuildId) return no('It is not certain which version was live before this update.')
  return { undo: true, to: previous }
}

/**
 * Looks, decides, undoes and checks the result. Everything that touches the
 * outside world comes in through `site`:
 *   look(paths)          one round of scripts/look-at-live-site.mjs
 *   wrangler(args)       { ok, out, err }, never throws
 *   buildId()            the build the site serves, or undefined
 *   waitForBuild(id)     null once the site serves it, else what it said
 *   sleep(ms)
 * Returns null when every page was fine, else { headline, lines }.
 */
export async function checkAndUndo(site, { deployed, newBuildId, previousBuildId, rehearsal, reason }) {
  const listDeployments = async () => {
    const { ok, out } = await site.wrangler(['deployments', 'list', '--json'])
    try {
      const list = ok ? JSON.parse(out) : null
      return Array.isArray(list) ? list : null
    } catch {
      return null
    }
  }
  const lookAgain = () =>
    lookTwice(site.look, site.sleep).catch((error) => [{ path: 'every page', state: 'unclear', why: `our check itself failed: ${error.message}` }])

  const pages = rehearsal ? PAGES.map((path) => ({ path, state: 'broken', why: 'pretended, for the rehearsal' })) : await lookTwice(site.look, site.sleep)
  if (pages.length === 0) return null

  const label = rehearsal ? 'REHEARSAL (the site was not really broken): ' : ''
  const lines = ['What our check found:', ...pages.map((page) => `- ${page.path}: ${FOUND[page.state]}. ${page.why}`), '']
  const report = (headline, ...more) => ({ headline: label + headline, lines: [...lines, ...more] })

  const verdict = decide({ pages, deployments: await listDeployments(), deployed, liveBuildId: await site.buildId(), newBuildId, previousBuildId })
  if (!verdict.undo) {
    const broken = pages.some((page) => page.state === 'broken')
    return report(
      broken ? 'The live site looks broken, and nothing was undone.' : 'The check of the live site did not pass, and nothing was undone.',
      verdict.why,
      broken
        ? 'Look at https://n8builds.dev now. To go back by hand, see "Roll back" in DEPLOY.md.'
        : 'Look at https://n8builds.dev. If it is fine, run this workflow again.'
    )
  }

  console.log(`Undoing: putting version ${verdict.to} back.`)
  const answer = await site.wrangler(['rollback', verdict.to, '--message', reason.slice(0, 100), '--yes'])
  // What wrangler says is not proof either way (it exits with 0 when it calls
  // the undo off), so ask Cloudflare what is live now.
  let live = null
  for (let tries = 0; tries < 5 && live !== verdict.to; tries++) {
    if (tries > 0) await site.sleep(5_000)
    const deployments = await listDeployments()
    live = deployments && liveAndPrevious(deployments).live
  }
  const byHand = 'Put the previous version back by hand now ("Roll back" in DEPLOY.md), or fix main.'
  const said = ['What Cloudflare answered:', '```', (answer.err || answer.out).trim().slice(-1500).replaceAll('```', "'''"), '```']
  if (live === deployed) {
    return report('THE BROKEN UPDATE IS STILL LIVE. Cloudflare refused to undo it.', `Live now: ${deployed}, this update.`, byHand, '', ...said)
  }
  if (live !== verdict.to) {
    return report(
      'The undo was started, but it is not certain which version is live.',
      live ? `Live now: ${live}, which is neither this update nor the version before it.` : 'Cloudflare did not say which one version is live.',
      byHand,
      '',
      ...said
    )
  }

  const notServed = await site.waitForBuild(previousBuildId)
  const after = notServed === null ? await lookAgain() : []
  const stillBroken = after.filter((page) => page.state === 'broken')
  const headline =
    notServed !== null
      ? 'The update was undone, but the site does not serve the previous version yet.'
      : stillBroken.length > 0
        ? 'The update was undone, but the previous version is broken too, so the cause is probably not this update.'
        : after.length > 0
          ? 'The update was undone, but the check of the previous version was not clear.'
          : 'The update was undone. The previous version is live and works.'
  return report(
    headline,
    `Live now: ${verdict.to} (build ${previousBuildId}), the version from before this update.`,
    ...(notServed === null ? [] : [`The site says: ${notServed}`]),
    ...after.map((page) => `- ${page.path}: ${FOUND[page.state]}. ${page.why}`),
    '',
    'Not undone: database changes and cron schedules. They stay as this update left them.',
    '',
    rehearsal
      ? 'Next: nothing to fix. The previous version has the same code if main had not changed since the last deploy; run the workflow once more, without the rehearsal, to bring main live again.'
      : 'Next: fix or revert the update on main. Until then every later deploy brings the same fault back.'
  )
}

const FOUND = {
  broken: 'broken, twice',
  recovered: 'failed the first time, fine a minute later',
  unclear: 'not clear',
}

/** npx wrangler, with its output passed on to the log. */
function wrangler(args) {
  return new Promise((resolve) => {
    execFile('npx', ['wrangler', ...args], { timeout: 120_000, env: { ...process.env, NO_COLOR: '1' } }, (error, out, err) => {
      if (error || !args.includes('--json')) console.log(out + err)
      resolve({ ok: !error, out, err: error && !err ? error.message : err })
    })
  })
}

const read = (file) => {
  try {
    return readFileSync(file, 'utf8').trim()
  } catch {
    return ''
  }
}

async function main() {
  const base = (process.env.E2E_REMOTE_URL || 'https://n8builds.dev').replace(/\/$/, '')
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
  const previousBuildId = read(process.env.PREVIOUS_BUILD_ID_FILE)
  const site = {
    look: (paths) => lookAtLiveSite(base, paths),
    wrangler,
    buildId: async () => (await liveBuild()).id,
    waitForBuild: (id) => waitUntil(() => checkBuild(id)),
    sleep,
  }
  const result = await checkAndUndo(site, {
    deployed: deployedVersion(read(process.env.WRANGLER_OUTPUT_FILE_PATH)),
    newBuildId: read('.open-next/assets/BUILD_ID'),
    // The site could answer with a page instead of an id.
    previousBuildId: /^[\w-]+$/.test(previousBuildId) ? previousBuildId : '',
    rehearsal: process.env.REHEARSE_UNDO === 'true',
    reason: `Automatic undo by GitHub Actions run ${process.env.GITHUB_RUN_ID ?? '(by hand)'}`,
  })
  if (!result) return console.log('Every page opened properly.')
  const text = result.lines.join('\n')
  console.log(`\n${result.headline}\n\n${text}`)
  console.log(`::error::${result.headline} Details are in the run's summary.`)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## ${result.headline}\n\n${text}\n`)
  process.exitCode = 1
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.log(`::error::The check of the live site could not run, and nothing was undone: ${String(error?.message ?? error).split('\n')[0]}`)
    process.exitCode = 1
  })
}
