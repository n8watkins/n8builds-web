import type { CSSProperties } from 'react'
import { getImageProps } from 'next/image'
import { COVER_ART } from './cover'
import styles from './KitCover.module.css'

const imageProps = ({ src, width, height }: (typeof COVER_ART)['wide']) =>
  getImageProps({ src, width, height, alt: '', sizes: '100vw', unoptimized: src.endsWith('.svg') }).props

/** The cover's picture and the navy it fades into. Decoration only, so it is hidden from screen readers. */
export default function CoverArt() {
  const { alt, ...wide } = imageProps(COVER_ART.wide)
  const tall = imageProps(COVER_ART.tall)
  const focus = { '--focus-wide': COVER_ART.wide.focusX, '--focus-tall': COVER_ART.tall.focusX } as CSSProperties
  return (
    <div aria-hidden="true" data-cover-art="" className={styles.art} style={focus}>
      <picture>
        <source media="(orientation: portrait)" srcSet={tall.srcSet ?? tall.src} sizes={tall.sizes} width={tall.width} height={tall.height} />
        <img {...wide} alt={alt} loading="eager" fetchPriority="high" />
      </picture>
    </div>
  )
}
