import type { ComponentType, CSSProperties, ReactNode } from 'react'
import { PortableText } from '@portabletext/react'
import { StillAnimatedImage } from '@/components/blog/still-animated-image'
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

/** The optional phone version of an image: a second picture shown below 640px. */
const hasPhoneVersion = (v: any) => Boolean(v?.mobileUrl) && Number(v?.mobileWidth) > 0 && Number(v?.mobileHeight) > 0

/** The optional still version of an animated picture: the finished frame shown until the picture scrolls into view, and to readers who turned motion off. */
const hasStillVersion = (v: any) => Boolean(v?.stillUrl) && Number(v?.stillWidth) > 0 && Number(v?.stillHeight) > 0
const hasStillPhone = (v: any) =>
  Boolean(v?.stillMobileUrl) && Number(v?.stillMobileWidth) > 0 && Number(v?.stillMobileHeight) > 0

/** A video or an X post is held to 550px and centered from 640px up; a phone gets the full column. */
const EMBED_WIDTH = 'mx-auto sm:max-w-[550px]'

const hasCaption = (v: any) => typeof v?.caption === 'string' && v.caption.trim() !== ''

/** The text under an image: its own `caption`, else its `alt` (the older behavior). */
const imageCaption = (v: any): string => (hasCaption(v) ? v.caption.trim() : (v?.alt ?? ''))

/**
 * Splits a link's children into its first word and the rest, when the link
 * starts with plain text (the usual case). `head` is null when it starts with
 * something else (a bold word, say), which keeps the older markup.
 */
export function splitFirstWord(children: ReactNode): { head: string | null; tail: ReactNode } {
  const list = Array.isArray(children) ? children : [children]
  const first = list[0]
  if (typeof first !== 'string') return { head: null, tail: children }
  const m = /^(\s*\S+)([\s\S]*)$/.exec(first)
  if (!m) return { head: null, tail: children }
  return { head: m[1], tail: [m[2], ...list.slice(1)] }
}

