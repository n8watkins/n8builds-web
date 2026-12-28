/**
 * n8games on this site: its address, its build page and its ad, in one place.
 *
 * The games site lives at games.n8builds.dev (partygames.n8builds.dev until
 * 2026-12-28, which still leads there). The ad, the /games card and the build
 * page follow N8GAMES_URL; each game's own link is in games/.
 */

/** The games site. */
export const N8GAMES_URL = 'https://games.n8builds.dev'

/** The open-source repository: the party kit, the room and the site. */
export const N8GAMES_REPO = 'https://github.com/n8watkins/n8-games'

/**
 * The build page. A stable address: the games site links back to it
 * ("Learn more"), so keep it.
 */
export const N8GAMES_PAGE = '/builds/n8games'

/**
 * The build page's share card picture (1200x630 JPEG, the room in its right half):
 * the owner's render, cropped clear of the join code and QR code painted on its wall.
 */
export const N8GAMES_SHARE = '/games/n8games/share.jpg'

/** A game's own page under it ("How it's made"): /builds/n8games/<slug>, a stable address. */
export const gamePage = (slug: string) => `${N8GAMES_PAGE}/${slug}`

/**
 * The ad for n8games (owner, 2026-11-16): a wide picture of the rendered party
 * room, one line, "Play" to the games site and "Learn more" to the build page.
 * It runs on the homepage (before the portfolio ad) and at the top of /games.
 * `show: false` takes it off both; swap the words or the pictures here.
 */
export const N8GAMES_AD = {
  show: true,
  eyebrow: 'n8games',
  heading: "Come play what I've been building",
  body: "Party games I've been playing around with: friends join from their phones with a code, walk a little piece around the room and pick the next game by standing in its light. Five are playable now, more are on the way.",
  play: { label: 'Play', href: N8GAMES_URL },
  more: { label: 'Learn more', href: N8GAMES_PAGE },
  /** The owner's render (from n8watkins/n8-games, landing/public/img/hero-2000.webp). */
  image: {
    /** The whole room, 2:1, from 640px. */
    wide: { src: '/games/n8games/room-wide.webp', width: 2000, height: 1000 },
    /** Cropped close on the pieces, 16:10, for phones (and the /games card). */
    close: { src: '/games/n8games/room-action.webp', width: 960, height: 600 },
    alt: 'A rendered party room: a red pawn punches a robot with a boxing glove on a spring, a yellow slime zooms past and a white ghost looks on, under lamps and game posters, with the join code by the door.',
  },
} as const
