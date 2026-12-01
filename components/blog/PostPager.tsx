import Link from 'next/link'
import { FiArrowLeft, FiArrowRight } from 'react-icons/fi'
import { formatPostDate } from '@/lib/blog-utils'
import type { Post } from '@/lib/sanity'

/** The notes either side of this one: `newer` and `older`, from the list newest first. */
export function neighbours<T extends Pick<Post, 'slug'>>(all: T[], slug: string): { newer?: T; older?: T } {
  const i = all.findIndex((p) => p.slug.current === slug)
  if (i < 0) return {}
  return { newer: all[i - 1], older: all[i + 1] }
}

function Side({ post, dir, hrefBase }: { post?: Post; dir: 'newer' | 'older'; hrefBase: string }) {
  if (!post) return <span aria-hidden="true" className="hidden sm:block" />
  const Icon = dir === 'older' ? FiArrowLeft : FiArrowRight
  return (
    <Link
      href={`${hrefBase}/${post.slug.current}`}
      rel={dir === 'older' ? 'prev' : 'next'}
      className={`group flex min-w-0 flex-col gap-1.5 rounded-xl border border-white/10 bg-white/3 p-4 transition-colors hover:border-cyan-400/40 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
        dir === 'newer' ? 'sm:items-end sm:text-right' : ''
      }`}
    >
      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-450 transition-colors group-hover:text-cyan-300">
        {dir === 'older' && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
        {dir === 'older' ? 'Older note' : 'Newer note'}
        {dir === 'newer' && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
      </span>
      <span className="line-clamp-2 font-semibold leading-snug text-slate-100">{post.title}</span>
      <time dateTime={post.publishedAt} className="font-mono text-xs text-slate-450">
        {formatPostDate(post.publishedAt)}
      </time>
    </Link>
  )
}

/** Previous and next note links at the end of a post. Renders nothing when there is neither. */
export default function PostPager({ newer, older, hrefBase = '/blog' }: { newer?: Post; older?: Post; hrefBase?: string }) {
  if (!newer && !older) return null
  return (
    <nav aria-label="More notes in order" className="mt-10 grid gap-3 sm:grid-cols-2">
      <Side post={older} dir="older" hrefBase={hrefBase} />
      <Side post={newer} dir="newer" hrefBase={hrefBase} />
    </nav>
  )
}
