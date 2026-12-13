import type { Metadata } from 'next'
import HomePage from '@/components/HomePage'
import HeroV2 from '@/components/sections/HeroV2'
import HomeSidebar from '@/components/sections/HomeSidebar'
import { UPCOMING_LISTED } from '@/data/upcoming'
import { GAMES } from '@/data/games'
import { getRecentPosts, type Post } from '@/lib/sanity'

// The homepage with its whole-page sidebar, for the owner to try before it becomes
// the default (2026-12-12). Unlisted: no link leads here and search engines are told to skip it.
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
  const posts = await recentPosts()
  return (
    <HomePage
      posts={posts}
      // The redesigned hero (2026-12-12); the live page keeps its own.
      hero={<HeroV2 />}
      sidebar={<HomeSidebar counts={{ upcoming: UPCOMING_LISTED.length, games: GAMES.length, notions: posts.length }} />}
    />
  )
}
