import type { Metadata } from 'next'
import BuildLogView from '@/components/log/BuildLogView'
import { getBuildLog, getBuildLogSample } from '@/lib/build-log'

// The build log, round 5 (owner, 2026-12-21, on round 4 at /preview/build-log-4): private and public activity
// told apart by color, six months instead of a year, and two shorter cards of one height. He approved it for
// /builds on 2026-12-22, so both show the same page (BuildLogView); this one is kept so his link still
// answers, and shows a labeled recorded copy when GitHub can't be read.
// Unlisted: no link leads here and search engines skip it.
export const metadata: Metadata = {
  title: 'Build log preview | n8builds',
  robots: { index: false, follow: false },
}

export const revalidate = 21600

export default async function Page() {
  const live = await getBuildLog().then(
    (log) => log,
    () => null,
  )
  return <BuildLogView log={live ?? (await getBuildLogSample())} sample={!live} />
}
