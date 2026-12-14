import type { Metadata } from 'next'
import HomePage from '@/components/HomePage'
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
  return <HomePage posts={await recentPosts()} labSlim extensionsSlim setupPicker ambient notionsCta appsEven gamesDecor />
}
