import type { Metadata } from 'next'
import ScribePage from '@/components/builds/scribe/ScribePage'
import { getBuild } from '@/data/builds'

// Scribe's page as it will be the day 0.22.0 ships, with voice paste on it
// (owner, 2026-12-27), for him to look at first. Unlisted: no link leads here
// and search engines are told to skip it. It is /builds/scribe's own component
// with one switch on; docs/DECISIONS.md has what it waits for and what release
// day takes. Not at /preview/builds/scribe, which redirects to the live page
// for good, and browsers remember that.
export const revalidate = 21600

export const metadata: Metadata = {
  title: 'Scribe preview | n8builds',
  robots: { index: false, follow: false },
}

export default function ScribeVoicePreview() {
  return <ScribePage build={getBuild('scribe')!} voicePaste />
}
