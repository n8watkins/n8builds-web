import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { FiArrowLeft } from 'react-icons/fi'
import Navbar from '@/components/layout/Navbar'
import CoverBanner from '@/components/blog/CoverBanner'
import PostCard from '@/components/blog/PostCard'
import { PortableTextRenderer } from '@/components/blog/portable-text'
import { formatPostDate } from '@/lib/blog-utils'
import { buildToc } from '@/lib/blog-toc'
import { getAllPosts, getPostBySlug, getRelatedPosts } from '@/lib/sanity'
import { absoluteUrl } from '@/lib/seo'
import Reveal from '@/components/ui/Reveal'
import FadeIn from '@/components/ui/FadeIn'
import ShareBar from '@/components/blog/ShareBar'
import NewsletterSignup from '@/components/blog/NewsletterSignup'
import { turnstileSiteKey } from '@/lib/security/turnstileSiteKey'
import TocNav from '@/components/blog/TocNav'
import ReadingProgress from '@/components/blog/ReadingProgress'
import HeadingAnchor from '@/components/blog/HeadingAnchor'
import FollowOnX from '@/components/blog/FollowOnX'
import PostPager, { neighbours } from '@/components/blog/PostPager'

/**
 * PREVIEW of the new post layout (contents rail, subscribe rail, copy-link on
 * headings, reading progress, previous and next). An unlisted address: not in
 * the sitemap or feed, linked from nowhere, and kept out of search engines.
 * The real post page (app/blog/[slug]/page.tsx) is unchanged. To switch over,
 * move this page's markup into that page and delete this route.
 */
export const revalidate = 21600

interface PageProps {
  params: Promise<{ slug: string }>
}

export async function generateStaticParams() {
  const posts = await getAllPosts()
  return posts.map((p) => ({ slug: p.slug.current }))
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const post = await getPostBySlug(slug)
  if (!post) notFound()
  return {
    title: `Layout preview: ${post.title} | n8builds`,
    robots: { index: false, follow: false },
  }
}

const ARTICLE_ID = 'post-article'

