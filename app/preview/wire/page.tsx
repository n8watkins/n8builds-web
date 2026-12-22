import type { Metadata } from 'next'
import HomePage from '@/components/HomePage'
import FooterCurrents from '@/components/wire/FooterCurrents'
import HeadingWires from '@/components/wire/HeadingWires'
import LitButton from '@/components/wire/LitButton'
import PlayTabs from '@/components/wire/PlayTabs'
import { getRecentPosts, type Post } from '@/lib/sanity'
import ToolCardLights from '@/components/wire/ToolCardLights'
import '@/components/wire/wire.css'

// The live homepage with the owner's picks to look at (2026-12-16): the hero's light runs once along each
// section heading, the template picker's icons play, the dev tools' cards light up once, two buttons lift off
// a lit edge, and the footer ends in dots with something alive in them. The hero is untouched.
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
      <HomePage posts={await recentPosts()} parts={{ Button: LitButton, TemplateTabs: PlayTabs }} />
      <HeadingWires />
      <ToolCardLights />
      <FooterCurrents />
    </div>
  )
}
