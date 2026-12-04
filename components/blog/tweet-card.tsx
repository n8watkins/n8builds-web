import { getTweet, type MediaDetails, type QuotedTweet, type Tweet } from 'react-tweet/api'
import { TweetVideo } from '@/components/blog/tweet-video'
import { autoplayVideoSrc } from '@/lib/tweet-video'
import {
  formatCount,
  formatDuration,
  formatPostDate,
  formatShortDate,
  isTruncated,
  tweetSegments,
} from '@/lib/tweet-text'

type Data = Tweet

// X's public syndication endpoint answers in well under a second; a hung
// connection must not hold up the page render.
const FETCH_TIMEOUT_MS = 5000
// The endpoint answers 400 to a request with no User-Agent, which is what a
// Worker's fetch sends (seen under `opennextjs-cloudflare preview`).
const USER_AGENT = 'n8builds.dev (blog X post card)'

// The card looks like a post on x.com in its dark theme, in both site themes.
const FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'
const BORDER = 'border-[#2f3336]'

/** A post as a plain link, for when the card cannot be shown. */
function TweetLink({ url, caption }: { url: string; caption: string }) {
  return (
    <p className="my-7 rounded-xl border border-white/8 bg-white/2 px-4 py-3 text-sm">
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-blue-400 underline underline-offset-4 hover:text-blue-300"
      >
        {caption || 'View this post on X'}
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </p>
  )
}

function Icon({ d, className }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d={d} />
    </svg>
  )
}

const X_LOGO =
  'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z'
const VERIFIED =
  'M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.66-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.33 2.19c-1.4-.46-2.91-.2-3.92.81s-1.26 2.52-.8 3.91c-1.31.67-2.2 1.91-2.2 3.34s.89 2.67 2.2 3.34c-.46 1.39-.21 2.9.8 3.91s2.52 1.26 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.68-.88 3.34-2.19c1.39.45 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34zm-11.71 4.2L6.8 12.46l1.41-1.42 2.26 2.26 4.8-5.23 1.47 1.36-6.2 6.77z'
const REPLY =
  'M1.751 10c0-4.42 3.584-8 8.005-8h4.366c4.49 0 8.129 3.64 8.129 8.13 0 2.96-1.607 5.68-4.196 7.11l-8.054 4.46v-3.69h-.067c-4.49.1-8.183-3.51-8.183-8.01zm8.005-6c-3.317 0-6.005 2.69-6.005 6 0 3.37 2.77 6.08 6.138 6.01l.351-.01h1.761v2.3l5.087-2.81c1.951-1.08 3.163-3.13 3.163-5.36 0-3.39-2.744-6.13-6.129-6.13H9.756z'
const LIKE =
  'M16.697 5.5c-1.222-.06-2.679.51-3.89 2.16l-.805 1.09-.806-1.09C9.984 6.01 8.526 5.44 7.304 5.5c-1.243.07-2.349.78-2.91 1.91-.552 1.12-.633 2.78.479 4.82 1.074 1.97 3.257 4.27 7.129 6.61 3.87-2.34 6.052-4.64 7.126-6.61 1.111-2.04 1.03-3.7.477-4.82-.561-1.13-1.666-1.84-2.908-1.91zm4.187 7.69c-1.351 2.48-4.001 5.12-8.379 7.67l-.503.3-.504-.3c-4.379-2.55-7.029-5.19-8.382-7.67-1.36-2.5-1.41-4.86-.514-6.67.887-1.79 2.647-2.91 4.601-3.01 1.651-.09 3.368.56 4.798 2.01 1.429-1.45 3.146-2.1 4.796-2.01 1.954.1 3.714 1.22 4.601 3.01.896 1.81.846 4.17-.514 6.67z'

type User = Tweet['user']

/** The 48px avatar X serves by default is soft on high-density screens; the "_bigger" one is 73px. */
const avatarUrl = (user: User) => user.profile_image_url_https.replace('_normal.', '_bigger.')

function Avatar({ user, size }: { user: User; size: 'md' | 'sm' }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- X's CDN image, allowed by the CSP, not Next's optimizer
    <img
      src={avatarUrl(user)}
      alt=""
      width={size === 'md' ? 40 : 20}
      height={size === 'md' ? 40 : 20}
      loading="lazy"
      className={`shrink-0 rounded-full bg-[#16181c] ${size === 'md' ? 'size-10' : 'size-5'}`}
    />
  )
}

