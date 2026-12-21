import { notFound } from 'next/navigation'
import EmailPreviewPage, { type PreviewQuery } from '../EmailPreviewPage'
import { isLetter } from '../designs'

export { metadata } from '../EmailPreviewPage'
export const dynamic = 'force-dynamic'

export default async function EmailDesignPreview({ params, searchParams }: { params: Promise<{ design: string }>; searchParams: Promise<PreviewQuery> }) {
  const { design } = await params
  if (!isLetter(design)) notFound()
  return <EmailPreviewPage letter={design} searchParams={searchParams} />
}
