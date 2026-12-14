import { CARD } from '@/lib/card'

// The same for everyone, made at build time: no number or token in it.
export const dynamic = 'force-static'

/**
 * GET /card/show/manifest.webmanifest: makes the owner's card app (/card/show)
 * installable on his phone, standalone, with the brand's icons (CARD.brand.app).
 */
export function GET() {
  const { app } = CARD.brand
  return Response.json(
    {
      id: '/card/show',
      name: app.name,
      short_name: app.shortName,
      description: app.description,
      start_url: '/card/show',
      scope: '/card/show',
      display: 'standalone',
      orientation: 'portrait',
      background_color: app.backgroundColor,
      theme_color: app.themeColor,
      icons: app.icons.map((icon) => ({ ...icon, type: 'image/png', purpose: 'any' })),
    },
    { headers: { 'Content-Type': 'application/manifest+json', 'Cache-Control': 'public, max-age=3600', 'X-Robots-Tag': 'noindex' } }
  )
}
