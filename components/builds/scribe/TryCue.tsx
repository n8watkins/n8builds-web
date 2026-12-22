'use client'

import { useEffect, useRef, useState } from 'react'
import { FiMousePointer } from 'react-icons/fi'
import { useDemoScene } from '@/components/builds/demos/scene'
// Only the prompts' words: the demo itself (and its state) loads on its own, as the window nears the screen.
import { COACH } from '@/components/builds/demos/scribe/coach'

/**
 * The small line over the working copy of Scribe's window on its preview page that says it
 * can be used (owner, 2026-12-20: "make it obvious the demo is interactive",
 * calm, not flashy). The first time the window is mostly in view, the line
 * fades in and the window points at its Start button (a hands-on hint, no
 * focus taken), unless the visitor has already picked a feature.
 *
 * On a phone the window is scaled down to watch, so its own prompts are too
 * small to read: there the line carries the prompt of the feature the visitor
 * tapped (coach.ts) and says how to open the window larger to try it.
 */
export default function TryCue() {
  const { scene, selected, play } = useDemoScene()
  const ref = useRef<HTMLParagraphElement>(null)
  const [seen, setSeen] = useState(false)
  // The latest choice, read when the window first comes into view.
  const picked = useRef(selected)
  useEffect(() => {
    picked.current = selected
  }, [selected])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        io.disconnect()
        setSeen(true)
        if (picked.current === null) play('home', { hands: 'hint' })
      },
      // The window sits under this line: wait until the line is well up the screen.
      { rootMargin: '0px 0px -45% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [play])

  const prompt = scene?.hands && scene.id !== 'home' && scene.id in COACH ? COACH[scene.id as keyof typeof COACH].text : null

  return (
    <p
      ref={ref}
      className={`mx-auto mb-4 max-w-[34rem] text-center text-sm text-scribe-quiet text-balance transition-opacity duration-700 motion-reduce:transition-none ${seen ? 'opacity-100' : 'opacity-0'}`}
      data-try-cue
    >
      <span>
        {/* Inline, so it stays with the words when the line wraps on a phone. */}
        <FiMousePointer aria-hidden className="mr-1.5 inline h-3.5 w-3.5 align-[-2px] text-scribe-accent" />
        <span className="font-semibold text-scribe-accent">Try it:</span>{' '}
        <span className="hidden sm:inline">a working copy of Scribe, click around.</span>
        <span className="sm:hidden" aria-live="polite">
          {prompt ?? 'a working copy of Scribe.'} Tap the window to open it larger and use it.
        </span>
      </span>
    </p>
  )
}
