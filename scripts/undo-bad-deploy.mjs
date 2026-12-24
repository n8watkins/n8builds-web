#!/usr/bin/env node
// After a deploy: looks at the live site in a real browser, and puts the previous
// version back when the update broke it (.github/workflows/deploy.yml; DEPLOY.md,
// "Roll back"; approved by the owner on 2026-12-24).
//
// scripts/look-at-live-site.mjs says what counts as broken: one page, broken in
// two rounds two minutes apart, by something the site itself served. Then `decide`
// undoes only when it is certain what is live and what was live before. In every
// other case nothing changes on the site and the run goes red. A page that failed
// once and was fine in the second round is only a warning: red has to mean "look at this".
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
function liveAndPrevious(deployments) {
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
  if (!deployed) return no('The deploy step did not say which version it deployed. If that step failed, the update can still be live.')
  if (!deployments) return no('Cloudflare did not say which version is live.')
  const { live, previous } = liveAndPrevious(deployments)
  if (!live) return no('Visitors are split between two versions, so someone is working on the live site by hand.')
  if (live !== deployed) return no('The live version is no longer the one this run deployed: someone deployed or changed a setting in the meantime.')
  if (!previous || previous === deployed || !previousBuildId || previousBuildId === newBuildId) return no('It is not certain which version was live before this update.')
  return { undo: true, to: previous }
}

const FOUND = {
  broken: 'broken, twice',
  recovered: 'failed the first time, fine two minutes later',
  unclear: 'not clear',
}
const describe = (pages) => pages.map((page) => `- ${page.path}: ${FOUND[page.state]}. ${page.why}`)

const RETRY_MS = 5_000
const FIX_OR_BY_HAND =
  'Fix main now: the deploy of the fix replaces this update. Or put the previous version back by hand ("Roll back" in DEPLOY.md), but Cloudflare refuses that too when a Durable Object class changed between the two versions.'

/**
 * Looks, decides, undoes and checks the result. Everything that touches the
 * outside world comes in through `site`:
 *   look(paths)          one round of scripts/look-at-live-site.mjs
 *   wrangler(args)       { ok, out, err }, never throws
 *   buildId()            the build the site serves, or undefined
 *   waitForBuild(id)     null once the site serves it, else what it said
 *   sleep(ms)
 * Returns null when every page was fine, else { headline, lines, passed }.
 */
