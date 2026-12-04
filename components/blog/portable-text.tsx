import type { ComponentType } from 'react'
import { PortableText } from '@portabletext/react'
import { TweetCard, TweetThread } from '@/components/blog/tweet-card'
import { AutoplayYouTube } from '@/components/blog/youtube-embed'
import { withHeadingIds, withIntroAnchor } from '@/lib/blog-toc'
import { groupTweetComments, parseTweet } from '@/lib/tweet'
import SourceIcon from '@/components/blog/SourceIcon'
import { sourceForHref } from '@/lib/source-icons'
import { parseYouTubeId, parseYouTubeStart, youTubeEmbedUrl } from '@/lib/youtube'

/** A button after a heading's text that links to that section (the preview layout's copy-link). */
export type HeadingAnchor = ComponentType<{ id: string; label: string }>

function heading(Tag: 'h2' | 'h3', className: string, Anchor?: HeadingAnchor) {
  return function Heading({ children, value }: any) {
    const id: string | undefined = value?.headingId
    const label = (value?.children ?? []).map((c: any) => c?.text ?? '').join('')
    return (
      <Tag id={id} className={`${className} scroll-mt-12${Anchor && id ? ' group/heading' : ''}`}>
        {children}
        {Anchor && id && <Anchor id={id} label={label} />}
      </Tag>
    )
  }
}

const headingBlocks = (Anchor?: HeadingAnchor) => ({
  h1: heading('h2', 'mb-4 mt-10 text-3xl font-bold tracking-tight text-slate-50', Anchor),
  h2: heading('h2', 'mb-4 mt-10 text-2xl font-bold tracking-tight text-slate-50', Anchor),
  h3: heading('h3', 'mb-3 mt-8 text-xl font-bold tracking-tight text-slate-100', Anchor),
})

/**
 * A picture taller than wide (a phone screenshot) keeps its shape at a sensible
 * height (70% of the window, 640px at most) instead of filling the column.
 */
const isPortrait = (v: any) => Number(v?.height) > Number(v?.width)

const hasCaption = (v: any) => typeof v?.caption === 'string' && v.caption.trim() !== ''

/** The text under an image: its own `caption`, else its `alt` (the older behavior). */
const imageCaption = (v: any): string => (hasCaption(v) ? v.caption.trim() : (v?.alt ?? ''))

