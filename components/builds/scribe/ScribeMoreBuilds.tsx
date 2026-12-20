import Image from 'next/image'
import Link from 'next/link'
import { FiArrowRight } from 'react-icons/fi'
import { builds } from '@/data/builds'
import { SCRIBE_MORE } from '@/data/scribe-page'
import { BUILD_ICONS } from '@/lib/build-meta'
import { serifHeading } from './theme'

/**
 * "More builds" under Scribe's preview (owner, 2026-12-20: the live page's
 * three generic cards became these). Scribe's sibling desktop apps first,
 * Pulse and Traybay (native Windows tray apps in Slint and Rust, like Scribe),
 * then the strongest other build, each saying why you'd open it
 * (data/scribe-page.ts). Calm cards: icon, name, kind, one reason, between
 * hairlines rather than in boxes.
 */
export default function ScribeMoreBuilds() {
  const cards = SCRIBE_MORE.flatMap((m) => {
    const build = builds.find((b) => b.slug === m.slug)
    return build ? [{ ...m, build, icon: BUILD_ICONS[m.slug] }] : []
  })
  return (
    <section aria-labelledby="more-builds-heading" data-more-builds>
      <h2 id="more-builds-heading" className={`${serifHeading} text-4xl leading-none sm:text-5xl`}>
        More <em className="text-[#8EA2FF]">builds.</em>
      </h2>
      <p className="mt-4 max-w-[36rem] text-[0.95rem] leading-relaxed text-[#BDB9AF]">
        Pulse and Traybay are Scribe&apos;s siblings: native Windows tray apps, also in Slint and Rust.
      </p>
      <ul className="mt-8 grid border-t border-[#ECE8DE]/12 md:grid-cols-3 md:gap-x-10">
        {cards.map(({ slug, kind, why, build, icon }) => (
          <li key={slug} className="border-b border-[#ECE8DE]/12 md:border-b-0">
            <Link
              href={`/builds/${slug}`}
              className="group -mx-3 flex h-full gap-4 rounded-xl px-3 py-6 transition-colors hover:bg-[#ECE8DE]/[0.03] focus-visible:outline-2 focus-visible:outline-[#8EA2FF] md:flex-col"
              data-more-build={slug}
            >
              {icon ? (
                <Image
                  src={icon}
                  alt=""
                  width={44}
                  height={44}
                  unoptimized={icon.endsWith('.svg')}
                  className="h-11 w-11 shrink-0 rounded-xl ring-1 ring-[#ECE8DE]/10"
                />
              ) : null}
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-baseline gap-x-2.5">
                  <span className="text-lg font-semibold text-[#ECE8DE] transition-colors group-hover:text-[#8EA2FF]">{build.name}</span>
                  <span className="font-mono text-[0.7rem] tracking-wider text-[#9C988E] uppercase">{kind}</span>
                </span>
                <span className="mt-1.5 block text-[0.95rem] leading-relaxed text-pretty text-[#BDB9AF]">{why}</span>
                <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#8EA2FF]">
                  Open {build.name}
                  <FiArrowRight aria-hidden className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
