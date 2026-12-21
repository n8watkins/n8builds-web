import EmailPreviewPage, { type PreviewQuery } from './EmailPreviewPage'

export { metadata } from './EmailPreviewPage'
export const dynamic = 'force-dynamic'

/** The recommended design. */
export default function RecommendedEmailPreview({ searchParams }: { searchParams: Promise<PreviewQuery> }) {
  return <EmailPreviewPage letter="a" searchParams={searchParams} />
}
