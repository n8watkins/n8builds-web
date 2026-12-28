'use client'

import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { FiPause, FiPlay, FiRotateCcw, FiSend } from 'react-icons/fi'
import { SCRIBE_SAMPLE } from '@/data/scribe-page'
import SoundFile from './SoundFile'
import { serifHeading } from './theme'
import VoiceControls from './VoiceControls'

/** The hero's Play sample asks this block to play (PlaySampleButton). */
export const PLAY_SAMPLE_EVENT = 'scribe:play-sample'

/** Voice paste's row in the feature list asks this block to paste the recording (HoverFeatures). */
export const VOICE_SAMPLE_EVENT = 'scribe:voice-sample'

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

export type SamplePhase = 'ready' | 'listening' | 'paused' | 'pasted'

/**
 * "What you said / What Scribe pastes" (Scribe's page), to play with
 * rather than read (owner, 2026-12-20): press play and the sample's words light
 * up as they are spoken, while a mock message box listens; when the clip ends,
 * the clean text Whisper made of it lands in the box, the way Scribe pastes at
 * your cursor. The only words around it are the sample's one-line label. The
 * audio loads only when asked for (preload none) and never plays by itself.
 *
 * With `voicePaste` (owner, 2026-12-27) it can be played the other way too: a
 * tap of Shift turns Scribe's pill green (VoiceControls), and the recording
 * lands as a sound file to play (SoundFile), as Scribe pastes your voice.
 */
