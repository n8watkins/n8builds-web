import Image from 'next/image'
import { coverUrl as generatedCoverUrl } from '@/lib/blog-cover'

// Cover for blog cards and post headers: the uploaded image if there is one,
// otherwise the generated "signal" cover (lib/blog-cover.ts), which is unique
// per post and coloured by the post's first topic. Nothing sits on top of an
// uploaded image (the topic lives in the card's text, owner 2026-12-01: a
// chip on the cover read as an "AI-generated" label); a generated cover shows
// the post's file path.

export default function CoverBanner({
  coverUrl,
  coverAlt,
  seed,
  topic,
  priority = false,
  className = 'aspect-video',
  bare = false,
  sizes = '(max-width: 768px) 100vw, 800px',
}: {
  coverUrl?: string
  coverAlt?: string
  seed: string
  topic?: string
  priority?: boolean
  className?: string
  /** A small thumbnail (the homepage's compact rows): the picture only, no path. */
  bare?: boolean
  sizes?: string
}) {
  // A cover that is the page's largest paint: preloaded and fetched at high
  // priority. Next 16's `priority` preloads at the browser's default (low)
  // priority for images, behind the scripts (see HeroPortraitPhoto).
  const lcp = priority
    ? ({ preload: true, loading: 'eager', fetchPriority: 'high' } as const)
    : {}

  if (coverUrl) {
    return (
      <div className={`relative overflow-hidden ${bare ? '' : 'w-full'} ${className}`}>
        <Image
          src={coverUrl}
          alt={coverAlt || ''}
          fill
          {...lcp}
          sizes={sizes}
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    )
  }

  return (
    <div className={`relative overflow-hidden bg-darkBlue ${bare ? '' : 'w-full'} ${className}`} aria-hidden>
      {/* Slightly oversized so the hover drift never reveals an edge. The SVG is
          already final art, so it skips the image optimizer. */}
      <Image
        src={generatedCoverUrl(topic, seed)}
        alt=""
        fill
        unoptimized
        {...lcp}
        className="scale-[1.04] object-cover transition-transform duration-700 ease-out group-hover:-translate-x-3"
      />
      {!bare && (
        <span className="absolute left-4 top-3 max-w-[85%] truncate font-mono text-[0.62rem] tracking-wider text-slate-300/70">
          ~/notions/{seed}.md
        </span>
      )}
    </div>
  )
}
