import type { CSSProperties } from 'react'
import { media } from '@/lib/media'
import type { GamesDecor } from './GamesBandV2'
import styles from './GamesBandDecor.module.css'
import GamesBandDecorMotion from './GamesBandDecorMotion'

/**
 * The games band's decoration (owner, 2026-12-13, /preview/sidebar only): each game's own little
 * character on its chip, the one that perches on its card on the games site (data-perch in n8-games
 * site/index.html), and the room's robot and checkered flag around the words. The two drawings are
 * copies of n8-games site/art/*.svg in public/games/n8games/props/; the pictures are the n8games
 * page's own (media/). The preview hands it to HomePage's `parts`, so `/` never loads it.
 */
const PROPS = '/games/n8games/page'
/** Where a character sits on its tile: over the top right corner. */
const ON_CORNER = '-top-2.5 -right-1.5 sm:-top-3 sm:-right-2'
const CHARACTER: Record<string, { src: string; at: string }> = {
  // Cork & Bell's tile has its name painted across the top, and the buttons sit just above the tile:
  // the cork leans on the tile's right edge, below the name.
  'cork-and-bell': { src: '/games/n8games/props/fl-cork.svg', at: 'top-4 -right-2 sm:top-[18px] sm:-right-2.5' },
  'tin-derby': { src: media(`${PROPS}/fl-key.webp`), at: ON_CORNER },
  'hot-potato': { src: '/games/n8games/props/fl-potato.svg', at: ON_CORNER },
  'who-am-i': { src: media(`${PROPS}/fl-card.webp`), at: ON_CORNER },
  'paper-masks': { src: media(`${PROPS}/fl-mask-fox.webp`), at: ON_CORNER },
}

/** One prop of the decoration: a picture that bobs a little while the band is in view (GamesBandDecor.module.css). */
function Prop({
  src,
  className,
  r = 0,
  delay = 0,
  bob = 4.4,
  inFlow = false,
  byHeight = false,
}: {
  src: string
  className: string
  r?: number
  delay?: number
  bob?: number
  inFlow?: boolean
  byHeight?: boolean
}) {
  const kind = `${inFlow ? styles.inFlow : ''} ${byHeight ? styles.byHeight : ''}`
  return (
    <span aria-hidden="true" data-band-decor className={`${styles.prop} ${kind} ${className}`}>
      <span className={styles.bob} style={{ '--r': `${r}deg`, '--delay': `${delay}s`, '--bob': `${bob}s` } as CSSProperties}>
        {/* Plain <img>: tiny, decorative, and the SVGs need no optimizer. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" loading="lazy" decoding="async" />
      </span>
    </span>
  )
}

export const gamesDecor: GamesDecor = {
  chip: (slug, index) => {
    const character = CHARACTER[slug]
    return character && <Prop src={character.src} byHeight className={`${character.at} h-6 sm:h-7`} r={index % 2 ? 8 : -8} delay={-index * 1.3} />
  },
  corner: <Prop src={media(`${PROPS}/fl-robot.webp`)} className="top-3 right-3 w-10 sm:top-4 sm:right-5 sm:w-12" r={6} delay={-0.6} bob={4.8} />,
  buttons: <Prop inFlow src={media(`${PROPS}/fl-flag.webp`)} className="ml-auto hidden w-10 sm:block lg:hidden xl:block xl:w-11" r={-6} delay={-2.1} />,
  motion: (bandId) => <GamesBandDecorMotion bandId={bandId} />,
}
