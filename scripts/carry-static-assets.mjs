#!/usr/bin/env node
// Keeps the files of the builds before this one in this deploy, so a page that
// was loaded from an earlier build keeps working after a deploy (version skew).
//
// Why: each Worker version serves only the static assets uploaded with it. A
// visitor who opened a post before a deploy still runs that build's scripts,
// and when they ask for one of that build's /_next/static files (a router
// prefetch, a lazy chunk, a route's stylesheet), the new version answered 404:
// on 2026-12-17 a post's old stylesheet came back as text/plain and the browser
// refused it. Cloudflare's advice for this is to keep the earlier releases'
// content-hashed files in each new release
// (https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/).
// OpenNext's own skew protection routes old pages to old versions through
// preview URLs instead, which Cloudflare does not offer for a Worker with
// Durable Objects like this one (docs/DECISIONS.md, 2026-12-20).
//
// How: every deploy publishes a list of its files at MANIFEST_PATH. Before the
// next deploy, this script reads that list from the live site, downloads the
// files this build no longer has (from the live site, which still serves them),
// and adds them to .open-next/assets, then writes the new list. A file is kept
// for KEEP_DAYS after the last build that used it stopped being live, so each
// file stays available through a week of deploys. Uploading them again costs
// nothing: Workers Static Assets upload only files whose content they don't
// already have.
//
// The live site never fails a deploy: if its list can't be read, the deploy
// goes ahead without the earlier files (a warning in the run) and the list
// starts again from this build; a file that can't be fetched is dropped with a
// warning. Only a missing build (no BUILD_ID, no files) stops it.
//
// Usage: node scripts/carry-static-assets.mjs [assetsDir]  (after `opennextjs-cloudflare build`)
// Env:   CARRY_FROM_URL (default https://n8builds.dev), the live site to read from.

import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

/** Where each deploy publishes its file list (a static asset, outside the immutable /_next/static). */
export const MANIFEST_PATH = '/_next/deployed-assets.json'
/** How long a file stays after the last build that used it was replaced. */
export const KEEP_DAYS = 7
/**
 * The most earlier files one deploy keeps (the newest first). Workers Static
 * Assets take up to 100,000 files a version on the paid plan; a build of this
 * site has a few hundred, and deploys share most of them.
 */
export const MAX_CARRIED = 20_000
const MANIFEST_VERSION = 1
const DAY_MS = 24 * 3600 * 1000

/** A path this script may download and write: a file under /_next/static, nothing that climbs out. */
export function isSafeAssetPath(p) {
  return (
    typeof p === 'string' &&
    /^\/_next\/static\/[A-Za-z0-9._~@%+=,\-/[\]()]+$/.test(p) &&
    !p.split('/').some((segment) => segment === '..' || segment === '.') &&
    !p.includes('//')
  )
}

/** The manifest the live site published, or null when it is missing or not one of ours. */
export function parseManifest(value) {
  if (!value || typeof value !== 'object' || value.version !== MANIFEST_VERSION) return null
  if (!Array.isArray(value.current) || !value.carried || typeof value.carried !== 'object') return null
  const current = value.current.filter(isSafeAssetPath)
  const carried = Object.fromEntries(
    Object.entries(value.carried).filter(([p, t]) => isSafeAssetPath(p) && typeof t === 'string' && !Number.isNaN(Date.parse(t)))
  )
  return { ...value, current, carried }
}

/**
 * Which earlier files this deploy keeps, each with the time it was last live.
 * The previous build's own files were live until now; files it had carried keep
 * their time. Files this build has itself, and files past KEEP_DAYS, are left out.
 * @param {{ previous: ReturnType<typeof parseManifest>, current: string[], now: Date, keepDays?: number, maxCarried?: number }} options
 * @returns {Record<string, string>} path -> ISO time it was last live
 */
export function planCarry({ previous, current, now, keepDays = KEEP_DAYS, maxCarried = MAX_CARRIED }) {
  if (!previous) return {}
  const nowIso = now.toISOString()
  /** @type {Map<string, string>} */
  const carried = new Map(Object.entries(previous.carried))
  for (const p of previous.current) carried.set(p, nowIso)
  const own = new Set(current)
  const oldest = now.getTime() - keepDays * DAY_MS
  const kept = [...carried]
    .filter(([p, t]) => !own.has(p) && Date.parse(t) >= oldest)
    .sort(([pa, ta], [pb, tb]) => (ta === tb ? pa.localeCompare(pb) : tb.localeCompare(ta)))
    .slice(0, maxCarried)
  return Object.fromEntries(kept.sort(([a], [b]) => a.localeCompare(b)))
}

