'use client'
import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { LightboxThumb, type LightboxImage } from '@/components/builds/Lightbox'
import { HIGHLIGHT_ICONS, type HighlightIcon } from '@/lib/highlight-icons'

export interface Feature {
  icon: HighlightIcon
  title: string
  detail?: string
  /** The screenshot that shows it, as an index into the page's images; none when there isn't one. */
  shot?: number
}

/** The feature's mark in a small tile, then its label and its one short line. */
function Label({ feature }: { feature: Feature }) {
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
 * What a build does (owner, 2026-12-10: "more icons and tighter descriptions
 * instead of the checkmarks"): each feature is a mark, a few words and at most
 * one short line.
 *
 * Without screenshots they are a compact grid of small cards. With them, each
 * feature sits beside its own screenshot (owner, 2026-11-08): from 1024px the
 * features are a list on the left and the screenshot panel on the right, and
 * hovering, focusing or clicking a feature shows its screenshot, which opens
 * large in the lightbox (LightboxGallery, around this on the page). Narrower,
 * each feature with a screenshot carries a thumbnail that opens it.
 */
export default function FeatureShots({
  features,
  images,
  tall = false,
}: {
  features: Feature[]
  images: LightboxImage[]
  /** Some screenshots are tall window captures (Pulse's panel): a taller panel, so they are not shown tiny. */
  tall?: boolean
}) {
  const first = features.find((f) => f.shot !== undefined)?.shot
  const [shown, setShown] = useState(first)
  const hasShots = first !== undefined
  // Only the pointer moving picks a screenshot. Scrolling slides features
  // under a still pointer, and the browser then reports a hover with the
  // pointer where it was: that leaves the panel as it is, so reading down the
  // list, or scrolling to the panel to open it, never swaps its screenshot.
  const pointer = useRef({ x: -1, y: -1 })
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      pointer.current = { x: e.clientX, y: e.clientY }
    }
    window.addEventListener('mousemove', onMove, { passive: true })
    return () => window.removeEventListener('mousemove', onMove)
  }, [])
  const hover = (shot: number, e: React.MouseEvent) => {
    const moved = e.clientX !== pointer.current.x || e.clientY !== pointer.current.y
    if (moved && shot !== shown) setShown(shot)
  }

  if (!hasShots) {
    // Three across only when they fill the rows; otherwise two.
    const three = features.length % 3 === 0
    return (
      // On a phone, plain rows; from 640px, small cards in a grid.
      <ul className={`grid gap-1 sm:grid-cols-2 sm:gap-2.5 ${three ? 'xl:grid-cols-3' : ''}`} data-feature-grid>
        {features.map((feature) => (
          <li key={feature.title} className="flex items-start gap-3 py-2 sm:rounded-xl sm:border sm:border-white/6 sm:bg-white/2 sm:px-3.5 sm:py-3">
            <Label feature={feature} />
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start lg:gap-8">
      <ul className="grid gap-1">
        {features.map((feature) => {
          if (feature.shot === undefined) {
            return (
              <li key={feature.title} className="flex items-start gap-3 py-2 lg:px-3">
                <Label feature={feature} />
              </li>
            )
          }
          const shot = feature.shot
          const active = shot === shown
          return (
            <li key={feature.title} className="flex items-center gap-3">
              {/* From 1024px: picks the panel's screenshot. */}
              <button
                type="button"
                aria-pressed={active}
                onMouseMove={(e) => hover(shot, e)}
                onFocus={() => setShown(shot)}
                onClick={() => setShown(shot)}
                className={`hidden w-full items-start gap-3 rounded-xl border px-3 py-2 text-left transition-colors duration-200 lg:flex ${
                  active ? 'border-cyan-400/30 bg-cyan-400/[0.07]' : 'border-transparent hover:border-white/10 hover:bg-white/4'
                }`}
              >
                <Label feature={feature} />
                <span className="sr-only"> (shows its screenshot)</span>
              </button>
              {/* Narrower: the feature, and a thumbnail that opens its screenshot. */}
              <span className="flex flex-1 items-start gap-3 py-2 lg:hidden">
                <Label feature={feature} />
              </span>
              <LightboxThumb index={shot} label={images[shot].alt} className="w-24 shrink-0 rounded-lg border border-white/10 bg-white/3 sm:w-28 lg:hidden">
                <span className="relative block aspect-16/10">
                  <Image src={images[shot].src} alt="" fill sizes="112px" className="object-cover object-top" />
                </span>
              </LightboxThumb>
            </li>
          )
        })}
      </ul>
      {shown !== undefined && (
        <div className="sticky top-24 hidden lg:block">
          <LightboxThumb index={shown} label={images[shown].alt} className="w-full rounded-2xl border border-white/10 bg-[#07101d]">
            <span className={`relative block ${tall ? 'aspect-4/5' : 'aspect-16/10'}`}>
              {/* Every feature's screenshot is in place, the shown one opaque, so switching is a crossfade with nothing to load. */}
              {features
                .filter((f) => f.shot !== undefined)
                .map((f) => (
                  <Image
                    key={f.shot}
                    src={images[f.shot!].src}
                    alt={f.shot === shown ? images[f.shot!].alt : ''}
                    aria-hidden={f.shot === shown ? undefined : true}
                    fill
                    sizes="(min-width: 1024px) 560px, 0px"
                    className={`object-scale-down transition-[opacity,scale] duration-300 group-hover/shot:scale-[1.015] motion-reduce:transition-none ${
                      f.shot === shown ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                ))}
            </span>
          </LightboxThumb>
          <p className="mt-2 text-center text-xs text-slate-450">{images[shown].alt}</p>
        </div>
      )}
    </div>
  )
}
