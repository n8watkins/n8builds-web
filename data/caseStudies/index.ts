import type { CaseStudy } from './types'
import { scribe } from './scribe'

/** Every build's case study, by slug. Unlisted previews for now (owner, 2026-12-16). */
export const caseStudies: CaseStudy[] = [scribe]

export const getCaseStudy = (slug: string) => caseStudies.find((study) => study.slug === slug)
