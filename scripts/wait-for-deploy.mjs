#!/usr/bin/env node
// Waits until the live site serves the build that was just deployed, before the
// post-deploy smoke test starts (.github/workflows/deploy.yml).
//
// Why: a Worker deploy reaches Cloudflare's locations over a few seconds, and
// each Worker version has its own static asset manifest, so right after a deploy
// a browser can get new HTML from one location and a new /_next/static file from
// a location still on the old version, which answers 404
// (https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/).
// That is a deploy in progress, not a broken deploy, and it must not fail the run.
//
// Ready means, three polls in a row (so a half-propagated deploy that flips back
// and forth does not count):
//   1. /BUILD_ID, a static asset of the version, equals the one just built, and
//   2. every /_next/static file the live home page references answers 200.
// If that never happens within the time limit, the script exits 1 and prints
// what it last saw, so a deploy that is really broken still fails the run.
//
// Usage: node scripts/wait-for-deploy.mjs [buildIdFile]
// Env:   E2E_REMOTE_URL (default https://n8builds.dev), WAIT_TIMEOUT_SECONDS (default 180)

import { readFile } from 'node:fs/promises'

const BASE = (process.env.E2E_REMOTE_URL || 'https://n8builds.dev').replace(/\/$/, '')
const BUILD_ID_FILE = process.argv[2] || '.open-next/assets/BUILD_ID'
const TIMEOUT_MS = Number(process.env.WAIT_TIMEOUT_SECONDS || 180) * 1000
const POLL_MS = 3000
const REQUIRED_PASSES = 3

/** Fetch with no browser-style caching and a short timeout. */
async function get(path) {
  const url = `${BASE}${path}${path.includes('?') ? '&' : '?'}_wait=${Date.now()}`
  return fetch(url, {
    headers: { 'cache-control': 'no-cache' },
    signal: AbortSignal.timeout(15_000),
  })
}

/** The build the live site serves: { id }, or { problem } when it doesn't say. */
export async function liveBuild() {
  try {
    const res = await get('/BUILD_ID')
    if (res.status !== 200) return { problem: `/BUILD_ID answered ${res.status}` }
    return { id: (await res.text()).trim() }
  } catch (error) {
    return { problem: `/BUILD_ID failed: ${error}` }
  }
}

/** Whether the live site serves this build. Returns null when it does, else what it said. */
export async function checkBuild(expectedBuildId) {
  const { id, problem } = await liveBuild()
  if (problem) return problem
  return id === expectedBuildId ? null : `/BUILD_ID is ${id}, waiting for ${expectedBuildId}`
}

/** One check of the live site. Returns null when it is ready, else why not. */
export async function checkOnce(expectedBuildId) {
  const otherBuild = await checkBuild(expectedBuildId)
  if (otherBuild) return otherBuild

  let html
  try {
    const res = await get('/')
    if (res.status !== 200) return `/ answered ${res.status}`
    html = await res.text()
  } catch (error) {
    return `/ failed: ${error}`
  }
  // A path ends at "&" too: in a style attribute the quote round a url() is written &quot;,
  // and a path read with that on its end is a file that never exists.
  const assets = [...new Set(html.match(/\/_next\/static\/[^"'\s\\)<>&]+/g) ?? [])]
  if (assets.length === 0) return '/ references no /_next/static files'
  const missing = []
  await Promise.all(
    assets.map(async (asset) => {
      try {
        const res = await get(asset)
        if (res.status !== 200) missing.push(`${res.status} ${asset}`)
      } catch (error) {
        missing.push(`failed ${asset}: ${error}`)
      }
    })
  )
  if (missing.length > 0)
    return `${missing.length} of ${assets.length} static files not served yet: ${missing.sort().join(', ')}`
  return null
}

/** Asks until `check` has passed three times in a row. Returns null then, or what it last said when time is up. */
export async function waitUntil(check) {
  const started = Date.now()
  let passes = 0
  let last = 'no check finished'
  while (Date.now() - started < TIMEOUT_MS) {
    const problem = await check()
    if (problem === null) {
      passes += 1
      console.log(
        `Ready check ${passes}/${REQUIRED_PASSES} passed after ${Math.round((Date.now() - started) / 1000)}s`
      )
      if (passes >= REQUIRED_PASSES) return null
    } else {
      passes = 0
      last = problem
      console.log(`Not ready after ${Math.round((Date.now() - started) / 1000)}s: ${problem}`)
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_MS))
  }
  return last
}

async function main() {
  const expected = (await readFile(BUILD_ID_FILE, 'utf8')).trim()
  if (!expected) throw new Error(`${BUILD_ID_FILE} is empty`)
  console.log(`Waiting for ${BASE} to serve build ${expected} (up to ${TIMEOUT_MS / 1000}s)`)
  const last = await waitUntil(() => checkOnce(expected))
  if (last === null) return
  console.error(
    `::error::${BASE} did not serve build ${expected} within ${TIMEOUT_MS / 1000}s. Last result: ${last}`
  )
  process.exit(1)
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    console.error(`::error::wait-for-deploy failed: ${error}`)
    process.exit(1)
  })
}
