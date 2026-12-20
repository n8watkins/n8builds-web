import type { Metadata } from 'next'
import Navbar from '@/components/layout/Navbar'
import { renderPostEmail, sanityRecentPosts, type NewsletterPost } from '@/lib/newsletter/posts'
import EmailFrame from './EmailFrame'

// What the newsletter email for a post will look like (owner, 2026-12-20: "an automatic preview of
// the newsletter email"). Every new N8's Notions post becomes a Kit broadcast made by the cron
// (lib/newsletter/posts.ts); this page renders the very HTML the cron hands Kit, with the same
// builder (renderPostEmail) and the same Sanity fields, inside a frame like Kit's Classic template.
// Nothing is sent and Kit is never called. Unlisted: no link leads here and search engines skip it.
export const metadata: Metadata = {
  title: 'Newsletter email preview | n8builds',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

/** Kit's Classic template, approximately: a white page, one 600px column, its footer. Kit adds the real wrapper. */
function inKitClassic(content: string): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<base target="_blank">
<style>
  html, body { margin: 0; background: #ffffff; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; color: #353535; font-size: 18px; line-height: 1.5; -webkit-font-smoothing: antialiased; }
  .wrap { max-width: 600px; margin: 0 auto; padding: 24px 20px 8px; }
  h1 { font-size: 30px; line-height: 1.25; margin: 0 0 16px; }
  h1 a { color: #222222; text-decoration: none; }
  p { margin: 0 0 18px; }
  a { color: #0a7ea4; }
  img { max-width: 100%; }
  .foot { max-width: 600px; margin: 8px auto 0; padding: 20px 20px 32px; border-top: 1px solid #eeeeee; color: #8a8a8a; font-size: 13px; line-height: 1.6; text-align: center; }
  .foot a { color: #8a8a8a; }
</style></head>
<body><div class="wrap">
${content}
</div>
<div class="foot">
  <p style="margin:0 0 6px">Kit adds this footer: <a href="#">Unsubscribe</a> · <a href="#">Update your profile</a></p>
  <p style="margin:0">The postal address from your Kit settings</p>
</div></body></html>`
}

const fmt = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/Los_Angeles' })

export default async function NewsletterEmailPreview({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams
  const asked = typeof query.post === 'string' ? query.post : undefined
  let posts: NewsletterPost[] = []
  let error = false
  try {
    posts = await sanityRecentPosts()
  } catch {
    error = true
  }
  const post = posts.find((p) => p.slug === asked) ?? posts[0]
  const email = post ? renderPostEmail(post) : null

  return (
    <>
      <Navbar />
      <main id="main-content" tabIndex={-1} className="relative min-h-screen bg-darkBlue text-slate-100 focus:outline-none">
        <div className="mx-auto max-w-site px-5 pb-20 pt-28 sm:px-8 md:pt-36">
          <header className="max-w-2xl">
            <p className="font-mono text-[0.7rem] font-bold uppercase tracking-[0.22em] text-cyan-400">Preview, nothing is sent</p>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-50 sm:text-4xl">The newsletter email</h1>
            <p className="mt-3 text-base leading-relaxed text-muted-blue">
              Each new N8&apos;s Notions post is emailed to the subscribers who picked posts. This is that email, built by
              the same code the site uses to hand it to Kit, which sends it at the next weekday 7:00 AM Pacific at least an
              hour after the post goes up.
            </p>
          </header>

          {posts.length > 0 && post && (
            <form method="get" className="mt-6 flex max-w-2xl flex-col gap-2 sm:flex-row sm:items-center" data-email-picker>
              <label htmlFor="email-post" className="text-sm font-semibold text-slate-300 sm:shrink-0">
                Post
              </label>
              <select
                id="email-post"
                name="post"
                defaultValue={post.slug}
                className="h-11 min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0a1526] px-3 text-[16px] text-slate-100 focus:border-cyan-400/50 focus:outline-none sm:text-[15px]"
              >
                {posts.map((p, i) => (
                  <option key={p._id} value={p.slug}>
                    {i === 0 ? 'Latest: ' : ''}
                    {p.title} ({fmt(p.publishedAt)})
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="h-11 rounded-xl border border-white/10 bg-white/5 px-4 text-sm font-semibold text-slate-200 transition-colors hover:border-cyan-400/30 hover:bg-white/10"
              >
                Show this one
              </button>
            </form>
          )}

          {email && post ? (
            <section aria-label="The email" className="mt-8 max-w-[680px]" data-email-preview>
              {/* The inbox line: who it is from is Kit's sender, the rest is the email's own. */}
              <dl className="rounded-t-2xl border border-white/10 bg-[#0a1526] px-4 py-3 text-sm sm:px-5">
                <div className="flex gap-3">
                  <dt className="w-20 shrink-0 text-slate-400">Subject</dt>
                  <dd className="min-w-0 font-semibold text-slate-50" data-email-subject>
                    {email.subject}
                  </dd>
                </div>
                <div className="mt-1.5 flex gap-3">
                  <dt className="w-20 shrink-0 text-slate-400">Preview</dt>
                  <dd className="min-w-0 text-slate-300" data-email-preview-text>
                    {email.previewText}
                  </dd>
                </div>
                <div className="mt-1.5 flex gap-3">
                  <dt className="w-20 shrink-0 text-slate-400">To</dt>
                  <dd className="min-w-0 text-slate-300">Subscribers tagged Everything or n8 Notions posts</dd>
                </div>
              </dl>
              <div className="overflow-hidden rounded-b-2xl border-x border-b border-white/10">
                <EmailFrame doc={inKitClassic(email.content)} title={`The email for "${post.title}"`} />
              </div>
              <details className="mt-4 text-sm text-slate-400">
                <summary className="cursor-pointer font-semibold text-slate-300 hover:text-cyan-200">The HTML sent to Kit</summary>
                <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-all rounded-xl border border-white/8 bg-[#0a1526] p-3 font-mono text-xs text-slate-300" data-email-html>
                  {email.content}
                </pre>
              </details>
              <p className="mt-3 text-xs leading-relaxed text-slate-450">
                The white frame approximates Kit&apos;s Classic template, which wraps the email and adds the unsubscribe link and
                postal address. Fonts and colors in a real inbox follow that template and the mail app.
              </p>
            </section>
          ) : (
            <p className="mt-8 max-w-2xl rounded-xl border border-white/8 px-4 py-6 text-sm text-slate-400" data-email-none>
              {error ? 'The posts could not be read from Sanity just now. Try again in a minute.' : 'No published posts yet.'}
            </p>
          )}
        </div>
      </main>
    </>
  )
}