/** Verified check (blue, or the business gold on X), and the square affiliate badge when there is one. */
function Badges({ user, size }: { user: User; size: 'md' | 'sm' }) {
  const verified = user.is_blue_verified || user.verified
  const gold = user.verified_type === 'Business'
  const px = size === 'md' ? 'size-[18px]' : 'size-4'
  const affiliate = user.highlighted_label?.badge?.url
  return (
    <>
      {verified && (
        <Icon
          d={VERIFIED}
          className={`${px} shrink-0 ${gold ? 'text-[#e2b719]' : 'text-[#1d9bf0]'}`}
        />
      )}
      {affiliate && (
        // eslint-disable-next-line @next/next/no-img-element -- X's CDN image
        <img
          src={affiliate}
          alt=""
          width={16}
          height={16}
          loading="lazy"
          className="size-4 shrink-0 rounded-[3px]"
        />
      )}
      {verified && <span className="sr-only">Verified account</span>}
    </>
  )
}

function PostText({
  tweet,
  quotedId,
  size = 'card',
}: {
  tweet: Tweet | QuotedTweet
  quotedId?: string
  size?: 'card' | 'comment'
}) {
  const segments = tweetSegments(
    tweet.text,
    tweet.display_text_range,
    tweet.entities,
    quotedId,
    isTruncated(tweet)
  )
  if (!segments.length) return null
  // Mentions and links are styled, not anchors: the whole card is one link to the post.
  return (
    <p
      className={`whitespace-pre-wrap break-words [overflow-wrap:anywhere] ${size === 'comment' ? 'text-[15px] leading-[1.4]' : ''}`}
    >
      {segments.map((s, i) =>
        s.link ? (
          <span key={i} className="text-[#1d9bf0]">
            {s.text}
          </span>
        ) : (
          s.text
        )
      )}
    </p>
  )
}

const durationOf = (m: MediaDetails) =>
  'video_info' in m ? (m.video_info as { duration_millis?: number }).duration_millis : undefined

/**
 * Photos, and a video or GIF as its poster with a small pill bottom left. It all links to the post.
 * With `autoplaySrc` (a lone video or GIF, see autoplayVideoSrc) it is a muted looping video instead.
 */
function Media({
  items,
  className = '',
  autoplaySrc = null,
}: {
  items: MediaDetails[]
  className?: string
  autoplaySrc?: string | null
}) {
  if (!items.length) return null
  const single = items.length === 1
  return (
    <div className={`${single ? '' : 'grid grid-cols-2 gap-0.5'} overflow-hidden ${className}`}>
      {items.slice(0, 4).map((m) => {
        const ratio = single
          ? Math.min(2.4, Math.max(0.8, m.original_info.width / m.original_info.height))
          : 4 / 3
        const duration = durationOf(m)
        const pill =
          m.type === 'animated_gif'
            ? 'GIF'
            : m.type === 'video' && duration
              ? formatDuration(duration)
              : null
        return (
          <div
            key={m.media_url_https}
            className="relative bg-[#16181c]"
            style={{ aspectRatio: String(ratio) }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- X's CDN image, allowed by the CSP, not Next's optimizer */}
            <img
              src={m.media_url_https}
              alt={m.type === 'photo' ? (m.ext_alt_text ?? '') : ''}
              width={m.original_info.width}
              height={m.original_info.height}
              loading="lazy"
              className="absolute inset-0 size-full object-cover"
            />
            {autoplaySrc ? (
              <TweetVideo
                src={autoplaySrc}
                poster={m.media_url_https}
                width={m.original_info.width}
                height={m.original_info.height}
                label={`Video from the post${m.type === 'animated_gif' ? ' (animated GIF)' : ''}`}
              />
            ) : (
              pill && (
                <span className="absolute bottom-3 left-3 rounded bg-black/75 px-1.5 py-0.5 text-[13px] leading-4 font-bold text-white">
                  {pill}
                </span>
              )
            )}
          </div>
        )
      })}
    </div>
  )
}

function QuotedPost({ quote, hideMedia }: { quote: QuotedTweet; hideMedia: boolean }) {
  const media = hideMedia ? [] : (quote.mediaDetails ?? [])
  const date = formatShortDate(quote.created_at)
  return (
    <div className={`mt-3 overflow-hidden rounded-2xl border ${BORDER}`}>
      <div className="p-3">
        <div className="flex items-center gap-1.5 text-[15px] leading-5">
          <Avatar user={quote.user} size="sm" />
          <span className="max-w-[60%] flex-none truncate font-bold text-[#e7e9ea]">
            {quote.user.name}
          </span>
          <Badges user={quote.user} size="sm" />
          <span className="min-w-0 truncate text-[#71767b]">
            @{quote.user.screen_name}
            {date && <> &middot; {date}</>}
          </span>
        </div>
        <div className="mt-1 text-[15px] leading-5">
          <PostText tweet={quote} />
        </div>
      </div>
      <Media items={media} />
    </div>
  )
}

