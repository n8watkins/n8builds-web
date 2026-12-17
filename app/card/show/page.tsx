import type { Metadata, Viewport } from 'next'
import { cookies, headers } from 'next/headers'
import CardApp from '@/components/card/CardApp'
import CardUnlock from '@/components/card/CardUnlock'
import { CARD, fullName } from '@/lib/card'
import { cardLink, techForProsLink } from '@/lib/card-link'
import { CARD_TOKEN_TTL_SECONDS, SESSION_COOKIE, validSession } from '@/lib/card-token'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = {
  ...pageMetadata({
    title: `My card | ${fullName(CARD)}`,
    description: `${fullName(CARD)}'s card app.`,
    path: '/card/show',
  }),
  robots: { index: false, follow: false },
  // Installable on his phone (owner, 2026-12-13: "set it up as an app that I can log in with a passkey on Android").
  manifest: '/card/show/manifest.webmanifest',
  appleWebApp: { capable: true, title: CARD.brand.app.shortName, statusBarStyle: 'black-translucent' },
}

export const viewport: Viewport = {
  themeColor: CARD.brand.app.themeColor,
}

/**
 * n8builds.dev/card/show: the owner's card app. Locked by his passkey
 * (CardUnlock); unlocked (a session cookie, lib/card-token.ts) it shows a QR
 * code to a fresh card link (CardApp), Personal or n8builds, or the fixed one
 * to the Tech for Pros card (made here, nothing to sign). The first link is
 * made here, with this request, so opening the app always shows a new one.
 * Reading the cookies makes the page per request, and Next marks it private,
 * no-store.
 */
export default async function CardShowPage() {
  // Only what the browser shows of the brand: the secret names stay on the server.
  const { siteLabel, mark, app } = CARD.brand
  const brand = { siteLabel, mark, app }
  const unlocked = await validSession((await cookies()).get(SESSION_COOKIE)?.value)
  if (!unlocked) return <CardUnlock brand={brand} />
  const host = (await headers()).get('host') ?? new URL(CARD.site).host
  const protocol = host.startsWith('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https'
  const link = await cardLink('personal', `${protocol}://${host}/card/show`)
  if (!link) return <CardUnlock brand={brand} />
  return <CardApp name={fullName(CARD)} title={CARD.title} brand={brand} initial={link} techForPros={techForProsLink()} lifetimeDays={Math.round(CARD_TOKEN_TTL_SECONDS / 86_400)} />
}
