import { CARD, VCARD_FILENAME, buildVCard } from '@/lib/card'
import { businessPhone } from '@/lib/card-phone'

// Made per request, so the business number comes from the Worker's secret at
// runtime and never from the build; the answer is the same for everyone, so
// browsers and the edge cache keep it for an hour (worker/edge-cache.js). A
// new secret is a new Worker version, which starts with an empty edge cache.
export const dynamic = 'force-dynamic'

/**
 * GET /card/nathan-watkins.vcf: the owner's contact as a vCard 3.0 file, the
 * card's "Save contact", with the n8builds number once CARD_PHONE_BUSINESS is
 * set (lib/card-phone.ts). iOS Safari shows it in the add-contact sheet;
 * Android Chrome downloads it and opens it in Contacts.
 */
export function GET() {
  return new Response(buildVCard(CARD, { phone: businessPhone() }), {
    headers: {
      'Content-Type': 'text/vcard; charset=utf-8',
      'Content-Disposition': `attachment; filename="${VCARD_FILENAME}"`,
      'Cache-Control': 'public, max-age=3600',
      'X-Robots-Tag': 'noindex',
    },
  })
}
