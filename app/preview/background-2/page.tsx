import type { Metadata } from 'next'
import DriftingGlows from '@/components/DriftingGlows'
import HomePage from '@/components/HomePage'
import { getRecentPosts, type Post } from '@/lib/sanity'

// The live homepage with a stronger moving background: brighter glows that shift color (owner, 2026-12-23).
// Unlisted: no link leads here and search engines are told to skip it.
export const metadata: Metadata = {
  title: 'Stronger background preview | n8builds',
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

export default async function StrongBackgroundPreview() {
  return <HomePage posts={await recentPosts()} parts={{ glows: <DriftingGlows strong /> }} />
}
