import type { CSSProperties } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { FiArrowRight, FiArrowUpRight } from 'react-icons/fi'
import { N8GAMES_AD, N8GAMES_PAGE } from '@/data/n8games'
import { N8GAMES_GAMES } from '@/data/n8games/games'
import { HERO } from '@/data/n8games/page'
import { media, mediaClip } from '@/lib/media'
import decorStyles from './GamesBandDecor.module.css'
import GamesBandDecorMotion from './GamesBandDecorMotion'
import GamesBandRoomClip from './GamesBandRoomClip'

/**
 * The homepage's games band, redesigned: a party room ad (owner, 2026-12-13:
 * "i want a party room ad that takes us to n8games to see the games, i just
 * like the idea of having some video of the real room in our ad"). Live on `/`
 * for everyone since 2026-12-13 ("yes move the party room ad to the real home
 * page"); /games keeps its own feature card (N8gamesAd).
 *
 * The real room is the centerpiece: the n8games page's hero clip, set into the
 * band like a window you look through into the room. Beside it, what it is and
 * one action, to the games site; under that, each playable game as a small
 * poster that links to it, and pointing at one (or focusing it) stands it in a
 * pool of light, the way you pick a game in the room.
 *
 * Rendered on the server; only the clip is client code, and the hover is CSS.
 */

const PLAYABLE = N8GAMES_GAMES.filter((g) => g.play.live)

/**
 * Each game's own little character, the one that perches on its card on the games
 * site (data-perch in n8-games site/index.html), for the preview's decoration
 * (`decor`). The two drawings are copies of n8-games site/art/*.svg in
 * public/games/n8games/props/; the pictures are the n8games page's own (media/).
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
  const kind = `${inFlow ? decorStyles.inFlow : ''} ${byHeight ? decorStyles.byHeight : ''}`
  return (
    <span aria-hidden="true" data-band-decor className={`${decorStyles.prop} ${kind} ${className}`}>
      <span className={decorStyles.bob} style={{ '--r': `${r}deg`, '--delay': `${delay}s`, '--bob': `${bob}s` } as CSSProperties}>
        {/* Plain <img>: tiny, decorative, and the SVGs need no optimizer. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" loading="lazy" decoding="async" />
      </span>
    </span>
  )
}

function GameChip({ game, decor, index }: { game: (typeof PLAYABLE)[number]; decor: boolean; index: number }) {
  const character = decor ? CHARACTER[game.slug] : undefined
  return (
    <li className="relative min-w-0">
      {character && <Prop src={character.src} byHeight className={`${character.at} h-6 sm:h-7`} r={index % 2 ? 8 : -8} delay={-index * 1.3} />}
      <a
        href={game.play.href}
        target="_blank"
        rel="noopener noreferrer"
        data-game-chip={game.slug}
        aria-label={`Play ${game.name} (opens in a new tab)`}
        className="group/chip relative flex flex-col items-center gap-1.5 rounded-lg pb-1 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-games-amber"
      >
        {/* The pool of light it stands in when picked. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-2 top-[38%] bottom-[-18%] rounded-[50%] bg-[radial-gradient(closest-side,rgba(255,206,128,0.30),transparent)] opacity-0 transition-opacity duration-300 group-hover/chip:opacity-100 group-focus-visible/chip:opacity-100"
        />
        <span className="relative block aspect-square w-full overflow-hidden rounded-lg bg-[#140d08] ring-1 ring-white/10 transition-[box-shadow,translate] duration-300 ease-out group-hover/chip:-translate-y-0.5 group-hover/chip:ring-[#ffcf7a]/70 group-hover/chip:shadow-[0_10px_24px_-10px_rgba(255,190,90,0.6)] group-focus-visible/chip:ring-[#ffcf7a]/70 motion-reduce:group-hover/chip:translate-y-0">
          <Image
            src={media(game.card.tile)}
            alt=""
            fill
            sizes="(min-width: 1024px) 80px, (min-width: 640px) 110px, 64px"
            className="object-cover object-top brightness-[0.8] saturate-[0.85] transition-[filter] duration-300 group-hover/chip:brightness-105 group-hover/chip:saturate-100 group-focus-visible/chip:brightness-105 group-focus-visible/chip:saturate-100"
          />
        </span>
        <span className="relative text-center text-[0.72rem] leading-tight font-semibold text-balance text-slate-300 transition-colors duration-200 group-hover/chip:text-[#ffd08a] sm:text-[0.8rem] lg:text-[0.68rem] lg:whitespace-nowrap xl:text-[0.8rem]">
          {game.name}
        </span>
      </a>
    </li>
  )
}

/**
 * The n8games badge, for the tight phone page only (owner, 2026-12-17: "an n8games logo in its top
 * left corner like the one on the n8games site", with "some of the game's character assets"
 * overlaying it). The badge is the n8games site's title plate (n8-games site/index.html `h1.plate`,
 * styled in site/site.css: Baloo 2, the plate's rust red, "games" in yellow, its cream edge and
 * tilt), rendered to media/games/n8games/page/n8games-badge.webp from n8-games 664884b. The pawn,
 * ghost and slime are the room's own (n8-games site/art/fl-*.webp, already in media/).
 */
const CLIMBERS = [
  // A pawn on the badge's top edge, the ghost peeking round its foot, the slime at its end.
  { src: 'fl-pawn.webp', at: '-top-5 right-0 size-7 rotate-6' },
  { src: 'fl-ghost.webp', at: '-bottom-3 -left-3.5 size-7 -rotate-6' },
  { src: 'fl-slime.webp', at: '-right-3 -bottom-1.5 size-5' },
]

