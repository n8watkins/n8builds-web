import type { Metadata } from 'next'
import HomePage from '@/components/HomePage'
import DotIcon from '@/components/dots/DotIcon'
import FooterDots from '@/components/dots/FooterDots'
import HeroDots from '@/components/dots/HeroDots'
import Parts from '@/components/dots/Parts'
import { getRecentPosts, type Post } from '@/lib/sanity'
import './look.css'

// The homepage printed in dots (owner, 2026-12-16): the same page and words as /, with the build
// loop driving a field of dots in the hero, dot icons, and its washes as halftones.
// Unlisted: no link leads here and search engines are told to skip it.
export const metadata: Metadata = {
  title: 'Dots preview | n8builds',
  robots: { index: false, follow: false },
}

export const revalidate = 21600

const MARKS = {
  buildLog: <DotIcon name="scroll" />,
  lab: <DotIcon name="flask" />,
  featured: <DotIcon name="star" />,
  extensions: <DotIcon name="puzzle" />,
  upcoming: <DotIcon name="pot" />,
  notions: <DotIcon name="notebook" />,
  people: <DotIcon name="people" />,
  loadout: <DotIcon name="backpack" />,
  aiKit: <DotIcon name="sparkle" />,
  stacks: <DotIcon name="stack" />,
  tools: <DotIcon name="tools" />,
  setup: <DotIcon name="setup" />,
}

async function recentPosts(): Promise<Post[]> {
  try {
    return await getRecentPosts(4)
  } catch {
    return []
  }
}

export default async function DotsPreview() {
  return (
    <div data-look="dots">
      <HomePage posts={await recentPosts()} look={{ hero: <HeroDots />, marks: MARKS, band: <Parts /> }} />
      <FooterDots />
    </div>
  )
}
