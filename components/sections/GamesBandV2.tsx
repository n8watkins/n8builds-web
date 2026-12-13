import Image from 'next/image'
import Link from 'next/link'
import { FiArrowRight, FiArrowUpRight } from 'react-icons/fi'
import { N8GAMES_AD, N8GAMES_PAGE } from '@/data/n8games'
import { N8GAMES_GAMES } from '@/data/n8games/games'
import { HERO } from '@/data/n8games/page'
import { media, mediaClip } from '@/lib/media'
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

function GameChip({ game }: { game: (typeof PLAYABLE)[number] }) {
  return (
    <li className="min-w-0">
      <a
        href={game.play.href}
        target="_blank"
        rel="noopener noreferrer"
        data-game-chip={game.slug}
        aria-label={`Play ${game.name} (opens in a new tab)`}
        className="group/chip relative flex flex-col items-center gap-1.5 rounded-lg pb-1 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#f0a24b]"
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

export default function GamesBandV2({ id = 'n8games-band' }: { id?: string }) {
  if (!N8GAMES_AD.show) return null
  const headingId = `${id}-heading`
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="relative grid overflow-hidden rounded-2xl border border-[#f0a24b]/20 bg-[#0a1120] lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]"
    >
      {/* The room's warm light, spilling out of the window onto the wall around it. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_90%_at_30%_100%,rgba(240,162,75,0.13),transparent_70%)]"
      />

      {/* The window into the room: the clip, inset in the band, with the room's edges in shadow. */}
      <div className="relative p-2 sm:p-2.5 lg:pr-0">
        <div className="relative aspect-640/414 overflow-hidden rounded-xl bg-[#140d08] ring-1 ring-[#ffcf7a]/15 sm:aspect-960/408 lg:aspect-auto lg:h-full lg:min-h-[20rem]">
          <GamesBandRoomClip
            wide={mediaClip(HERO.clip.wide)}
            tall={mediaClip(HERO.clip.tall)}
            alt={HERO.clip.alt}
            className="absolute inset-0 h-full w-full"
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-xl shadow-[inset_0_0_70px_rgba(4,7,14,0.6)]" />
          <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-[#070b14]/75 px-2.5 py-1 text-[0.72rem] font-semibold text-slate-100 backdrop-blur-sm">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#5fd38a] shadow-[0_0_6px_rgba(95,211,138,0.9)]" />
            The real room
          </span>
        </div>
      </div>

      <div className="relative flex flex-col justify-center px-5 pt-5 pb-6 sm:px-8 sm:pt-6 sm:pb-8 lg:py-6 lg:pr-7 lg:pl-8 xl:py-7 xl:pr-8 xl:pl-9">
        <h2 id={headingId} className="text-[1.75rem] leading-[1.1] font-extrabold tracking-[-0.02em] text-balance text-slate-50 sm:text-[2.1rem] lg:text-[1.85rem] xl:text-[2.3rem]">
          Come play what I&apos;ve been building.
        </h2>
        <p className="mt-3 max-w-xl leading-relaxed text-pretty text-[#9cadc5] lg:text-[0.94rem] xl:text-base">
          A party room for friends in one place. Everyone joins from their own phone with a code, then picks the next game by standing in its light.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 sm:gap-x-5">
          <a
            href={N8GAMES_AD.play.href}
            target="_blank"
            rel="noopener noreferrer"
            data-band-primary
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#f0a24b] px-4 text-sm sm:px-5 font-bold text-slate-950 transition-[filter] duration-150 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a24b]"
          >
            See the games
            <FiArrowUpRight aria-hidden className="h-4 w-4 shrink-0" />
            <span className="sr-only"> on n8games (opens in a new tab)</span>
          </a>
          <Link
            href={N8GAMES_PAGE}
            className="group/more inline-flex h-11 items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-300 transition-colors duration-150 hover:text-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a24b]"
          >
            How it&apos;s made<span className="sr-only"> (n8games)</span>
            <FiArrowRight aria-hidden className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover/more:translate-x-0.5 motion-reduce:group-hover/more:translate-x-0" />
          </Link>
        </div>
        {/* One row, however many are playable. */}
        <ul
          aria-label="The games"
          className="mt-6 grid gap-2.5 sm:max-w-xl sm:gap-4 lg:mt-5 lg:gap-3 xl:mt-6"
          style={{ gridTemplateColumns: `repeat(${PLAYABLE.length}, minmax(0, 1fr))` }}
        >
          {PLAYABLE.map((game) => (
            <GameChip key={game.slug} game={game} />
          ))}
        </ul>
      </div>
    </section>
  )
}
