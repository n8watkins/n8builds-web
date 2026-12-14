import type { NextRequest } from 'next/server'
import { hasSession, json, readJson } from '@/lib/card-app-server'
import { cardLink } from '@/lib/card-link'

export const dynamic = 'force-dynamic'

/**
 * POST /api/card/link `{ kind: 'business' | 'personal' }`: a fresh card link
 * of that kind and its QR code, for the card app (/card/show), which asks
 * again every five minutes and whenever it comes back on screen. Only for the
 * unlocked app (its session cookie); 401 otherwise.
 */
export async function POST(request: NextRequest) {
  if (!(await hasSession(request))) return json({ error: 'Locked.' }, 401)
  const body = await readJson(request)
  if ('refused' in body) return body.refused
  const { kind } = body.data
  if (kind !== 'business' && kind !== 'personal') return json({ error: 'Unknown kind.' }, 400)
  const link = await cardLink(kind, request.url)
  return link ? json(link) : json({ error: 'Unavailable.' }, 503)
}
