import Image from 'next/image'
import { FaXTwitter } from 'react-icons/fa6'

export const X_PROFILE_URL = 'https://x.com/n8watkins'
// The site's own one-line bio (lib/seo.ts, the person's description).
const BIO = 'Building software in public: apps, AI tools, Chrome extensions, and build logs.'

/**
 * A small "Follow on X" card: photo, name, handle, one line about me and a
 * button. No follower counts and no X script: it is a plain link.
 * `row` lays the button beside the text from 640 px (the end of a post).
 */
export default function FollowOnX({ row = false, className = '' }: { row?: boolean; className?: string }) {
  return (
    <section
      aria-label="Follow on X"
      className={`rounded-2xl border border-white/10 bg-white/3 p-4 ${row ? 'sm:flex sm:items-center sm:gap-5 sm:p-5' : ''} ${className}`}
    >
      <div className={`flex items-center gap-3 ${row ? 'sm:min-w-0 sm:flex-1' : ''}`}>
        <Image
          src="/hero/portrait.jpg"
          alt=""
          width={48}
          height={48}
          sizes="48px"
          className="h-12 w-12 shrink-0 rounded-full object-cover ring-1 ring-white/15"
        />
        <div className="min-w-0">
          <p className="truncate font-semibold leading-tight text-slate-100">Nathan Watkins</p>
          <p className="truncate font-mono text-sm leading-snug text-slate-450">@n8watkins</p>
        </div>
      </div>
      <p className={`mt-3 text-sm leading-relaxed text-[#9cadc5] ${row ? 'sm:mt-0 sm:flex-1' : ''}`}>{BIO}</p>
      <a
        href={X_PROFILE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={`mt-4 inline-flex h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-white/10 bg-white/4 px-4 text-sm font-semibold text-slate-200 transition-colors hover:border-cyan-400/40 hover:bg-white/[0.07] hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
          row ? 'sm:mt-0 sm:w-auto sm:shrink-0' : ''
        }`}
      >
        <FaXTwitter className="h-4 w-4" aria-hidden="true" />
        Follow on X
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </section>
  )
}
