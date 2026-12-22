import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { builds, getBuild } from '@/data/builds'
import JsonLd from '@/components/JsonLd'
import { buildJsonLd, pageMetadata, shareSummary, summarize } from '@/lib/seo'
import BuildPageView from './BuildPageView'

interface BuildPageProps {
  params: Promise<{ slug: string }>
}

// The builds list is static: any other slug is a plain 404.
export const dynamicParams = false

// "Recent activity" comes from the build log (GitHub), refreshed every six hours.
export const revalidate = 21600

export function generateStaticParams() {
  return builds.map((b) => ({ slug: b.slug }))
}

export async function generateMetadata({ params }: BuildPageProps): Promise<Metadata> {
  const { slug } = await params
  const build = getBuild(slug)
  if (!build) notFound()

  return pageMetadata({
    // The tagline says what the thing is, to someone who only sees a search result.
    title: `${build.name}: ${build.tagline} | n8builds`,
    description: summarize(`${build.tagline}. ${build.solution}`),
    shareDescription: shareSummary(build.solution),
    path: `/builds/${slug}`,
    image: {
      url: `/builds/${slug}/og.png`,
      width: 1200,
      height: 630,
      alt: `${build.name}: ${build.tagline}`,
    },
  })
}

export default async function BuildPage({ params }: BuildPageProps) {
  const { slug } = await params
  const build = getBuild(slug)
  if (!build) notFound()
  return (
    <>
      {/* Scribe's page describes itself, with its version and download (ScribePage). */}
      {slug === 'scribe' ? null : <JsonLd data={buildJsonLd(build)} />}
      <BuildPageView build={build} />
    </>
  )
}
