'use client'

import { useEffect, useRef, useState } from 'react'
import { FiPause, FiPlay } from 'react-icons/fi'
import { SCRIBE_SAMPLE } from '@/data/scribe-page'
import { focusRing } from './theme'

/**
 * The recording in the message box, as a chat shows a file you pasted: its
 * name, what it is, and a button to hear it. It plays the sample clip, with a
 * player of its own, which stops when the file leaves the box.
 */
export default function SoundFile({ length }: { length: string }) {
  const audio = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const el = audio.current
    return () => el?.pause()
  }, [])

  return (
    <div
      className="relative flex w-fit max-w-full items-center gap-3.5 overflow-hidden rounded-xl border border-scribe-paper/15 bg-scribe-paper/[0.05] p-3 pr-5 transition-[opacity,translate] duration-500 motion-reduce:transition-none starting:translate-y-1.5 starting:opacity-0"
      data-sound-file
    >
      <button
        type="button"
        onClick={() => {
          const el = audio.current
          if (el?.paused) void el.play()
          else el?.pause()
        }}
        aria-label={`${playing ? 'Pause' : 'Play'} ${SCRIBE_SAMPLE.file}`}
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-scribe-paper/10 text-scribe-paper transition-colors hover:bg-scribe-paper/20 ${focusRing}`}
      >
        {playing ? <FiPause aria-hidden className="h-4 w-4" /> : <FiPlay aria-hidden className="ml-0.5 h-4 w-4" />}
      </button>
      <span className="min-w-0">
        <span className="block text-[0.95rem] leading-snug font-semibold break-words text-scribe-paper">{SCRIBE_SAMPLE.file}</span>
        <span className="mt-0.5 block text-sm text-scribe-quiet">Sound file, {length}</span>
      </span>
      <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-(--scribe-voice)" style={{ scale: `${progress} 1` }} />
      <audio
        ref={audio}
        src={SCRIBE_SAMPLE.src}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false)
          setProgress(0)
        }}
        onTimeUpdate={(e) => setProgress(Math.min(e.currentTarget.currentTime / SCRIBE_SAMPLE.seconds, 1))}
      />
    </div>
  )
}
