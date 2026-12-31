/**
 * The homepage's "Recent updates" (owner, 2026-12-27: "a recent updates section ... things like new
 * games or new projects"): what is new to try, in the owner's words, not every change (that is the
 * build log's job, read from GitHub).
 *
 * To announce something, add it here with a moving clip (`clip`) or a picture (`image` and `alt`). The
 * order here doesn't matter: the section shows the newest MAX_SHOWN by date, and an older one leaves by
 * itself.
 */
export type SiteUpdate = UpdateWords & (WithClip | WithPicture)

interface UpdateWords {
  slug: string
  /** "New game" or "New project": the section's title is "New games" while all it shows are games. */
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
}

/** It moves, as the games do on n8games (owner, 2026-12-30). */
interface WithClip {
  /**
   * What the clip shows. Its files: media/updates/<slug>.webm and .mp4 (960x600), <slug>-phone.mp4
   * (640x400) and <slug>.webp (its first frame, 960x600).
   */
  clip: string
}

interface WithPicture {
  clip?: undefined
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
    clip: 'On a roof above a medieval town, a werewolf rises and howls before a full moon while clouds drift past.',
  },
  {
    slug: 'coldsmoke',
    kind: 'New game',
    date: '2026-12-25',
    title: 'Coldsmoke',
    // Its rooms take 64 (Coldsmoke's README, "Ride together"); 50 is the owner's number (2026-12-30).
    line: 'Snowboard or ski with up to 50 people and voice chat, or ride alone. Spin, flip and slide rails for points.',
    action: 'Play Coldsmoke',
    href: 'https://coldsmoke.n8builds.dev',
    clip: 'A snowboarder rides down a snowy mountain between the trees.',
  },
  {
    slug: 'lighthouse-keeper',
    kind: 'New game',
    date: '2026-12-25',
    title: 'Lighthouse Keeper',
    line: 'Turn the mirrors to light every boat before the storm hits. 70 levels, and a new one every night.',
    action: 'Play Lighthouse Keeper',
    href: 'https://lighthousekeeper.n8builds.dev',
    clip: 'Mirrors on a night sea turn one tap at a time, and red and blue beams light the boats until all four are safe.',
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

export type ScribeNewsIcon = 'voice' | 'native' | 'file' | 'quiet'

/**
 * What is new in Scribe, under the games (owner, 2026-12-30: "some of the features explained linking to
 * the scribe build page"). From the notes of its 0.22.0 release; change it with the next one worth telling.
 */
export const SCRIBE_NEWS: {
  date: string
  title: string
  line: string
  features: { icon: ScribeNewsIcon; title: string; detail: string }[]
  action: string
  href: string
} = {
  date: '2026-12-28',
  title: 'Scribe 0.22',
  line: 'My dictation app for Windows: hold a hotkey, talk, and your words land at your cursor.',
  features: [
    { icon: 'voice', title: 'Paste your voice', detail: 'Tap Shift while you talk, and the recording lands in the chat instead, for AI that can listen.' },
    { icon: 'native', title: 'Now fully native', detail: 'Rebuilt without a web view. Your settings, history and notes stay where they are.' },
    { icon: 'file', title: 'Drop in a file', detail: 'Browse for a recording or drop one in, and get the text.' },
    { icon: 'quiet', title: 'Hears quiet words', detail: 'Softly spoken words and the first word after a pause are kept.' },
  ],
  action: 'See all that Scribe does',
  href: '/builds/scribe',
}

/** The newest first; two of the same day keep the order they are written in. */
export const newestUpdates = (list: SiteUpdate[] = updates, max = MAX_SHOWN): SiteUpdate[] =>
  [...list].sort((a, b) => b.date.localeCompare(a.date)).slice(0, max)
