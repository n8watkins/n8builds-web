import JsonLd from '@/components/JsonLd'
import BuildLogView from '@/components/log/BuildLogView'
import { getBuildLog } from '@/lib/build-log'
import { absoluteUrl, pageMetadata } from '@/lib/seo'

// Rebuilt at most every six hours from GitHub (lib/build-log.ts). A revalidation that
// can't reach GitHub keeps serving the last good page.
export const revalidate = 21600

const DESCRIPTION =
  'What shipped across every n8builds project, month by month: releases and changes pulled from GitHub, plus the occasional note.'

export const metadata = pageMetadata({
  title: 'The build log | n8builds',
  description: DESCRIPTION,
  shareDescription:
    'What shipped across every n8builds project, month by month, straight from GitHub.',
  path: '/builds',
  image: {
    url: '/builds/og.png',
    width: 1200,
    height: 630,
    alt: 'The build log: what shipped across every n8builds project',
  },
})

export default async function BuildLogPage() {
  // Not caught: when GitHub can't be read this throws, and the last good page stays up.
  const log = await getBuildLog()

  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'n8builds builds, most recently active first',
    url: absoluteUrl('/builds'),
    numberOfItems: log.activity.length,
    itemListElement: log.activity.map((build, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: build.name,
      url: absoluteUrl(build.href),
    })),
  }

  return (
    <>
      <JsonLd data={itemList} />
      <BuildLogView log={log} />
    </>
  )
}
