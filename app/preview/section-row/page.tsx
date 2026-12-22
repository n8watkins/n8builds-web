import type { Metadata } from 'next'
import HomePage from '@/components/HomePage'
import HomeSectionRow from '@/components/sections/HomeSectionRow'
import { getRecentPosts, type Post } from '@/lib/sanity'

// The live homepage with one change to look at (owner, 2026-12-21, on the desktop sidebar: "maybe it should
// also be centered"): from 1280px the section links are a centered row under the navbar instead of the
// sidebar on the left. Below 1280px it is the live page exactly.
// Unlisted: no link leads here and search engines are told to skip it.
export const metadata: Metadata = {
  title: 'Section row preview | n8builds',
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

export default async function SectionRowPreview() {
  return <HomePage posts={await recentPosts()} parts={{ SectionRow: HomeSectionRow }} />
}
