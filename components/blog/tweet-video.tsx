'use client'

import { useEffect, useRef, useState, type Ref } from 'react'
import { fetchVideoBlob } from '@/lib/tweet-video'

// Counts as in view once half of the video is on screen (the same rule as AutoplayYouTube).
const IN_VIEW = 0.5
// The file starts downloading a little before the video scrolls into view.
const PRELOAD_MARGIN = '400px 0px'

type Status = 'idle' | 'loading' | 'ready' | 'failed'

/**
 * The video of an X post card with "Autoplay" on. It is muted, looping and inline, plays
 * only while at least half of it is in view, pauses when it leaves and resumes when it
 * returns, and never plays under `prefers-reduced-motion: reduce` (the poster stays).
 * It has native controls so the reader can unmute or pause, and it sits above the card's
 * link, so tapping it does not open the post.
 *
 * X's video host answers 403 to a request that carries another site's Referer, and a
 * <video> cannot be told to leave it out (`referrerpolicy` is ignored on media elements).
 * So the file is fetched with `referrerPolicy: 'no-referrer'` (the host allows that
 * cross-origin read) and played from a blob address. If that fails, or the player
 * errors, the card falls back to the poster with its duration pill and the normal link.
 */
export function TweetVideo({
  src,
  poster,
  width,
  height,
  label,
  pill = null,
}: {
  src: string
  poster: string
  width: number
  height: number
  label: string
  pill?: string | null
}) {
  const ref = useRef<HTMLVideoElement>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [blobUrl, setBlobUrl] = useState<string | null>(null)

  // Download the file once it is near the screen.
  useEffect(() => {
    const video = ref.current
    if (!video) return
    let objectUrl: string | null = null
    const controller = new AbortController()
    const load = async () => {
      setStatus('loading')
      try {
        const blob = await fetchVideoBlob(src, controller.signal)
        objectUrl = URL.createObjectURL(blob)
        setBlobUrl(objectUrl)
      } catch {
        if (!controller.signal.aborted) setStatus('failed')
      }
    }
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        near.disconnect()
        void load()
      },
      { rootMargin: PRELOAD_MARGIN },
    )
    near.observe(video)
    return () => {
      near.disconnect()
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [src])

  // Play and pause with visibility once the file is there.
  useEffect(() => {
    const video = ref.current
    if (!video || !blobUrl) return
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
    const onCanPlay = () => setStatus('ready')
    const onError = () => setStatus('failed')
    observer.observe(video)
    reduce.addEventListener('change', sync)
    video.addEventListener('pause', onPause)
    video.addEventListener('play', onPlay)
    video.addEventListener('loadeddata', onCanPlay)
    video.addEventListener('error', onError)
    return () => {
      observer.disconnect()
      reduce.removeEventListener('change', sync)
      video.removeEventListener('pause', onPause)
      video.removeEventListener('play', onPlay)
      video.removeEventListener('loadeddata', onCanPlay)
      video.removeEventListener('error', onError)
    }
  }, [blobUrl])

  return <TweetVideoView ref={ref} status={status} blobUrl={blobUrl} src={src} poster={poster} width={width} height={height} label={label} pill={pill} />
}

/** What the player looks like in each state; pure, so it renders without a browser. */
export function TweetVideoView({
  ref,
  status,
  blobUrl,
  src,
  poster,
  width,
  height,
  label,
  pill,
}: {
  ref?: Ref<HTMLVideoElement>
  status: Status
  blobUrl: string | null
  src: string
  poster: string
  width: number
  height: number
  label: string
  pill: string | null
}) {
  // The poster and the card link stay as they are, with the pill a plain card shows.
  if (status === 'failed') {
    return pill ? (
      <span className="absolute bottom-3 left-3 rounded bg-black/75 px-1.5 py-0.5 text-[13px] leading-4 font-bold text-white">{pill}</span>
    ) : null
  }

  return (
    <video
      ref={ref}
      src={blobUrl ?? undefined}
      data-src={src}
      poster={poster}
      width={width}
      height={height}
      muted
      loop
      playsInline
      controls={status === 'ready'}
      preload="auto"
      aria-label={label}
      data-autoplay="in-view"
      data-status={status}
      // Until the file is there it is only the poster, so a tap still reaches the card link.
      className={`absolute inset-0 z-20 size-full bg-[#16181c] object-contain ${status === 'ready' ? '' : 'pointer-events-none'}`}
    />
  )
}
