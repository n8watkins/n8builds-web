import 'server-only'
import { NextResponse, type NextRequest } from 'next/server'
import { countReferral } from '@/lib/analyticsStore'
import { countVisit } from '@/lib/countAction'
import { refDestination, refSource, type RefTarget } from '@/lib/referrals'

/**
 * A counted short link (lib/referrals.ts): redirects at once, then adds the
 * click to the day's count after the response is sent, so a slow or missing
 * database never holds the visitor up. An IP's clicks past 20 an hour still
 * redirect but aren't counted, so a script can't stuff the counts.
 */
export function refRedirect(request: NextRequest, target: RefTarget): NextResponse {
  const params = request.nextUrl.searchParams
  const from = refSource(params.get('from'))
  countVisit(request.headers, 'ref', (db) => countReferral(db, target, from))
  const response = NextResponse.redirect(refDestination(target, from, params.get('to')), 302)
  // Every click must reach this function to be counted: never cached.
  response.headers.set('Cache-Control', 'no-store')
  return response
}