function TightBadge() {
  return (
    // Lazy, so a page where it stays hidden (every page but the tight one, and 640px up) never loads it.
    <span className="pointer-events-none absolute top-5 left-4 hidden w-32 tight:block" data-games-badge>
      {/* Plain <img>s: small, and already sized. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={media(`${PROPS}/n8games-badge.webp`)} alt="n8games" width={398} height={120} loading="lazy" decoding="async" className="relative block h-auto w-full drop-shadow-[0_3px_6px_rgba(0,0,0,0.55)]" />
      {CLIMBERS.map((c) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={c.src} src={media(`${PROPS}/${c.src}`)} alt="" width={180} height={180} loading="lazy" decoding="async" className={`absolute drop-shadow-[0_2px_3px_rgba(0,0,0,0.5)] ${c.at}`} />
      ))}
    </span>
  )
}

export default function GamesBandV2({
  id = 'n8games-band',
  decor = false,
}: {
  id?: string
  /**
   * The preview's decoration (owner, 2026-12-13, /preview/sidebar only): each game's little
   * character on its chip, and the room's robot and checkered flag around the words.
   */
  decor?: boolean
}) {
  if (!N8GAMES_AD.show) return null
  const headingId = `${id}-heading`
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="relative grid overflow-hidden rounded-2xl border border-games-amber/20 bg-[#0a1120] lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]"
    >
      {/* The room's warm light, spilling out of the window onto the wall around it. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_90%_at_30%_100%,rgba(240,162,75,0.13),transparent_70%)]"
      />

      {/* The window into the room: the clip, inset in the band, with the room's edges in shadow. */}
      <div className="relative p-2 sm:p-2.5 lg:pr-0">
        <div className="relative aspect-640/414 overflow-hidden rounded-xl bg-[#140d08] ring-1 ring-[#ffcf7a]/15 sm:aspect-960/408 lg:aspect-auto lg:h-full lg:min-h-[20rem] tight:aspect-[2/1]">
          <GamesBandRoomClip
            wide={mediaClip(HERO.clip.wide)}
            tall={mediaClip(HERO.clip.tall)}
            alt={HERO.clip.alt}
            className="absolute inset-0 h-full w-full"
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-xl shadow-[inset_0_0_70px_rgba(4,7,14,0.6)]" />
          {/* On the tight phone page (owner, 2026-12-17): the n8games badge in the top left corner,
              with some of the room's characters climbing on it. */}
          <TightBadge />
          <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-[#070b14]/75 px-2.5 py-1 text-[0.72rem] font-semibold text-slate-100 backdrop-blur-sm tight:right-2.5 tight:left-auto tight:top-2.5">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#5fd38a] shadow-[0_0_6px_rgba(95,211,138,0.9)]" />
            The real room
          </span>
        </div>
      </div>

      <div className="relative flex flex-col justify-center px-5 pt-5 pb-6 sm:px-8 sm:pt-6 sm:pb-8 lg:py-6 lg:pr-7 lg:pl-8 xl:py-7 xl:pr-8 xl:pl-9 tight:px-4 tight:pt-2 tight:pb-4">
        {decor && <Prop src={media(`${PROPS}/fl-robot.webp`)} className="top-3 right-3 w-10 sm:top-4 sm:right-5 sm:w-12" r={6} delay={-0.6} bob={4.8} />}
        <h2 id={headingId} className="text-[1.75rem] leading-[1.1] font-extrabold tracking-[-0.02em] text-balance text-slate-50 sm:text-[2.1rem] lg:text-[1.85rem] xl:text-[2.3rem] tight:text-xl">
          Come play what I&apos;ve been building.
        </h2>
        <p className="mt-3 max-w-xl leading-relaxed text-pretty text-muted-blue lg:text-[0.94rem] xl:text-base tight:mt-1 tight:text-[13px] tight:leading-snug">
          Party games on your friends&apos; phones, nothing to install. Share a code, walk into the room and stand in a game&apos;s light to play it.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 sm:gap-x-5 tight:mt-2.5">
          <a
            href={N8GAMES_AD.play.href}
            target="_blank"
            rel="noopener noreferrer"
            data-band-primary
            className="inline-flex h-11 tight:h-10 items-center gap-2 rounded-xl bg-games-amber px-4 text-sm sm:px-5 font-bold text-slate-950 transition-[filter] duration-150 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-games-amber"
          >
            See the games
            <FiArrowUpRight aria-hidden className="h-4 w-4 shrink-0" />
            <span className="sr-only"> on n8games (opens in a new tab)</span>
          </a>
          <Link
            href={N8GAMES_PAGE}
            className="group/more inline-flex h-11 tight:h-10 items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-300 transition-colors duration-150 hover:text-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-games-amber"
          >
            How it&apos;s made<span className="sr-only"> (n8games)</span>
            <FiArrowRight aria-hidden className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover/more:translate-x-0.5 motion-reduce:group-hover/more:translate-x-0" />
          </Link>
          {decor && <Prop inFlow src={media(`${PROPS}/fl-flag.webp`)} className="ml-auto hidden w-10 sm:block lg:hidden xl:block xl:w-11" r={-6} delay={-2.1} />}
        </div>
        {/* One row, however many are playable. */}
        <ul
          aria-label="The games"
          className="mt-6 grid gap-2.5 sm:max-w-xl sm:gap-4 lg:mt-5 lg:gap-3 xl:mt-6 tight:mt-3 tight:gap-2"
          style={{ gridTemplateColumns: `repeat(${PLAYABLE.length}, minmax(0, 1fr))` }}
        >
          {PLAYABLE.map((game, i) => (
            <GameChip key={game.slug} game={game} decor={decor} index={i} />
          ))}
        </ul>
      </div>
      {decor && <GamesBandDecorMotion bandId={id} />}
    </section>
  )
}
