import Image from 'next/image'
import { FaXTwitter } from 'react-icons/fa6'
import { X_PROFILE } from '@/lib/x-profile'

export const X_PROFILE_URL = X_PROFILE.url

const count = new Intl.NumberFormat('en-US')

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
      className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#eff3f4] px-4 text-[15px] font-bold text-[#0f1419] transition-colors hover:bg-[#d7dbdc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d9bf0] focus-visible:ring-offset-2 focus-visible:ring-offset-black ${
        row ? '' : ''
      }`}
    >
      <FaXTwitter className="h-3.5 w-3.5" aria-hidden="true" />
      Follow on X
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
  const stat = (n: number, label: string) => (
    <span className="text-[15px] text-[#71767b]">
      <strong className="font-bold text-[#e7e9ea]">{count.format(n)}</strong> {label}
    </span>
  )
  // One grid, three items: picture, button, text. Stacked (the rail, and a phone):
  // picture and button on one row, text under. A row from 640 px: picture, text, button.
  return (
    <section
      aria-label="Follow on X"
      className={`rounded-2xl border border-[#2f3336] bg-black p-4 text-[#e7e9ea] ${row ? 'sm:p-5' : ''} ${className}`}
      style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif' }}
    >
      <div className={`grid grid-cols-[minmax(4rem,1fr)_auto] items-start gap-x-3 gap-y-3 ${row ? 'sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center sm:gap-x-5' : ''}`}>
        <Image
          src={p.avatar}
          alt=""
          width={64}
          height={64}
          sizes="64px"
          data-x-avatar
          className="aspect-square size-16 min-w-16 shrink-0 rounded-full bg-[#16181c] object-cover outline outline-1 outline-[#2f3336]"
        />
        <div className={`justify-self-end ${row ? 'sm:order-3' : ''}`}>{button}</div>
        <div className={`col-span-2 min-w-0 ${row ? 'sm:order-2 sm:col-span-1' : ''}`}>
          <p className="truncate text-xl font-extrabold leading-6">{p.name}</p>
          <p className="truncate text-[15px] leading-5 text-[#71767b]">@{p.handle}</p>
          <p className="mt-3 text-[15px] leading-5">{p.bio}</p>
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
            {stat(p.following, 'Following')}
            {stat(p.followers, 'Followers')}
          </p>
        </div>
      </div>
    </section>
  )
}
