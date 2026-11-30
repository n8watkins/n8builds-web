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
