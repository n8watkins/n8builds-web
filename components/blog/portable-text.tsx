import { PortableText } from '@portabletext/react'
import { TweetCard, TweetThread } from '@/components/blog/tweet-card'
import { AutoplayYouTube } from '@/components/blog/youtube-embed'
import { groupTweetComments, parseTweet } from '@/lib/tweet'
import { parseYouTubeId, youTubeEmbedUrl } from '@/lib/youtube'

// Renders Sanity Portable Text in the n8builds.dev dark theme. Matches the post
// schema: block styles normal/h1-h4/blockquote, bullet lists, strong/em/link
// marks, inline images, YouTube videos and X posts. No `prose` plugin - every element is hand-styled.
const components = {
  types: {
    image: ({ value }: any) =>
      value?.url ? (
        <figure className="my-7 overflow-hidden rounded-xl border border-white/8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`${value.url}?w=1400&q=80&auto=format`}
            alt={value.alt || ''}
            // The image's own size reserves its space, so the page doesn't
            // jump as lazy images load while the reader scrolls.
            width={value.width}
            height={value.height}
            loading="lazy"
            className="h-auto w-full"
          />
          {/* The caption repeats the alt text, so screen readers skip it. */}
          {value.alt && (
            <figcaption aria-hidden="true" className="bg-white/2 px-4 py-2 text-center text-xs text-slate-450">
              {value.alt}
            </figcaption>
          )}
        </figure>
      ) : null,
    // A YouTube video in the post. An unusable URL renders nothing, never a
    // broken frame. The privacy-enhanced player is allowed by the CSP's frame-src.
    youtube: ({ value }: any) => {
      const id = parseYouTubeId(value?.url)
      if (!id) return null
      const caption: string = value?.caption?.trim?.() ?? ''
      const title = caption ? `YouTube video: ${caption}` : 'YouTube video'
      return (
        <figure className="my-7 overflow-hidden rounded-xl border border-white/8">
          <div className="aspect-video w-full bg-black">
            {value?.autoplay === true ? (
              // Plays only while in view (and never under reduced motion).
              <AutoplayYouTube src={youTubeEmbedUrl(id, { autoplay: true })} title={title} />
            ) : (
              <iframe
                src={youTubeEmbedUrl(id)}
                title={title}
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
                className="h-full w-full border-0"
              />
            )}
          </div>
          {caption && (
            <figcaption className="bg-white/2 px-4 py-2 text-center text-xs text-slate-450">{caption}</figcaption>
          )}
        </figure>
      )
    },
    // An X post in the post, shown as a card rendered on the server. An unusable
    // URL renders nothing; a post that cannot be fetched becomes a plain link.
    tweet: ({ value }: any) => {
      const post = parseTweet(value?.url)
      if (!post) return null
      // A comment on the block above (normally folded into a thread first, see below).
      if (value?.variant === 'comment') return <TweetThread posts={[post]} />
      return <TweetCard id={post.id} url={post.url} caption={value?.caption?.trim?.() ?? ''} hideMedia={value?.hideMedia === true} />
    },
    // Consecutive `comment` posts, folded into one block by groupTweetComments.
    tweetThread: ({ value }: any) => <TweetThread posts={value.posts} />,
  },
  block: {
    normal: ({ children }: any) => (
      <p className="mb-5 leading-relaxed text-slate-300">{children}</p>
    ),
    h1: ({ children }: any) => (
      <h2 className="mb-4 mt-10 text-3xl font-bold tracking-tight text-slate-50">{children}</h2>
    ),
    h2: ({ children }: any) => (
      <h2 className="mb-4 mt-10 text-2xl font-bold tracking-tight text-slate-50">{children}</h2>
    ),
    h3: ({ children }: any) => (
      <h3 className="mb-3 mt-8 text-xl font-bold tracking-tight text-slate-100">{children}</h3>
    ),
    h4: ({ children }: any) => (
      <h4 className="mb-3 mt-6 text-lg font-semibold text-slate-100">{children}</h4>
    ),
    blockquote: ({ children }: any) => (
      <blockquote className="my-6 border-l-2 border-cyan-400/50 pl-4 italic text-slate-400">
        {children}
      </blockquote>
    ),
  },
  list: {
    bullet: ({ children }: any) => (
      <ul className="mb-5 ml-5 list-disc space-y-2 text-slate-300">{children}</ul>
    ),
  },
  listItem: {
    bullet: ({ children }: any) => <li className="leading-relaxed">{children}</li>,
  },
  marks: {
    strong: ({ children }: any) => (
      <strong className="font-semibold text-slate-100">{children}</strong>
    ),
    em: ({ children }: any) => <em className="italic">{children}</em>,
    // Always underlined, so a link isn't told apart from body text by colour
    // alone (WCAG 1.4.1). Links to this site stay in the same tab.
    link: ({ children, value }: any) => {
      const href: string = value?.href ?? ''
      const external = /^https?:\/\//.test(href)
      return (
        <a
          href={href}
          {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          className="text-cyan-300 underline decoration-cyan-300/40 underline-offset-4 transition-colors hover:decoration-cyan-300"
        >
          {children}
          {external && <span className="sr-only"> (opens in a new tab)</span>}
        </a>
      )
    },
  },
}

export function PortableTextRenderer({ value }: { value: any[] }) {
  return <PortableText value={groupTweetComments(value)} components={components} />
}
