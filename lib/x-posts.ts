import * as Sentry from '@sentry/nextjs'
import saved from '@/data/x-posts.json'

/**
 * The saved copies of the X posts embedded in blog posts (data/x-posts.json, pictures in
 * media/x-posts/), so a page never asks X for its text or pictures. The cards used to be built
 * from X's public syndication endpoint; between 2026-12-17 and 2026-12-20 X started refusing it
 * (403 for every post), and every card on the site turned into a bare link at the next deploy.
 *
 * scripts/x-post.mjs adds one. Text, name and date are X's own, never typed by hand.
 */

/** A part of a post's text: plain, or styled as a link (links, mentions and hashtags). */
export type XPostText = string | { link: string }

export type XPostMedia = {
  type: 'photo' | 'video'
  /** The photo, or the poster of a video: a path under media/ (lib/media.ts). */
  image: string
  width: number
  height: number
  alt: string
  /** "0:54", for a video. */
  duration?: string
  /** The MP4 on video.twimg.com, played only when the block has "Autoplay video" on. */
  video?: string
}

export type XPost = {
  handle: string
  name: string
  verified?: 'blue' | 'business'
  /** A path under media/. */
  avatar: string
  /** The small square logo of the company the account belongs to, when X shows one. */
  badge?: string
  /** The day it was posted, YYYY-MM-DD. */
  date: string
  text: XPostText[]
  media?: XPostMedia[]
  /** The id of the post it quotes, drawn in a box when that post is saved too. */
  quotes?: string
}

export const X_POSTS = saved as unknown as Record<string, XPost>

const reported = new Set<string>()

/**
 * The saved copy of a post, or null after raising an alert (the page then shows a plain
 * "on X" card). One warning per post and server instance, and one Sentry issue per post
 * (the fingerprint), however often the page is rendered.
 */
export function savedXPost(id: string): XPost | null {
  if (Object.hasOwn(X_POSTS, id)) return X_POSTS[id]
  if (!reported.has(id)) {
    reported.add(id)
    const message = `X post ${id} has no saved copy (docs/SANITY.md, "X posts in a post")`
    console.error(message)
    Sentry.captureMessage(message, { level: 'warning', fingerprint: ['x-post-not-saved', id] })
  }
  return null
}
