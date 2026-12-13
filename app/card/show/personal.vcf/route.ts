import { NextResponse, type NextRequest } from 'next/server'
import { CARD, buildVCard } from '@/lib/card'
import { personalPhone } from '@/lib/card-phone'

export const dynamic = 'force-dynamic'

// Never kept by a browser cache or the edge cache (worker/edge-cache.js reads private and no-store as "do not keep").
const NO_STORE = 'private, no-store'

/**
 * GET /card/show/personal.vcf: the contact with the owner's personal number,
 * the "Save contact" of the Personal choice on /card/show. Only for him:
 * Cloudflare Access guards /card/show, and the Worker also checks the Access
 * token itself (lib/card-phone.ts). Anyone else, and everyone while Access or
 * the secret is not set up, gets a plain 404.
 */
export async function GET(request: NextRequest) {
  const phone = await personalPhone(request.headers)
  if (!phone) {
    return new NextResponse('Not Found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': NO_STORE } })
  }
  return new Response(buildVCard(CARD, { phone }), {
    headers: {
      'Content-Type': 'text/vcard; charset=utf-8',
      'Content-Disposition': 'attachment; filename="nathan-watkins-personal.vcf"',
      'Cache-Control': NO_STORE,
      'X-Robots-Tag': 'noindex',
    },
  })
}
