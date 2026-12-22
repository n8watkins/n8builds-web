import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { OUT_TARGETS, pageArea } from '@/lib/actionCounts'
import { countOutClick } from '@/lib/analyticsStore'
import { countVisit } from '@/lib/countAction'

const click = z.object({ to: z.enum(OUT_TARGETS), page: z.string().max(200) })

const done = (status: number) => new NextResponse(null, { status, headers: { 'Cache-Control': 'no-store' } })

/** The site's own pages only: its address, or a local or preview build's outside production. */
function ownPage(origin: string | null): boolean {
  if (origin === 'https://n8builds.dev') return true
  return process.env.APP_ENV !== 'production' && !!origin && /^http:\/\/localhost:\d+$/.test(origin)
}

/**
 * POST /api/count: one click out to GitHub or LinkedIn (components/ClickCounts.tsx), added to the
 * day's count after the answer is sent. Only the site and the part of n8builds.dev it was clicked
 * on are kept, each from a fixed list (lib/actionCounts.ts). The page never waits for it or reads it.
 */
export async function POST(request: NextRequest) {
  if (!ownPage(request.headers.get('origin'))) return done(403)
  if (Number(request.headers.get('content-length') ?? 0) > 512) return done(413)
  const text = await request.text()
  if (text.length > 512) return done(413)
  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    return done(400)
  }
  const parsed = click.safeParse(body)
  if (!parsed.success) return done(400)
  const { to, page } = parsed.data
  countVisit(request.headers, 'out', (db) => countOutClick(db, to, pageArea(page)))
  return done(204)
}
