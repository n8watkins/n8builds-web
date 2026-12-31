'use client'
import { useEffect, useRef, useState } from 'react'
import { usePageVisible } from '@/hooks/usePageVisible'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { latestEntry } from '@/lib/intersection'

export interface UpdateClipFiles {
  /** AV1. */
  webm: string
  /** H.264, for browsers without AV1. */
  mp4: string
  /** A smaller H.264 for a phone, offered first there: every phone plays it in hardware. */
  phone: string
}

/** Tailwind's `md`: from here the updates are cards side by side. */
const PHONE = '(max-width: 767.98px)'

const savesData = () => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true

/**
 * A silent, looping clip of a game being played, laid over its picture (its own first frame, so
 * nothing jumps when it starts). It loads nothing until it is on screen, and plays only while it is
 * and the tab is in front. With reduced motion or a data saver the picture stays.
 */
export default function UpdateClip({ files, label }: { files: UpdateClipFiles; label: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [inView, setInView] = useState(false)
  const [started, setStarted] = useState(false)
  const reduced = usePrefersReducedMotion()
  const visible = usePageVisible()

  useEffect(() => {
    const video = ref.current
    if (!video || savesData()) return
    const observer = new IntersectionObserver((entries) => setInView(latestEntry(entries).isIntersecting), { threshold: 0.2 })
    observer.observe(video)
    return () => observer.disconnect()
  }, [])

  const playing = inView && visible && !reduced
  // The sources go in only once it first plays: Safari ignores preload="none".
  if (playing && !started) setStarted(true)
  const loaded = useRef(false)
  useEffect(() => {
    const video = ref.current
    if (!video || !started) return
    if (!loaded.current) {
      loaded.current = true
      video.load()
    }
    if (playing) {
      // React leaves `muted` off the server's HTML; the property is what counts.
      video.muted = true
      // A browser may refuse (a phone saving power); the picture stays, which is fine.
      video.play().catch(() => {})
    } else video.pause()
  }, [playing, started])

  return (
    <video ref={ref} data-update-clip aria-label={label} muted loop playsInline preload="none" disablePictureInPicture className="absolute inset-0 size-full object-cover">
      {started && <source src={files.phone} type="video/mp4" media={PHONE} />}
      {started && <source src={files.webm} type='video/webm; codecs="av01.0.05M.08"' />}
      {started && <source src={files.mp4} type="video/mp4" />}
    </video>
  )
}
