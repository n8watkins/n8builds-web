import Image from 'next/image'
import Link from 'next/link'
import { FiArrowRight, FiPlay, FiSmartphone, FiUsers } from 'react-icons/fi'
import { N8GAMES_AD, N8GAMES_PAGE, N8GAMES_URL } from '@/data/n8games'
import { N8GAMES_GAMES } from '@/data/n8games/games'
import { media } from '@/lib/media'

/**
 * The homepage's games band, redesigned (owner, 2026-12-12: "come and play what
 * I've been building", and the games ad should be "dramatically improved").
 * A preview: only /preview/sidebar renders it (HomePage's `gamesV2`); `/` keeps
 * N8gamesAd until the owner picks.
 *
 * The idea comes from the games' own lobby, where you pick the next game by
 * standing in its light: each game is a tile under a lamp, and pointing at it
 * (or focusing it) switches the lamp on. Every tile is one link to where that
 * game is played, with its poster, its line, who plays and on what. The sixth
 * tile is the party room itself, so the grid is even at 2, 3 and 6 across.
 *
 * Rendered on the server; the hover is CSS, so it costs no client JS.
 */

/** Where each game is played on the games site (data/games.ts, the n8games card's note). */
const WHERE: Record<string, string> = {
  'cork-and-bell': 'In the room',
  'tin-derby': 'In the room',
  'paper-masks': 'At the table',
  'who-am-i': 'At the table',
  'hot-potato': 'One phone',
}

type Tile = {
  key: string
  name: string
  line: string
  players: string
  device: string
  where: string
  href: string
  art: string
  artAlt: string
  cta: string
}

/** "1 to 4 players, a phone each" -> who plays, and on what. */
function splitMeta(meta: string): [string, string] {
  const at = meta.indexOf(', ')
  return at === -1 ? [meta, ''] : [meta.slice(0, at), meta.slice(at + 2)]
}

const TILES: Tile[] = [
  ...N8GAMES_GAMES.filter((g) => g.play.live).map((g) => {
    const [players, device] = splitMeta(g.card.meta)
    return {
      key: g.slug,
      name: g.name,
      line: g.card.line,
      players,
      device,
      where: WHERE[g.slug] ?? 'Party game',
      href: g.play.href,
      art: g.card.tile,
      artAlt: g.card.tileAlt,
      cta: 'Play',
    }
  }),
  {
    key: 'party-room',
    name: 'The party room',
    line: 'Start a party, share the code, and pick the next game by standing in its light.',
    players: 'Up to 8 players',
    device: 'phones and any screen',
    where: 'Start here',
    href: N8GAMES_URL,
    art: N8GAMES_AD.image.close.src,
    artAlt: N8GAMES_AD.image.alt,
    cta: 'Start a party',
  },
]

