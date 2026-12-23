import type { Metadata } from 'next'
import HomePage from '@/components/HomePage'
import { getRecentPosts, type Post } from '@/lib/sanity'

// Where the owner approved Scribe, Pulse and Traybay as videos of their own windows (2026-12-22). It shows the
// live homepage, whose section has moved on since (components/sections/AppTurnsRows.tsx); kept so his link
// still answers.
// Unlisted: no link leads here and search engines are told to skip it.
export const metadata: Metadata = {
  title: 'App videos preview | n8builds',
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

export default async function AppClipsPreview() {
  return <HomePage posts={await recentPosts()} />
}
