import Link from 'next/link'
import { FiArrowUpRight } from 'react-icons/fi'
import { LuNotebookPen } from 'react-icons/lu'
import LitButton from '@/components/wire/LitButton'
import SectionMark from '@/components/ui/SectionMark'
import PostCard, { FeaturedPostCard, PostRow } from '@/components/blog/PostCard'
import NewsletterSignup from '@/components/blog/NewsletterSignup'
import { turnstileSiteKey } from '@/lib/security/turnstileSiteKey'
import type { Post } from '@/lib/sanity'

// Homepage "Latest from N8's Notions" strip: the newest post featured (round 3
// of 2026-11-02), then the 3 before it as cards, fetched on the server by the
// homepage (app/page.tsx), so they are in its HTML. The full list lives at /blog.
// On phones (below 640px) all four are compact rows instead, a thumbnail beside
// the title and excerpt (owner, 2026-11-08); the cards are hidden there.
// Vertically tighter since 2026-12-12 (owner): less padding, a 2:1 cover on the
// compact cards and on the featured one below 768px, and no "read" foot.
// `cta` (the home page preview's notionsCta, owner 2026-12-13: "I'm not really
// seeing any call to actions to join the newsletter") ends the band with the
// newsletter's one-line sign-up; like every sign-up it hides while the switch is off.
// `lively` is the preview's button, which lifts off a lit edge (owner, 2026-12-16).
const NotionsStrip = ({ posts, cta = false, lively = false }: { posts: Post[]; cta?: boolean; lively?: boolean }) => {
  if (posts.length === 0) return null
  const [featured, ...rest] = posts

  return (
    <section id="notions" aria-label="N8's Notions" className="py-10 sm:py-12 tight:py-3">
      <SectionMark
        icon={<LuNotebookPen aria-hidden="true" />}
        title={<>N8&apos;s Notions</>}
        action={
          lively ? (
            <LitButton href="/blog">Read all notes</LitButton>
          ) : (
          <Link
            href="/blog"
            className="group flex items-center gap-2 rounded-xl border border-white/12 bg-white/4 px-4 py-2 text-sm font-semibold text-slate-300 transition-all duration-200 hover:scale-[1.02] hover:bg-white/8"
          >
            Read all notes
            <FiArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
          )
        }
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

      {cta && <NewsletterSignup variant="strip" turnstileSiteKey={turnstileSiteKey()} />}
    </section>
  )
}

export default NotionsStrip
