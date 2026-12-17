import type { Metadata } from 'next'
import HomePage from '@/components/HomePage'
import { getRecentPosts, type Post } from '@/lib/sanity'

// The live homepage, dramatically tighter on a phone (owner, 2026-12-16, after johnrush.me: "I like a
// little bit of a tighter experience for mobile"): smaller headings and gaps, compact rows, and card
// stacks as sideways rails, so the page is far shorter to scroll. Everything on / is still here, and
// from 640px up it is the live page exactly (HomePage's `tight`, the `tight:` variant in app/globals.css).
// Unlisted: no link leads here and search engines are told to skip it.
export const metadata: Metadata = {
  title: 'Tight preview | n8builds',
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

export default async function TightPreview() {
  return <HomePage posts={await recentPosts()} tight />
}