// Renders Sanity Portable Text in the n8builds.dev dark theme. Matches the post
// schema: block styles normal/h1-h4/blockquote, bullet lists, strong/em/link
// marks, inline images, YouTube videos and X posts. No `prose` plugin - every element is hand-styled.
const components = {
  types: {
    // Invisible target of the contents list's "Introduction" (lib/blog-toc.ts), with the headings' scroll offset.
    introAnchor: ({ value }: any) => <div id={value?.id} className="scroll-mt-12" aria-hidden="true" />,
    image: ({ value }: any) =>
      value?.url ? (
        <figure
          className={`my-7 overflow-hidden rounded-xl border border-white/8 ${isPortrait(value) ? 'mx-auto bg-white/2' : ''}`}
          // A portrait picture's box is set by CSS alone (width from the capped
          // height, then its own ratio), so it is the same size before and after
          // the image loads in every browser.
          style={
            isPortrait(value)
              ? { width: `min(100%, calc(min(70vh, 640px) * ${value.width} / ${value.height}))` }
              : undefined
          }
        >
          <div
            style={
              isPortrait(value) ? { aspectRatio: `${value.width} / ${value.height}` } : undefined
            }
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              // fit=max never enlarges: a small picture or clip is served at
              // its own size instead of being blown up to 1400px.
              src={`${value.url}?w=1400&fit=max&q=80&auto=format`}
              alt={value.alt || ''}
              // The image's own size reserves its space, so the page doesn't
              // jump as lazy images load while the reader scrolls.
              width={value.width}
              height={value.height}
              loading="lazy"
              className={isPortrait(value) ? 'block h-full w-full' : 'h-auto w-full'}
            />
          </div>
          {/* A separate `caption` is real content for screen readers. Without one,
              the alt text is shown instead and repeats the alt, so it is hidden from them. */}
          {imageCaption(value) && (
            <figcaption
              aria-hidden={hasCaption(value) ? undefined : true}
              className="bg-white/2 px-4 py-2 text-center text-xs text-slate-450"
            >
              {imageCaption(value)}
            </figcaption>
          )}
        </figure>
      ) : null,
    // A YouTube video in the post. An unusable URL renders nothing, never a
    // broken frame. The privacy-enhanced player is allowed by the CSP's frame-src.
    youtube: ({ value }: any) => {
      const id = parseYouTubeId(value?.url)
      if (!id) return null
      const start = parseYouTubeStart(value?.url)
      const caption: string = value?.caption?.trim?.() ?? ''
      const title = caption ? `YouTube video: ${caption}` : 'YouTube video'
      return (
        <figure className="my-7 overflow-hidden rounded-xl border border-white/8">
          <div className="aspect-video w-full bg-black">
            {value?.autoplay === true ? (
              // Plays only while in view (and never under reduced motion).
              <AutoplayYouTube src={youTubeEmbedUrl(id, { autoplay: true, start })} title={title} />
            ) : (
              <iframe
                src={youTubeEmbedUrl(id, { start })}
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
            <figcaption className="bg-white/2 px-4 py-2 text-center text-xs text-slate-450">
              {caption}
            </figcaption>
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
      return (
        <TweetCard
          id={post.id}
          url={post.url}
          caption={value?.caption?.trim?.() ?? ''}
          hideMedia={value?.hideMedia === true}
          autoplay={value?.autoplay === true}
        />
      )
    },
    // Consecutive `comment` posts, folded into one block by groupTweetComments.
    tweetThread: ({ value }: any) => <TweetThread posts={value.posts} />,
  },
  block: {
    normal: ({ children }: any) => (
      <p className="mb-5 leading-relaxed text-slate-300">{children}</p>
    ),
    // h1-h3 carry an id (lib/blog-toc.ts) for links and the table of contents;
    // `scroll-mt-12` clears the navbar and the slim title bar (html pads 80px, plus 48px).
    ...headingBlocks(),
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
      const source = sourceForHref(href)
      const target = external ? { target: '_blank', rel: 'noopener noreferrer' } : {}
      const hint = external && <span className="sr-only"> (opens in a new tab)</span>
      if (!source) {
        return (
          <a
            href={href}
            {...target}
            className="text-cyan-300 underline decoration-cyan-300/40 underline-offset-4 transition-colors hover:decoration-cyan-300"
          >
            {children}
            {hint}
          </a>
        )
      }
      // The icon sits outside the underlined span (an inline icon is never
      // underlined), and a word joiner after it keeps it on the line with
      // the first word instead of stranded at a line end.
      return (
        <a href={href} {...target} className="group/src text-cyan-300">
          <SourceIcon source={source} />
          {'\u2060'}
          <span className="underline decoration-cyan-300/40 underline-offset-4 transition-colors group-hover/src:decoration-cyan-300">
            {children}
          </span>
          {hint}
        </a>
      )
    },
  },
}

export function PortableTextRenderer({
  value,
  headingAnchor,
  introAnchor = false,
}: {
  value: any[]
  headingAnchor?: HeadingAnchor
  /** Put the "Introduction" anchor before the first block (posts with a contents list). */
  introAnchor?: boolean
}) {
  const blocks = groupTweetComments(withHeadingIds(value))
  const withAnchors = headingAnchor
    ? {
        ...components,
        block: {
          ...components.block,
          ...headingBlocks(headingAnchor),
        },
      }
    : components
  return <PortableText value={introAnchor ? withIntroAnchor(blocks) : blocks} components={withAnchors} />
}
