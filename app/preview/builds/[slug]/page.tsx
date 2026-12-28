import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { builds, getBuild } from '@/data/builds'
import BuildPageView from '@/app/builds/[slug]/BuildPageView'
import { hasDesktopLayout } from '@/lib/downloads'

// A build's page as it may become, for the owner to look at before the live page changes.
// Unlisted: no link leads here and search engines are told to skip it.
// - A build with a `previewDemo`: its live demo, not on the live page yet (Traybay's real
//   window built for the browser, 2026-12-13, until it went live 2026-12-16).
// - A desktop app with a live demo (Pulse, Traybay): the new desktop app layout
//   (owner, 2026-12-16: the app's identity in a sticky sidebar, a short why and build, a
//   short build log), pending his look. /builds/<slug> stays as it is meanwhile.
// Scribe's previews became its live page (owner, 2026-12-21 and 28): next.config.mjs redirects them.
export const dynamicParams = false
export const revalidate = 21600

const previewed = (slug: string) => {
  const build = getBuild(slug)
  return build && (build.previewDemo || hasDesktopLayout(build)) ? build : undefined
}

export function generateStaticParams() {
  return builds.filter((b) => previewed(b.slug)).map((b) => ({ slug: b.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const build = getBuild(slug)
  return { title: `${build?.name ?? 'Build'} preview | n8builds`, robots: { index: false, follow: false } }
}

export default async function BuildPreview({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const build = previewed(slug)
  if (!build) notFound()
  return <BuildPageView build={build} previewDemo desktopLayout />
}
