import type { Metadata } from 'next'

// Unlisted: no link leads here and search engines are told to skip it.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

/**
 * The kit's cover and its terms stand on their own: no navbar, and the footer and the corner live player, which the
 * root layout renders, are hidden while one of them is open (as on /card).
 */
export default function KitLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <style>{'[data-site-footer],[data-live-player]{display:none}'}</style>
      {children}
    </>
  )
}
