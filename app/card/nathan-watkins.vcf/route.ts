import type { NextRequest } from 'next/server'
import { CARD, VCARD_FILENAME, buildVCard } from '@/lib/card'
import { phoneFor } from '@/lib/card-phone'
import { cardAccess } from '@/lib/card-token'

export const dynamic = 'force-dynamic'

/**
 * GET /card/nathan-watkins.vcf?k=<token>: the owner's contact as a vCard 3.0
 * file, the card's "Save contact", with the number of the token's kind
 * (lib/card-phone.ts; none for the printed card's `?src=card`). Without a
 * valid pass it goes home, as /card does. Never cached: it may hold his cell.
 * iOS Safari shows it in the add-contact sheet; Android Chrome downloads it
 * and opens it in Contacts.
 */
export async function GET(request: NextRequest) {
  const kind = await cardAccess(request.nextUrl.searchParams)
  if (!kind) return Response.redirect(new URL('/', request.url), 307)
  return new Response(buildVCard(CARD, { phone: phoneFor(kind) }), {
    headers: {
      'Content-Type': 'text/vcard; charset=utf-8',
      'Content-Disposition': `attachment; filename="${VCARD_FILENAME}"`,
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex',
    },
  })
}
