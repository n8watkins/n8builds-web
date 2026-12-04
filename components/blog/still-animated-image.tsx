'use client'

import { useEffect, useRef, type CSSProperties } from 'react'
import { watchStillImage } from '@/components/blog/still-image-controller'

export type Pic = { src: string; width: number; height: number }

/**
 * An image block whose main picture is an animated SVG and that has a still version.
 * The markup, on the server and before any script runs, is the still picture (with its
 * own size, so nothing shifts); `watchStillImage` plays the animated one while the box
 * is in view. Without a still version the block does not use this component.
 */
export function StillAnimatedImage({
  alt,
  still,
  stillPhone,
  anim,
  animPhone,
  boxStyle,
  imgClassName,
}: {
  alt: string
  /** The still picture, shown from 640px up. */
  still: Pic
  /** The still shown below 640px (the still phone version, else the animated phone version). */
  stillPhone?: Pic
  /** The animated source. */
  anim: string
  /** The animated phone version. */
  animPhone?: string
  boxStyle?: CSSProperties
  imgClassName: string
}) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => (box.current ? watchStillImage(box.current) : undefined), [])
  const img = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={still.src} alt={alt} width={still.width} height={still.height} loading="lazy" className={imgClassName} />
  )
  return (
    <div
      ref={box}
      data-still-anim={anim}
      data-still-anim-phone={animPhone}
      style={{ position: 'relative', ...boxStyle }}
    >
      {stillPhone ? (
        <picture>
          <source media="(max-width: 639px)" srcSet={stillPhone.src} width={stillPhone.width} height={stillPhone.height} />
          {img}
        </picture>
      ) : (
        img
      )}
    </div>
  )
}
