import Image from 'next/image'
import { FaXTwitter } from 'react-icons/fa6'
import { X_PROFILE } from '@/lib/x-profile'

export const X_PROFILE_URL = X_PROFILE.url

const count = new Intl.NumberFormat('en-US')

// X's verified check, the same path the post cards draw (tweet-card.tsx).
const VERIFIED =
  'M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.66-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.33 2.19c-1.4-.46-2.91-.2-3.92.81s-1.26 2.52-.8 3.91c-1.31.67-2.2 1.91-2.2 3.34s.89 2.67 2.2 3.34c-.46 1.39-.21 2.9.8 3.91s2.52 1.26 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.68-.88 3.34-2.19c1.39.45 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34zm-11.71 4.2L6.8 12.46l1.41-1.42 2.26 2.26 4.8-5.23 1.47 1.36-6.2 6.77z'

/**
 * A profile card that mirrors his x.com profile in X's dark look (the same
 * colors as the post cards in tweet-card.tsx): picture, name, handle, bio, and
 * the Following and Followers counts. The numbers are typed in by hand in
 * lib/x-profile.ts. It is a plain link, no X script.
 * `row` lays the button beside the text from 640 px (the end of a post).
 */
export default function FollowOnX({ row = false, className = '' }: { row?: boolean; className?: string }) {
  const p = X_PROFILE
  const button = (
    <a
      href={p.url}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#eff3f4] px-4 text-[15px] font-bold text-[#0f1419] transition-colors hover:bg-[#d7dbdc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tweet-blue focus-visible:ring-offset-2 focus-visible:ring-offset-black ${
        row ? '' : ''
      }`}
    >
      Follow on
      <FaXTwitter className="h-[15px] w-[15px]" aria-hidden="true" />
      <span className="sr-only"> X (opens in a new tab)</span>
    </a>
  )
  const stat = (n: number, label: string) => (
    <span className="text-[15px] text-tweet-gray">
      <strong className="font-bold text-tweet-ink">{count.format(n)}</strong> {label}
    </span>
  )
  // One grid, three items: picture, button, text. Stacked (the rail, and a phone):
  // picture and button on one row, text under. A row from 640 px: picture, text, button.
  return (
    <section
      aria-label="Follow on X"
      // The soft light halo lifts the black card off the dark page.
      className={`rounded-2xl border border-[#3a3f44] bg-black p-4 text-tweet-ink shadow-[0_0_0_1px_rgba(255,255,255,0.04),0_0_28px_rgba(231,233,234,0.14)] ${row ? 'sm:p-5' : ''} ${className}`}
      style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif' }}
    >
      <div className={`grid grid-cols-[minmax(4rem,1fr)_auto] items-start gap-x-3 gap-y-3 ${row ? 'sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center sm:gap-x-5' : ''}`}>
        <Image
          src={p.avatar}
          alt=""
          width={64}
          height={64}
          sizes="48px"
          data-x-avatar
          className="aspect-square size-12 min-w-12 shrink-0 rounded-full bg-[#16181c] object-cover outline outline-1 outline-tweet-line"
        />
        <div className={`justify-self-end ${row ? 'sm:order-3' : ''}`}>{button}</div>
        <div className={`col-span-2 min-w-0 ${row ? 'sm:order-2 sm:col-span-1' : ''}`}>
          <p className="flex min-w-0 items-center gap-1 text-[17px] font-extrabold leading-6">
            <span className="truncate">{p.name}</span>
            {p.verified && (
              <>
                <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 shrink-0 fill-current text-tweet-blue">
                  <path d={VERIFIED} />
                </svg>
                <span className="sr-only">Verified account</span>
              </>
            )}
          </p>
          <p className="truncate text-[15px] leading-5 text-tweet-gray">@{p.handle}</p>
          <p className="mt-3 text-[15px] leading-5">{p.bio}</p>
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
            {stat(p.followers, 'Followers')}
            {stat(p.following, 'Following')}
          </p>
        </div>
      </div>
    </section>
  )
}
