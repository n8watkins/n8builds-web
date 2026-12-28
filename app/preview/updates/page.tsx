import type { Metadata } from 'next'
import HomePage from '@/components/HomePage'
import RecentUpdates from '@/components/sections/RecentUpdates'
import { getRecentPosts, type Post } from '@/lib/sanity'

// The live homepage with one thing added to look at (owner, 2026-12-27): "Recent updates", the newest
// games and projects, between "What I'm working on" and the build log.
// Unlisted: no link leads here and search engines are told to skip it.
export const metadata: Metadata = {
  title: 'Recent updates preview | n8builds',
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

export default async function UpdatesPreview() {
  return <HomePage posts={await recentPosts()} parts={{ updates: <RecentUpdates /> }} />
}
