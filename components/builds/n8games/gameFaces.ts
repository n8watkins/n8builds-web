import type { GameTheme } from '@/data/n8games/types'

/*
 * Each game page's own heading face (SIL Open Font License, from Fontsource
 * 5.3.0; the licences sit beside the files in fonts/).
 *
 * Not next/font, unlike the family's two in fonts.ts: next/font preloads by
 * route, and all five games share one route (app/builds/[slug]/[game]), so it
 * could preload all four faces on every game page or none. With none, a game's
 * face arrived after the page had painted in the fallback, and the heading
 * reflowed (a layout shift of up to 0.14). Here GamePage preloads only its own
 * game's face and declares only that one (gameFaceCss).
 *
 * Each file is imported with `?url` (next.config.mjs, turbopack.rules), so it
 * is served from /_next/static/media/ under a content-hashed name, and the
 * preload and the @font-face name the same URL.
 */

const FILES = import.meta.glob<string>(
  [
    './fonts/abril-fatface-latin-400-normal.woff2',
    './fonts/anton-latin-400-normal.woff2',
    './fonts/bowlby-one-latin-400-normal.woff2',
    './fonts/cinzel-decorative-latin-700-normal.woff2',
  ],
  { eager: true, import: 'default', query: '?url' },
)

export interface GameFace {
  /** The CSS custom property the theme's --heading reads (n8games.module.css). */
  variable: string
  family: string
  /** The font file's URL. */
  url: string
  weight: number
  /** The rest of the stack, after the face and its metric-matched fallback. */
  fallback: string
  /**
   * Arial (or a metric-compatible copy of it) scaled to the face's size, as
   * next/font's adjustFontFallback computes it from the file, so the fallback
   * takes about the same room if the face is late.
   */
  metrics: { ascent: string; descent: string; sizeAdjust: string }
}

const url = (file: string) => {
  const found = FILES[`./fonts/${file}`]
  if (!found) throw new Error(`components/builds/n8games/fonts/${file}: no such font`)
  return found
}

/** The four games with a face of their own; Who Am I? keeps the family's. */
export const GAME_FACES: Partial<Record<GameTheme, GameFace>> = {
  /** Cork & Bell: the sign-writer's fat face. */
  cork: {
    variable: '--font-n8g-cork',
    family: 'n8g Abril Fatface',
    url: url('abril-fatface-latin-400-normal.woff2'),
    weight: 400,
    fallback: 'Georgia, serif',
    metrics: { ascent: '101.27%', descent: '27.86%', sizeAdjust: '104.47%' },
  },
  /** Hot Potato: the Specimen's condensed capitals. */
  potato: {
    variable: '--font-n8g-potato',
    family: 'n8g Anton',
    url: url('anton-latin-400-normal.woff2'),
    weight: 400,
    fallback: "Impact, 'Arial Narrow', sans-serif",
    metrics: { ascent: '127.93%', descent: '35.79%', sizeAdjust: '91.94%' },
  },
  /** Tin Derby: the poster's heavy display face. */
  derby: {
    variable: '--font-n8g-derby',
    family: 'n8g Bowlby One',
    url: url('bowlby-one-latin-400-normal.woff2'),
    weight: 400,
    fallback: "'Arial Black', sans-serif",
    metrics: { ascent: '78.31%', descent: '32.07%', sizeAdjust: '141.91%' },
  },
  /** Paper Masks: the playbill's capitals. */
  masks: {
    variable: '--font-n8g-masks',
    family: 'n8g Cinzel Decorative',
    url: url('cinzel-decorative-latin-700-normal.woff2'),
    weight: 700,
    fallback: 'Georgia, serif',
    metrics: { ascent: '68.75%', descent: '26.21%', sizeAdjust: '141.95%' },
  },
}

/** The @font-face rules for one face and its fallback. */
export function gameFaceCss(face: GameFace): string {
  const { ascent, descent, sizeAdjust } = face.metrics
  return [
    `@font-face{font-family:'${face.family}';src:url("${face.url}") format("woff2");font-weight:${face.weight};font-style:normal;font-display:swap}`,
    `@font-face{font-family:'${face.family} Fallback';src:local("Arial"),local("Liberation Sans"),local("Arimo");` +
      `ascent-override:${ascent};descent-override:${descent};line-gap-override:0%;size-adjust:${sizeAdjust}}`,
  ].join('\n')
}

/** The value of the face's custom property: the face, its fallback, then the rest. */
export const gameFaceStack = (face: GameFace) => `'${face.family}', '${face.family} Fallback', ${face.fallback}`
