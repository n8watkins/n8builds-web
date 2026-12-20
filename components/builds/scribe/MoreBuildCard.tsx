'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { FiArrowRight } from 'react-icons/fi'
import type { MoreBuild } from '@/data/scribe-page'
import { focusRing } from './theme'

/** A clip plays only for a mouse on a large screen, and never under reduced motion. */
const PLAYS = '(hover: hover) and (min-width: 64rem) and (prefers-reduced-motion: no-preference)'

/**
 * One build, the whole card a link: the app's own picture filling the frame,
 * its name, what kind of thing it is and one reason to open it. A card with a
 * clip plays it, muted, over the picture while it is hovered or focused. The
 * video is only in the page then, so nothing of it loads before that.
 */
export default function MoreBuildCard({ name, slug, kind, why, still, clip }: MoreBuild & { name: string }) {
  const [active, setActive] = useState(false)
  const [rolling, setRolling] = useState(false)
  const start = () => {
    if (clip && window.matchMedia(PLAYS).matches) setActive(true)
  }
  const stop = () => {
    setActive(false)
    setRolling(false)
  }
  return (
    <Link
      href={`/builds/${slug}`}
      className={`group block rounded-2xl focus-visible:outline-offset-8 ${focusRing}`}
      onPointerEnter={start}
      onPointerLeave={stop}
      onFocus={start}
      onBlur={stop}
      data-more-build={slug}
    >
      <span className="relative block aspect-[1126/740] overflow-hidden rounded-2xl bg-[#0D0F0E]" data-more-picture>
        <Image src={still} alt="" fill sizes="(min-width: 48rem) 32vw, 100vw" className="object-cover" />
        {clip && active ? (
          <video
            aria-hidden
            autoPlay
            muted
            loop
            playsInline
            onPlaying={() => setRolling(true)}
            className={`absolute inset-0 h-full w-full object-cover ${rolling ? 'opacity-100' : 'opacity-0'}`}
          >
            <source src={clip.webm} type="video/webm" />
            <source src={clip.mp4} type="video/mp4" />
          </video>
        ) : null}
        {/* The frame's edge, over the picture so it shows on dark windows. */}
        <span className="absolute inset-0 rounded-2xl ring-1 ring-scribe-paper/16 transition-shadow ring-inset group-hover:ring-scribe-accent/70 motion-reduce:transition-none" />
      </span>
      <span className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
        <span className="inline-flex items-center gap-2 text-xl font-semibold text-scribe-paper transition-colors group-hover:text-scribe-accent">
          {name}
          <FiArrowRight aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
        </span>
        <span className="font-mono text-[0.7rem] tracking-wider text-scribe-quiet uppercase">{kind}</span>
      </span>
      <span className="mt-2 block max-w-[26rem] text-[0.95rem] leading-relaxed text-pretty text-[#BDB9AF]">{why}</span>
    </Link>
  )
}
