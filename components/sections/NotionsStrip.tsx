import type { ReactNode } from 'react'
import { LuNotebookPen } from 'react-icons/lu'
import type { ButtonPart } from '@/components/ui/buttonPart'
import SectionButton from '@/components/ui/SectionButton'
import SectionMark from '@/components/ui/SectionMark'
import PostCard, { FeaturedPostCard, PostRow } from '@/components/blog/PostCard'
import type { Post } from '@/lib/sanity'

// Homepage "Latest from N8's Notions" strip: the newest post featured (round 3
// of 2026-11-02), then the 3 before it as cards, fetched on the server by the
// homepage (app/page.tsx), so they are in its HTML. The full list lives at /blog.
// On phones (below 640px) all four are compact rows instead, a thumbnail beside
// the title and excerpt (owner, 2026-11-08); the cards are hidden there.
// Vertically tighter since 2026-12-12 (owner): less padding, a 2:1 cover on the
// compact cards and on the featured one below 768px, and no "read" foot.
// `cta` ends the band: the homepage's one-line newsletter sign-up (owner, 2026-12-13:
// "I'm not really seeing any call to actions to join the newsletter"; live 2026-12-23).
// `Button` is a preview's own button (HomePage's `parts`).
const NotionsStrip = ({ posts, cta, Button = SectionButton }: { posts: Post[]; cta?: ReactNode; Button?: ButtonPart }) => {
  if (posts.length === 0) return null
  const [featured, ...rest] = posts

  return (
    <section id="notions" aria-label="N8's Notions" className="py-10 sm:py-12 tight:py-3">
      <SectionMark
        icon={<LuNotebookPen aria-hidden="true" />}
        title={<>N8&apos;s Notions</>}
        action={<Button href="/blog">Read all notes</Button>}
      >
        Notes, essays, and lessons from building in public.
      </SectionMark>

      {/* On the tight phone page, one panel of rows with a hairline between them. */}
      <ul className="flex flex-col gap-2.5 sm:hidden tight:gap-0 tight:overflow-hidden tight:rounded-2xl tight:border tight:border-white/8 tight:bg-white/2">
        {posts.map((p) => (
          <li key={p._id} className="tight:border-t tight:border-white/6 tight:first:border-t-0">
            <PostRow post={p} />
          </li>
        ))}
      </ul>

      <div className="hidden sm:block">
        <FeaturedPostCard post={featured} />

        {rest.length > 0 && (
          // Three across from 768px; two from 640px, where a third would sit alone on its row.
          <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 max-md:[&>:nth-child(n+3)]:hidden">
            {rest.map((p) => (
              <PostCard key={p._id} post={p} compact />
            ))}
          </div>
        )}
      </div>

      {cta}
    </section>
  )
}

export default NotionsStrip
