import type { SVGAttributes } from 'react'
import type { IconType } from 'react-icons'
import spriteFile from './loadout-sprite.svg'

/**
 * An icon drawn from the Loadout's SVG sprite (lib/icon-sprite/loadout-sprite.svg,
 * made by scripts/gen-loadout-sprite.mjs) instead of inlined path data.
 *
 * It renders what react-icons does: the same outer `<svg>` (1em square unless
 * `size` says otherwise, `currentColor` fill or stroke, `role="img"` on the
 * Simple Icons marks), takes the same props (`className`, `style`, `color`,
 * `size`, `title`, any svg attribute), and recolors and sizes the same way,
 * because the sprite is same-origin and `<use>` content inherits `color` and
 * the presentation attributes from the outer svg. Only the path data is a
 * reference. The sprite's URL is hashed by the build (/_next/static/media/...),
 * so it is served with a year of immutable caching (public/_headers).
 */
// Next gives a static import's object ({ src }); Vitest gives the URL string.
export const SPRITE_URL: string = typeof spriteFile === 'string' ? spriteFile : (spriteFile as { src: string }).src

export type SpriteKind = 'fill' | 'stroke'

export interface SpriteIconProps extends SVGAttributes<SVGSVGElement> {
  size?: string | number
  color?: string
  title?: string
}

const KIND_ATTRS = {
  fill: { stroke: 'currentColor', fill: 'currentColor', strokeWidth: '0' },
  stroke: { stroke: 'currentColor', fill: 'none', strokeWidth: '2', strokeLinecap: 'round', strokeLinejoin: 'round' },
} as const

/** The markup of one sprite icon; `spriteIcon` binds it to a name. */
export function SpriteIcon({
  name,
  kind,
  img,
  size,
  color,
  title,
  style,
  children,
  ...rest
}: SpriteIconProps & { name: string; kind: SpriteKind; img?: boolean }) {
  return (
    <svg
      {...KIND_ATTRS[kind]}
      {...(img ? { role: 'img' } : {})}
      {...rest}
      style={color ? { color, ...style } : style}
      height={size ?? '1em'}
      width={size ?? '1em'}
    >
      {title && <title>{title}</title>}
      <use href={`${SPRITE_URL}#${name}`} />
      {children}
    </svg>
  )
}

/** A component for one sprite icon, shaped like a react-icons one (an `IconType`). */
export function spriteIcon(name: string, kind: SpriteKind, img = false): IconType {
  const Icon = (props: SpriteIconProps) => <SpriteIcon name={name} kind={kind} img={img} {...props} />
  Icon.displayName = name
  return Icon as IconType
}