// Renders Sanity Portable Text in the n8builds.dev dark theme. Matches the post
// schema: block styles normal/h1-h4/blockquote, bullet lists, strong/em/link
// marks, inline images, YouTube videos and X posts. No `prose` plugin - every element is hand-styled.
const components = {
  types: {
    // Invisible target of the contents list's "Introduction" (lib/blog-toc.ts), with the headings' scroll offset.
    introAnchor: ({ value }: any) => <div id={value?.id} className="scroll-mt-12" aria-hidden="true" />,
    image: ({ value }: any) => {
      if (!value?.url) return null
      const sized = (url: string) => `${url}?w=1400&fit=max&q=80&auto=format`
      const src = sized(value.url)
      const still = hasStillVersion(value)
      const phone = hasPhoneVersion(value)
      // With a phone version the picture's box comes from each image's own
      // size (the <source> carries its width and height), so the portrait box
      // below (the main image's shape) is not used; a portrait main image is
      // still held to its capped width from 640px up.
      const portrait = isPortrait(value) && !phone
      const portraitWidth = `min(100%, calc(min(70vh, 640px) * ${value.width} / ${value.height}))`
      const portraitFromSm = isPortrait(value) && phone
      // fit=max never enlarges: a small picture or clip is served at
      // its own size instead of being blown up to 1400px.
      const mainImg = still ? null : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={value.alt || ''}
          // The image's own size reserves its space, so the page doesn't
          // jump as lazy images load while the reader scrolls.
          width={value.width}
          height={value.height}
          loading="lazy"
          className={portrait ? 'block h-full w-full' : 'h-auto w-full'}
        />
      )
      return (
        <figure
          className={[
            'my-7 overflow-hidden rounded-xl border border-white/8',
            portrait && 'mx-auto bg-white/2',
            portraitFromSm && 'sm:mx-auto sm:w-[var(--fig-w)]',
            value?.displayWidth === 'narrow' && 'sm:mx-auto sm:max-w-[520px]',
          ]
            .filter(Boolean)
            .join(' ')}
          // A portrait picture's box is set by CSS alone (width from the capped
          // height, then its own ratio), so it is the same size before and after
          // the image loads in every browser.
          style={
            portrait
              ? { width: portraitWidth }
              : portraitFromSm
                ? ({ '--fig-w': portraitWidth } as CSSProperties)
                : undefined
          }
        >
          {still ? (
            // The still version is the markup; the animated source takes over while the picture is in view.
            <StillAnimatedImage
              alt={value.alt || ''}
              still={{ src: sized(value.stillUrl), width: value.stillWidth, height: value.stillHeight }}
              stillPhone={
                phone && hasStillPhone(value)
                  ? { src: sized(value.stillMobileUrl), width: value.stillMobileWidth, height: value.stillMobileHeight }
                  : phone
                    ? // No still phone version: the phone keeps its own (animated) picture.
                      { src: sized(value.mobileUrl), width: value.mobileWidth, height: value.mobileHeight }
                    : undefined
              }
              anim={src}
              animPhone={phone ? sized(value.mobileUrl) : undefined}
              boxStyle={portrait ? { aspectRatio: `${value.width} / ${value.height}` } : undefined}
              imgClassName={portrait ? 'block h-full w-full' : 'h-auto w-full'}
            />
          ) : (
          <div style={portrait ? { aspectRatio: `${value.width} / ${value.height}` } : undefined}>
            {phone ? (
              <picture>
                {/* Below 640px the phone version replaces the main image; only
                    one of the two is ever downloaded. */}
                <source
                  media="(max-width: 639px)"
                  srcSet={`${value.mobileUrl}?w=1400&fit=max&q=80&auto=format`}
                  width={value.mobileWidth}
                  height={value.mobileHeight}
                />
                {mainImg}
              </picture>
            ) : (
              mainImg
            )}
          </div>
          )}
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
      )
    },
    // A YouTube video in the post. An unusable URL renders nothing, never a
    // broken frame. The privacy-enhanced player is allowed by the CSP's frame-src.
    youtube: ({ value }: any) => {
      const id = parseYouTubeId(value?.url)
      if (!id) return null
      const start = parseYouTubeStart(value?.url)
      const caption: string = value?.caption?.trim?.() ?? ''
      const title = caption ? `YouTube video: ${caption}` : 'YouTube video'
      return (
        <figure className={`my-7 overflow-hidden rounded-xl border border-white/8 ${EMBED_WIDTH}`}>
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
    // An X post in the post, drawn from its saved copy (lib/x-posts.ts). An unusable
    // URL renders nothing; a post with no saved copy becomes a small card linking to it.
    tweet: ({ value }: any) => {
      const post = parseTweet(value?.url)
      if (!post) return null
      // A comment on the block above (normally folded into a thread first, see below).
      if (value?.variant === 'comment') return <div className={EMBED_WIDTH}><TweetThread posts={[post]} /></div>
      return (
        <div className={EMBED_WIDTH}>
          <TweetCard
            id={post.id}
            url={post.url}
            caption={value?.caption?.trim?.() ?? ''}
            hideMedia={value?.hideMedia === true}
            autoplay={value?.autoplay === true}
            hideQuote={value?.hideQuote === true}
          />
        </div>
      )
    },
    // Consecutive `comment` posts, folded into one block by groupTweetComments.
    tweetThread: ({ value }: any) => <div className={EMBED_WIDTH}><TweetThread posts={value.posts} /></div>,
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
      // The icon and the link's first word are one unbreakable unit, so the icon
      // never ends a line with its word on the next (a word joiner did not hold
      // in Chromium). One underlined span covers the whole link, so the line under
      // it is continuous; the icon is an atomic inline box, which a text
      // decoration never draws through.
      const { head, tail } = splitFirstWord(children)
      const underline =
        'underline decoration-cyan-300/40 underline-offset-4 transition-colors group-hover/src:decoration-cyan-300'
      return (
        <a href={href} {...target} className="group/src text-cyan-300">
          {head === null ? (
            <>
              <SourceIcon source={source} />
              {'\u2060'}
              <span className={underline}>{children}</span>
            </>
          ) : (
            <span className={underline}>
              <span data-source-unit className="whitespace-nowrap">
                <SourceIcon source={source} />
                {head}
              </span>
              {tail}
            </span>
          )}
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
