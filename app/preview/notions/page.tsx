import type { Metadata } from 'next'
import Navbar from '@/components/layout/Navbar'
import NotionsNewsletter from '@/components/blog/NotionsNewsletter'
import { getNotionsTeaser, type Post } from '@/lib/sanity'

// The home page's N8's Notions band redone as a newsletter teaser, for the
// owner to try before it replaces the live band (owner, 2026-12-17).
// Unlisted: no link leads here, it is not in the sitemap, and search engines
// are told to skip it.
export const metadata: Metadata = {
  title: "N8's Notions preview | n8builds",
  robots: { index: false, follow: false },
}

export const revalidate = 21600

async function teaser(): Promise<{ total: number; recent: Post[] }> {
  try {
    return await getNotionsTeaser(4)
  } catch {
    return { total: 0, recent: [] }
  }
}

export default async function NotionsPreview() {
  const { total, recent } = await teaser()
  return (
    <>
      <Navbar />
      <main id="main-content" tabIndex={-1} className="relative min-h-screen bg-darkBlue pt-20 text-slate-100 focus:outline-none md:pt-24">
        {/* The home page's raised band, as the section sits there. */}
        <div className="relative border-y border-white/[0.06] bg-white/[0.022]">
          <div className="mx-auto max-w-site px-5 py-6 sm:px-8">
            <NotionsNewsletter posts={recent} total={total} />
          </div>
        </div>
      </main>
    </>
  )
}
