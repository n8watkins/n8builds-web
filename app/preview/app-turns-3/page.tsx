import type { Metadata } from 'next'
import HomePage from '@/components/HomePage'
import AppTurnsRows from '@/components/sections/AppTurnsRows'
import { getRecentPosts, type Post } from '@/lib/sanity'

// Round 3 of the app videos in turn, for the owner to look at (2026-12-22, on /preview/app-turns-2: "an improvement",
// "the copy is a bit long", "we can have better buttons", and a GitHub star button for each app). The live homepage
// with only its three app videos changed; handed in from here, so the live page ships none of it. Unlisted: no link
// leads here and search engines are told to skip it.
export const metadata: Metadata = {
  title: 'App videos in turn, round 3, preview | n8builds',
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

export default async function AppTurnsShortPreview() {
  return <HomePage posts={await recentPosts()} parts={{ apps: <AppTurnsRows short /> }} />
}
