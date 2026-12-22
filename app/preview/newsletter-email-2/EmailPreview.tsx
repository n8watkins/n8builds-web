'use client'
import Link from 'next/link'
import { DESIGNS, type Letter } from './designs'
import EmailReader, { segment, type ReaderProps } from './EmailReader'

/** Round two: the reader with its three designs to switch between. */
export default function EmailPreview({ letter, ...reader }: { letter: Letter } & Omit<ReaderProps, 'top' | 'extra' | 'text'>) {
  return (
    <EmailReader
      {...reader}
      top={(query) => (
        <nav aria-label="Designs" className="flex rounded-xl border border-white/10 bg-white/4 p-1">
          {(Object.keys(DESIGNS) as Letter[]).map((key) => (
            <Link
              key={key}
              href={`/preview/newsletter-email-2/${key}${query}`}
              aria-current={key === letter ? 'page' : undefined}
              prefetch={false}
              scroll={false}
              className={segment(key === letter)}
            >
              {key.toUpperCase()}. {DESIGNS[key].name}
            </Link>
          ))}
        </nav>
      )}
    />
  )
}
