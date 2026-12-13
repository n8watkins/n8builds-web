import type { Metadata, Viewport } from 'next'
import { CARD } from '@/lib/card'

// Unlisted for now (owner, 2026-12-02): kept out of search, the sitemap and every menu.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export const viewport: Viewport = {
  themeColor: CARD.brand.app.themeColor,
}

/**
 * The networking card's pages (/card and /card/show). They are the card and
 * nothing else: no navbar, and the site footer (rendered by the root layout)
 * is hidden while one of them is open.
 */
export default function CardLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <style>{'[data-site-footer]{display:none}'}</style>
      {children}
    </>
  )
}
