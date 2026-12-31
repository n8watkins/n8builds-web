import type { Build } from './builds'
import { UPCOMING_LISTED } from './upcoming'

// The shelves are where each build is shown on the site, derived from the
// single source of truth (data/builds.tsx), so adding a build = it shows up on
// the right shelf. No parallel dataset, no duplicated links.

// The owner's daily drivers lead /loadout's "Apps and tools I've built"; every other
// build is in the homepage Lab: extensions in their showcase, everything else
// (web apps and tools alike) a featured row, unless it is kept off the homepage. The Lab has no tools part (the
// owner's call, 2026-11-01): the tools I built and use are in the Loadout.
export type Shelf = 'mine' | 'featured' | 'extension' | 'desktop' | 'upcoming' | 'index'

export interface ShelfMeta {
  id: Shelf
  /** Where the shelf is: a build page's "Back to" link goes here. */
  href: string
  label: string // the "Back to" link's name
}

export const shelfMeta: Record<Shelf, ShelfMeta> = {
  // Scribe, my daily driver: the desktop apps group of /loadout's "Apps and tools I've built" (2026-12-02).
  mine: { id: 'mine', href: '/loadout#desktop-apps', label: "Desktop apps I've built" },
  featured: { id: 'featured', href: '/#featured', label: 'Featured' },
  extension: { id: 'extension', href: '/#extensions', label: 'Extensions' },
  // Pulse's and Traybay's shelf: the carousel on /builds, "Apps I've built" since 2026-12-23. The id and
  // the #desktop-builds anchor keep their names so old links still land.
  desktop: { id: 'desktop', href: '/builds#desktop-builds', label: "Apps I've built" },
  // A build with a row in the homepage's What's cookin' (Solara, 2026-12-30).
  upcoming: { id: 'upcoming', href: '/#upcoming', label: 'What’s cookin’' },
  // A build that isn't on the homepage (n8games, release-kit): /builds lists its entries.
  index: { id: 'index', href: '/builds', label: 'all builds' },
}

// Classify a build onto a shelf: the owner's daily drivers, the extensions
// (and the extension starter), and everything else featured.
export function getShelf(build: Build): Shelf {
  if (build.mine) return 'mine'
  if (UPCOMING_LISTED.some((p) => p.slug === build.slug)) return 'upcoming'
  if (build.homepage === false) return 'index'
  if (build.category === 'Desktop app') return 'desktop'
  switch (build.category) {
    case 'Chrome extension':
    case 'Starter template':
      return 'extension'
    default:
      return 'featured'
  }
}
