import type { Metadata } from 'next'
import { digestText, renderDigestEmail } from '@/lib/newsletter/digestEmail'
import { digestTemplate } from '@/lib/newsletter/issueTemplate'
import { PreviewShell, inTemplate, loadPost, pickerPosts, viewFrom, type PreviewQuery } from '../newsletter-email-2/EmailPreviewPage'
import DigestPreview from './DigestPreview'
import { PREVIEW_LESSONS } from './previewLessons'

// Round three of the per-post newsletter email (owner, 2026-12-21: "yes, build the new digest preview
// with the animated header"): one design (lib/newsletter/digestEmail.ts), its header moving or still,
// for any real post. Nothing is sent, Kit is never called, and the cron still sends the plain email
// (POST_EMAIL in lib/newsletter/posts.ts). Unlisted: no link leads here and search engines skip it.
export const metadata: Metadata = {
  title: 'Newsletter email, round three | n8builds',
  robots: { index: false, follow: false },
}
export const dynamic = 'force-dynamic'

export default async function DigestEmailPreview({ searchParams }: { searchParams: Promise<PreviewQuery> }) {
  const query = await searchParams
  const { posts, content, failed } = await loadPost(query)
  if (!content) return <PreviewShell failed={failed}>{null}</PreviewShell>

  const lessons = PREVIEW_LESSONS[content.post.slug]
  const template = digestTemplate()
  const email = renderDigestEmail(content, { lessons })
  const still = renderDigestEmail(content, { lessons, still: true })

  return (
    <PreviewShell failed={failed}>
      <DigestPreview
        post={content.post.slug}
        posts={pickerPosts(posts)}
        subject={email.subject}
        previewText={email.previewText}
        docs={{ animated: inTemplate(template, email.content), still: inTemplate(template, still.content) }}
        initialMotion={query.motion === 'still' ? 'still' : 'animated'}
        template={template}
        text={digestText(content, { lessons })}
        initial={viewFrom(query)}
      />
    </PreviewShell>
  )
}
