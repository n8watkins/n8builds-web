'use client'

import { useRef } from 'react'
import { FiCheck } from 'react-icons/fi'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import type { SamplePhase } from './SaidAndPasted'
import { THEME, focusRing } from './theme'
import { useShiftTap } from './useShiftTap'

const BARS = 15

/** The pill's level bars, 0.14 to 1 like the app's: tall while a word is spoken, small in a pause or before the sample plays. */
function bars(level: number, at: number, still: boolean): number[] {
  return Array.from({ length: BARS }, (_, i) => {
    const center = 0.45 + 0.55 * (1 - Math.abs(i - 7) / 7)
    if (still) return 0.14 + 0.36 * center
    const ripple = 0.6 + 0.4 * Math.sin(at * 11 + i * 1.7)
    return Math.max(0.14, Math.min(1, 0.14 + 0.86 * center * level * ripple))
  })
}

/** Each fits one line on a phone, so the message box under it stays near. */
const HINT = {
  text: 'Tap Shift while it plays to paste the recording.',
  voice: 'Green pastes the recording. Tap again for text.',
  textDone: 'The text landed. Tap Shift for the recording.',
  voiceDone: 'The recording landed. Tap Shift for the text.',
}

/**
 * Scribe's pill and a Shift key, under the sample on Scribe's page (owner,
 * 2026-12-27): a tap of Shift, on the page or on the keyboard, turns the pill
 * green, and the recording is pasted instead of the text, as in Scribe. The
 * pill is drawn after the app's own (native/ui/pill.slint): amber bars, or
 * green ones and "Voice"; then what became of it.
 *
 * The keyboard's Shift counts while the sample plays, or with the focus in
 * this block (useShiftTap: it only listens, and only to Shift by itself).
 */
export default function VoiceControls({
  phase,
  at,
  level,
  asVoice,
  onTap,
}: {
  phase: SamplePhase
  at: number
  /** How loud the sample is now, 0 to 1. */
  level: number
  asVoice: boolean
  onTap: () => void
}) {
  const still = usePrefersReducedMotion()
  const root = useRef<HTMLDivElement>(null)
  const down = useShiftTap(
    () => phase === 'listening' || !!root.current?.closest('[data-said-pasted]')?.contains(document.activeElement),
    onTap,
  )
  const done = phase === 'pasted'
  const tint = asVoice ? 'text-(--scribe-voice)' : 'text-(--scribe-pill)'

  return (
    <div ref={root} className={`mt-6 border-t ${THEME.line} pt-5`} data-voice-controls>
      <div className="flex items-center gap-4">
        {/* The pill is a picture: the key's pressed state and the line under it say the same in words. */}
        <div
          aria-hidden
          className={`flex h-12 w-[9.25rem] shrink-0 items-center rounded-full border bg-(--scribe-pill-ground) px-3.5 transition-colors duration-150 motion-reduce:transition-none ${
            asVoice ? 'border-(--scribe-voice)/45' : 'border-(--scribe-pill)/30'
          }`}
          data-pill={done ? (asVoice ? 'sent' : 'transcribed') : asVoice ? 'voice' : 'text'}
        >
          {done ? (
            <span className="flex w-full items-center justify-center gap-1.5 text-xs font-semibold whitespace-nowrap text-scribe-paper">
              <FiCheck className="h-3.5 w-3.5 text-(--scribe-voice)" />
              {asVoice ? 'Sent your voice' : 'Transcribed'}
            </span>
          ) : (
            <span className={`flex w-full items-center gap-2 ${tint}`}>
              <span className="flex h-7 min-w-0 flex-1 items-center justify-between">
                {bars(phase === 'listening' ? level : 0, at, still).map((h, i) => (
                  <span key={i} className="h-7 w-[3px] rounded-full bg-current" style={{ transform: `scaleY(${h.toFixed(3)})` }} />
                ))}
              </span>
              {asVoice ? <span className="text-xs font-semibold">Voice</span> : null}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onTap}
          aria-pressed={asVoice}
          className={`inline-flex h-12 min-w-28 touch-manipulation items-center justify-center gap-2 rounded-lg border px-4 text-[0.95rem] font-semibold transition-[translate,box-shadow,color,border-color] duration-100 select-none [-webkit-tap-highlight-color:transparent] active:translate-y-[3px] active:shadow-none motion-reduce:transition-none ${focusRing} ${
            down ? 'translate-y-[3px] shadow-none' : 'shadow-[0_3px_0_0_rgba(236,232,222,0.16)]'
          } ${
            asVoice
              ? 'border-(--scribe-voice)/50 bg-(--scribe-voice)/10 text-(--scribe-voice)'
              : 'border-scribe-paper/20 bg-scribe-paper/[0.05] text-scribe-paper hover:border-scribe-paper/35'
          }`}
          data-shift-key
        >
          <span aria-hidden>⇧</span>
          Shift
          <span className="sr-only">: paste the recording instead of the text</span>
        </button>
      </div>
      {/* Read out when Shift changes it. Once something has landed, the message box says that itself. */}
      <p className={`mt-4 min-h-10 text-sm leading-5 text-pretty min-[375px]:min-h-5 ${THEME.quiet}`} aria-live={done ? 'off' : 'polite'} data-voice-hint>
        {done ? (asVoice ? HINT.voiceDone : HINT.textDone) : asVoice ? HINT.voice : HINT.text}
      </p>
    </div>
  )
}
