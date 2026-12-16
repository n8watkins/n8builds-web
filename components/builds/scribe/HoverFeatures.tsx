'use client'

import { useDemoScene } from '@/components/builds/demos/scene'
import type { SceneFeature } from '@/components/builds/FeatureScenes'
import { HIGHLIGHT_ICONS } from '@/lib/highlight-icons'

/**
 * "What Scribe does" beside its live demo, on the preview page (owner,
 * 2026-12-16: narrower, lighter cards and no "Show me" buttons: "just hover
 * over it and you'll see what happens"). Hovering a feature with a mouse plays
 * its scene in the demo, and so does keyboard focus; on touch, where there is
 * no hover, a tap plays it and brings the demo into view. The feature playing
 * is marked by a thin bar and brighter text, nothing heavier.
 */
export default function HoverFeatures({ name, features }: { name: string; features: SceneFeature[] }) {
  const { selected, play } = useDemoScene()
  return (
    <section id="features" aria-labelledby="features-heading" className="scroll-mt-28">
      <h2 id="features-heading" className="text-2xl font-semibold tracking-tight text-slate-50 sm:text-3xl">
        What {name} does
      </h2>
      <p className="mt-2 text-sm text-slate-400">
        <span className="hidden [@media(hover:hover)]:inline">Point at a feature to see it in the window.</span>
        <span className="[@media(hover:hover)]:hidden">Tap a feature to see it in the window.</span>
      </p>
      <ul className="mt-5 border-t border-white/[0.07]" data-hover-features>
        {features.map((feature) => {
          const Icon = HIGHLIGHT_ICONS[feature.icon]
          const scene = feature.scene
          const on = scene !== undefined && selected === scene
          const body = (
            <>
              <span
                aria-hidden
                className={`absolute top-3 bottom-3 left-0 w-0.5 rounded-full transition-colors motion-reduce:transition-none ${on ? 'bg-cyan-300' : 'bg-transparent'}`}
              />
              <Icon aria-hidden className={`mt-0.5 h-4 w-4 shrink-0 transition-colors ${on ? 'text-cyan-300' : 'text-slate-500 group-hover/f:text-cyan-300/80'}`} />
              <span className="min-w-0">
                <span className={`block text-[0.95rem] leading-snug font-medium transition-colors ${on ? 'text-slate-50' : 'text-slate-200'}`}>
                  {feature.title}
                </span>
                {feature.detail ? <span className="mt-0.5 block text-sm leading-snug text-slate-400">{feature.detail}</span> : null}
              </span>
            </>
          )
          const row = 'group/f relative flex w-full items-start gap-3 border-b border-white/[0.07] py-3 pr-2 pl-4 text-left'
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
                onFocus={(e) => {
                  if (e.currentTarget.matches(':focus-visible') && selected !== scene) play(scene)
                }}
                onClick={(e) => {
                  // A tap (no hover to have played it), or Enter on a focused row: play it, and on
                  // touch bring the demo into view, since it sits above the list there.
                  const touch = e.nativeEvent instanceof PointerEvent && e.nativeEvent.pointerType !== 'mouse' && e.nativeEvent.pointerType !== ''
                  play(scene, { reveal: touch })
                }}
                className={`${row} cursor-default [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cyan-300`}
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
