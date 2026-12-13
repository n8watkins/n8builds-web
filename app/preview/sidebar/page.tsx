import type { Metadata } from 'next'
import HomePage from '@/components/HomePage'
import HeroV2 from '@/components/sections/HeroV2'
import { getRecentPosts, type Post } from '@/lib/sanity'

// The homepage with the redesigned hero (HeroV2), for the owner to try before it replaces
// the live one (2026-12-12; the sidebar itself became the default on /). Unlisted: no link leads here and search engines are told to skip it.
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
  return <HomePage posts={await recentPosts()} hero={<HeroV2 />} gamesV2 />
}