export default async function PostLayoutPreview({ params }: PageProps) {
  const { slug } = await params
  const post = await getPostBySlug(slug)
  if (!post) notFound()

  const [related, all] = await Promise.all([getRelatedPosts(slug), getAllPosts()])
  const { newer, older } = neighbours(all, slug)
  // A contents list needs something to choose between.
  const toc = buildToc(post.body).length >= 2 ? buildToc(post.body) : []
  const hasToc = toc.length > 0

  return (
    <>
      <Navbar />
      <main
        id="main-content"
        tabIndex={-1}
        className="relative min-h-screen bg-darkBlue text-slate-100 focus:outline-none"
      >
        <ReadingProgress targetId={ARTICLE_ID} />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[900px] bg-[radial-gradient(60%_480px_at_30%_0,rgb(34_211_238/0.10),transparent_100%),radial-gradient(50%_520px_at_80%_120px,rgb(37_99_235/0.10),transparent_100%),linear-gradient(to_bottom,rgb(12_74_110/0.18),transparent_900px)]"
        />

        {/* Below 1024px: one column, as today. From 1024px: contents rail, post
            (44rem, today's text width). From 1280px: contents rail, post, subscribe
            rail, with the post up to 50rem (it shrinks to what fits just above
            1280px), 54rem from 1536px and rails and gaps a size up from 1920px, so
            a big monitor isn't left with a narrow strip (and from 2400px the post is 58rem). The group is centered.
            The left track stays when a post has no headings, so the post doesn't
            shift sideways. */}
        <div className="relative mx-auto max-w-3xl px-5 pb-20 pt-28 sm:px-8 md:pt-32 lg:max-w-none lg:grid lg:grid-cols-[12rem_minmax(0,44rem)] lg:justify-center lg:gap-x-8 lg:px-6 xl:grid-cols-[12rem_minmax(0,50rem)_16rem] 2xl:grid-cols-[12rem_minmax(0,54rem)_16rem] 2xl:gap-x-12 3xl:grid-cols-[14rem_minmax(0,54rem)_18rem] 3xl:gap-x-16 4xl:grid-cols-[16rem_minmax(0,58rem)_20rem] 4xl:gap-x-20">
          <aside aria-label="Table of contents" className="hidden lg:block">
            {hasToc && (
              <div className="sticky top-24">
                <TocNav items={toc} variant="rail" />
              </div>
            )}
          </aside>

          <article id={ARTICLE_ID} className="min-w-0">
            <FadeIn>
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <Link
                  href="/blog"
                  className="-my-2.5 inline-flex items-center gap-2 py-2.5 text-sm font-semibold text-slate-400 transition-colors hover:text-cyan-300"
                >
                  <FiArrowLeft className="h-4 w-4" />
                  All notes
                </Link>
                <span className="rounded-full border border-amber-300/30 bg-amber-300/10 px-2.5 py-1 font-mono text-xs text-amber-200">
                  Layout preview
                </span>
              </div>

              <header className="mt-8">
                {post.topics && post.topics.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {post.topics.map((t) => (
                      <span
                        key={t}
                        className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-2.5 py-1 text-xs font-semibold text-cyan-300"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
                <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-slate-50 sm:text-[2.75rem]">
                  {post.title}
                </h1>

                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-sm text-slate-450">
                  <span>By {post.author || 'Nathan "n8" Watkins'}</span>
                  <span aria-hidden>·</span>
                  <time dateTime={post.publishedAt}>{formatPostDate(post.publishedAt)}</time>
                </div>

                {post.excerpt && (
                  <p className="mt-4 text-lg leading-relaxed text-[#9cadc5]">{post.excerpt}</p>
                )}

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

              {/* Phones: closed by default. From 1024px the rail shows it instead. */}
              {hasToc && <TocNav items={toc} variant="inline" />}
            </FadeIn>

            <FadeIn className="mt-8">
              <CoverBanner
                coverUrl={post.coverUrl}
                coverAlt={post.coverAlt}
                seed={post.slug.current}
                topic={post.topics?.[0]}
                priority
                hideTopic
                className="aspect-2/1 rounded-2xl border border-white/8"
              />
            </FadeIn>

            {/* The text (and its headings, to keep them above it) steps up a size as the
                column widens, so a line stays close to 85 characters or fewer. */}
            <FadeIn
              delay={0.1}
              className="mt-10 xl:text-[1.25rem] xl:[&_h2]:text-3xl xl:[&_h3]:text-2xl xl:[&_h4]:text-xl 2xl:text-[1.375rem] 2xl:[&_h2]:text-4xl 2xl:[&_h3]:text-3xl 2xl:[&_h4]:text-2xl 4xl:text-[1.5rem] 4xl:[&_h2]:text-5xl 4xl:[&_h3]:text-4xl 4xl:[&_h4]:text-3xl"
            >
              {post.body && <PortableTextRenderer value={post.body} headingAnchor={HeadingAnchor} />}
            </FadeIn>

            {post.gallery && post.gallery.length > 0 && (
              <Reveal>
                <section className="mt-12" aria-label="Gallery">
                  <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-slate-450">Gallery</h2>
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
            <PostPager newer={newer} older={older} hrefBase="/blog/preview-layout" />
          </article>

          <aside aria-label="Subscribe and follow" className="hidden xl:block">
            <div className="sticky top-24 max-h-[calc(100dvh-7.5rem)] space-y-4 overflow-y-auto overscroll-contain p-1 -m-1">
              <NewsletterSignup variant="rail" turnstileSiteKey={turnstileSiteKey()} />
              <FollowOnX />
            </div>
          </aside>
        </div>

        {related.length > 0 && (
          <section className="mx-auto max-w-5xl px-5 pb-24 sm:px-8 2xl:max-w-7xl" aria-label="More notes">
            <Reveal>
              <h2 className="text-sm font-bold uppercase tracking-widest text-slate-450">More notes</h2>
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
    </>
  )
}
