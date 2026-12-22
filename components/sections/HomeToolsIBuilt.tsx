import { BuiltToolsGrid, TOOLS_I_BUILT_BLURB, TOOLS_I_BUILT_TITLE } from '@/components/sections/LoadoutDevTools'
import ScribeToolRow from '@/components/sections/ScribeToolRow'
import DesktopAppsEven from '@/components/sections/DesktopAppsEven'
import DesktopAppsClips from '@/components/sections/DesktopAppsClips'
import { HammerIcon } from '@/components/ui/PartIcons'
import LoadoutPartHeading, { HOME_PART_ACCENTS } from '@/components/sections/LoadoutPartHeading'

/**
 * "Tools I've built" (round 9 of 2026-11-09; "Tools I built and use" before) on the homepage, inside its Loadout (the owner's
 * call, 2026-11-01), after the default stacks: Scribe, Pulse and Traybay as
 * videos of their own windows (DesktopAppsClips, live since 2026-12-22), then the same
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
}: {
  appsEven?: boolean
  /** The tight phone page keeps the desktop apps the owner had shaped for it (2026-12-17): Scribe's row and "Try it out". */
  tight?: boolean
  /** /preview/app-tours: Scribe's row over Pulse's and Traybay's cards with their tours (DesktopAppCard's `tours`). */
  appTours?: boolean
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
        {/* The three app videos, else a preview's own: three equal cards (2026-12-13), or Scribe's row over Pulse and Traybay. */}
        {appsEven ? (
          <BuiltToolsGrid heading="h4" apps={<DesktopAppsEven heading="h5" />} />
        ) : tight || appTours ? (
          <BuiltToolsGrid heading="h4" lead={<ScribeToolRow />} tight={tight} appTours={appTours} />
        ) : (
          <BuiltToolsGrid heading="h4" apps={<DesktopAppsClips />} />
        )}
      </div>
    </section>
  )
}
