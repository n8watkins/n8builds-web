import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import CaseStudyPage from '@/components/case-study/CaseStudyPage'
import { caseStudies, getCaseStudy } from '@/data/caseStudies'

// A build's case study, for the owner to look at before any goes live (2026-12-16):
// Scribe's first. Unlisted: no link leads here and search engines are told to skip it.
export const dynamicParams = false

export function generateStaticParams() {
  return caseStudies.map((study) => ({ slug: study.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const study = getCaseStudy(slug)
  return {
    title: `${study?.title ?? 'Case study'} | n8builds`,
    description: study?.description,
    robots: { index: false, follow: false },
  }
}

export default async function CaseStudyPreview({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const study = getCaseStudy(slug)
  if (!study) notFound()
  return <CaseStudyPage study={study} />
}