export async function checkAndUndo(site, { deployed, newBuildId, previousBuildId, rehearsal, reason }) {
  /** Cloudflare's API fails now and then, and one such failure must not leave a broken update live. */
  const listDeployments = async () => {
    for (let tries = 0; tries < 3; tries++) {
      if (tries > 0) await site.sleep(RETRY_MS)
      const { ok, out } = await site.wrangler(['deployments', 'list', '--json'])
      try {
        const list = ok && JSON.parse(out)
        if (Array.isArray(list)) return list
      } catch {
        // Not JSON: ask again.
      }
    }
    return null
  }

  const pages = rehearsal ? PAGES.map((path) => ({ path, state: 'broken', why: 'pretended, for the rehearsal' })) : await lookTwice(site.look, site.sleep)
  if (pages.length === 0) return null

  const report = (headline, ...lines) => ({
    headline: (rehearsal ? 'REHEARSAL (the site was not really broken): ' : '') + headline,
    lines: ['What our check found:', ...describe(pages), '', ...lines],
    passed: false,
  })
  /** For every end without an undo. In a rehearsal the site is fine, so only the rehearsal needs work. */
  const notUndone = (headline, why, next, ...more) =>
    rehearsal
      ? report('the undo did not work.', why, 'Nothing was broken, so there is nothing to do on the site.', 'Find out why, and fix that before rehearsing again.', ...more)
      : report(headline, why, next, ...more)

  if (pages.every((page) => page.state === 'recovered')) return { ...report('A page failed right after the deploy, and was fine two minutes later.'), passed: true }

  const verdict = decide({ pages, deployments: await listDeployments(), deployed, liveBuildId: await site.buildId(), newBuildId, previousBuildId })
  if (!verdict.undo) {
    return pages.some((page) => page.state === 'broken')
      ? notUndone('The live site looks broken, and nothing was undone.', verdict.why, `Look at https://n8builds.dev now, and act if it is broken. ${FIX_OR_BY_HAND}`)
      : notUndone('The check of the live site did not pass, and nothing was undone.', verdict.why, 'Look at https://n8builds.dev. If it is fine, run this workflow again.')
  }

  // What wrangler says is not proof either way (it exits with 0 when it calls
  // the undo off), so ask Cloudflare what is live after it.
  const putBack = async () => {
    console.log(`Undoing: putting version ${verdict.to} back.`)
    const { out, err } = await site.wrangler(['rollback', verdict.to, '--message', reason.slice(0, 100), '--yes'])
    const deployments = await listDeployments()
    return { said: (err || out).trim(), live: deployments && liveAndPrevious(deployments).live }
  }
  let { said, live } = await putBack()
  if (live === deployed) {
    await site.sleep(RETRY_MS)
    ;({ said, live } = await putBack())
  }
  if (live !== verdict.to) {
    const answer = ['', 'What Cloudflare answered:', '```', said.slice(-1500).replaceAll('```', "'''"), '```']
    if (live === deployed) return notUndone('THE BROKEN UPDATE IS STILL LIVE. Cloudflare did not undo it.', `Live now: ${deployed}, this update.`, FIX_OR_BY_HAND, ...answer)
    return notUndone(
      'The undo was started, but it is not certain which version is live.',
      live ? `Live now: ${live}, which is neither this update nor the version before it.` : 'Cloudflare did not say which one version is live.',
      `Look at https://n8builds.dev now, and act if it is broken. ${FIX_OR_BY_HAND}`,
      ...answer
    )
  }

  const notServed = await site.waitForBuild(previousBuildId)
  const after =
    notServed === null
      ? await lookTwice(site.look, site.sleep).catch((error) => [{ path: 'every page', state: 'unclear', why: `our check itself failed: ${error.message}` }])
      : []
  const alsoBroken = after.some((page) => page.state === 'broken')
  const headline =
    notServed !== null
      ? 'The update was undone, but the site does not serve the previous version yet.'
      : alsoBroken
        ? 'The update was undone, but the previous version is broken too, so the cause is probably not this update.'
        : after.some((page) => page.state === 'unclear')
          ? 'The update was undone, but the check of the previous version was not clear.'
          : 'The update was undone. The previous version is live and works.'
  const next = alsoBroken
    ? 'Next: the site is still broken, now on the previous version. Look for what both versions share: content, a secret, the database (also a database change this update made) or Cloudflare itself. Once the site works, run this workflow again to bring main live.'
    : rehearsal
      ? 'Next: run the workflow once more, without the rehearsal, to bring main live again.'
      : 'Next: fix or revert the update on main. Until then every later deploy brings the same fault back.'
  return report(
    headline,
    `Live now: ${verdict.to} (build ${previousBuildId}), the version from before this update.`,
    ...(notServed === null ? [] : [`The site says: ${notServed}`]),
    ...describe(after),
    '',
    'Not undone: database changes and cron schedules. They stay as this update left them.',
    '',
    next
  )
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
  const previousBuildId = read(process.env.PREVIOUS_BUILD_ID_FILE)
  const site = {
    look: (paths) => lookAtLiveSite(base, paths),
    wrangler,
    buildId: async () => (await liveBuild()).id,
    waitForBuild: (id) => waitUntil(() => checkBuild(id)),
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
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
  const { headline, lines, passed } = result
  if (passed) return console.log(`::warning::${headline} ${lines.filter((line) => line.startsWith('- ')).join(' ')}`)
  const text = lines.join('\n')
  console.log(`\n${headline}\n\n${text}`)
  console.log(`::error::${headline} Details are in the run's summary.`)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## ${headline}\n\n${text}\n`)
  process.exitCode = 1
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.log(`::error::The check of the live site could not run, and nothing was undone: ${String(error?.message ?? error).split('\n')[0]}`)
    process.exitCode = 1
  })
}
