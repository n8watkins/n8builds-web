import type { Metadata } from 'next'
import BuildLogPreview from './BuildLogPreview'

// The build log, round 4 (owner, 2026-12-21), with the recommended stat pill. /preview/build-log-4/a, /b and
// /c are the same page with each of the three pills. Unlisted: no link leads here and search engines skip it.
export const metadata: Metadata = {
  title: 'Build log preview | n8builds',
  robots: { index: false, follow: false },
}

export const revalidate = 21600

export default function Page() {
  return <BuildLogPreview look="ring" />
}
