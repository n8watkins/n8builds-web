'use client'

import { useState, type ComponentProps } from 'react'
import Link from 'next/link'

/**
 * A next/link that preloads its page when a visitor reaches for it (points at it, touches it or
 * tabs to it) instead of as soon as it scrolls into view. For the homepage's many cards and rows
 * and the footer: in view, every one of them was a request or two, dozens in one scroll, for pages
 * hardly anyone opens. The navbar and each section's own button keep next/link's preload in view.
 */
export default function IntentLink({ onMouseEnter, onTouchStart, onFocus, ...props }: Omit<ComponentProps<typeof Link>, 'prefetch'>) {
  const [wanted, setWanted] = useState(false)
  return (
    <Link
      {...props}
      // `false` also turns off next/link's own preload on hover, so it is given back once wanted.
      prefetch={wanted ? null : false}
      onMouseEnter={(e) => {
        setWanted(true)
        onMouseEnter?.(e)
      }}
      onTouchStart={(e) => {
        setWanted(true)
        onTouchStart?.(e)
      }}
      onFocus={(e) => {
        setWanted(true)
        onFocus?.(e)
      }}
    />
  )
}
