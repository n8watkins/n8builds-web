'use client'

import { useState } from 'react'
import { FiCheck, FiPlay } from 'react-icons/fi'
import { useDemoScene } from '@/components/builds/demos/scene'
import { HIGHLIGHT_ICONS, type HighlightIcon } from '@/lib/highlight-icons'

export interface SceneFeature {
  icon: HighlightIcon
  title: string
  detail?: string
  /** The scene the live demo plays for this feature; none: the feature is plain text. */
  scene?: string
  /** A scene to go back to when the pointer leaves it, for one that only previews (unless it was tapped or chosen by key). */
  leave?: string
}

function Label({ feature }: { feature: SceneFeature }) {
  const Icon = HIGHLIGHT_ICONS[feature.icon]
  return (
    <>
      <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cyan-400/10 text-cyan-300 ring-1 ring-cyan-400/20">
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[0.95rem] leading-snug font-semibold text-slate-100">{feature.title}</span>
        {feature.detail ? <span className="mt-0.5 block text-sm leading-snug text-slate-400">{feature.detail}</span> : null}
      </span>
    </>
  )
}

/**
 * What a build with a live demo does, as a list that drives the demo (owner,
 * 2026-12-12: "if I hover over [a feature] ... it literally does it on the side
 * panel"). Hovering with a mouse, focusing with the keyboard or tapping a
 * feature asks the demo to play that feature's scene (components/builds/demos/scene.tsx);
 * one clicked or tapped stays until another is or the demo is reset, with no
 * hover or focus over it (owner, 2026-12-12: a chosen feature sticks);
 * a feature with no scene is plain text. It sits beside the demo from 1024px
 * and under it on a phone, where a tap also brings the demo into view. It
 * does not know which build or demo it serves.
 */
export default function FeatureScenes({ name, features }: { name: string; features: SceneFeature[] }) {
  const { selected, play } = useDemoScene()
  // The feature clicked last, while its scene shows (Reset clears the scene).
  const [kept, setKept] = useState<string | null>(null)
  const chosen = kept !== null && kept === selected
  return (
    <section id="features" aria-labelledby="highlights-heading" className="scroll-mt-24 text-left">
      <h2 id="highlights-heading" className="text-xl font-bold tracking-tight md:text-2xl">
        <span className="sr-only">What {name} does</span>
        <span aria-hidden>
          What it <span className="bg-linear-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">does</span>
        </span>
      </h2>
      <p className="mt-1 text-sm text-slate-400">Hover or tap a feature to see it in the demo</p>
      <ul className="mt-3 grid gap-1" data-feature-scenes>
        {features.map((feature) => {
          const scene = feature.scene
          if (scene === undefined) {
            return (
              <li key={feature.title} className="flex items-start gap-3 rounded-xl border border-transparent px-3 py-2">
                <Label feature={feature} />
              </li>
            )
          }
          const on = selected === scene
          return (
            <li key={feature.title}>
              <button
                type="button"
                aria-pressed={on}
                data-scene={scene}
                onPointerMove={(e) => {
                  if (e.pointerType === 'mouse' && !chosen && selected !== scene) play(scene)
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType === 'mouse' && feature.leave && !chosen && selected === scene) play(feature.leave)
                }}
                onFocus={(e) => {
                  if (!chosen && e.currentTarget.matches(':focus-visible')) play(scene)
                }}
                onClick={() => {
                  setKept(scene)
                  play(scene, { reveal: true })
                }}
                className={`flex w-full cursor-pointer items-start gap-3 rounded-xl border px-3 py-2 text-left [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-cyan-300 motion-safe:transition-[border-color,background-color] motion-safe:duration-150 motion-safe:active:transition-none ${
                  on ? 'border-cyan-400/35 bg-cyan-400/[0.08]' : 'border-transparent hover:border-white/10 hover:bg-white/4'
                }`}
              >
                <Label feature={feature} />
                <span
                  aria-hidden
                  className={`mt-0.5 inline-flex shrink-0 items-center gap-1 text-xs font-semibold ${on ? 'text-cyan-200' : 'text-cyan-300/70'}`}
                >
                  {on ? <FiCheck className="h-3 w-3" /> : <FiPlay className="h-3 w-3" />}
                  {on ? 'Showing' : 'Show me'}
                </span>
                <span className="sr-only"> (shows it in the demo)</span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
