import { shareCard } from '@/lib/og-card'
import { getAllPosts, getPostBySlug } from '@/lib/sanity'

// A post's share card: /blog/<slug>/og.png, the post title over its uploaded
// SEO image or cover (or the generated cover art when it has neither). The
// title matters: in a feed, a bare illustration doesn't say what the post is.
// Exception: when the post sets "Use the share image as it is" and has an
// uploaded SEO image, that image is the card, with nothing drawn over it.

export const revalidate = 21600

export async function generateStaticParams() {
  const posts = await getAllPosts()
  return posts.map((p) => ({ slug: p.slug.current }))
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = await getPostBySlug(slug)
  if (!post) return new Response('Not found', { status: 404 })

  if (post.seoOgAsIs && post.seoOgUrl) {
    const asIs = await asIsCard(post.seoOgUrl)
    if (asIs) return asIs
  }

  return shareCard({
    background: await coverDataUrl(post.seoOgUrl || post.coverUrl),
    seed: post.slug.current,
    topic: post.topics?.[0],
    eyebrow: post.topics?.[0]?.replace(/-/g, ' ') ?? "N8's Notions",
    title: post.title,
    footer: "N8's Notions · n8builds.dev",
  })
}

/**
 * The uploaded image, cropped to card size by Sanity's CDN, as a data URL.
 * Undefined (so the card falls back to the generated art) when there is no
 * upload or the CDN request fails, so a CDN hiccup never breaks the card.
 */
async function coverDataUrl(url: string | undefined) {
  if (!url) return undefined
  try {
    const response = await fetch(`${url}?w=1200&h=630&fit=crop&fm=jpg`)
    if (!response.ok) return undefined
    return `data:image/jpeg;base64,${Buffer.from(await response.arrayBuffer()).toString('base64')}`
  } catch {
    return undefined
  }
}

/**
 * The uploaded share image itself, cropped to card size by Sanity's CDN, as a
 * JPEG (a PNG of a picture runs past 1 MB) with the headers the generated card gets. Null when the CDN
 * request fails, so the caller falls back to the generated card.
 */
async function asIsCard(url: string) {
  try {
    const response = await fetch(`${url}?w=1200&h=630&fit=crop&fm=jpg&q=90`)
    if (!response.ok) return null
    return new Response(await response.arrayBuffer(), {
      headers: {
        'content-type': 'image/jpeg',
        'cache-control':
          process.env.NODE_ENV === 'development' ? 'no-cache, no-store' : 'public, immutable, no-transform, max-age=31536000',
      },
    })
  } catch {
    return null
  }
}
