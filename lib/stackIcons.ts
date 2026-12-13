import type { ReactElement } from 'react'
import Image from 'next/image'

/**
 * The AI kit's brand marks as files (public/stack-icons/), not inline SVG.
 *
 * Inline, the marquee's 34 SVG marks put ~34 KB of path data in the homepage's
 * HTML and the same again in its React payload: about 28 KB of the 141 KB
 * (gzipped) document a phone downloads before anything paints, so ~140 ms of
 * Lighthouse's mobile LCP (2026-12-13). As files they load lazily, when the
 * AI kit nears the screen, and look the same: each file is the very SVG the
 * mark renders, its colour included. tests/unit/stack-icons.test.ts writes
 * them from data/stack.tsx (`npx vitest run -u tests/unit/stack-icons.test.ts`)
 * and fails while one is missing or out of date.
 */
export const stackIconSrc = (name: string) =>
  `/stack-icons/${name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')}.svg`

/** True for a mark drawn as SVG (a file in public/stack-icons/); false for one that is already an image. */
export const isInlineSvgIcon = (icon: ReactElement) => icon.type !== Image
