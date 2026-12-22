import type { NextRequest } from 'next/server'
import { countDownload } from '@/lib/analyticsStore'
import { countVisit } from '@/lib/countAction'
import { DOWNLOADS, latestAsset, releasesPage } from '@/lib/downloads'

/** A browser or the router getting a link ready, or a HEAD check, not someone downloading. */
const onlyLooking = (request: NextRequest) =>
  request.method !== 'GET' || /prefetch/.test(request.headers.get('sec-purpose') ?? '') || request.headers.has('rsc')

/**
 * n8builds.dev/download/<app>: a short, shareable link that always starts the
 * newest installer. Falls back to the releases page, so it never dead-ends.
 * Each download adds one to the day's count for the app, after the answer is sent.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ app: string }> }) {
  const { app } = await params
  // Own keys only: "constructor" is no app.
  const download = Object.hasOwn(DOWNLOADS, app) ? DOWNLOADS[app] : undefined
  if (!download) return new Response('Not found', { status: 404 })
  const asset = await latestAsset(download)
  if (!onlyLooking(request)) countVisit(request.headers, 'download', (db) => countDownload(db, app))
  return new Response(null, {
    status: 307,
    headers: {
      Location: asset?.url ?? releasesPage(download),
      // Never cached: every download must reach this function to be counted. GitHub's answer is
      // cached on the server (latestAsset), so it stays quick.
      'Cache-Control': 'no-store',
    },
  })
}
