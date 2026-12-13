'use client'

/**
 * The floating pill (native/ui/pill.slint, from app/src/PillApp.tsx and
 * pill.css) in its text layout, as a dictation plays: fifteen level bars and
 * the words as they are heard, then "Transcribing...", then "Transcribed"
 * with the text and Copy. The levels are made up from the demo's clock: no
 * microphone is used.
 */
import type { CSSProperties } from 'react'
import { LuCheck } from 'react-icons/lu'
import { liveWords, type Dictation, type PillColors } from './state'
import { SCRIPTS } from './data'

const BARS = 15

/** The bar heights at a moment of the recording (0.14 to 1, as the app's), loud while a phrase is said. */
export function levels(d: Dictation, still: boolean): number[] {
  const script = SCRIPTS[d.script]
  const last = script.phrases[script.phrases.length - 1].at
  const talking = d.t > 250 && d.t < last + 450
  return Array.from({ length: BARS }, (_, i) => {
    const centre = 0.45 + 0.55 * (1 - Math.abs(i - 7) / 7)
    if (still) return 0.14 + 0.36 * centre
    if (!talking) return 0.14 + 0.06 * Math.abs(Math.sin(d.t / 400 + i))
    const wave = (0.5 + 0.5 * Math.sin(d.t / 95 + i * 1.7)) * (0.55 + 0.45 * Math.sin(d.t / 260 + i * 0.6))
    return Math.max(0.14, Math.min(1, 0.14 + 0.86 * centre * wave))
  })
}

export function Pill({
  d,
  colors,
  reduced,
  copied,
  onStop,
  onCopy,
}: {
  d: Dictation
  colors: PillColors
  reduced: boolean
  copied: boolean
  onStop: () => void
  onCopy: () => void
}) {
  if (d.phase === 'idle') return null
  const style = { '--pill-bar': colors.bar, '--pill-bg': `color-mix(in srgb, ${colors.bg} 84%, transparent)` } as CSSProperties
  const words = liveWords(d)
  return (
    <div className="pill-dock">
      {d.phase === 'recording' && (
        <button type="button" className="pill recording" style={style} onClick={onStop} aria-label="Stop dictation" data-pill="recording">
          <span className="pill-bars" aria-hidden>
            {levels(d, reduced).map((h, i) => (
              <i key={i} style={{ transform: `scaleY(${h})` }} />
            ))}
          </span>
          <span className="pill-text">{words || 'Listening...'}</span>
        </button>
      )}
      {(d.phase === 'transcribing' || d.phase === 'nothing') && (
        <div className="pill" style={style} role="status" data-pill={d.phase}>
          <span className="pill-dot" style={d.phase === 'nothing' ? { background: '#ef4444' } : undefined} aria-hidden />
          <span className="pill-line">{d.phase === 'nothing' ? 'Nothing heard' : 'Transcribing...'}</span>
        </div>
      )}
      {d.phase === 'done' && (
        <div className="pill" style={style} data-pill="done">
          <span className="pill-line" role="status">
            <LuCheck className="pill-check" size={14} aria-hidden />
            Transcribed
            <button type="button" className={`pill-copy ${copied ? 'done' : ''}`} onClick={onCopy}>
              {copied ? 'Copied' : 'Copy'}
            </button>
          </span>
          <span className="pill-text">{d.text}</span>
        </div>
      )}
    </div>
  )
}
