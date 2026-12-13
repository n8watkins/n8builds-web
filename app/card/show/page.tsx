import type { Metadata, Viewport } from 'next'
import { cookies, headers } from 'next/headers'
import CardApp from '@/components/card/CardApp'
import CardUnlock from '@/components/card/CardUnlock'
import { CARD, fullName } from '@/lib/card'
import { cardLink } from '@/lib/card-link'
import { SESSION_COOKIE, validSession } from '@/lib/card-token'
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
  appleWebApp: { capable: true, title: 'My card', statusBarStyle: 'black-translucent' },
}

export const viewport: Viewport = {
  themeColor: '#050812',
}

/**
 * n8builds.dev/card/show: the owner's card app. Locked by his passkey
 * (CardUnlock); unlocked (a session cookie, lib/card-token.ts) it shows a QR
 * code to a fresh card link (CardApp), Business or Personal. The first link is
 * made here, with this request, so opening the app always shows a new one.
 * Reading the cookies makes the page per request, and Next marks it private,
 * no-store.
 */
export default async function CardShowPage() {
  const unlocked = await validSession((await cookies()).get(SESSION_COOKIE)?.value)
  if (!unlocked) return <CardUnlock />
  const host = (await headers()).get('host') ?? new URL(CARD.site).host
  const protocol = host.startsWith('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https'
  const link = await cardLink('business', `${protocol}://${host}/card/show`)
  if (!link) return <CardUnlock />
  return <CardApp name={fullName(CARD)} title={CARD.title} initial={link} />
}
