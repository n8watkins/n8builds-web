'use client'

import { useEffect, useRef, useState } from 'react'
import { YOUTUBE_LISTENING, youTubeCommand, youTubePlayerState } from '@/lib/youtube'

const ORIGIN = 'https://www.youtube-nocookie.com'
// A video counts as in view once half of it is on screen.
const IN_VIEW = 0.5
// The player ignores commands until it is ready, so a command is repeated until the player reports the state.
const RETRY_MS = 600
const MAX_TRIES = 25

/**
 * An autoplaying YouTube video that plays only while it is in view: it starts when half
 * of it is visible, pauses when it leaves and resumes when it returns. It is driven with
 * YouTube's postMessage commands (`enablejsapi=1`), so no YouTube script tag is loaded
 * and the CSP stays as it is. It stays muted, inline and looping, and does not play at
 * all under `prefers-reduced-motion: reduce`.
 */
export function AutoplayYouTube({ src, title }: { src: string; title: string }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const [state, setState] = useState<'idle' | 'playing' | 'paused'>('idle')

  useEffect(() => {
    const iframe = frame.current
    if (!iframe) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    let inView = false
    let reported: number | null = null
    let timer: ReturnType<typeof setInterval> | undefined

    const post = (message: string) => iframe.contentWindow?.postMessage(message, ORIGIN)
    const wantPlay = () => inView && !reduce.matches

    const sync = () => {
      clearInterval(timer)
      const done = () => (wantPlay() ? reported === 1 : reported !== 1)
      if (done()) return
      let tries = 0
      const send = () => {
        if (done() || ++tries > MAX_TRIES) return clearInterval(timer)
        post(youTubeCommand(wantPlay() ? 'playVideo' : 'pauseVideo'))
      }
      send()
      timer = setInterval(send, RETRY_MS)
    }

    const onMessage = (e: MessageEvent) => {
      if (e.origin !== ORIGIN || e.source !== iframe.contentWindow) return
      const s = youTubePlayerState(e.data)
      if (s === null) return
      reported = s
      setState(s === 1 ? 'playing' : s === 2 || s === -1 || s === 0 || s === 5 ? 'paused' : 'idle')
      if (s === 0 && wantPlay()) post(youTubeCommand('playVideo'))
    }
    const onLoad = () => {
      post(YOUTUBE_LISTENING)
      sync()
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting && entry.intersectionRatio >= IN_VIEW
        sync()
      },
      { threshold: [0, IN_VIEW, 1] },
    )
    observer.observe(iframe)
    window.addEventListener('message', onMessage)
    reduce.addEventListener('change', sync)
    iframe.addEventListener('load', onLoad)
    // The frame may have loaded before hydration, so its load event was missed: the retries cover that.
    onLoad()
    return () => {
      clearInterval(timer)
      observer.disconnect()
      window.removeEventListener('message', onMessage)
      reduce.removeEventListener('change', sync)
      iframe.removeEventListener('load', onLoad)
    }
  }, [])

  return (
    <iframe
      ref={frame}
      src={src}
      title={title}
      loading="lazy"
      data-autoplay="in-view"
      data-player={state}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      referrerPolicy="strict-origin-when-cross-origin"
      allowFullScreen
      className="h-full w-full border-0"
    />
  )
}
