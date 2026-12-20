'use client'

import { useEffect, useRef, useState } from 'react'
import { FiCheck, FiCopy, FiPause, FiPlay } from 'react-icons/fi'
import { SCRIBE_SAMPLE } from '@/data/scribe-page'
import { serifHeading } from './theme'

/** The hero's Play sample asks this block to play (PlaySampleButton). */
export const PLAY_SAMPLE_EVENT = 'scribe:play-sample'

const time = (s: number) => `0:${String(Math.floor(s)).padStart(2, '0')}`

/** Bars for the clip's wave: tall where a word is spoken, low in the pauses, from the words' own timings. */
const BARS = 56
const WAVE = Array.from({ length: BARS }, (_, i) => {
  const t = ((i + 0.5) / BARS) * SCRIBE_SAMPLE.seconds
  const word = SCRIBE_SAMPLE.said.find((w) => t >= w.start - 0.04 && t <= w.end + 0.04)
  // A steady, made-up texture inside each word, so the wave reads as speech and never changes between renders.
  const texture = 0.55 + 0.45 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6))
  return word ? (word.filler ? 0.45 : 1) * texture : 0.12
})

/**
 * "What you said / What Scribe pastes" (Scribe's preview page): a short sample
 * clip whose words light up as it plays, beside the text Whisper made of it.
 * One idea: you talk loosely, it pastes clean text. Open on the page, with no
 * boxes (owner, 2026-12-16: Cantrip's look). The audio loads only when asked
 * for (preload none) and never plays by itself.
 */
export default function SaidAndPasted() {
  const audio = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [at, setAt] = useState(0)
  const [heard, setHeard] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const el = audio.current
    if (!el) return
    let frame = 0
    const tick = () => {
      setAt(el.currentTime)
      frame = requestAnimationFrame(tick)
    }
    const onPlay = () => {
      setPlaying(true)
      setHeard(true)
      frame = requestAnimationFrame(tick)
    }
    const onStop = () => {
      setPlaying(false)
      cancelAnimationFrame(frame)
      setAt(el.currentTime)
    }
    const onEnded = () => {
      onStop()
      setAt(SCRIBE_SAMPLE.seconds)
    }
    const onAsk = () => {
      el.currentTime = 0
      void el.play()
    }
    el.addEventListener('play', onPlay)
    el.addEventListener('pause', onStop)
    el.addEventListener('ended', onEnded)
    window.addEventListener(PLAY_SAMPLE_EVENT, onAsk)
    return () => {
      cancelAnimationFrame(frame)
      el.removeEventListener('play', onPlay)
      el.removeEventListener('pause', onStop)
      el.removeEventListener('ended', onEnded)
      window.removeEventListener(PLAY_SAMPLE_EVENT, onAsk)
    }
  }, [])

  const toggle = () => {
    const el = audio.current
    if (!el) return
    if (el.paused) {
      if (el.ended || el.currentTime >= SCRIBE_SAMPLE.seconds - 0.05) el.currentTime = 0
      void el.play()
    } else el.pause()
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(SCRIBE_SAMPLE.pasted)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      // No clipboard (an insecure page or a refused permission): the text is on the page to select.
    }
  }

  const progress = Math.min(at / SCRIBE_SAMPLE.seconds, 1)
  // The pasted text fades in once the clip has been heard to the end, and shows straight away before any play.
  const done = !heard || (!playing && at >= SCRIBE_SAMPLE.seconds - 0.05)

  return (
    <section id="said" aria-label="What you said, and what Scribe pastes" className="scroll-mt-28" data-said-pasted>
      <div className="grid gap-14 md:grid-cols-2 md:gap-16 xl:gap-24">
        {/* What you said */}
        <div>
          <h2 className={`${serifHeading} text-[2.6rem] leading-none sm:text-6xl`}>
            What you <em className="text-[#8EA2FF]">said.</em>
          </h2>
          <div className="mt-7 flex items-center gap-4">
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? 'Pause the sample' : 'Play the sample'}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#ECE8DE] text-[#0A0D14] transition-colors hover:bg-[#8EA2FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8EA2FF]"
              data-sample-toggle
            >
              {playing ? <FiPause aria-hidden className="h-4 w-4" /> : <FiPlay aria-hidden className="ml-0.5 h-4 w-4" />}
            </button>
            <div aria-hidden className="flex h-9 min-w-0 flex-1 items-center gap-[2px]">
              {WAVE.map((h, i) => (
                <span
                  key={i}
                  className={`w-full rounded-full ${i / BARS < progress ? 'bg-[#8EA2FF]' : 'bg-[#ECE8DE]/55'}`}
                  style={{ height: `${Math.round(h * 100)}%` }}
                />
              ))}
            </div>
            <p className="shrink-0 font-mono text-xs text-[#9C988E] tabular-nums">
              {time(at)} / {time(SCRIBE_SAMPLE.seconds)}
            </p>
          </div>
          <audio ref={audio} src={SCRIBE_SAMPLE.src} preload="none" />
          <blockquote className="mt-7 text-xl leading-[1.55] text-pretty text-[#ECE8DE] sm:text-[1.4rem]" data-said-words>
            “
            {SCRIBE_SAMPLE.said.map((w, i) => {
              const lit = !heard || at >= w.start
              return (
                <span key={i}>
                  <span className={`transition-colors duration-150 motion-reduce:transition-none ${w.filler ? 'text-[#8EA2FF]/80' : lit ? 'text-[#ECE8DE]' : 'text-[#ECE8DE]/40'}`}>
                    {i === SCRIBE_SAMPLE.said.length - 1 ? `${w.text}”` : w.text}
                  </span>
                  {i < SCRIBE_SAMPLE.said.length - 1 ? ' ' : ''}
                </span>
              )
            })}
          </blockquote>
          <p className="mt-6 text-sm text-[#9C988E]">{SCRIBE_SAMPLE.label}</p>
        </div>

        {/* What Scribe pastes */}
        <div>
          <h2 className={`${serifHeading} text-[2.6rem] leading-none sm:text-6xl`}>
            What Scribe <em className="text-[#8EA2FF]">pastes.</em>
          </h2>
          <p
            className={`mt-7 text-xl leading-[1.55] text-pretty text-[#ECE8DE] transition-opacity duration-300 motion-reduce:transition-none sm:text-[1.4rem] md:mt-[5.5rem] ${done ? 'opacity-100' : 'opacity-25'}`}
            aria-live="polite"
            data-pasted
          >
            {SCRIBE_SAMPLE.pasted}
          </p>
          <button
            type="button"
            onClick={copy}
            className="mt-5 inline-flex items-center gap-1.5 rounded-full py-1 text-sm font-semibold text-[#ECE8DE] transition-colors hover:text-[#8EA2FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8EA2FF]"
          >
            {copied ? <FiCheck aria-hidden className="h-3.5 w-3.5" /> : <FiCopy aria-hidden className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy text'}
          </button>
          <p className="mt-6 text-sm text-[#9C988E]">{SCRIBE_SAMPLE.how}</p>
        </div>
      </div>
    </section>
  )
}

/** The hero's second button: plays the sample and brings it into view. */
export function PlaySampleButton({ className }: { className: string }) {
  return (
    <a href="#said" onClick={() => window.dispatchEvent(new Event(PLAY_SAMPLE_EVENT))} className={className} data-play-sample>
      <FiPlay aria-hidden className="h-3.5 w-3.5" />
      Play sample
    </a>
  )
}