function Stat({
  d,
  count,
  label,
  hover = '',
}: {
  d: string
  count: number
  label: string
  hover?: string
}) {
  return (
    <span
      className={`flex items-center gap-2 text-[13px] text-[#71767b] transition-colors ${hover}`}
    >
      <Icon d={d} className="size-[18.75px]" />
      <span aria-hidden="true">{formatCount(count)}</span>
      <span className="sr-only">
        {count} {label}
      </span>
    </span>
  )
}

/** The card (or, without data, the plain link) with its optional caption. */
export function TweetCardView({
  tweet,
  url,
  caption,
  hideMedia = false,
  autoplay = false,
}: {
  tweet: Data | null
  url: string
  caption: string
  hideMedia?: boolean
  autoplay?: boolean
}) {
  if (!tweet) return <TweetLink url={url} caption={caption} />
  const media = hideMedia ? [] : (tweet.mediaDetails ?? [])
  const autoplaySrc = autoplayVideoSrc({ autoplay, hideMedia, media })
  const date = formatPostDate(tweet.created_at)
  // Only what the syndication payload really has: replies and likes. No reposts,
  // bookmarks or views are shown, because the endpoint does not return them for a post.
  const replies =
    typeof tweet.conversation_count === 'number' && tweet.conversation_count > 0
      ? tweet.conversation_count
      : 0
  const likes =
    typeof tweet.favorite_count === 'number' && tweet.favorite_count > 0 ? tweet.favorite_count : 0
  return (
    <figure className="post-tweet my-7">
      <article
        className={`relative rounded-2xl border ${BORDER} bg-black p-4 text-[17px] leading-6 text-[#e7e9ea] focus-within:outline-2 focus-within:outline-[#1d9bf0]`}
        style={{ fontFamily: FONT }}
      >
        {/* One link covers the whole card; the text inside is not nested links. */}
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute inset-0 z-10 rounded-2xl focus:outline-none"
        >
          <span className="sr-only">
            View the post by {tweet.user.name} (@{tweet.user.screen_name}) on X
            <span> (opens in a new tab)</span>
          </span>
        </a>
        <header className="flex items-start gap-3">
          <Avatar user={tweet.user} size="md" />
          <div className="min-w-0 flex-1 text-[15px] leading-5">
            <div className="flex items-center gap-1">
              <span className="min-w-0 truncate font-bold">{tweet.user.name}</span>
              <Badges user={tweet.user} size="md" />
            </div>
            <div className="truncate text-[#71767b]">@{tweet.user.screen_name}</div>
          </div>
          <Icon d={X_LOGO} className="size-[22px] shrink-0 text-[#e7e9ea]" />
        </header>
        <div className="mt-3">
          <PostText tweet={tweet} quotedId={tweet.quoted_tweet?.id_str} />
        </div>
        {media.length > 0 && (
          <Media
            items={media}
            autoplaySrc={autoplaySrc}
            className={`mt-3 rounded-2xl border ${BORDER}`}
          />
        )}
        {tweet.quoted_tweet && <QuotedPost quote={tweet.quoted_tweet} hideMedia={hideMedia} />}
        {date && <div className="mt-3 text-[15px] leading-5 text-[#71767b]">{date}</div>}
        {(replies > 0 || likes > 0) && (
          <div className={`mt-3 flex gap-6 border-t ${BORDER} pt-3`}>
            {replies > 0 && <Stat d={REPLY} count={replies} label="replies" />}
            {likes > 0 && <Stat d={LIKE} count={likes} label="likes" />}
          </div>
        )}
      </article>
      {caption && (
        <figcaption className="px-1 pt-2 text-center text-xs text-slate-450">{caption}</figcaption>
      )}
    </figure>
  )
}

const likeCount = (tweet: Data) =>
  typeof tweet.favorite_count === 'number' && tweet.favorite_count > 0 ? tweet.favorite_count : 0
const replyCount = (tweet: Data) =>
  typeof tweet.conversation_count === 'number' && tweet.conversation_count > 0
    ? tweet.conversation_count
    : 0

/**
 * A post shown as a comment on what is above it: the author's avatar, name, badge,
 * handle and own words, with likes and replies. No quoted post, no media, no date,
 * no caption. A line under the avatar joins it to the next comment of the thread.
 */