export default function SaidAndPasted({ voicePaste = false }: { voicePaste?: boolean }) {
  const audio = useRef<HTMLAudioElement>(null)
  const [phase, setPhase] = useState<SamplePhase>('ready')
  const [at, setAt] = useState(0)
  // What the end of the sample pastes: the text, or the recording itself.
  const [asVoice, setAsVoice] = useState(false)

  useEffect(() => {
    const el = audio.current
    if (!el) return
    let frame = 0
    const tick = () => {
      setAt(el.currentTime)
      frame = requestAnimationFrame(tick)
    }
    const onPlay = () => {
      setPhase('listening')
      frame = requestAnimationFrame(tick)
    }
    const onPause = () => {
      cancelAnimationFrame(frame)
      setAt(el.currentTime)
      if (!el.ended) setPhase('paused')
    }
    const onEnded = () => {
      cancelAnimationFrame(frame)
      setAt(SCRIBE_SAMPLE.seconds)
      setPhase('pasted')
    }
    const onAsk = () => {
      el.currentTime = 0
      void el.play()
    }
    el.addEventListener('play', onPlay)
    el.addEventListener('pause', onPause)
    el.addEventListener('ended', onEnded)
    window.addEventListener(PLAY_SAMPLE_EVENT, onAsk)
    return () => {
      cancelAnimationFrame(frame)
      el.removeEventListener('play', onPlay)
      el.removeEventListener('pause', onPause)
      el.removeEventListener('ended', onEnded)
      window.removeEventListener(PLAY_SAMPLE_EVENT, onAsk)
    }
  }, [])

  /** Shift changes what the end pastes. As in Scribe, it changes nothing that has landed: the sample starts over. */
  const choose = (voice: boolean) => {
    setAsVoice(voice)
    if (phase !== 'pasted') return
    if (audio.current) audio.current.currentTime = 0
    setAt(0)
    setPhase('ready')
  }
  const askedForVoice = useEffectEvent(() => {
    if (!asVoice) choose(true)
  })
  useEffect(() => {
    if (!voicePaste) return
    const onAsk = () => askedForVoice()
    window.addEventListener(VOICE_SAMPLE_EVENT, onAsk)
    return () => window.removeEventListener(VOICE_SAMPLE_EVENT, onAsk)
  }, [voicePaste])

  const playing = phase === 'listening'
  const toggle = () => {
    const el = audio.current
    if (!el) return
    if (el.paused) {
      if (phase === 'pasted' || el.ended) el.currentTime = 0
      void el.play()
    } else el.pause()
  }

  const progress = Math.min(at / SCRIBE_SAMPLE.seconds, 1)
  const fresh = phase === 'ready'
  const landed = phase === 'pasted'
  const file = landed && asVoice

  return (
    <section
      id="said"
      aria-label="What you said, and what Scribe pastes"
      // On a phone the Shift key takes room: closer to the header, the file still lands on the screen.
      className={voicePaste ? 'scroll-mt-16 md:scroll-mt-28' : 'scroll-mt-28'}
      data-said-pasted
      data-phase={phase}
    >
      <div className={`grid md:grid-cols-2 md:gap-16 xl:gap-24 ${voicePaste ? 'gap-11' : 'gap-14'}`}>
        {/* What you said: the clip, with its words lighting up as they are spoken */}
        <div>
          <h2 className={`${serifHeading} text-[2.6rem] leading-none sm:text-6xl`}>
            What you <em className="text-scribe-accent">said.</em>
          </h2>
          <div className="mt-8 flex items-center gap-4">
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? 'Pause the sample' : phase === 'pasted' ? 'Play the sample again' : 'Play the sample'}
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-scribe-paper text-[#0A0D14] shadow-[0_0_0_6px_rgba(142,162,255,0.12)] transition-colors hover:bg-scribe-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-scribe-accent"
              data-sample-toggle
            >
              {playing ? (
                <FiPause aria-hidden className="h-5 w-5" />
              ) : phase === 'pasted' ? (
                <FiRotateCcw aria-hidden className="h-5 w-5" />
              ) : (
                <FiPlay aria-hidden className="ml-0.5 h-5 w-5" />
              )}
            </button>
            <div aria-hidden className="flex h-10 min-w-0 flex-1 items-center gap-[2px]">
              {WAVE.map((h, i) => (
                <span
                  key={i}
                  className={`w-full rounded-full ${i / BARS < progress ? 'bg-scribe-accent' : 'bg-scribe-paper/45'}`}
                  style={{ height: `${Math.round(h * 100)}%` }}
                />
              ))}
            </div>
            <p className="shrink-0 font-mono text-xs text-scribe-quiet tabular-nums">
              {time(at)} / {time(SCRIBE_SAMPLE.seconds)}
            </p>
          </div>
          <audio ref={audio} src={SCRIBE_SAMPLE.src} preload="none" />
          <blockquote className="mt-7 text-xl leading-[1.55] text-pretty text-scribe-paper sm:text-[1.4rem]" data-said-words>
            “
            {SCRIBE_SAMPLE.said.map((w, i) => {
              const lit = fresh || at >= w.start
              return (
                <span key={i}>
                  <span
                    className={`transition-colors duration-150 motion-reduce:transition-none ${w.filler ? 'text-scribe-accent/80 line-through decoration-scribe-accent/50' : lit ? 'text-scribe-paper' : 'text-scribe-paper/35'}`}
                  >
                    {i === SCRIBE_SAMPLE.said.length - 1 ? `${w.text}”` : w.text}
                  </span>
                  {i < SCRIBE_SAMPLE.said.length - 1 ? ' ' : ''}
                </span>
              )
            })}
          </blockquote>
          <p className="mt-5 text-sm text-scribe-quiet">{SCRIBE_SAMPLE.label}</p>
          {voicePaste ? (
            <VoiceControls
              phase={phase}
              at={at}
              level={WAVE[Math.min(Math.floor(progress * BARS), BARS - 1)]}
              asVoice={asVoice}
              onTap={() => choose(!asVoice)}
            />
          ) : null}
        </div>

        {/* What Scribe pastes: a mock message box the clean text lands in when the clip ends */}
        <div>
          <h2 className={`${serifHeading} text-[2.6rem] leading-none sm:text-6xl`}>
            What Scribe <em className="text-scribe-accent">pastes.</em>
          </h2>
          <div
            className={`mt-8 rounded-2xl border bg-scribe-paper/[0.03] p-4 transition-colors duration-500 motion-reduce:transition-none sm:p-5 ${
              phase === 'pasted' ? 'border-scribe-accent/45' : 'border-scribe-paper/12'
            }`}
            data-message-box
          >
            <div className="flex items-center justify-between gap-3 font-mono text-[0.7rem] tracking-wider text-scribe-quiet uppercase">
              <span>Message</span>
              {phase === 'listening' ? (
                <span className="flex items-center gap-1.5 text-scribe-accent" data-listening>
                  <span aria-hidden className="h-1.5 w-1.5 animate-pulse rounded-full bg-scribe-accent motion-reduce:animate-none" />
                  Scribe is listening
                </span>
              ) : phase === 'pasted' ? (
                <span className="text-scribe-accent">Pasted by Scribe</span>
              ) : null}
            </div>
            {file ? (
              <div className="mt-3 min-h-[6.5rem]">
                <SoundFile length={time(SCRIBE_SAMPLE.seconds)} />
              </div>
            ) : null}
            <p className={file ? 'sr-only' : 'mt-3 min-h-[6.5rem] text-lg leading-relaxed text-pretty sm:text-xl'} aria-live="polite" data-pasted>
              {file ? (
                `Pasted a sound file: ${SCRIBE_SAMPLE.file}`
              ) : landed ? (
                <span className="block text-scribe-paper transition-[opacity,translate] duration-500 starting:translate-y-1.5 starting:opacity-0 motion-reduce:transition-none">
                  {/* It lands as a paste does: all at once, with a short settle (@starting-style). */}
                  {SCRIBE_SAMPLE.pasted}
                  <span aria-hidden className="ml-0.5 inline-block h-[1.1em] w-[2px] translate-y-[0.2em] animate-pulse bg-scribe-accent motion-reduce:animate-none" />
                </span>
              ) : (
                <span className="text-scribe-paper/35">
                  {phase === 'listening'
                    ? 'Talking…'
                    : phase === 'paused'
                      ? 'Paused. Press play to finish.'
                      : `Press play. The ${asVoice ? 'recording' : 'text'} lands here when you stop talking.`}
                </span>
              )}
            </p>
            <div className="mt-3 flex justify-end">
              <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-full bg-scribe-paper/[0.06] text-scribe-paper/60">
                <FiSend className="h-4 w-4" />
              </span>
            </div>
          </div>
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
