/**
 * X post (tweet) URLs for blog posts (the `tweet` body block).
 *
 * Pure, so the unit tests need no browser. The Studio schema
 * (n8builds-studio, schemas/tweet.ts) accepts the same URL shapes.
 */

const HOSTS = new Set(['x.com', 'www.x.com', 'mobile.x.com', 'twitter.com', 'www.twitter.com', 'mobile.twitter.com'])
const HANDLE = /^\w{1,15}$/
const ID = /^\d{1,20}$/

/** A post's id and its public address, or null if the input is not a link to one X post. */
export function parseTweet(input: unknown): { id: string; url: string } | null {
  if (typeof input !== 'string') return null
  let url: URL
  try {
    url = new URL(input.trim())
  } catch {
    return null
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  if (!HOSTS.has(url.hostname.toLowerCase())) return null
  // /<handle>/status/<id>, also /i/web/status/<id> and the old /statuses/ spelling.
  const [, first, second, third, fourth] = url.pathname.split('/')
  let handle: string | undefined
  let kind: string | undefined
  let id: string | undefined
  if (first === 'i' && second === 'web') [kind, id] = [third, fourth]
  else if (first && HANDLE.test(first)) [handle, kind, id] = [first, second, third]
  if ((kind !== 'status' && kind !== 'statuses') || !id || !ID.test(id)) return null
  return { id, url: `https://x.com/${handle ?? 'i'}/status/${id}` }
}

/** The `tweet` block variants: a full card (default) or a comment on the block above. */
export const isCommentBlock = (block: unknown): boolean =>
  !!block &&
  typeof block === 'object' &&
  (block as { _type?: unknown })._type === 'tweet' &&
  (block as { variant?: unknown }).variant === 'comment' &&
  parseTweet((block as { url?: unknown }).url) !== null

/**
 * Folds each run of consecutive comment posts into one `tweetThread` block, so they
 * render as one tight thread (a comment section) instead of separate cards.
 * A comment with an unusable URL renders nothing and does not split a run.
 */
export function groupTweetComments<T extends { _type?: string; _key?: string }>(blocks: T[]): (T | { _type: 'tweetThread'; _key: string; posts: { id: string; url: string }[] })[] {
  const out: (T | { _type: 'tweetThread'; _key: string; posts: { id: string; url: string }[] })[] = []
  for (const block of blocks) {
    if (!isCommentBlock(block)) {
      // A comment block with a bad URL is dropped by its own renderer; it must not break the run.
      const skip = block && (block as { _type?: unknown })._type === 'tweet' && (block as { variant?: unknown }).variant === 'comment'
      if (!skip) out.push(block)
      continue
    }
    const post = parseTweet((block as unknown as { url: string }).url)!
    const last = out[out.length - 1]
    if (last && last._type === 'tweetThread') (last as { posts: { id: string; url: string }[] }).posts.push(post)
    else out.push({ _type: 'tweetThread', _key: `thread-${block._key ?? post.id}`, posts: [post] })
  }
  return out
}
