import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Navbar from '@/components/layout/Navbar'
import CoverBanner from '@/components/blog/CoverBanner'
import PostCard from '@/components/blog/PostCard'
import { PortableTextRenderer } from '@/components/blog/portable-text'
import { formatPostDate } from '@/lib/blog-utils'
import { buildContents } from '@/lib/blog-toc'
import { postReadingMinutes, readingTimeLabel } from '@/lib/readingTime'
import JsonLd from '@/components/JsonLd'
import { getAllPosts, getPostBySlug, getRelatedPosts, type Post } from '@/lib/sanity'
import {
  absoluteUrl,
  blogPostingJsonLd,
  pageMetadata,
  shareSummary,
  summarize,
  type PreviewImage,
} from '@/lib/seo'
import Reveal from '@/components/ui/Reveal'
import FadeIn from '@/components/ui/FadeIn'
import ShareBar from '@/components/blog/ShareBar'
import NewsletterSignup from '@/components/blog/NewsletterSignup'
import NewsletterCta from '@/components/blog/NewsletterCta'
import { turnstileSiteKey } from '@/lib/security/turnstileSiteKey'
import PreviewBanner from '@/components/blog/PreviewBanner'
import TldrBox from '@/components/blog/TldrBox'
import TocNav from '@/components/blog/TocNav'
import PostTitleBar from '@/components/blog/PostTitleBar'
import HeadingAnchor from '@/components/blog/HeadingAnchor'
import FollowOnX from '@/components/blog/FollowOnX'
import Comments from '@/components/blog/Comments'
import PostPager, { neighbours } from '@/components/blog/PostPager'
import { X_PROFILE } from '@/lib/x-profile'

export const revalidate = 21600

interface PostPageProps {
  params: Promise<{ slug: string }>
}

export async function generateStaticParams() {
  const posts = await getAllPosts()
  return posts.map((p) => ({ slug: p.slug.current }))
}

const postSummary = (post: Post) =>
  post.seoDescription || post.excerpt || "A note from N8's Notions."
const postDescription = (post: Post) => summarize(postSummary(post))

/** The post's share image: its titled card (og.png/route.tsx) over its cover. */
function postPreview(post: Post): PreviewImage {
  return { url: `/blog/${post.slug.current}/og.png`, width: 1200, height: 630, alt: post.title }
}

export async function generateMetadata({ params }: PostPageProps): Promise<Metadata> {
  const { slug } = await params
  const post = await getPostBySlug(slug)
  if (!post) notFound()

  return pageMetadata({
    title: `${post.title} | n8builds`,
    description: postDescription(post),
    shareDescription: post.seoShareDescription || shareSummary(postSummary(post)),
    path: `/blog/${slug}`,
    image: postPreview(post),
    article: { publishedTime: post.publishedAt, authors: post.author ? [post.author] : undefined },
  })
}

const ARTICLE_ID = 'post-article'
const TITLE_ID = 'post-title'