function CommentRow({
  tweet,
  url,
  connect,
  joined,
}: {
  tweet: Data
  url: string
  connect: boolean
  joined: boolean
}) {
  const replies = replyCount(tweet)
  const likes = likeCount(tweet)
  return (
    <article className="group/comment relative flex gap-3 px-4 pt-3 pb-3 text-[#e7e9ea] transition-colors duration-200 focus-within:bg-white/[0.04] focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-[#1d9bf0] hover:bg-white/[0.03]">
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="absolute inset-0 z-10 focus:outline-none"
      >
        <span className="sr-only">
          View the comment by {tweet.user.name} (@{tweet.user.screen_name}) on X
          <span> (opens in a new tab)</span>
        </span>
      </a>
      <div className="relative flex flex-col items-center">
        {joined && <span aria-hidden="true" className="absolute -top-3 h-2 w-0.5 bg-[#2f3336]" />}
        <Avatar user={tweet.user} size="md" />
        {connect && <span aria-hidden="true" className="mt-1 -mb-3 w-0.5 flex-1 bg-[#2f3336]" />}
      </div>
      <div className="min-w-0 flex-1 text-[15px] leading-5">
        <div className="flex items-center gap-1">
          <span className="min-w-0 truncate font-bold">{tweet.user.name}</span>
          <Badges user={tweet.user} size="sm" />
          <span className="min-w-0 truncate text-[#71767b]">@{tweet.user.screen_name}</span>
          <Icon
            d={X_LOGO}
            className="ml-auto size-4 shrink-0 text-[#71767b] transition-colors group-hover/comment:text-[#e7e9ea]"
          />
        </div>
        <div className="mt-0.5">
          <PostText tweet={tweet} quotedId={tweet.quoted_tweet?.id_str} size="comment" />
        </div>
        {(replies > 0 || likes > 0) && (
          <div className="mt-2 flex gap-5">
            {replies > 0 && (
              <Stat
                d={REPLY}
                count={replies}
                label="replies"
                hover="group-hover/comment:text-[#1d9bf0]"
              />
            )}
            {likes > 0 && (
              <Stat
                d={LIKE}
                count={likes}
                label="likes"
                hover="group-hover/comment:text-[#f91880]"
              />
            )}
          </div>
        )}
      </div>
    </article>
  )
}

/** One comment that could not be loaded: a plain link row inside the thread. */
function CommentLink({ url }: { url: string }) {
  return (
    <p className="px-4 py-3 text-sm">
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-[#1d9bf0] underline underline-offset-4 hover:text-[#6cc4f7]"
      >
        View this post on X<span className="sr-only"> (opens in a new tab)</span>
      </a>
    </p>
  )
}

/**
 * Consecutive comment posts as one tight thread, like the comment section of what
 * is above it. `items` are already fetched (a null post shows as a plain link).
 */
export function TweetThreadView({ items }: { items: { tweet: Data | null; url: string }[] }) {
  if (!items.length) return null
  return (
    <section
      aria-label="Comments from X"
      className="post-tweet post-tweet-thread my-7 overflow-hidden rounded-2xl border border-[#2f3336] bg-black"
      style={{ fontFamily: FONT }}
    >
      <div
        aria-hidden="true"
        className="h-px bg-gradient-to-r from-cyan-400/50 via-[#1d9bf0]/40 to-transparent"
      />
      <p className="flex items-center gap-1.5 px-4 pt-3 pb-1 text-xs font-semibold tracking-wide text-[#71767b] uppercase">
        <Icon d={X_LOGO} className="size-3" />
        Comments from X
      </p>
      <div>
        {items.map(({ tweet, url }, i) =>
          tweet ? (
            <CommentRow
              key={url}
              tweet={tweet}
              url={url}
              connect={i < items.length - 1}
              joined={i > 0}
            />
          ) : (
            <CommentLink key={url} url={url} />
          )
        )}
      </div>
    </section>
  )
}

const fetchPost = async (id: string): Promise<Data | null> => {
  try {
    return (
      (await getTweet(id, {
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        headers: { 'User-Agent': USER_AGENT },
      })) ?? null
    )
  } catch (error) {
    console.error('tweet fetch failed', id, error instanceof Error ? error.message : error)
    return null
  }
}

/** Consecutive `comment` posts, fetched together and drawn as one thread. */
export async function TweetThread({ posts }: { posts: { id: string; url: string }[] }) {
  const items = await Promise.all(
    posts.map(async (p) => ({ tweet: await fetchPost(p.id), url: p.url }))
  )
  return <TweetThreadView items={items} />
}

/**
 * An X post in a blog post, rendered on the server from X's public syndication
 * endpoint (no X script reaches the page). A deleted post, a protected account
 * or an endpoint failure falls back to a plain link, never an error or an empty box.
 */
export async function TweetCard({
  id,
  url,
  caption,
  hideMedia = false,
  autoplay = false,
}: {
  id: string
  url: string
  caption: string
  hideMedia?: boolean
  autoplay?: boolean
}) {
  const tweet = await fetchPost(id)
  return (
    <TweetCardView
      tweet={tweet}
      url={url}
      caption={caption}
      hideMedia={hideMedia}
      autoplay={autoplay}
    />
  )
}
