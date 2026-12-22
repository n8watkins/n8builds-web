import { builds } from '@/data/builds'
import { SCRIBE_MORE } from '@/data/scribe-page'
import MoreBuildCard from './MoreBuildCard'
import { serifHeading } from './theme'

/**
 * "More that runs on your PC" at the end of Scribe's preview (owner,
 * 2026-12-21): Pulse, Traybay and VoiceDock, each led by a picture of the app
 * itself and one reason to open it (data/scribe-page.ts).
 */
export default function ScribeMoreBuilds() {
  return (
    <section aria-labelledby="more-builds-heading" data-more-builds>
      <h2 id="more-builds-heading" className={`${serifHeading} text-[2.6rem] leading-none text-balance sm:text-6xl`}>
        More that runs on <em className="text-scribe-accent">your PC.</em>
      </h2>
      <ul className="mt-10 grid gap-x-8 gap-y-12 sm:mt-12 md:grid-cols-3 md:gap-x-6 xl:gap-x-10">
        {SCRIBE_MORE.map((more) => {
          const build = builds.find((b) => b.slug === more.slug)
          return build ? (
            <li key={more.slug}>
              <MoreBuildCard name={build.name} {...more} />
            </li>
          ) : null
        })}
      </ul>
    </section>
  )
}
