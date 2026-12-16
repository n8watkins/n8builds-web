import type { Metadata } from 'next'
import HomePage from '@/components/HomePage'
import FooterCurrents from '@/components/wire/FooterCurrents'
import HeadingWires from '@/components/wire/HeadingWires'
import { getRecentPosts, type Post } from '@/lib/sanity'
import './wire.css'

// The live homepage with two additions for the owner to look at (2026-12-16): the hero's light runs
// once along each section heading, and the footer ends in quiet currents of dots. The hero is untouched.
// Unlisted: no link leads here and search engines are told to skip it.
export const metadata: Metadata = {
  title: 'Wire preview | n8builds',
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

export default async function WirePreview() {
  return (
    <div data-wires="">
      <HomePage posts={await recentPosts()} />
      <HeadingWires />
      <FooterCurrents />
    </div>
  )
}
