import { notFound } from 'next/navigation'
import { getAllPosts, getPostBySlug } from '@/lib/sanity'
import { isPreview } from '@/lib/preview'
import { postMarkdown } from '@/lib/post-markdown'
import { absoluteUrl } from '@/lib/seo'

// A post as Markdown (also served at /blog/<slug>.md, see next.config.mjs).
// Revalidated like the post page. Published posts only: a draft preview never
// gets a Markdown copy, so a draft cannot end up in a shared cache.
export const revalidate = 21600

export async function generateStaticParams() {
  const posts = await getAllPosts()
  return posts.map((p) => ({ slug: p.slug.current }))
}

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (await isPreview()) notFound()
  const post = await getPostBySlug(slug)
  if (!post) notFound()
  return new Response(postMarkdown(post, absoluteUrl(`/blog/${slug}`)), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  })
}
