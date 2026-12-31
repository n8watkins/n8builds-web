/**
 * The homepage's "Recent updates" (owner, 2026-12-27: "a recent updates section ... things like new
 * games or new projects"): what is new to try, in the owner's words, not every change (that is the
 * build log's job, read from GitHub).
 *
 * To announce something, add it here with a 960x600 picture in public/updates/. The order here doesn't
 * matter: the section shows the newest MAX_SHOWN by date, and an older one leaves by itself.
 */
export interface SiteUpdate {
  slug: string
  /** The small label before the date: "New game", "New project". */
  kind: string
  /** The day it could first be tried, YYYY-MM-DD. */
  date: string
  title: string
  /** One or two short sentences: what it is, and what you do in it. */
  line: string
  /** Names what the link does ("Play Coldsmoke"), never "Check it out". */
  action: string
  /** A page of this site ("/..."), or another site, which opens in a new tab. */
  href: string
  /** 960x600, in public/updates/. */
  image: string
  /** What the picture shows. */
  alt: string
}

/** How many the homepage shows. */
export const MAX_SHOWN = 3

export const updates: SiteUpdate[] = [
  {
    slug: 'werwulf',
    kind: 'New game',
    date: '2026-12-30',
    title: 'Werwulf',
    line: 'You are a werewolf in 13th-century London. Follow a scent, climb the roofs and choose who you hunt.',
    action: 'Play Werwulf',
    href: 'https://werwulf.n8builds.dev',
    image: '/updates/werwulf.webp',
    alt: 'A werewolf on a tiled roof howls before a full moon, with the lit windows of a medieval town below.',
  },
  {
    slug: 'coldsmoke',
    kind: 'New game',
    date: '2026-12-25',
    title: 'Coldsmoke',
    line: 'Snowboard or ski down the mountain. Spin, flip and slide rails, then land it to keep the points.',
    action: 'Play Coldsmoke',
    href: 'https://coldsmoke.n8builds.dev',
    image: '/updates/coldsmoke.webp',
    alt: 'A snowboarder rides through snowy trees toward a sharp peak, throwing up a cloud of powder.',
  },
  {
    slug: 'lighthouse-keeper',
    kind: 'New game',
    date: '2026-12-25',
    title: 'Lighthouse Keeper',
    line: 'Turn the mirrors to light every boat before the storm hits. 70 levels, and a new one every night.',
    action: 'Play Lighthouse Keeper',
    href: 'https://lighthousekeeper.n8builds.dev',
    image: '/updates/lighthouse-keeper.webp',
    alt: 'A red and white lighthouse on a small island at night, its beam sweeping over the sea and the boats.',
  },
  {
    slug: 'n8builds-kit',
    kind: 'New project',
    date: '2026-12-22',
    title: 'n8builds kit',
    line: "This site's style kit: its buttons, cards and motion, live to try and adjust.",
    action: 'Open the kit',
    href: '/kit',
    image: '/updates/n8builds-kit.webp',
    alt: "The kit's cover: its name over a field of blue dots, with a small dinosaur made of dots.",
  },
]

/** The newest first; two of the same day keep the order they are written in. */
export const newestUpdates = (list: SiteUpdate[] = updates, max = MAX_SHOWN): SiteUpdate[] =>
  [...list].sort((a, b) => b.date.localeCompare(a.date)).slice(0, max)
