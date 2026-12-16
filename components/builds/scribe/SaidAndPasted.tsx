'use client'

import { useEffect, useRef, useState } from 'react'
import { FiPause, FiPlay } from 'react-icons/fi'
import { SCRIBE_SAMPLE } from '@/data/scribe-page'

/** The hero's Play sample asks this block to play (PlaySampleButton). */
export const PLAY_SAMPLE_EVENT = 'scribe:play-sample'

const time = (s: number) => `0:${String(Math.floor(s)).padStart(2, '0')}`

/**
 * "What you said / What Scribe pastes" (Scribe's preview page): a short sample
 * clip whose words light up as it plays, beside the text Whisper made of it.
 * One idea: you talk loosely, it pastes clean text. The audio loads only when
 * asked for (preload none), and never plays by itself.
 */
export default function SaidAndPasted() {
  const audio = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [at, setAt] = useState(0)
  const [heard, setHeard] = useState(false)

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

  const progress = Math.min(at / SCRIBE_SAMPLE.seconds, 1)
  // The pasted text shows once the clip has been heard to the end, or straight away without JavaScript.
  const done = !heard || (!playing && at >= SCRIBE_SAMPLE.seconds - 0.05)

  return (
    <section id="said" aria-labelledby="said-heading" className="scroll-mt-28" data-said-pasted>
      <div className="grid gap-4 md:grid-cols-2 md:gap-5">
        {/* What you said */}
        <div className="rounded-3xl border border-white/8 bg-white/[0.025] p-5 sm:p-7">
          <h2 id="said-heading" className="font-mono text-[0.7rem] font-semibold tracking-[0.18em] text-slate-400 uppercase">
            What you said
          </h2>
          <div className="mt-5 flex items-center gap-4">
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? 'Pause the sample' : 'Play the sample'}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-100 text-darkBlue transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 motion-reduce:transition-none"
              data-sample-toggle
            >
              {playing ? <FiPause aria-hidden className="h-5 w-5" /> : <FiPlay aria-hidden className="ml-0.5 h-5 w-5" />}
            </button>
            <div className="min-w-0 flex-1">
              <div className="h-1 overflow-hidden rounded-full bg-white/10" aria-hidden>
                <div className="h-full rounded-full bg-cyan-300" style={{ width: `${progress * 100}%` }} />
              </div>
              <p className="mt-1.5 font-mono text-xs text-slate-400 tabular-nums">
                {time(at)} / {time(SCRIBE_SAMPLE.seconds)}
              </p>
            </div>
          </div>
          <audio ref={audio} src={SCRIBE_SAMPLE.src} preload="none" />
          <blockquote className="mt-6 text-xl leading-relaxed text-pretty sm:text-2xl" data-said-words>
            {SCRIBE_SAMPLE.said.map((w, i) => {
              const lit = heard && at >= w.start
              return (
                <span key={i}>
                  <span
                    className={`transition-colors duration-150 motion-reduce:transition-none ${
                      w.filler ? 'text-amber-200/80 italic' : lit || !heard ? 'text-slate-100' : 'text-slate-500'
                    } ${heard && !lit ? 'opacity-60' : ''}`}
                  >
                    {w.text}
                  </span>{' '}
                </span>
              )
            })}
          </blockquote>
          <p className="mt-5 text-xs leading-snug text-slate-400">{SCRIBE_SAMPLE.label}</p>
        </div>

        {/* What Scribe pastes */}
        <div className="flex flex-col rounded-3xl border border-cyan-300/15 bg-linear-to-br from-cyan-400/[0.07] to-blue-600/[0.05] p-5 sm:p-7">
          <h2 className="font-mono text-[0.7rem] font-semibold tracking-[0.18em] text-cyan-300 uppercase">What Scribe pastes</h2>
          <p
            className={`mt-5 text-xl leading-relaxed font-medium text-pretty text-slate-50 transition-opacity duration-300 motion-reduce:transition-none sm:text-2xl md:mt-[4.25rem] ${done ? 'opacity-100' : 'opacity-25'}`}
            aria-live="polite"
            data-pasted
          >
            {SCRIBE_SAMPLE.pasted}
          </p>
          <p className="mt-auto pt-5 text-xs leading-snug text-slate-400">{SCRIBE_SAMPLE.how}</p>
        </div>
      </div>
    </section>
  )
}

/** The hero's second button: plays the sample and brings it into view. */
export function PlaySampleButton({ className }: { className: string }) {
  return (
    <a
      href="#said"
      onClick={() => window.dispatchEvent(new Event(PLAY_SAMPLE_EVENT))}
      className={className}
      data-play-sample
    >
      <FiPlay aria-hidden className="h-4 w-4" />
      Play sample
    </a>
  )
}
