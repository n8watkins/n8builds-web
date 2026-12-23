import type { Metadata } from 'next'
import HomePage from '@/components/HomePage'
import AppTurnsRows from '@/components/sections/AppTurnsRows'
import { getRecentPosts, type Post } from '@/lib/sanity'

// Round 2 of the app videos in turn (/preview/app-turns), for the owner to look at (2026-12-22: "not enough space
// between them", "the pulse one is too big", "more commentary", and advertise the demos you can use in the browser):
// the live homepage with only its three app videos changed (components/sections/AppTurnsRows.tsx). It is handed in
// from here, so the live page ships none of it. Unlisted: no link leads here and search engines are told to skip it.
export const metadata: Metadata = {
  title: 'App videos in turn, round 2, preview | n8builds',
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

export default async function AppTurnsRowsPreview() {
  return <HomePage posts={await recentPosts()} parts={{ apps: <AppTurnsRows /> }} />
}
