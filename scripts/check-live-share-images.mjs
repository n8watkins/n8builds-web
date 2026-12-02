#!/usr/bin/env node
// After a deploy, checks that the share image each page names really loads
// (.github/workflows/deploy.yml).
//
// Why: the share images are route handlers with a dot in their path
// (app/og.png/route.tsx), and the deployed Worker answers a plain 404 for a
// dotted path it does not know (worker/missing-file.js). That filter runs only
// in the Worker, so the browser tests, which run against `next start`, pass
// while every link to the site shows no picture.
//
// For each page below: read its og:image, fetch it, and require a 200 with an
// image content type. One page per kind of share image route.
//
// Usage: node scripts/check-live-share-images.mjs
// Env:   E2E_REMOTE_URL (default https://n8builds.dev)

const BASE = (process.env.E2E_REMOTE_URL || 'https://n8builds.dev').replace(/\/$/, '')

const PAGES = [
  '/', // app/og.png
  '/builds', // app/builds/og.png
  '/builds/n8games', // app/builds/[slug]/og.png
  '/builds/n8games/hot-potato', // app/builds/[slug]/[game]/og.png
  '/games', // app/games/og.png
]

const get = (url) => fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(20_000) })

const failures = []
for (const page of PAGES) {
  try {
    const html = await (await get(BASE + page)).text()
    const image = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1]
    if (!image) {
      failures.push(`${page}: no og:image tag`)
      continue
    }
    // The tag names the production address; ask the site under test for the same path.
    const url = BASE + new URL(image, BASE).pathname
    const response = await get(url)
    const type = response.headers.get('content-type') || ''
    if (response.status !== 200 || !type.startsWith('image/')) {
      failures.push(`${page}: ${url} answered ${response.status} ${type}`)
    } else {
      console.log(`ok ${page} -> ${url}`)
    }
  } catch (error) {
    failures.push(`${page}: ${error.message}`)
  }
}

if (failures.length) {
  console.error('Share images that do not load:')
  for (const line of failures) console.error('  ' + line)
  process.exit(1)
}