function GameTile({ tile }: { tile: Tile }) {
  return (
    <li className="group/tile relative">
      <a
        href={tile.href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${tile.cta}: ${tile.name} (opens in a new tab)`}
        data-game-tile={tile.key}
        className="relative flex h-full flex-col overflow-hidden rounded-[1.25rem] border border-white/[0.07] bg-[#0a1120] transition-[translate,border-color,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:border-[#ffcf7a]/40 hover:shadow-[0_18px_40px_-18px_rgba(255,190,90,0.45)] focus-visible:-translate-y-1 focus-visible:border-[#ffcf7a]/55 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#ffcf7a] motion-reduce:transition-[border-color,box-shadow] motion-reduce:hover:translate-y-0 motion-reduce:focus-visible:translate-y-0"
      >
        {/* The poster under its lamp. */}
        {/* Upright on phones and six across; a little wider than tall at three across, so two rows stay short. */}
        <div className="relative aspect-4/5 overflow-hidden bg-[#140d08] sm:aspect-5/4 xl:aspect-4/5">
          <Image
            src={media(tile.art)}
            alt={tile.artAlt}
            fill
            sizes="(min-width: 1280px) 220px, (min-width: 640px) 31vw, 47vw"
            className="object-cover brightness-[0.78] saturate-[0.85] transition-[filter,scale] duration-500 ease-out group-hover/tile:scale-[1.045] group-hover/tile:brightness-100 group-hover/tile:saturate-100 group-focus-within/tile:brightness-100 group-focus-within/tile:saturate-100 motion-reduce:group-hover/tile:scale-100"
          />
          {/* The light: off at rest; pointing at the tile or focusing it switches it on, a beam
              from the lamp and a pool where it lands. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0 mix-blend-screen transition-opacity duration-300 group-hover/tile:opacity-100 group-focus-within/tile:opacity-100">
            <div className="absolute inset-x-0 top-3 bottom-0 [background:linear-gradient(to_bottom,rgba(255,222,160,0.7),rgba(255,214,140,0.22)_45%,rgba(255,214,140,0.05)_85%)] [clip-path:polygon(42%_0,58%_0,96%_100%,4%_100%)]" />
            <div className="absolute inset-x-[8%] bottom-[-14%] h-[34%] rounded-[50%] bg-[radial-gradient(closest-side,rgba(255,214,140,0.5),transparent)]" />
          </div>
          {/* The lamp, a little shade like the room's, always there; its bulb glows when on. */}
          <div aria-hidden="true" className="absolute top-0 left-1/2 -translate-x-1/2">
            <div className="h-3 w-10 bg-[#2a3146] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] [clip-path:polygon(22%_0,78%_0,100%_100%,0_100%)] transition-colors duration-300 group-hover/tile:bg-[#b8452c] group-focus-within/tile:bg-[#b8452c]" />
            <div className="mx-auto -mt-px h-1 w-4 rounded-b-full bg-[#4a4436] transition-[background-color,box-shadow] duration-300 group-hover/tile:bg-[#fff0c8] group-hover/tile:shadow-[0_0_16px_6px_rgba(255,214,140,0.8)] group-focus-within/tile:bg-[#fff0c8] group-focus-within/tile:shadow-[0_0_16px_6px_rgba(255,214,140,0.8)]" />
          </div>
          {/* Where it is played, on the poster's foot. */}
          <span className="absolute bottom-2.5 left-2.5 rounded-md bg-[#070b14]/80 px-2 py-0.5 text-[0.72rem] font-semibold text-slate-200 backdrop-blur-sm">
            {tile.where}
          </span>
        </div>

        <div className="flex flex-1 flex-col gap-2 p-3.5 sm:p-4">
          <h3 className="text-[1.02rem] leading-snug font-bold text-slate-50 sm:text-lg">{tile.name}</h3>
          <p className="hidden text-sm leading-snug text-pretty text-[#9cadc5] sm:block">{tile.line}</p>
          <ul className="mt-auto flex flex-col gap-1 pt-1 text-[0.8rem] leading-tight text-slate-400">
            <li className="flex items-start gap-1.5">
              <FiUsers aria-hidden className="mt-px h-3.5 w-3.5 shrink-0 text-[#f0a24b]" />
              {tile.players}
            </li>
            {tile.device ? (
              <li className="flex items-start gap-1.5">
                <FiSmartphone aria-hidden className="mt-px h-3.5 w-3.5 shrink-0 text-[#f0a24b]" />
                {tile.device}
              </li>
            ) : null}
          </ul>
          {/* Looks like a button; the whole tile is the one link. */}
          <span className="mt-2 inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#f0a24b]/45 bg-[#f0a24b]/10 text-sm font-bold text-[#ffd08a] transition-colors duration-200 group-hover/tile:border-[#f0a24b] group-hover/tile:bg-[#f0a24b] group-hover/tile:text-slate-950 group-focus-within/tile:border-[#f0a24b] group-focus-within/tile:bg-[#f0a24b] group-focus-within/tile:text-slate-950">
            <FiPlay aria-hidden className="h-3.5 w-3.5 shrink-0" />
            {tile.cta}
          </span>
        </div>
      </a>
    </li>
  )
}

export default function GamesBandV2({ id = 'n8games-band' }: { id?: string }) {
  if (!N8GAMES_AD.show) return null
  const headingId = `${id}-heading`
  const count = TILES.length - 1
  const playable = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'][count] ?? String(count)
  return (
    <section id={id} aria-labelledby={headingId} className="relative">
      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
        <div className="max-w-2xl">
          <h2 id={headingId} className="text-[2rem] leading-[1.08] font-extrabold tracking-[-0.025em] text-balance text-slate-50 sm:text-[2.6rem] xl:text-5xl">
            Come play what I&apos;ve been building.
          </h2>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-pretty text-[#9cadc5] sm:text-lg">
            {playable} party games, free in your browser. Friends join from their own phones with a code: no account, nothing to install.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 lg:shrink-0">
          <a
            href={N8GAMES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#f0a24b] px-5 text-sm font-bold text-slate-950 transition-[filter] duration-150 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a24b]"
          >
            <FiPlay aria-hidden className="h-4 w-4 shrink-0" />
            Open n8games<span className="sr-only"> (opens in a new tab)</span>
          </a>
          <Link
            href={N8GAMES_PAGE}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-5 text-sm font-semibold text-slate-200 transition-colors duration-150 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a24b]"
          >
            How it&apos;s made<span className="sr-only"> (n8games)</span>
            <FiArrowRight aria-hidden className="h-4 w-4 shrink-0" />
          </Link>
        </div>
      </div>

      <ul className="relative mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-6">
        {TILES.map((tile) => (
          <GameTile key={tile.key} tile={tile} />
        ))}
      </ul>
    </section>
  )
}
