import type { Metadata } from 'next'
import HomePage from '@/components/HomePage'
import MainButton from '@/components/kit-parts/MainButton'
import { getRecentPosts, type Post } from '@/lib/sanity'
import NewContactPart from './NewContactPart'
import NewQuoteForm from './NewQuoteForm'
import SectionButton from './SectionButton'

// The live homepage with the kit's Main button (components/kit-parts/) in place of its own buttons, and
// the contact panel in the same style behind every "Send me a message" and "Contact" (owner, 2026-12-22:
// "Can we get a preview coming from the modal for the contact and footer?"). The buttons in a product's
// color and the hero keep theirs. Both sends are played here (playedSend.ts): nothing reaches the server,
// and ?send=fail makes the first try fail.
// Unlisted: no link leads here and search engines are told to skip it.
export const metadata: Metadata = {
  title: 'New buttons preview | n8builds',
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

export default async function NewButtonsPreview() {
  return (
    <>
      <HomePage
        posts={await recentPosts()}
        parts={{
          Button: SectionButton,
          quoteForm: <NewQuoteForm />,
          loadoutButton: <SectionButton href="/loadout">See the full loadout</SectionButton>,
          contactButton: <MainButton href="#contact">Send me a message</MainButton>,
        }}
      />
      <NewContactPart />
    </>
  )
}