export default async function PostPage({ params }: PostPageProps) {
  const { slug } = await params
  const post = await getPostBySlug(slug)
  if (!post) notFound()

  const [related, all] = await Promise.all([getRelatedPosts(slug), getAllPosts()])
  const { newer, older } = neighbours(all, slug)
  const minutes = postReadingMinutes(post)
  const tldr = post.tldr?.trim() || ''
  // A contents list needs something to choose between (buildContents returns none otherwise).
  const toc = buildContents(post.body, { tldr: tldr !== '' })
  const hasToc = toc.length > 0

  return (
    <>
      <JsonLd
        data={blogPostingJsonLd({
          title: post.title,
          description: postDescription(post),
          path: `/blog/${slug}`,
          image: postPreview(post).url,
          publishedAt: post.publishedAt,
          updatedAt: post._updatedAt,
        })}
      />
      <Navbar />
      <main
        id="main-content"
        tabIndex={-1}
        className="relative min-h-screen bg-darkBlue text-slate-100 focus:outline-none"
      >
        <PostTitleBar targetId={ARTICLE_ID} titleId={TITLE_ID} title={post.title} url={absoluteUrl(`/blog/${slug}`)} />
        {/* A soft cyan-to-blue wash behind the top of the note, fading into the
            page, so reading isn't flat black; the text keeps full contrast. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[900px] bg-[radial-gradient(60%_480px_at_30%_0,rgb(var(--wire-rgb)/0.10),transparent_100%),radial-gradient(50%_520px_at_80%_120px,rgb(37_99_235/0.10),transparent_100%),linear-gradient(to_bottom,rgb(12_74_110/0.18),transparent_900px)]"
        />

        {/* Below 1024px: one column. From 1024px: contents rail, post (44rem).
            From 1280px: contents rail, post, subscribe rail, with the post up to
            46rem (it shrinks to what fits just above 1280px), 50rem from 1920px
            with rails and gaps a size up, so a big monitor isn't left with a
            narrow strip (and from 2400px the rails and gaps grow once more).
            The text is 18px from 1280px and 20px from 1920px, so a line stays
            near 80 characters (at most about 85). The group is
            centered. The left track stays when a post has no headings, so the
            post doesn't shift sideways. */}
        <div className="relative mx-auto max-w-3xl px-5 pb-20 pt-28 sm:px-8 md:pt-32 lg:max-w-none lg:grid lg:grid-cols-[12rem_minmax(0,44rem)] lg:justify-center lg:gap-x-8 lg:px-6 xl:grid-cols-[12rem_minmax(0,46rem)_16rem] 2xl:grid-cols-[12rem_minmax(0,46rem)_16rem] 2xl:gap-x-12 3xl:grid-cols-[14rem_minmax(0,50rem)_18rem] 3xl:gap-x-16 4xl:grid-cols-[16rem_minmax(0,50rem)_20rem] 4xl:gap-x-20">
          <aside aria-label="Table of contents" className="hidden lg:block">
            <div className="sticky top-32">
              {hasToc && <TocNav items={toc} variant="rail" />}
              {/* 1024 to 1279px have no subscribe rail: a line under the contents
                  points to the sign-up at the end of the post (owner, 2026-12-13). */}
              <NewsletterCta
                target="newsletter-post"
                text="Get the next note by email"
                stacked
                className={hasToc ? 'mt-6 xl:hidden' : 'xl:hidden'}
              />
            </div>
          </aside>

          <article id={ARTICLE_ID} className="min-w-0">
            {/* The top of the post is on screen at load, so it fades in with CSS
                (no waiting on hydration for the heading or the cover, the LCP).
                The body follows; the gallery and more notes fade in on scroll. */}
            <FadeIn>
              {/* Wayfinding: back to the notes index. The topics are the chips just below. */}
              <nav aria-label="Breadcrumb">
                <ol className="flex items-center gap-2.5 text-sm font-semibold">
                  <li>
                    <Link
                      href="/blog"
                      className="-ml-1 inline-flex min-h-11 items-center gap-2.5 rounded-lg px-1 text-slate-200 transition-colors hover:text-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                    >
                      <Image src="/brand/n8-mark.png" alt="" width={1086} height={826} sizes="28px" className="h-[18px] w-auto" />
                      N8&apos;s Notions
                    </Link>
                  </li>
                </ol>
              </nav>

              <header className="mt-5">
                {post.topics && post.topics.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {/* Each topic opens the notes index filtered to it (?topic=, NotionsList). */}
                    {post.topics.map((t) => (
                      <Link
                        key={t}
                        href={`/blog?topic=${encodeURIComponent(t)}`}
                        aria-label={`More notes on ${t}`}
                        className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-2.5 py-1 text-xs font-semibold text-cyan-300 transition-colors hover:border-cyan-300/50 hover:bg-cyan-400/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
                      >
                        {t}
                      </Link>
                    ))}
                  </div>
                )}
                <h1 id={TITLE_ID} className="mt-4 scroll-mt-4 text-3xl font-extrabold leading-tight tracking-tight text-slate-50 sm:text-[2.75rem]">
                  {post.title}
                </h1>

                {post.excerpt && (
                  <p className="mt-4 text-lg leading-relaxed text-muted-blue">{post.excerpt}</p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 font-mono text-[0.95rem] text-slate-300">
                  {/* On a phone the byline takes its own line, so a wrapped line never ends on a dangling dot. */}
                  <span className="flex w-full items-center gap-2.5 sm:w-auto">
                    <Image
                      src={X_PROFILE.avatar}
                      alt=""
                      width={32}
                      height={32}
                      sizes="32px"
                      className="size-8 shrink-0 rounded-full object-cover ring-1 ring-white/15"
                    />
                    <span>By {post.author || 'Nathan "n8" Watkins'}</span>
                  </span>
                  <span aria-hidden className="hidden text-slate-475 sm:inline">
                    ·
                  </span>
                  <time dateTime={post.publishedAt} className="font-semibold text-slate-100">
                    {formatPostDate(post.publishedAt)}
                  </time>
                  {minutes !== null && (
                    <>
                      <span aria-hidden className="text-slate-475">·</span>
                      <span data-reading-time>{readingTimeLabel(minutes)}</span>
                    </>
                  )}
                </div>

                {post.tags && post.tags.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {post.tags.map((t) => (
                      <span
                        key={t}
                        className="rounded-full border border-white/10 bg-white/4 px-2.5 py-1 font-mono text-xs text-slate-400"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </header>
            </FadeIn>

            <FadeIn className="mt-8">
              <CoverBanner
                coverUrl={post.coverUrl}
                coverAlt={post.coverAlt}
                seed={post.slug.current}
                topic={post.topics?.[0]}
                priority
                className="aspect-2/1 rounded-2xl border border-white/8"
              />
              {tldr && <TldrBox text={tldr} />}
              {/* Phones: closed by default. From 1024px the rail shows it instead. */}
              {hasToc && <TocNav items={toc} variant="inline" />}
              {/* Below 1024px there is no side column: one line here points to the
                  sign-up at the end of the post (owner, 2026-12-13). */}
              <NewsletterCta target="newsletter-post" text="Get the next note by email" className="mt-6 lg:hidden" />
            </FadeIn>

            {/* The text (and its headings, to keep them above it) steps up a size as the
                column widens, so a line stays close to 85 characters or fewer. */}
            <FadeIn
              delay={0.1}
              className="mt-10 xl:text-[1.125rem] xl:[&_h2]:text-3xl xl:[&_h3]:text-2xl xl:[&_h4]:text-xl 3xl:text-[1.25rem] 3xl:[&_h2]:text-4xl 3xl:[&_h3]:text-3xl 3xl:[&_h4]:text-2xl"
            >
              {post.body && <PortableTextRenderer value={post.body} headingAnchor={HeadingAnchor} introAnchor={hasToc} />}
            </FadeIn>

            {post.gallery && post.gallery.length > 0 && (
              <Reveal>
                <section className="mt-12" aria-label="Gallery">
                  <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-slate-450">
                    Gallery
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {post.gallery.map((img, i) => (
                      <div
                        key={i}
                        className="relative aspect-4/3 overflow-hidden rounded-xl border border-white/8 bg-white/3"
                      >
                        <Image
                          src={img.url}
                          alt={img.alt || ''}
                          fill
                          sizes="(max-width: 768px) 100vw, 600px"
                          className="object-cover"
                        />
                      </div>
                    ))}
                  </div>
                </section>
              </Reveal>
            )}

            <ShareBar title={post.title} url={absoluteUrl(`/blog/${slug}`)} />
            <NewsletterSignup variant="post" turnstileSiteKey={turnstileSiteKey()} />
            {/* The right rail holds this card from 1280px; below that it ends the post. */}
            <FollowOnX row className="mt-6 xl:hidden" />
            {/* Comments sit after the end-of-post cards and before the pager, so reading, replying, then moving on is one path. */}
            <Comments />
            <PostPager newer={newer} older={older} />
          </article>

          <aside aria-label="Subscribe and follow" className="hidden xl:block">
            <div className="sticky top-32 max-h-[calc(100dvh-9.5rem)] space-y-4 overflow-y-auto overscroll-contain p-1 -m-1">
              <NewsletterSignup variant="rail" turnstileSiteKey={turnstileSiteKey()} />
              <FollowOnX />
            </div>
          </aside>
        </div>

        {related.length > 0 && (
          <section className="mx-auto max-w-5xl px-5 pb-24 sm:px-8 2xl:max-w-7xl" aria-label="More notes">
            <Reveal>
              <h2 className="text-sm font-bold uppercase tracking-widest text-slate-450">
                More notes
              </h2>
            </Reveal>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((p, i) => (
                <Reveal key={p._id} delay={0.08 + (i % 3) * 0.08} className="grid">
                  <PostCard post={p} />
                </Reveal>
              ))}
            </div>
          </section>
        )}
      </main>
      <PreviewBanner path={`/blog/${slug}`} />
    </>
  )
}