/** Every file under dir, as site paths starting with prefix. */
async function listFiles(dir, prefix) {
  const out = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    const site = `${prefix}/${entry.name}`
    if (entry.isDirectory()) out.push(...(await listFiles(full, site)))
    else if (entry.isFile()) out.push(site)
  }
  return out
}

/** GET from the live site, never from a cache, with a timeout. */
function get(base, p) {
  return fetch(`${base}${p}`, {
    headers: { 'cache-control': 'no-cache' },
    redirect: 'error',
    signal: AbortSignal.timeout(20_000),
  })
}

/** Reads the live site's manifest; null (with the reason logged) when there is none to use. */
async function readLiveManifest(base) {
  try {
    const res = await get(base, `${MANIFEST_PATH}?_carry=${Date.now()}`)
    if (res.status === 404) {
      console.log(`::notice::${base}${MANIFEST_PATH} does not exist yet: this deploy starts the list.`)
      return null
    }
    if (!res.ok) throw new Error(`answered ${res.status}`)
    const manifest = parseManifest(await res.json())
    if (!manifest) throw new Error('is not a manifest this script wrote')
    return manifest
  } catch (error) {
    console.log(`::warning::Could not read ${base}${MANIFEST_PATH} (${error}); deploying without the earlier builds' files.`)
    return null
  }
}

/** Runs fn over items, limit at a time. */
async function eachLimit(items, limit, fn) {
  let next = 0
  const worker = async () => {
    while (next < items.length) await fn(items[next++])
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
}

async function main() {
  const assetsDir = path.resolve(process.argv[2] || '.open-next/assets')
  const base = (process.env.CARRY_FROM_URL || 'https://n8builds.dev').replace(/\/$/, '')
  const buildId = (await readFile(path.join(assetsDir, 'BUILD_ID'), 'utf8')).trim()
  // Run a second time on the same build (a retried step), the folder already
  // holds the files it carried: this build's own list is the one written then.
  const written = await readFile(path.join(assetsDir, MANIFEST_PATH), 'utf8')
    .then((text) => parseManifest(JSON.parse(text)))
    .catch(() => null)
  const current =
    written?.buildId === buildId ? written.current : (await listFiles(path.join(assetsDir, '_next', 'static'), '/_next/static')).sort()
  if (current.length === 0) throw new Error(`no files in ${assetsDir}/_next/static: run the build first`)

  const now = new Date()
  const previous = await readLiveManifest(base)
  const planned = planCarry({ previous, current, now })

  const carried = {}
  const failed = []
  let bytes = 0
  await eachLimit(Object.keys(planned), 16, async (p) => {
    try {
      const res = await get(base, p)
      if (res.status !== 200) throw new Error(`answered ${res.status}`)
      const body = Buffer.from(await res.arrayBuffer())
      const file = path.join(assetsDir, ...p.split('/').filter(Boolean))
      if (!file.startsWith(path.join(assetsDir, '_next', 'static') + path.sep)) throw new Error('outside _next/static')
      await mkdir(path.dirname(file), { recursive: true })
      await writeFile(file, body)
      carried[p] = planned[p]
      bytes += body.length
    } catch (error) {
      failed.push(`${p}: ${error}`)
    }
  })

  const manifest = {
    version: MANIFEST_VERSION,
    buildId,
    deployedAt: now.toISOString(),
    current,
    carried: Object.fromEntries(Object.entries(carried).sort(([a], [b]) => a.localeCompare(b))),
  }
  await writeFile(path.join(assetsDir, MANIFEST_PATH), `${JSON.stringify(manifest, null, 1)}\n`)

  const from = previous ? `build ${previous.buildId} and before` : 'no earlier build'
  console.log(
    `Build ${buildId}: ${current.length} files of its own, ${Object.keys(carried).length} kept from ${from} ` +
      `(${(bytes / 1024 / 1024).toFixed(1)} MiB), list at ${MANIFEST_PATH}.`
  )
  if (failed.length > 0) {
    console.log(`::warning::${failed.length} earlier files could not be fetched and are dropped: ${failed.slice(0, 10).join('; ')}`)
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    console.error(`::error::carry-static-assets failed: ${error}`)
    process.exit(1)
  })
}
