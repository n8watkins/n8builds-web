import type { Metadata } from 'next'
import HomePage from '@/components/HomePage'
import RecentUpdatesMoving from '@/components/sections/RecentUpdatesMoving'
import { getRecentPosts, type Post } from '@/lib/sanity'

// The live homepage with moving game clips in Recent updates and what is new in Scribe under them
// (owner, 2026-12-30), to look at before it goes on /.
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
  return <HomePage posts={await recentPosts()} parts={{ updates: <RecentUpdatesMoving /> }} />
}
