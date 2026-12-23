import type { Metadata } from 'next'
import HomePage from '@/components/HomePage'
import AppTurns from '@/components/sections/AppTurns'
import { getRecentPosts, type Post } from '@/lib/sanity'

// The live homepage with only its three app videos changed, for the owner to look at (2026-12-22: "extra room
// and then having the video play one at a time"): more room, and Scribe, Pulse and Traybay play in turn
// (components/sections/AppTurns.tsx). It is handed in from here, so the live page ships none of it.
// Unlisted: no link leads here and search engines are told to skip it.
export const metadata: Metadata = {
  title: 'App videos in turn, preview | n8builds',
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

export default async function AppTurnsPreview() {
  return <HomePage posts={await recentPosts()} parts={{ apps: <AppTurns /> }} />
}
