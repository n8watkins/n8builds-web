import type { Metadata } from 'next'
import DriftingGlows from '@/components/DriftingGlows'
import HomePage from '@/components/HomePage'
import DevSetupPicker from '@/components/sections/DevSetupPicker'
import FeaturedSlim from '@/components/sections/FeaturedSlim'
import { gamesDecor } from '@/components/sections/GamesBandDecor'
import { SETUP_PICKS } from '@/components/sections/setupPicks'
import UpcomingSlim from '@/components/sections/UpcomingSlim'
import { getRecentPosts, type Post } from '@/lib/sanity'

// The homepage with the designs of 2026-12-13 that are not live: the slimmer Lab with its slim Chrome
// extensions on a phone, the Loadout's dev setup as a picker, the games' characters on the games band,
// and the drifting glows. The hero, the sidebar and the party room ad it first showed are on / now.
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
        gamesDecor,
        glows: <DriftingGlows />,
      }}
    />
  )
}
