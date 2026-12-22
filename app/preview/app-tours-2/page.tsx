import type { Metadata } from 'next'
import HomePage from '@/components/HomePage'
import DesktopAppsClips from '@/components/sections/DesktopAppsClips'
import { getRecentPosts, type Post } from '@/lib/sanity'

// The live homepage with Scribe, Pulse and Traybay each shown as a video of its own window and nothing
// else (owner, 2026-12-21: "yes, build the homepage preview with these videos"): HomePage's `parts.apps`,
// laid out by components/sections/DesktopAppsClips.tsx. Everything else is the live page exactly.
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
  return <HomePage posts={await recentPosts()} parts={{ apps: <DesktopAppsClips /> }} />
}
