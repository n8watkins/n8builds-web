import { BuiltToolsGrid, TOOLS_I_BUILT_BLURB, TOOLS_I_BUILT_TITLE } from '@/components/sections/LoadoutDevTools'
import ScribeToolRow from '@/components/sections/ScribeToolRow'
import DesktopAppsEven from '@/components/sections/DesktopAppsEven'
import DesktopAppsClips from '@/components/sections/DesktopAppsClips'
import { HammerIcon } from '@/components/ui/PartIcons'
import LoadoutPartHeading, { HOME_PART_ACCENTS } from '@/components/sections/LoadoutPartHeading'

/**
 * "Tools I've built" (round 9 of 2026-11-09; "Tools I built and use" before) on the homepage, inside its Loadout (the owner's
 * call, 2026-11-01), after the default stacks: Scribe's compact row
 * (ScribeToolRow, since 2026-11-08), then the same
 * cards as on /loadout, in the same groups (round 3 of 2026-11-02). Not pr-post
 * (round 5): The Pull Request Post's card under People I follow, higher on
 * the page, is its one place. Headed by its hammer, hammering (HammerIcon),
 * with no "Built by me" eyebrow and no accent bar (round 8 of 2026-11-09),
 * in the heading every Loadout part shares (LoadoutPartHeading, round 9).
 */
export default function HomeToolsIBuilt({
  appsEven = false,
  tight = false,
  appTours = false,
  appClips = false,
}: {
  appsEven?: boolean
  tight?: boolean
  /** Pulse's and Traybay's clips of themselves at work at every width, as Scribe's row has (DesktopAppCard's `tours`). */
  appTours?: boolean
  /** The three desktop apps as clips of their own windows and nothing else (DesktopAppsClips). */
  appClips?: boolean
}) {
  return (
    <section id="tools-i-built" aria-labelledby="tools-i-built-title" className="mt-14 tight:mt-7">
      <LoadoutPartHeading
        id="tools-i-built-title"
        icon={<HammerIcon />}
        title={TOOLS_I_BUILT_TITLE}
        blurb={TOOLS_I_BUILT_BLURB}
        shortBlurb="Made for myself, used daily. All MIT."
        accent={HOME_PART_ACCENTS.tools}
      />
      <div className="mt-6 tight:mt-3">
        {/* A preview's three app videos (owner, 2026-12-21) or three equal cards (2026-12-13), else Scribe's row over Pulse and Traybay. */}
        {appClips ? (
          <BuiltToolsGrid heading="h4" apps={<DesktopAppsClips />} />
        ) : appsEven ? (
          <BuiltToolsGrid heading="h4" apps={<DesktopAppsEven heading="h5" />} />
        ) : (
          <BuiltToolsGrid heading="h4" lead={<ScribeToolRow />} tight={tight} appTours={appTours} />
        )}
      </div>
    </section>
  )
}
