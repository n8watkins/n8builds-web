'use client'

import { useRef } from 'react'
import { useDemoScene } from '@/components/builds/demos/scene'
import type { SceneFeature } from '@/components/builds/FeatureScenes'
import { HIGHLIGHT_ICONS } from '@/lib/highlight-icons'
import { serifHeading } from './theme'

/**
 * "What Scribe does" beside its live demo, on the preview page (owner,
 * 2026-12-16: narrower, lighter rows and no "Show me" buttons: "just hover
 * over it and you'll see what happens"). Hovering a feature with a mouse plays
 * its scene in the demo, and so does keyboard focus; on touch, where there is
 * no hover, a tap plays it and brings the demo into view. The feature playing
 * gets a soft fill, nothing heavier (Cantrip's look).
 */
export default function HoverFeatures({ name, features }: { name: string; features: SceneFeature[] }) {
  const { selected, play } = useDemoScene()
  // A pointer is pressing a row: the focus that follows is not from the keyboard.
  const pressing = useRef(false)
  return (
    <section id="features" aria-labelledby="features-heading" className="scroll-mt-28">
      <h2 id="features-heading" className={`${serifHeading} text-[2.6rem] leading-none sm:text-6xl`}>
        What {name} <em className="text-[#8EA2FF]">does.</em>
      </h2>
      <p className="mt-4 text-[0.95rem] text-[#9C988E]">
        <span className="hidden [@media(hover:hover)]:inline">Point at a feature to see it in the window.</span>
        <span className="[@media(hover:hover)]:hidden">Tap a feature to see it in the window.</span>
      </p>
      <ul className="mt-6 grid gap-1" data-hover-features>
        {features.map((feature) => {
          const Icon = HIGHLIGHT_ICONS[feature.icon]
          const scene = feature.scene
          const on = scene !== undefined && selected === scene
          const body = (
            <>
              <Icon aria-hidden className={`mt-[3px] h-4 w-4 shrink-0 ${on ? 'text-[#8EA2FF]' : 'text-[#ECE8DE]/70'}`} />
              <span className="min-w-0">
                <span className="block text-[0.95rem] leading-snug font-semibold text-[#ECE8DE]">{feature.title}</span>
                {feature.detail ? <span className="mt-1 block text-sm leading-snug text-[#B0ACA2]">{feature.detail}</span> : null}
              </span>
            </>
          )
          const row = 'flex w-full items-start gap-3 rounded-xl px-3.5 py-3 text-left'
          if (scene === undefined) {
            return (
              <li key={feature.title} className={row}>
                {body}
              </li>
            )
          }
          return (
            <li key={feature.title}>
              <button
                type="button"
                aria-pressed={on}
                data-scene={scene}
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse' && selected !== scene) play(scene)
                }}
                onPointerDown={() => {
                  pressing.current = true
                }}
                onPointerUp={() => {
                  pressing.current = false
                }}
                onFocus={() => {
                  // Focus from the keyboard (or a screen reader); a press plays it on click instead.
                  if (!pressing.current && selected !== scene) play(scene)
                }}
                onClick={(e) => {
                  // A tap (no hover to have played it), or Enter on a focused row: play it, and on
                  // touch bring the demo into view, since it sits above the list there.
                  const touch = e.nativeEvent instanceof PointerEvent && e.nativeEvent.pointerType !== 'mouse' && e.nativeEvent.pointerType !== ''
                  play(scene, { reveal: touch })
                }}
                className={`${row} cursor-default transition-colors [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-[#8EA2FF] motion-reduce:transition-none ${
                  on ? 'bg-[#ECE8DE]/[0.07]' : 'hover:bg-[#ECE8DE]/[0.035]'
                }`}
              >
                {body}
                <span className="sr-only"> (shows it in the {name} window)</span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
