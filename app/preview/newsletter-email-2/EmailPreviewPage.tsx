import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import Navbar from '@/components/layout/Navbar'
import { formatPostDate } from '@/lib/blog-utils'
import { renderIssueEmail, sanityIssueContent } from '@/lib/newsletter/issue'
import { kitTemplate } from '@/lib/newsletter/issueTemplate'
import { SITE, sanityRecentPosts, type NewsletterPost } from '@/lib/newsletter/posts'
import { DESIGNS, type Letter } from './designs'
import EmailPreview from './EmailPreview'
import type { ReaderProps } from './EmailReader'

// The per-post newsletter email, redesigned (owner, 2026-12-21: "These emails and the newsletters
// suck. Make them better."): three designs of the same real post, each shown the way a reader would
// see it, inside the Kit template that goes with it (lib/newsletter/issue.ts, issueTemplate.ts).
// Nothing is sent, Kit is never called, and the cron still sends the plain email
// (POST_EMAIL in lib/newsletter/posts.ts). Unlisted: no link leads here and search engines skip it.
export const metadata: Metadata = {
  title: 'Newsletter email designs | n8builds',
  robots: { index: false, follow: false },
}

export type PreviewQuery = Record<string, string | string[] | undefined>
type PreviewSearch = Promise<PreviewQuery>

/** The email as Kit would send it: the template, with its variables filled in. */
export function inTemplate(template: string, content: string): string {
  // Functions, so a "$&" in a post is never read as a replacement pattern.
  const body = template
    .replace('{{ message_content }}', () => content)
    .replace('{{ unsubscribe_url }}', '#')
    .replace('{{ subscriber_preferences_url }}', '#')
    .replace('{{ address }}', 'The postal address from your Kit settings')
    // This site's own pictures come from the server being looked at, so a new one shows before it is live.
    .replaceAll(`src="${SITE}/`, 'src="/')
    .replaceAll(`srcset="${SITE}/`, 'srcset="/')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><base target="_blank"></head><body>${body}</body></html>`
}

/** The posts to pick from, and the asked one (or the newest) with its body. */
export async function loadPost(query: Awaited<PreviewSearch>) {
  const asked = query.post
  try {
    const posts = await sanityRecentPosts()
    const post = posts.find((p) => p.slug === asked) ?? posts[0]
    return { posts, content: post ? await sanityIssueContent(post) : null, failed: false }
  } catch {
    return { posts: [], content: null, failed: true }
  }
}

export const pickerPosts = (posts: NewsletterPost[]) => posts.map((p) => ({ slug: p.slug, label: `${p.title} (${formatPostDate(p.publishedAt)})` }))

/** How the address asks for the email to be shown. */
export const viewFrom = (query: PreviewQuery): ReaderProps['initial'] => ({
  width: query.width === 'phone' ? 'phone' : 'desktop',
  mode: query.mode === 'dark' || query.mode === 'inverted' ? query.mode : 'light',
  images: query.images !== 'off',
})

/** The page round an email, or why there is none. */
export function PreviewShell({ failed, children }: { failed: boolean; children: ReactNode }) {
  return (
    <>
      <Navbar />
      <main id="main-content" tabIndex={-1} className="relative min-h-screen bg-darkBlue text-slate-100 focus:outline-none">
        <div className="mx-auto max-w-[46rem] px-5 pb-20 pt-24 sm:px-8 md:pt-28">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-50 sm:text-center">The newsletter email</h1>
          {children ?? (
            <p className="mt-8 rounded-xl border border-white/8 px-4 py-6 text-sm text-slate-400" data-email-none>
              {failed ? 'The posts could not be read from Sanity just now. Try again in a minute.' : 'No published posts yet.'}
            </p>
          )}
        </div>
      </main>
    </>
  )
}

export default async function EmailPreviewPage({ letter, searchParams }: { letter: Letter; searchParams: PreviewSearch }) {
  const query = await searchParams
  const { posts, content, failed } = await loadPost(query)
  const { design } = DESIGNS[letter]
  const template = kitTemplate(design)
  const email = content && renderIssueEmail(content, design)

  return (
    <PreviewShell failed={failed}>
      {email && content ? (
        <EmailPreview
          letter={letter}
          post={content.post.slug}
          posts={pickerPosts(posts)}
          subject={email.subject}
          previewText={email.previewText}
          doc={inTemplate(template, email.content)}
          template={template}
          initial={viewFrom(query)}
        />
      ) : null}
    </PreviewShell>
  )
}
