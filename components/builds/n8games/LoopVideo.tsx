'use client'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { preload } from 'react-dom'
import { LuPause, LuPlay } from 'react-icons/lu'
import styles from './n8games.module.css'

export interface LoopClip {
  webm: string
  mp4: string
  poster: string
  width: number
  height: number
  /** A smaller encode for narrow screens, picked by the <source> media query. */
  phone?: { webm: string; mp4: string }
}

/** Where the phone encode takes over (the page's own phone width). */
const PHONE = '(max-width: 619px)'

/**
 * A silent looping clip of a game being played (the site's clip rules, as for
 * Scribe's tour): VP9 WebM first, H.264 MP4 after it, the first frame as the
 * poster so nothing jumps, muted and inline. It loads nothing until it is on
 * screen, plays only while it is (and the tab is in front), and has a Pause
 * button. Under reduced motion it never plays by itself: it shows its still
 * with a Play button, and plays only when asked.
 *
 * `controls={false}` is a clip that just plays on a loop, with no button at
 * all (the n8games page's "The real room", owner 2026-11-30). Under reduced
 * motion it shows its still and never plays.
 *
 * `priority` (above the fold) preloads the poster from the page's <head> at high
 * priority, so it is the first thing in the frame. `media` is for a clip the
 * page shows only at some widths (the n8games hero's wide and tall crops): its
 * poster is preloaded only where the query matches, and is drawn as the
 * video's background instead of `poster`, since a browser fetches a poster
 * even for a hidden video but never the background of one. Such a clip gets
 * its sources only once the query matches (WebKit fetches a hidden video's
 * source even with preload="none"), loads nothing until it plays, and a hidden
 * one never plays (it is never on screen).
 */
export default function LoopVideo({
  clip,
  alt,
  label,
  className,
  priority = false,
  media,
  frameClassName,
  frameStyle,
  caption,
  badge,
  controls = true,
}: {
  clip: LoopClip
  alt: string
  /** What the buttons call it: "Pause the clip of Cork & Bell". */
  label: string
  className?: string
  /** Above the fold: preload the poster, at high priority. */
  priority?: boolean
  /** The viewport query where the page shows this clip (breakpoints.ts); its CSS hides it elsewhere. */
  media?: string
  /**
   * The clip's own frame. With one, Pause sits under the frame beside the
   * caption, so it never covers the game's own buttons; without, it sits on
   * the clip's corner (inside the caller's frame).
   */
  frameClassName?: string
  frameStyle?: CSSProperties
  caption?: string
  /** Laid on the clip's corner, inside its frame (a tag such as "The real room"). */
  badge?: ReactNode
  /** Play and Pause buttons. Without them the clip just loops, and under reduced motion shows its still. */
  controls?: boolean
}) {
  // A <link rel="preload"> in the page's <head> (React hoists it there and keeps one per URL).
  if (priority) preload(clip.poster, { as: 'image', fetchPriority: 'high', ...(media && { media }) })
  const ref = useRef<HTMLVideoElement>(null)
  // `null` until the browser has said whether reduced motion is asked for.
  const [still, setStill] = useState<boolean | null>(null)
  const [playing, setPlaying] = useState(false)
  // A clip with `media` has no sources until the page shows it (some engines fetch a hidden
  // video's source even with preload="none"); once shown, it keeps them.
  const [shown, setShown] = useState(!media)
  // A choice made with the button wins over scrolling: paused stays paused.
  const chosen = useRef<'play' | 'pause' | null>(null)
  const seen = useRef(false)
  const syncRef = useRef<() => void>(() => {})

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setStill(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (!media) return
    const query = window.matchMedia(media)
    const update = () => setShown((was) => was || query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [media])

  useEffect(() => {
    const video = ref.current
    if (!video || still === null || !shown) return
    video.muted = true
    const wanted = () => seen.current && !document.hidden && (chosen.current === 'play' || (!still && chosen.current !== 'pause'))
    const sync = () => {
      if (wanted()) {
        video.play().catch(() => setPlaying(false))
      } else if (!video.paused) video.pause()
    }
    const onPlay = () => setPlaying(true)
    const onPause = () => setPlaying(false)
    video.addEventListener('play', onPlay)
    video.addEventListener('pause', onPause)
    const observer =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(
            (entries) => {
              seen.current = entries[entries.length - 1].isIntersecting
              sync()
            },
            { threshold: 0.2 },
          )
    if (observer) observer.observe(video)
    else {
      seen.current = true
      sync()
    }
    document.addEventListener('visibilitychange', sync)
    syncRef.current = sync
    return () => {
      observer?.disconnect()
      document.removeEventListener('visibilitychange', sync)
      video.removeEventListener('play', onPlay)
      video.removeEventListener('pause', onPause)
    }
  }, [still, shown])

  const toggle = () => {
    chosen.current = playing ? 'pause' : 'play'
    // A tap on Play means "now", even if the clip is only partly on screen.
    if (chosen.current === 'play') seen.current = true
    syncRef.current()
  }

  const name = playing ? `Pause the ${label}` : `Play the ${label}`
  const button = controls && (
    <button type="button" className={frameClassName ? styles.clipToggleBelow : styles.clipToggle} onClick={toggle} aria-label={name}>
      {playing ? <LuPause aria-hidden /> : <LuPlay aria-hidden />}
      <span aria-hidden>{playing ? 'Pause' : 'Play'}</span>
    </button>
  )
  const video = (
    <video
        ref={ref}
        className={media ? `${styles.clipVideo} ${styles.clipVideoStill}` : styles.clipVideo}
        style={media ? { backgroundImage: `url("${clip.poster}")` } : undefined}
        width={clip.width}
        height={clip.height}
        poster={media ? undefined : clip.poster}
        muted
        loop
        playsInline
        preload={priority && !media ? 'metadata' : 'none'}
        disablePictureInPicture
        aria-label={alt}
      >
        {shown && clip.phone && <source src={clip.phone.webm} type="video/webm" media={PHONE} />}
        {shown && clip.phone && <source src={clip.phone.mp4} type="video/mp4" media={PHONE} />}
        {shown && <source src={clip.webm} type="video/webm" />}
        {shown && <source src={clip.mp4} type="video/mp4" />}
    </video>
  )
  // Under reduced motion, before it has played: the still, with a big Play in the middle. The
  // other button is the one for the keyboard and screen readers; this is a bigger target for a tap.
  const bigPlay = controls && still && !playing && (
    <button type="button" className={styles.clipBigPlay} onClick={toggle} tabIndex={-1} aria-hidden="true">
      <LuPlay aria-hidden />
    </button>
  )
  const state = { 'data-playing': playing ? 'true' : 'false', 'data-still': still ? 'true' : 'false' }

  if (!frameClassName) {
    return (
      <div className={`${styles.clip} ${className ?? ''}`} {...state}>
        {video}
        {bigPlay}
        {button}
      </div>
    )
  }
  return (
    <div className={`${styles.clip} ${className ?? ''}`} {...state}>
      <div className={frameClassName} style={frameStyle}>
        {video}
        {bigPlay}
        {badge}
      </div>
      {(button || caption) && (
        <div className={styles.clipBar}>
          {button}
          {caption && <p className={styles.clipCaption}>{caption}</p>}
        </div>
      )}
    </div>
  )
}
