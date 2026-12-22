import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import type { StatPillLook } from '@/components/log/StatPill'
import BuildLogPreview from '../BuildLogPreview'

// Round 4 of the build log with each of its three stat pills: a the ring, b the story, c the rail.
const LOOKS = new Map<string, StatPillLook>([
  ['a', 'ring'],
  ['b', 'story'],
  ['c', 'rail'],
])

export const metadata: Metadata = {
  title: 'Build log preview | n8builds',
  robots: { index: false, follow: false },
}

export const revalidate = 21600
export const dynamicParams = false
export const generateStaticParams = () => [...LOOKS.keys()].map((style) => ({ style }))

export default async function Page({ params }: { params: Promise<{ style: string }> }) {
  const look = LOOKS.get((await params).style)
  if (!look) notFound()
  return <BuildLogPreview look={look} />
}
