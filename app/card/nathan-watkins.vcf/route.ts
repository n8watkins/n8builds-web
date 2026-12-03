import { CARD, VCARD_FILENAME, buildVCard } from '@/lib/card'

// The same bytes for everyone, made at build time.
export const dynamic = 'force-static'

/**
 * GET /card/nathan-watkins.vcf: the owner's contact as a vCard 3.0 file, the
 * card's "Save contact". iOS Safari shows it in the add-contact sheet;
 * Android Chrome downloads it and opens it in Contacts.
 */
export function GET() {
  return new Response(buildVCard(CARD), {
    headers: {
      'Content-Type': 'text/vcard; charset=utf-8',
      'Content-Disposition': `attachment; filename="${VCARD_FILENAME}"`,
      'Cache-Control': 'public, max-age=3600',
      'X-Robots-Tag': 'noindex',
    },
  })
}
