import Link from 'next/link'
import { FiArrowRight, FiRss } from 'react-icons/fi'
import { LuNotebookPen } from 'react-icons/lu'
import CoverBanner from '@/components/blog/CoverBanner'
import NewsletterSignup from '@/components/blog/NewsletterSignup'
import { formatPostDate } from '@/lib/blog-utils'
import { postReadingMinutes, readingTimeLabel } from '@/lib/readingTime'
import { FEED_PATH } from '@/lib/rss'
import { turnstileSiteKey } from '@/lib/security/turnstileSiteKey'
import type { Post } from '@/lib/sanity'

// The home page's N8's Notions band as a newsletter teaser, a preview only
// (/preview/notions; owner, 2026-12-17: "we can't see how many articles we
// have, it doesn't feel like a true upsell. I want it to be a newsletter
// people can be engaged with. 'Read all notes' makes it feel not like a
// blog."). The count is in the heading and in each note's number, the notes
// read as a blog's latest posts, and the sign-up sits beside them (from
// 1024px) or right after the newest one (narrower), with RSS next to it.

const pad = (n: number) => String(n).padStart(2, '0')
const notes = (n: number) => `${n} ${n === 1 ? 'note' : 'notes'}`

function Meta({ post }: { post: Post }) {
  const minutes = postReadingMinutes(post)
  return (
    <span className="flex flex-wrap items-center gap-x-2 font-mono text-xs text-slate-400">
      <time dateTime={post.publishedAt} className="font-semibold text-slate-200">
        {formatPostDate(post.publishedAt)}
      </time>
      {minutes !== null && (
        <>
          <span aria-hidden>·</span>
          <span>{readingTimeLabel(minutes)}</span>
        </>
      )}
    </span>
  )
}

/** The newest note: number, cover, title and the whole excerpt. */
function Latest({ post, number }: { post: Post; number: number }) {
  return (
    <Link
      href={`/blog/${post.slug.current}`}
      data-notion-latest
      className="group grid overflow-hidden rounded-2xl border border-cyan-400/20 bg-linear-to-br from-cyan-500/[0.06] via-white/2 to-blue-600/[0.04] transition-[border-color,translate] duration-200 hover:-translate-y-0.5 hover:border-cyan-400/40 motion-reduce:hover:translate-y-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]"
    >
      <CoverBanner
        coverUrl={post.coverUrl}
        coverAlt={post.coverAlt}
        seed={post.slug.current}
        topic={post.topics?.[0]}
        sizes="(max-width: 768px) 100vw, 420px"
        className="aspect-[2/1] md:aspect-auto md:h-full md:min-h-56"
      />
      <div className="flex flex-col gap-2.5 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="rounded-full border border-cyan-300/30 bg-cyan-400/10 px-2.5 py-0.5 font-mono text-[0.7rem] font-bold tracking-wider text-cyan-300">
            No. {pad(number)} · Latest
          </span>
          <Meta post={post} />
        </div>
        <h3 className="text-xl font-bold leading-tight tracking-tight text-balance text-slate-50 sm:text-2xl">{post.title}</h3>
        {post.excerpt && <p className="text-pretty text-[15px] leading-relaxed text-muted-blue">{post.excerpt}</p>}
        <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-300 group-hover:text-cyan-200">
          Read it
          <FiArrowRight aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  )
}

/** An earlier note as one line of the list: its number, date, title and one line of excerpt. */
function Earlier({ post, number }: { post: Post; number: number }) {
  return (
    <Link
      href={`/blog/${post.slug.current}`}
      className="group grid grid-cols-[2.75rem_minmax(0,1fr)] gap-x-3 px-1 py-3.5 transition-colors hover:bg-white/3 sm:grid-cols-[3.25rem_minmax(0,1fr)_5.5rem] sm:items-center sm:gap-x-4 sm:px-3"
    >
      <span aria-hidden className="pt-0.5 font-mono text-lg font-bold text-slate-500 group-hover:text-cyan-300 sm:pt-0 sm:text-xl">
        {pad(number)}
      </span>
      <span className="min-w-0">
        <Meta post={post} />
        <span className="mt-0.5 block font-bold leading-snug text-balance text-slate-50 group-hover:text-cyan-100">{post.title}</span>
        {post.excerpt && <span className="mt-0.5 block truncate text-[13px] text-muted-blue">{post.excerpt}</span>}
      </span>
      <CoverBanner
        coverUrl={post.coverUrl}
        coverAlt={post.coverAlt}
        seed={post.slug.current}
        topic={post.topics?.[0]}
        bare
        sizes="96px"
        className="hidden aspect-[4/3] w-22 rounded-lg ring-1 ring-white/8 sm:block"
      />
    </Link>
  )
}

export default function NotionsNewsletter({ posts, total }: { posts: Post[]; total: number }) {
  if (posts.length === 0) return null
  const [latest, ...earlier] = posts
  const key = turnstileSiteKey()

  return (
    <section id="notions" aria-labelledby="notions-title" data-notions-newsletter className="py-10 sm:py-12">
      <header className="mb-8 max-w-2xl">
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-300 ring-1 ring-cyan-300/30 [&_svg]:size-6">
            <LuNotebookPen aria-hidden />
          </span>
          <h2 id="notions-title" className="text-3xl font-bold tracking-tight text-slate-50 sm:text-4xl">
            N8&apos;s Notions
          </h2>
        </div>
        <p className="mt-4 text-pretty text-muted-blue sm:text-lg">
          A newsletter and blog on building software with AI: what I ship, what breaks, and what I&apos;d do again. Read it here, or get
          each new note by email.
        </p>
        <p data-notions-count className="mt-3 font-mono text-sm text-slate-300">
          <span className="font-bold text-cyan-300">{notes(total)}</span> so far · newest {formatPostDate(latest.publishedAt)}
        </p>
      </header>

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start lg:gap-8 xl:grid-cols-[minmax(0,1fr)_21rem] xl:gap-10">
        <div className="min-w-0">
          <Latest post={latest} number={total} />

          {/* Narrower than 1024px the sign-up comes right after the newest note. */}
          <div className="lg:hidden">
            <NewsletterSignup variant="strip" heading="Get the next note by email" turnstileSiteKey={key} />
          </div>

          {earlier.length > 0 && (
            <>
              <h3 className="mt-8 font-mono text-xs font-bold uppercase tracking-[0.2em] text-slate-400">Earlier notes</h3>
              <ol className="mt-2 divide-y divide-white/8 border-y border-white/8">
                {earlier.map((post, i) => (
                  <li key={post._id}>
                    <Earlier post={post} number={total - 1 - i} />
                  </li>
                ))}
              </ol>
            </>
          )}

          <Link
            href="/blog"
            data-notions-archive
            className="group mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/12 bg-white/4 px-4 py-2 text-sm font-semibold text-slate-200 transition-colors hover:border-cyan-400/40 hover:bg-white/8 hover:text-white"
          >
            Browse all {notes(total)}
            <FiArrowRight aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>

        <aside aria-label="Subscribe" className="hidden lg:sticky lg:top-28 lg:block">
          <NewsletterSignup variant="rail" heading="Get the next note by email" turnstileSiteKey={key} />
          <a
            href={FEED_PATH}
            className="mt-3 inline-flex items-center gap-2 rounded-lg px-1 py-1 text-sm text-slate-400 transition-colors hover:text-orange-200"
          >
            <FiRss aria-hidden className="h-4 w-4 text-orange-400" />
            Or follow with RSS
          </a>
        </aside>
      </div>
    </section>
  )
}
