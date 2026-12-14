import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { builds, getBuild } from '@/data/builds'
import BuildPageView from '@/app/builds/[slug]/BuildPageView'

// A build's page with a live demo the owner has not put on the live page yet (the build's
// `previewDemo`): Traybay's real window built for the browser (2026-12-13), until the Slint
// license question is settled. Unlisted: no link leads here and search engines are told to skip it.
export const dynamicParams = false
export const revalidate = 21600

export function generateStaticParams() {
  return builds.filter((b) => b.previewDemo).map((b) => ({ slug: b.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const build = getBuild(slug)
  return { title: `${build?.name ?? 'Build'} preview | n8builds`, robots: { index: false, follow: false } }
}

export default async function BuildPreview({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const build = getBuild(slug)
  if (!build?.previewDemo) notFound()
  return <BuildPageView build={build} previewDemo />
}
