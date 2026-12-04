'use client'

import { useEffect, useRef } from 'react'

// Counts as in view once half of the video is on screen (the same rule as AutoplayYouTube).
const IN_VIEW = 0.5

/**
 * The video of an X post card with "Autoplay" on. It is muted, looping and inline, plays
 * only while at least half of it is in view, pauses when it leaves and resumes when it
 * returns, and never plays under `prefers-reduced-motion: reduce` (the poster stays).
 * It has native controls so the reader can unmute or pause, and it sits above the card's
 * link, so tapping it does not open the post.
 */
export function TweetVideo({ src, poster, width, height, label }: { src: string; poster: string; width: number; height: number; label: string }) {
  const ref = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = ref.current
    if (!video) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    let inView = false
    // A reader's own pause must stick until the video leaves the screen and comes back.
    let userPaused = false
    const sync = () => {
      if (inView && !reduce.matches && !userPaused) void video.play().catch(() => {})
      else video.pause()
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        const next = entry.isIntersecting && entry.intersectionRatio >= IN_VIEW
        if (next === inView) return
        inView = next
        if (!inView) userPaused = false
        sync()
      },
      { threshold: [0, IN_VIEW, 1] },
    )
    const onPause = () => {
      // Paused while we want it playing means the reader did it.
      if (inView && !reduce.matches) userPaused = true
    }
    const onPlay = () => {
      userPaused = false
    }
    observer.observe(video)
    reduce.addEventListener('change', sync)
    video.addEventListener('pause', onPause)
    video.addEventListener('play', onPlay)
    return () => {
      observer.disconnect()
      reduce.removeEventListener('change', sync)
      video.removeEventListener('pause', onPause)
      video.removeEventListener('play', onPlay)
    }
  }, [])

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      width={width}
      height={height}
      muted
      loop
      playsInline
      controls
      preload="metadata"
      aria-label={label}
      data-autoplay="in-view"
      className="absolute inset-0 z-20 size-full bg-[#16181c] object-contain"
    />
  )
}
