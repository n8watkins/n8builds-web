import type { Metadata } from 'next'
import NewsletterSignup from '@/components/blog/NewsletterSignup'
import DriftingGlows from '@/components/DriftingGlows'
import HomePage from '@/components/HomePage'
import DesktopAppsEven from '@/components/sections/DesktopAppsEven'
import DevSetupPicker from '@/components/sections/DevSetupPicker'
import FeaturedSlim from '@/components/sections/FeaturedSlim'
import { gamesDecor } from '@/components/sections/GamesBandDecor'
import { SETUP_PICKS } from '@/components/sections/setupPicks'
import UpcomingSlim from '@/components/sections/UpcomingSlim'
import { turnstileSiteKey } from '@/lib/security/turnstileSiteKey'
import { getRecentPosts, type Post } from '@/lib/sanity'

// The homepage for the owner to try new bands on before they replace the live ones: the games band
// and the slimmer Lab, with its slim Chrome extensions on a phone, and the Loadout's dev setup as a picker (2026-12-13). The redesigned hero and the sidebar are already the default on / (2026-12-13).
// Unlisted: no link leads here and search engines are told to skip it.
export const metadata: Metadata = {
  title: 'Sidebar preview | n8builds',
  robots: { index: false, follow: false },
}

export const revalidate = 21600

async function recentPosts(): Promise<Post[]> {
  try {
    return await getRecentPosts(4)
  } catch {
    return []
  }
}

export default async function SidebarPreview() {
  return (
    <HomePage
      posts={await recentPosts()}
      extensionsSlim
      parts={{
        featured: <FeaturedSlim />,
        upcoming: <UpcomingSlim />,
        setupPicker: <DevSetupPicker picks={SETUP_PICKS} />,
        apps: <DesktopAppsEven heading="h5" />,
        gamesDecor,
        notionsCta: <NewsletterSignup variant="strip" turnstileSiteKey={turnstileSiteKey()} />,
        glows: <DriftingGlows />,
      }}
    />
  )
}
