'use client'
import { useEffect, useRef, useState, type CSSProperties } from 'react'

export interface RoomClipCrop {
  webm: string
  mp4: string
  poster: string
}

/**
 * Where the band shows the wide crop: from Tailwind's `sm` while the clip spans
 * the band above the words. From `lg` it sits beside them in a squarer frame,
 * which the taller crop fills without losing the pieces at its edges.
 */
const WIDE = '(min-width: 640px) and (max-width: 1023.98px)'

/**
 * The real party room, looping in the games band (owner, 2026-12-13: "i just
 * like the idea of having some video of the real room in our ad"). The same
 * clip and behavior as the n8games page's hero (LoopVideo with no controls):
 * muted, inline, on a loop, no buttons; it loads nothing until it is on screen
 * and plays only while it is and the tab is in front. Under reduced motion it
 * is its still and never plays.
 *
 * One video for both crops: the poster is the frame's CSS background (the tall
 * crop on phones and from 1024px, the wide one between), so the right still is there before
 * any script runs, and the sources are the matching crop's, picked once the
 * page knows its width.
 */
export default function GamesBandRoomClip({ wide, tall, alt, className = '' }: { wide: RoomClipCrop; tall: RoomClipCrop; alt: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  // `null` until the browser has said which crop it shows and whether reduced motion is asked for.
  const [isWide, setIsWide] = useState<boolean | null>(null)
  const [still, setStill] = useState<boolean | null>(null)

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const width = window.matchMedia(WIDE)
    const update = () => {
      setStill(motion.matches)
      setIsWide(width.matches)
    }
    update()
    motion.addEventListener('change', update)
    width.addEventListener('change', update)
    return () => {
      motion.removeEventListener('change', update)
      width.removeEventListener('change', update)
    }
  }, [])

  useEffect(() => {
    const video = ref.current
    if (!video || still === null || isWide === null) return
    video.muted = true
    let seen = false
    const sync = () => {
      if (seen && !still && !document.hidden) video.play().catch(() => {})
      else if (!video.paused) video.pause()
    }
    const observer = new IntersectionObserver(
      (entries) => {
        seen = entries[entries.length - 1].isIntersecting
        sync()
      },
      { threshold: 0.2 },
    )
    observer.observe(video)
    document.addEventListener('visibilitychange', sync)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [still, isWide])

  const crop = isWide === null ? null : isWide ? wide : tall
  return (
    <video
      // A new element when the crop changes, so it loads the other sources.
      key={crop?.webm ?? 'none'}
      ref={ref}
      data-room-clip
      className={`bg-(image:--room-tall) bg-cover bg-center object-cover sm:bg-(image:--room-wide) lg:bg-(image:--room-tall) ${className}`}
      style={{ '--room-tall': `url("${tall.poster}")`, '--room-wide': `url("${wide.poster}")` } as CSSProperties}
      muted
      loop
      playsInline
      preload="none"
      disablePictureInPicture
      aria-label={alt}
    >
      {crop && !still && <source src={crop.webm} type="video/webm" />}
      {crop && !still && <source src={crop.mp4} type="video/mp4" />}
    </video>
  )
}
