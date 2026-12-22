import type { Metadata } from 'next'
import HomePage from '@/components/HomePage'
import { getRecentPosts, type Post } from '@/lib/sanity'

// The live homepage with Pulse's and Traybay's tour clips (owner, 2026-12-20: "I see the video for Scribe,
// I don't see the video for Pulse and Traybay", then "put pulse and traybay videos on the homepage in a
// preview"): each card in the Loadout's desktop apps shows its app at work at every width, the way Scribe's
// row shows Scribe (HomePage's `appTours`). The later round, each app's own
// window as the video, is the live page since 2026-12-22. Everything else is the live page.
// Unlisted: no link leads here and search engines are told to skip it.
export const metadata: Metadata = {
  title: 'App tours preview | n8builds',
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

export default async function AppToursPreview() {
  return <HomePage posts={await recentPosts()} appTours />
}
