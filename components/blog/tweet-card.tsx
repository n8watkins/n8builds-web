import { EmbeddedTweet } from 'react-tweet'
import { getTweet, type Tweet } from 'react-tweet/api'
import 'react-tweet/theme.css'

type Data = Tweet

// X's public syndication endpoint answers in well under a second; a hung
// connection must not hold up the page render.
const FETCH_TIMEOUT_MS = 5000
// The endpoint answers 400 to a request with no User-Agent, which is what a
// Worker's fetch sends (seen under `opennextjs-cloudflare preview`).
const USER_AGENT = 'n8builds.dev (blog X post card)'

/** A post as a plain link, for when the card cannot be shown. */
function TweetLink({ url, caption }: { url: string; caption: string }) {
  return (
    <p className="my-7 rounded-xl border border-white/8 bg-white/2 px-4 py-3 text-sm">
      <a href={url} target="_blank" rel="noopener noreferrer" className="text-blue-400 underline underline-offset-4 hover:text-blue-300">
        {caption || 'View this post on X'}
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </p>
  )
}

/** The card (or, without data, the plain link) with its optional caption. */
export function TweetCardView({ tweet, url, caption }: { tweet: Data | null; url: string; caption: string }) {
  if (!tweet) return <TweetLink url={url} caption={caption} />
  return (
    <figure className="post-tweet my-7">
      <EmbeddedTweet tweet={tweet} />
      {caption && <figcaption className="px-1 pt-2 text-center text-xs text-slate-450">{caption}</figcaption>}
    </figure>
  )
}

/**
 * An X post in a blog post, rendered on the server from X's public syndication
 * endpoint (no X script reaches the page). A deleted post, a protected account
 * or an endpoint failure falls back to a plain link, never an error or an empty box.
 */
export async function TweetCard({ id, url, caption }: { id: string; url: string; caption: string }) {
  let tweet: Data | null = null
  try {
    tweet = (await getTweet(id, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS), headers: { 'User-Agent': USER_AGENT } })) ?? null
  } catch (error) {
    console.error('tweet fetch failed', id, error instanceof Error ? error.message : error)
  }
  return <TweetCardView tweet={tweet} url={url} caption={caption} />
}
