'use client'

import { useRef } from 'react'
import { FiArrowUp } from 'react-icons/fi'
import { useDemoScene } from '@/components/builds/demos/scene'
import type { SceneFeature } from '@/components/builds/FeatureScenes'
import { HIGHLIGHT_ICONS } from '@/lib/highlight-icons'
import type { ComingFeature } from '@/data/scribe-page'
import { VOICE_SAMPLE_EVENT } from './SaidAndPasted'
import { serifHeading } from './theme'

/** How long a mouse rests on a row before it previews, so crossing the list on the way to the window plays nothing. */
const DWELL = 140

/** The line under a row's title. */
const detailText = 'mt-1 block text-sm leading-snug text-[#B0ACA2]'

/**
 * "What Scribe does" beside its live demo, on Scribe's page. Narrower,
 * lighter rows with no "Show me" buttons (owner, 2026-12-16: "just hover over
 * it and you'll see what happens"), and each row hands-on (owner, 2026-12-20:
 * "Seven themes: the visitor clicks through the themes themselves"):
 *
 * - resting the mouse on a row, or keyboard focus, previews it in the window;
 * - a click, a tap or Enter sets it up for the visitor to do in the window,
 *   which points at the control to use and takes the focus (components/builds/
 *   demos/scribe/coach.ts). After a click, previews wait until the pointer has
 *   left the list, so moving to the window does not undo the setup.
 *
 * Voice paste (`voice`, once it ships) is tried on the sample higher up the
 * page, not in the window: its row goes there, with the recording chosen.
 *
 * Features still to ship come last, marked "Coming soon", with nothing to try.
 */
export default function HoverFeatures({
  name,
  features,
  voice,
  coming = [],
}: {
  name: string
  features: SceneFeature[]
  voice?: ComingFeature
  coming?: ComingFeature[]
}) {
  const { selected, play } = useDemoScene()
  // A pointer is pressing a row: the focus that follows is not from the keyboard.
  const pressing = useRef(false)
  // A row was clicked: hold previews until the pointer leaves the list.
  const pinned = useRef(false)
  const dwell = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  return (
    <section id="features" aria-labelledby="features-heading" className="scroll-mt-28">
      {/* One line from 1024px (owner, 2026-12-20). */}
      <h2 id="features-heading" className={`${serifHeading} text-[2.6rem] leading-none sm:text-6xl lg:text-[2.75rem] lg:whitespace-nowrap min-[90rem]:text-5xl`}>
        What {name} <em className="text-scribe-accent">does.</em>
      </h2>
      <p className="mt-4 text-[0.95rem] text-scribe-quiet">
        <span className="hidden [@media(hover:hover)]:inline">Point at a feature to preview it. Click it to try it yourself.</span>
        <span className="[@media(hover:hover)]:hidden">Tap a feature to try it in the window.</span>
      </p>
      <ul
        className="mt-6 grid gap-1"
        data-hover-features
        onPointerLeave={() => {
          pinned.current = false
          clearTimeout(dwell.current)
        }}
      >
        {features.map((feature) => {
          const Icon = HIGHLIGHT_ICONS[feature.icon]
          const scene = feature.scene
          const on = scene !== undefined && selected === scene
          const body = (
            <>
              <Icon aria-hidden className={`mt-[3px] h-4 w-4 shrink-0 ${on ? 'text-scribe-accent' : 'text-scribe-paper/70'}`} />
              <span className="min-w-0">
                <span className="block text-[0.95rem] leading-snug font-semibold text-scribe-paper">{feature.title}</span>
                {feature.detail ? <span className={detailText}>{feature.detail}</span> : null}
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
                  if (e.pointerType !== 'mouse' || pinned.current) return
                  clearTimeout(dwell.current)
                  dwell.current = setTimeout(() => {
                    if (!pinned.current && selected !== scene) play(scene)
                  }, DWELL)
                }}
                onPointerLeave={() => clearTimeout(dwell.current)}
                onPointerDown={() => {
                  pressing.current = true
                }}
                onPointerUp={() => {
                  pressing.current = false
                }}
                onFocus={() => {
                  // Focus from the keyboard (or a screen reader) previews; a press sets it up on click instead.
                  if (!pressing.current && selected !== scene) play(scene)
                }}
                onClick={(e) => {
                  // Hands-on: the window sets it up for the visitor and points at what to use. On touch,
                  // bring the window into view, since it sits above the list there.
                  clearTimeout(dwell.current)
                  pinned.current = true
                  const touch = e.nativeEvent instanceof PointerEvent && e.nativeEvent.pointerType !== 'mouse' && e.nativeEvent.pointerType !== ''
                  play(scene, { reveal: touch, hands: 'try' })
                }}
                className={`${row} cursor-pointer transition-colors [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-scribe-accent motion-reduce:transition-none ${
                  on ? 'bg-scribe-paper/[0.07]' : 'hover:bg-scribe-paper/[0.035]'
                }`}
              >
                {body}
                <span className="sr-only"> (try it in the {name} window)</span>
              </button>
            </li>
          )
        })}
        {voice ? <VoiceRow feature={voice} /> : null}
        {coming.map((feature) => {
          const Icon = HIGHLIGHT_ICONS[feature.icon]
          return (
            <li key={feature.title} className="flex w-full items-start gap-3 rounded-xl px-3.5 py-3 text-left" data-coming>
              <Icon aria-hidden className="mt-[3px] h-4 w-4 shrink-0 text-scribe-paper/50" />
              <span className="min-w-0">
                <span className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                  <span className="text-[0.95rem] leading-snug font-semibold text-scribe-paper">{feature.title}</span>
                  <span className="font-mono text-[0.7rem] tracking-wider text-scribe-accent uppercase">Coming soon</span>
                </span>
                <span className={detailText}>{feature.detail}</span>
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function VoiceRow({ feature }: { feature: ComingFeature }) {
  const Icon = HIGHLIGHT_ICONS[feature.icon]
  return (
    <li>
      <a
        href="#said"
        onClick={() => window.dispatchEvent(new Event(VOICE_SAMPLE_EVENT))}
        className="flex w-full items-start gap-3 rounded-xl px-3.5 py-3 text-left transition-colors [-webkit-tap-highlight-color:transparent] hover:bg-scribe-paper/[0.035] focus-visible:outline-2 focus-visible:outline-scribe-accent motion-reduce:transition-none"
        data-voice-feature
      >
        <Icon aria-hidden className="mt-[3px] h-4 w-4 shrink-0 text-scribe-paper/70" />
        <span className="min-w-0 flex-1">
          <span className="block text-[0.95rem] leading-snug font-semibold text-scribe-paper">{feature.title}</span>
          <span className={detailText}>{feature.detail}</span>
        </span>
        <FiArrowUp aria-hidden className="mt-[3px] h-4 w-4 shrink-0 text-scribe-paper/50" />
        <span className="sr-only"> (try it on the sample)</span>
      </a>
    </li>
  )
}
