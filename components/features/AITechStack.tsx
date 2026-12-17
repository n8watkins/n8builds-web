import type { CSSProperties } from 'react'
import Image from 'next/image'
import { isInlineSvgIcon, stackIconSrc } from '@/lib/stackIcons'
import Marquee from '@/components/magicui/marquee'
import StackTile from '@/components/ui/StackTile'
import DinoEasterEgg from '@/components/features/dino/DinoEasterEgg'
import { ai_agents, ai_tools, dev_stack, rowDuration, stackLinkHref, type AIStackItem } from '@/data/stack'

// A tile, its project link resolved for this site: builds open their page here,
// the portfolio's projects (NetTrailers) theirs on portfolio.n8builds.dev. Its
// mark is a file, loaded lazily (lib/stackIcons.ts), sized like the inline one.
const tile = (tech: AIStackItem) => (
  <StackTile
    key={tech.name}
    name={tech.name}
    icon={
      isInlineSvgIcon(tech.icon) ? (
        <Image src={stackIconSrc(tech.name)} alt="" width={28} height={28} unoptimized className="h-7 w-7" />
      ) : (
        tech.icon
      )
    }
    description={tech.description}
    link={tech.link && { text: tech.link.text, ...stackLinkHref(tech.link, 'n8builds') }}
  />
)

/**
 * The homepage's AI kit marquee: hovering a tile (or focusing or tapping it)
 * shows how I use it, linked to the project that uses it. `dino` adds the easter egg (a pixel dino walking the rows, see
 * components/features/dino/).
 *
 * While the rows move, the tiles sit well apart (2.5rem across and between
 * the rows' tiles) so the gaps read clearly wider than the dino that hops and
 * falls through them; the dino's jumps are sized from the measured gaps.
 * Under reduced motion (no dino, the tiles wrap into a grid) they keep the
 * tighter default spacing.
 *
 * A server component: the tiles' brand icons never ship as JavaScript. As a
 * client component it sent all 60 icons' path data as a 30 KB script on every
 * homepage load, which pushed the phone LCP past its Lighthouse budget
 * (2026-11-09). Since 2026-12-13 they are not inline SVG in the HTML either,
 * but lazily loaded files (lib/stackIcons.ts). Marquee and StackTile stay
 * client components and take the tiles as children.
 */
export function AITechStack({ dino = false, trackDino = true }: { dino?: boolean; trackDino?: boolean }) {
  return (
    <div
      data-dino-panel={dino || undefined}
      // The dino game sends its rounds here (app/api/game): counts only, no cookies.
      data-dino-stats={dino && trackDino ? '/api/game' : undefined}
      // With the dino, the music toggle sits in the top right corner: under
      // reduced motion (no dino, but the music still plays) the grid starts
      // below it.
      className={`relative flex w-full flex-col items-center justify-center overflow-hidden select-none [-webkit-tap-highlight-color:transparent] motion-safe:gap-6 rounded-3xl border border-white/6 bg-linear-to-br from-[#081427] via-[#0a1a33] to-[#081427] py-8 motion-safe:pt-24 motion-safe:pb-12 tight:rounded-2xl tight:motion-safe:gap-4 tight:motion-safe:pt-14 tight:motion-safe:pb-4 ${dino ? 'motion-reduce:pt-12' : ''}`}
    >
      <Marquee
        label="AI agents"
        reverse
        pauseOnHover
        data-marquee-row
        style={{ '--duration': rowDuration(ai_agents.length) } as CSSProperties}
        className="motion-safe:[--gap:2.5rem]"
      >
        {ai_agents.map(tile)}
      </Marquee>
      <Marquee
        label="AI tools"
        pauseOnHover
        data-marquee-row
        style={{ '--duration': rowDuration(ai_tools.length) } as CSSProperties}
        className="motion-safe:[--gap:2.5rem]"
      >
        {ai_tools.map(tile)}
      </Marquee>
      <Marquee
        label="Dev stack"
        reverse
        pauseOnHover
        data-marquee-row
        style={{ '--duration': rowDuration(dev_stack.length) } as CSSProperties}
        className="motion-safe:[--gap:2.5rem]"
      >
        {dev_stack.map(tile)}
      </Marquee>
      {dino && <DinoEasterEgg />}
      <div className="pointer-events-none absolute left-0 h-full w-1/4 bg-linear-to-r from-[#081427] to-transparent motion-reduce:hidden" />
      <div className="pointer-events-none absolute right-0 h-full w-1/4 bg-linear-to-l from-[#081427] to-transparent motion-reduce:hidden" />
    </div>
  )
}

export default AITechStack
