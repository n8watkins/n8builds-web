import { CARD } from '@/lib/card'

// The same for everyone, made at build time: no number or token in it.
export const dynamic = 'force-static'

/**
 * GET /card/show/manifest.webmanifest: makes the owner's card app (/card/show)
 * installable on his phone, standalone, with the site's n8 icon.
 */
export function GET() {
  return Response.json(
    {
      id: '/card/show',
      name: `${CARD.firstName}'s card`,
      short_name: 'My card',
      description: 'Show my card: a QR code to a fresh link, business or personal.',
      start_url: '/card/show',
      scope: '/card/show',
      display: 'standalone',
      orientation: 'portrait',
      background_color: '#050812',
      theme_color: '#050812',
      icons: [
        { src: '/tab/n8-icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/tab/n8-icon.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      ],
    },
    { headers: { 'Content-Type': 'application/manifest+json', 'Cache-Control': 'public, max-age=3600', 'X-Robots-Tag': 'noindex' } }
  )
}
