import { TweetVideo } from '@/components/blog/tweet-video'
import { media as mediaUrl } from '@/lib/media'
import { formatPostDate, formatShortDate } from '@/lib/tweet-text'
import { savedXPost, type XPost, type XPostMedia } from '@/lib/x-posts'

// The card looks like a post on x.com in its dark theme, in both site themes.
const FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'
const BORDER = 'border-tweet-line'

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
/** "name" from https://x.com/name/status/123, or null for the /i/status/ form, which names nobody. */
const handleIn = (url: string) => {
  const handle = new URL(url).pathname.split('/')[1]
  return handle === 'i' ? null : handle
}

function Avatar({ post, size }: { post: XPost; size: 'md' | 'sm' }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- already a small WebP at a hashed URL
    <img
      src={mediaUrl(post.avatar)}
      alt=""
      width={size === 'md' ? 40 : 20}
      height={size === 'md' ? 40 : 20}
      loading="lazy"
      className={`shrink-0 rounded-full bg-[#16181c] ${size === 'md' ? 'size-10' : 'size-5'}`}
    />
  )
}

/** Verified check (blue, or the business gold on X), and the square affiliate badge when there is one. */
function Badges({ post, size }: { post: XPost; size: 'md' | 'sm' }) {
  const px = size === 'md' ? 'size-[18px]' : 'size-4'
  return (
    <>
      {post.verified && (
        <Icon d={VERIFIED} className={`${px} shrink-0 ${post.verified === 'business' ? 'text-[#e2b719]' : 'text-tweet-blue'}`} />
      )}
      {post.badge && (
        // eslint-disable-next-line @next/next/no-img-element -- already a small WebP at a hashed URL
        <img src={mediaUrl(post.badge)} alt="" width={16} height={16} loading="lazy" className="size-4 shrink-0 rounded-[3px]" />
      )}
      {post.verified && <span className="sr-only">Verified account</span>}
    </>
  )
}

function PostText({ post, size = 'card' }: { post: XPost; size?: 'card' | 'comment' }) {
  if (!post.text.length) return null
  // Mentions and links are styled, not anchors: the whole card is one link to the post.
  return (
    <p className={`whitespace-pre-wrap break-words [overflow-wrap:anywhere] ${size === 'comment' ? 'text-[15px] leading-[1.4]' : ''}`}>
      {post.text.map((part, i) =>
        typeof part === 'string' ? (
          part
        ) : (
          <span key={i} className="text-tweet-blue">
            {part.link}
          </span>
        ),
      )}
    </p>
  )
}

/**
 * Photos, and a video as its poster with a small pill bottom left. It all links to the post.
 * With `autoplay`, a lone video is a muted looping video instead; a grid keeps its posters.
 */
function Media({ items, className = '', autoplay = false }: { items: XPostMedia[]; className?: string; autoplay?: boolean }) {
  if (!items.length) return null
  const single = items.length === 1
  return (
    <div className={`${single ? '' : 'grid grid-cols-2 gap-0.5'} overflow-hidden ${className}`}>
      {items.slice(0, 4).map((m) => {
        const ratio = single ? Math.min(2.4, Math.max(0.8, m.width / m.height)) : 4 / 3
        const src = mediaUrl(m.image)
        const pill = m.duration ?? null
        const video = autoplay && single ? m.video : undefined
        return (
          <div key={m.image} className="relative bg-[#16181c]" style={{ aspectRatio: String(ratio) }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- already sized for the card, at a hashed URL */}
            <img src={src} alt={m.alt} width={m.width} height={m.height} loading="lazy" className="absolute inset-0 size-full object-cover" />
            {video && <TweetVideo src={video} poster={src} width={m.width} height={m.height} label="Video from the post" pill={pill} />}
            {pill && !video && (
              <span className="absolute bottom-3 left-3 rounded bg-black/75 px-1.5 py-0.5 text-[13px] leading-4 font-bold text-white">
                {pill}
              </span>
            )}
          </div>
        )
      })}
    </div>
  )
}

