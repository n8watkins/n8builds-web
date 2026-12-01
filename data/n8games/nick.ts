import type { Credit, GameLink } from './types'

/**
 * Nick Saraev's credit, the same on every n8games page that carries it: the
 * "Thank you" card on the n8games page and the "Credit" section of each game
 * that started from one of his prompts (owner, 2026-11-30: "inspired by Nick
 * Saraev", his YouTube channel, both videos, and his free prompt packs in Maker
 * Zero on Skool). A standing owner rule (2026-11-15): credit Nick and keep his
 * wording; never remove the credit. The videos' titles are his, as he wrote them.
 */

export const NICK_CHANNEL: GameLink = { label: '@nicksaraev on YouTube', href: 'https://www.youtube.com/@nicksaraev', youtube: true }

/** Both videos whose build prompts the games started from. */
export const NICK_VIDEOS: GameLink[] = [
  { label: 'I Threw $1000 at Fable 5.2 to Build The Coolest Demos Possible', href: 'https://www.youtube.com/watch?v=wpFw66kKixU', youtube: true },
  { label: '13 INSANE Things You Can Build w/ Claude Fable 5.2', href: 'https://www.youtube.com/watch?v=5mA9Hab09Do', youtube: true },
]

export const NICK_SKOOL: GameLink = { label: 'Maker Zero on Skool', href: 'https://www.skool.com/maker-zero/about' }

const PACKS = 'His prompt packs are free in Maker Zero, his community on Skool.'
const FINE = "Nick's prompts and any wording taken from them remain his. This project is not affiliated with Nick Saraev or endorsed by him."

/**
 * The credit card: "Inspired by Nick Saraev" with his picture, the page's own
 * lines (which prompt a game started from), where his prompt packs are, both
 * videos, his channel, any links of the page's own and Maker Zero, then the
 * fine print (the page's own after his).
 */
export function nickCredit({ lines, links = [], fine = [] }: { lines: string[]; links?: GameLink[]; fine?: string[] }): Credit {
  return {
    heading: 'Inspired by Nick Saraev',
    avatar: 'nick',
    body: [...lines, PACKS],
    videos: NICK_VIDEOS,
    links: [NICK_CHANNEL, ...links, NICK_SKOOL],
    fine: [FINE, ...fine],
  }
}
