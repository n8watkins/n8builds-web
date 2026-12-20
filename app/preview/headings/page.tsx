import type { Metadata } from 'next'
import HomePage from '@/components/HomePage'
import { getRecentPosts, type Post } from '@/lib/sanity'

// The live homepage with one change to look at (owner, 2026-12-20): the section headings share one size
// and weight (the rule in components/ui/SectionMark.tsx). "What I'm working on" and "Want to work together"
// take it; "The Lab" keeps its larger heading (a written exception). "Come play what I've been building"
// is a heading inside the games card and "Join the waitlist" one inside a dialog, so neither is a section
// opener and both stay as they are.
// Unlisted: no link leads here and search engines are told to skip it.
export const metadata: Metadata = {
  title: 'Headings preview | n8builds',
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

export default async function HeadingsPreview() {
  return <HomePage posts={await recentPosts()} headings />
}