/** The quoted post in its bordered box, or a line saying there is one when it has no saved copy. */
function QuotedPost({ id, hideMedia }: { id: string; hideMedia: boolean }) {
  const quote = savedXPost(id)
  if (!quote) return <p className={`mt-3 rounded-2xl border ${BORDER} p-3 text-[15px] leading-5 text-tweet-gray`}>Quotes another post on X</p>
  const date = formatShortDate(quote.date)
  return (
    <div className={`mt-3 overflow-hidden rounded-2xl border ${BORDER}`}>
      <div className="p-3">
        <div className="flex items-center gap-1.5 text-[15px] leading-5">
          <Avatar post={quote} size="sm" />
          <span className="max-w-[60%] flex-none truncate font-bold text-tweet-ink">{quote.name}</span>
          <Badges post={quote} size="sm" />
          <span className="min-w-0 truncate text-tweet-gray">
            @{quote.handle}
            {date && <> &middot; {date}</>}
          </span>
        </div>
        <div className="mt-1 text-[15px] leading-5">
          <PostText post={quote} />
        </div>
      </div>
      <Media items={hideMedia ? [] : (quote.media ?? [])} />
    </div>
  )
}

/** One link over the whole card; the text inside is not nested links. */
function CardLink({ url, label, className }: { url: string; label: string; className: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className={`absolute inset-0 z-10 focus:outline-none ${className}`}>
      <span className="sr-only">{label} (opens in a new tab)</span>
    </a>
  )
}

/** The X logo where the avatar would be, for a post with no saved copy. */
function LogoAvatar() {
  return (
    <span className={`flex size-10 shrink-0 items-center justify-center rounded-full border ${BORDER} bg-[#16181c]`}>
      <Icon d={X_LOGO} className="size-4 text-tweet-ink" />
    </span>
  )
}

/** What the card and the comment show for a post with no saved copy: whose it is, and where to read it. */
function UnsavedPost({ url, noun }: { url: string; noun: 'post' | 'comment' }) {
  const handle = handleIn(url)
  return (
    <div className="flex items-center gap-3 text-[15px] leading-5">
      <LogoAvatar />
      <div className="min-w-0">
        <p className="truncate font-bold text-tweet-ink">{handle ? `@${handle} on X` : 'A post on X'}</p>
        <p className="text-tweet-blue">Read the {noun} on X</p>
      </div>
    </div>
  )
}

/**
 * An X post in a blog post, drawn from its saved copy (lib/x-posts.ts): no request to X, and no X
 * script on the page. Likes and replies are not shown, because a saved count goes stale.
 * A post with no saved copy is a smaller card in the same look that links to it.
 */
export function TweetCard({
  id,
  url,
  caption,
  hideMedia = false,
  autoplay = false,
  hideQuote = false,
}: {
  id: string
  url: string
  caption: string
  hideMedia?: boolean
  autoplay?: boolean
  hideQuote?: boolean
}) {
  const post = savedXPost(id)
  const media = hideMedia ? [] : (post?.media ?? [])
  return (
    <figure className="post-tweet my-7">
      <article
        className={`relative rounded-2xl border ${BORDER} bg-black p-4 text-[17px] leading-6 text-tweet-ink focus-within:outline-2 focus-within:outline-tweet-blue`}
        style={{ fontFamily: FONT }}
      >
        <CardLink url={url} label={post ? `View the post by ${post.name} (@${post.handle}) on X` : 'View the post on X'} className="rounded-2xl" />
        {post ? (
          <>
            <header className="flex items-start gap-3">
              <Avatar post={post} size="md" />
              <div className="min-w-0 flex-1 text-[15px] leading-5">
                <div className="flex items-center gap-1">
                  <span className="min-w-0 truncate font-bold">{post.name}</span>
                  <Badges post={post} size="md" />
                </div>
                <div className="truncate text-tweet-gray">@{post.handle}</div>
              </div>
              <Icon d={X_LOGO} className="size-[22px] shrink-0 text-tweet-ink" />
            </header>
            <div className="mt-3">
              <PostText post={post} />
            </div>
            <Media items={media} autoplay={autoplay} className={`mt-3 rounded-2xl border ${BORDER}`} />
            {post.quotes && !hideQuote && <QuotedPost id={post.quotes} hideMedia={hideMedia} />}
            <div className="mt-3 text-[15px] leading-5 text-tweet-gray">{formatPostDate(post.date)}</div>
          </>
        ) : (
          <UnsavedPost url={url} noun="post" />
        )}
      </article>
      {caption && <figcaption className="px-1 pt-2 text-center text-xs text-slate-450">{caption}</figcaption>}
    </figure>
  )
}

