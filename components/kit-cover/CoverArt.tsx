import type { CSSProperties } from 'react'
import { getImageProps } from 'next/image'
import type { CoverPicture, CoverPictures } from './cover'
import styles from './KitCover.module.css'

const imageProps = ({ src, width, height }: CoverPicture) =>
  getImageProps({ src, width, height, alt: '', sizes: '100vw', unoptimized: src.endsWith('.svg') }).props

/** The cover's picture and the navy it fades into. Decoration only, so it is hidden from screen readers. */
export default function CoverArt({ art }: { art: CoverPictures }) {
  const { alt, ...wide } = imageProps(art.wide)
  const tall = imageProps(art.tall)
  const focus = { '--focus-wide': art.wide.focusX, '--focus-tall': art.tall.focusX } as CSSProperties
  return (
    <div aria-hidden="true" data-cover-art="" className={styles.art} style={focus}>
      <picture>
        <source media="(orientation: portrait)" srcSet={tall.srcSet ?? tall.src} sizes={tall.sizes} width={tall.width} height={tall.height} />
        <img {...wide} alt={alt} loading="eager" fetchPriority="high" />
      </picture>
    </div>
  )
}
