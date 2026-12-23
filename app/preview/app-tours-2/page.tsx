import type { Metadata } from 'next'
import HomePage from '@/components/HomePage'
import { getRecentPosts, type Post } from '@/lib/sanity'

// The round the owner approved for the live homepage (2026-12-22): Scribe, Pulse and Traybay each shown as a
// video of its own window and nothing else (components/sections/DesktopAppsClips.tsx). It is the live page
// now, kept here so his link still answers.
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