/**
 * A post shown as a comment on what is above it: the author's avatar, name, badge, handle and own
 * words. No quoted post, no media, no date, no caption. A line under the avatar joins it to the
 * next comment of the thread.
 */
function CommentRow({ post, url, connect, joined }: { post: XPost; url: string; connect: boolean; joined: boolean }) {
  return (
    <article className="group/comment relative flex gap-3 px-4 pt-3 pb-3 text-tweet-ink transition-colors duration-200 focus-within:bg-white/[0.04] focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-tweet-blue hover:bg-white/[0.03]">
      <CardLink url={url} label={`View the comment by ${post.name} (@${post.handle}) on X`} className="" />
      <div className="relative flex flex-col items-center">
        {joined && <span aria-hidden="true" className="absolute -top-3 h-2 w-0.5 bg-tweet-line" />}
        <Avatar post={post} size="md" />
        {connect && <span aria-hidden="true" className="mt-1 -mb-3 w-0.5 flex-1 bg-tweet-line" />}
      </div>
      <div className="min-w-0 flex-1 text-[15px] leading-5">
        <div className="flex items-center gap-1">
          <span className="min-w-0 truncate font-bold">{post.name}</span>
          <Badges post={post} size="sm" />
          <span className="min-w-0 truncate text-tweet-gray">@{post.handle}</span>
          <Icon d={X_LOGO} className="ml-auto size-4 shrink-0 text-tweet-gray transition-colors group-hover/comment:text-tweet-ink" />
        </div>
        <div className="mt-0.5">
          <PostText post={post} size="comment" />
        </div>
      </div>
    </article>
  )
}

/** Consecutive comment posts as one tight thread, like the comment section of what is above it. */
export function TweetThread({ posts }: { posts: { id: string; url: string }[] }) {
  return (
    <section
      aria-label="Comments from X"
      className="post-tweet post-tweet-thread my-7 overflow-hidden rounded-2xl border border-tweet-line bg-black"
      style={{ fontFamily: FONT }}
    >
      <div aria-hidden="true" className="h-px bg-gradient-to-r from-cyan-400/50 via-tweet-blue/40 to-transparent" />
      <p className="flex items-center gap-1.5 px-4 pt-3 pb-1 text-xs font-semibold tracking-wide text-tweet-gray uppercase">
        <Icon d={X_LOGO} className="size-3" />
        Comments from X
      </p>
      <div>
        {posts.map(({ id, url }, i) => {
          const post = savedXPost(id)
          if (post) return <CommentRow key={id} post={post} url={url} connect={i < posts.length - 1} joined={i > 0} />
          return (
            <div key={id} className="relative px-4 py-3 transition-colors duration-200 focus-within:bg-white/[0.04] focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-tweet-blue hover:bg-white/[0.03]">
              <CardLink url={url} label="View the comment on X" className="" />
              <UnsavedPost url={url} noun="comment" />
            </div>
          )
        })}
      </div>
    </section>
  )
}
