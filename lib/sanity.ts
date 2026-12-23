import { cache } from 'react'
import { createClient, type QueryParams } from '@sanity/client'
import { sanityTag, type SanityType } from '@/lib/sanity-revalidate'
import { isPreview } from '@/lib/preview'
import { isDue } from '@/lib/post-date'

// Read-only client for the N8's Notions blog. Reads the shared Sanity dataset
// (project abgyc32w / production) that the Sanity Studio (n8builds.sanity.studio)
// writes to. Published documents only, without a token, except in a draft
// preview (sanityFetch). Server-only: do not import this
// into client components (keeps @sanity/client out of the browser bundle).
if (!process.env.NEXT_PUBLIC_SANITY_PROJECT_ID) {
  throw new Error('NEXT_PUBLIC_SANITY_PROJECT_ID is not set')
}

// The live API, not the API CDN: every answer is cached by Next (below), so
// Sanity is only asked when a page revalidates, and a publish webhook's
// revalidation must read the new version, which the CDN may not have yet.
export const sanity = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: 'production',
  apiVersion: '2024-07-01',
  useCdn: false,
  stega: false,
})

/** The fallback refresh, should a publish webhook never arrive. */
export const SANITY_REVALIDATE = 21600

/**
 * Every read goes through here: cached by Next for six hours and tagged with the
 * document type it reads, so publishing one (app/api/sanity/revalidate)
 * refreshes every page that shows it at once.
 */
export async function sanityFetch<T>(type: SanityType, query: string, params: QueryParams = {}): Promise<T> {
  // A draft preview (lib/preview.ts) reads drafts with the site's read token,
  // and never through Next's cache, so a draft can't leak into a public page.
  const token = process.env.SANITY_VIEWER_TOKEN
  if (token && (await isPreview())) {
    return sanity.withConfig({ token, perspective: 'drafts' }).fetch<T>(query, params, { cache: 'no-store' })
  }
  return sanity.fetch<T>(query, params, {
    next: { revalidate: SANITY_REVALIDATE, tags: [sanityTag(type)] },
  })
}

export type Post = {
  _id: string
  _updatedAt: string
  title: string
  slug: { current: string }
  publishedAt: string
  author?: string
  topics?: string[]
  tags?: string[]
  excerpt?: string
  /** Optional short summary shown in a box above the article. */
  tldr?: string
  coverUrl?: string
  coverAlt?: string
  gallery?: { url: string; alt?: string }[]
  seoDescription?: string
  seoShareDescription?: string
  seoOgUrl?: string
  /** Show `seoOgUrl` as the share image itself, with no title drawn over it. */
  seoOgAsIs?: boolean
  body?: any[]
  /** Word count of the text blocks, computed in GROQ for list queries that skip the body. */
  words?: number | null
}

// Words in the body's text blocks, counted per block so it matches countWords
// (lib/readingTime.ts) on the post page. Splitting the whole pt::text on spaces
// undercounted: it joins blocks with blank lines, so the last word of each block
// and the first of the next counted as one (a card said "11 min read" for a post
// whose page said 12; 2026-12-13).
const WORDS = `math::sum(body[_type == "block"]{ "n": count(string::split(pt::text(@), " ")[@ != ""]) }.n)`

// Card fields. The cover image asset is dereferenced to a plain CDN URL in GROQ
// so client components never need @sanity/client or @sanity/image-url.
const POST_CARD = `
  _id, _updatedAt, title, slug, publishedAt, topics, tags, excerpt,
  "coverUrl": coverImage.asset->url,
  "coverAlt": coverImage.alt,
  "words": ${WORDS}
`

// The body with its inline images dereferenced to CDN URLs and their sizes.
const POST_BODY = `
  body[]{
    ...,
    _type == "image" => {
      "url": asset->url,
      "alt": alt,
      "caption": caption,
      "displayWidth": displayWidth,
      "width": asset->metadata.dimensions.width,
      "height": asset->metadata.dimensions.height,
      "mobileUrl": mobileImage.asset->url,
      "mobileWidth": mobileImage.asset->metadata.dimensions.width,
      "mobileHeight": mobileImage.asset->metadata.dimensions.height,
      "stillUrl": stillImage.asset->url,
      "stillWidth": stillImage.asset->metadata.dimensions.width,
      "stillHeight": stillImage.asset->metadata.dimensions.height,
      "stillMobileUrl": stillMobileImage.asset->url,
      "stillMobileWidth": stillMobileImage.asset->metadata.dimensions.width,
      "stillMobileHeight": stillMobileImage.asset->metadata.dimensions.height
    }
  }
`

/**
 * Posts whose date has not come are left out of every read below, so nothing on
 * the site shows them (lib/post-date.ts); a draft preview shows them. The rule
 * is applied here, when a page renders, and not in the query: the cached answer
 * holds the scheduled post, so the first render after its time shows it.
 */
async function duePosts<T extends Pick<Post, 'publishedAt'>>(posts: T[]): Promise<T[]> {
  if (process.env.SANITY_VIEWER_TOKEN && (await isPreview())) return posts
  const now = new Date()
  return posts.filter((p) => isDue(p.publishedAt, now))
}

export const getAllPosts = async () =>
  duePosts(await sanityFetch<Post[]>('post', `*[_type == "post"] | order(publishedAt desc){ ${POST_CARD} }`))

export const getRecentPosts = async (limit = 3) => (await getAllPosts()).slice(0, limit)

/** How many notes there are, and the newest few (the home page's newsletter band). */
export const getNotionsTeaser = async (limit = 4) => {
  const posts = await getAllPosts()
  return { total: posts.length, recent: posts.slice(0, limit) }
}

// cache(): generateMetadata and the page both ask for the post in one request;
// @sanity/client doesn't go through Next's fetch dedupe, so this keeps it to one
// Sanity query (an unknown slug costs one, not two).
export const getPostBySlug = cache(async (slug: string): Promise<Post | null> => {
  const post = await sanityFetch<Post | null>(
    'post',
    `*[_type == "post" && slug.current == $slug][0]{
      ${POST_CARD},
      tldr,
      author,
      "gallery": gallery[]{ "url": asset->url, "alt": alt },
      "seoDescription": seo.metaDescription,
      "seoShareDescription": seo.shareDescription,
      "seoOgUrl": seo.ogImage.asset->url,
      "seoOgAsIs": seo.ogImageAsIs,
      ${POST_BODY}
    }`,
    { slug }
  )
  return post && (await duePosts([post])).length ? post : null
})

export const getRelatedPosts = async (currentSlug: string) =>
  (await getAllPosts()).filter((p) => p.slug.current !== currentSlug).slice(0, 3)

// Every post with its full text, for the feed (/blog/rss.xml).
export const getFeedPosts = async () =>
  duePosts(
    await sanityFetch<Post[]>(
      'post',
      `*[_type == "post"] | order(publishedAt desc){
        ${POST_CARD}, author, "seoDescription": seo.metaDescription, ${POST_BODY}
      }`
    )
  )
