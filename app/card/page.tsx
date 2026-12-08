import Image from 'next/image'
import Link from 'next/link'
import { FiArrowRight, FiArrowUpRight, FiGithub, FiGlobe, FiLinkedin } from 'react-icons/fi'
import { FaXTwitter } from 'react-icons/fa6'
import CardActions from '@/components/card/CardActions'
import CardShareButton from '@/components/card/CardShareButton'
import { PORTRAIT_BLUR } from '@/components/sections/HeroPortraitBlur'
import { CARD, VCARD_PATH, cardSummary, fullName, primaryActions } from '@/lib/card'
import { turnstileSiteKey } from '@/lib/security/turnstileSiteKey'
import { pageMetadata } from '@/lib/seo'

export const metadata = {
  ...pageMetadata({
    title: `${fullName(CARD)} | n8builds`,
    description: `${cardSummary(CARD)} Save my contact, reach me, or send me yours.`,
    path: '/card',
  }),
  robots: { index: false, follow: false },
}

const ICONS: Record<string, React.ReactNode> = {
  LinkedIn: <FiLinkedin className="size-5" aria-hidden="true" />,
  GitHub: <FiGithub className="size-5" aria-hidden="true" />,
  X: <FaXTwitter className="size-[1.15rem]" aria-hidden="true" />,
}

/**
 * n8builds.dev/card: the owner's networking card, for someone he just met
 * (the printed card's QR, his phone, or a shared link). Its job is to
 * connect: save his contact, reach him, send him yours. The primary actions
 * sit on the first screen of any phone (375x667 up). Unlisted for now
 * (app/card/layout.tsx); /card?src=card|phone|link says where a visit came from.
 */
export default function CardPage() {
  const name = fullName(CARD)
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="relative isolate focus:outline-none min-h-svh overflow-hidden bg-darkBlue text-slate-100 sm:flex sm:items-center sm:justify-center sm:py-12"
    >
      {/* A soft cyan light behind the portrait, and the hero's faint grid fading out under it. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[30rem] bg-[radial-gradient(ellipse_at_50%_0%,rgba(34,211,238,0.16),transparent_65%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[26rem] bg-[linear-gradient(rgba(148,163,184,0.07)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.07)_1px,transparent_1px)] bg-size-[28px_28px] mask-[linear-gradient(to_bottom,black,transparent)]"
      />

      <div className="mx-auto w-full max-w-[26rem] px-5 pb-10 sm:rounded-3xl sm:border sm:border-white/8 sm:bg-slate-950/50 sm:px-7 sm:pb-8 sm:shadow-[0_30px_80px_-30px_rgba(8,145,178,0.35)] sm:backdrop-blur-sm">
        <header className="flex h-14 items-center justify-between">
          <Link href="/" aria-label="n8builds.dev home" className="-ml-1 flex min-h-11 items-center gap-2 rounded-lg px-1 text-sm font-bold tracking-tight text-slate-200 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-400">
            <Image src="/brand/n8-mark.png" alt="" width={1086} height={826} sizes="30px" className="h-[22px] w-auto" />
            n8builds.dev
          </Link>
          <CardShareButton />
        </header>

        <section aria-labelledby="card-name" className="mt-3 flex flex-col items-center text-center [@media(max-height:700px)]:mt-1">
          <div className="relative size-28 [@media(max-height:700px)]:size-24">
            <div aria-hidden="true" className="absolute -inset-1 rounded-full bg-linear-to-br from-cyan-400/70 via-sky-500/30 to-blue-600/70" />
            <Image
              src="/hero/portrait.jpg"
              alt={`${name}`}
              fill
              preload
              fetchPriority="high"
              sizes="112px"
              placeholder="blur"
              blurDataURL={PORTRAIT_BLUR}
              className="rounded-full border-[3px] border-darkBlue object-cover"
            />
          </div>
          <h1 id="card-name" className="mt-4 text-[2rem] font-extrabold leading-none tracking-tight text-slate-50 [@media(max-height:700px)]:mt-3 [@media(max-height:700px)]:text-[1.75rem]">
            {name}
          </h1>
          <p className="mt-2.5 text-[0.95rem] font-semibold leading-snug text-cyan-200">{CARD.title}</p>
          <p className="mt-1 text-[0.9rem] leading-snug text-balance text-slate-300">{CARD.tagline}</p>
        </section>

        <CardActions
          actions={primaryActions(CARD)}
          email={CARD.email}
          phone={CARD.phone}
          vcardPath={VCARD_PATH}
          turnstileSiteKey={turnstileSiteKey()}
        />

        <nav aria-label="Find me online" className="mt-6 overflow-hidden rounded-2xl border border-white/8 bg-slate-900/50">
          <ul className="divide-y divide-white/6">
            {CARD.socials.map((s) => (
              <li key={s.label}>
                <a
                  href={s.tapUrl ?? s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-14 items-center gap-3.5 px-4 text-slate-200 transition-colors hover:bg-white/4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cyan-400"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/6 text-slate-200">{ICONS[s.label]}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[0.95rem] font-semibold">
                      {s.action}
                      {/* The icon names the network for the eye; this names it for a screen reader. */}
                      <span className="sr-only"> on {s.label}</span>
                    </span>
                    <span className="block truncate text-[0.8rem] text-slate-400">{s.handle}</span>
                  </span>
                  <FiArrowUpRight className="size-4 shrink-0 text-slate-450" aria-hidden="true" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
            <li>
              <Link
                href="/"
                className="flex min-h-14 items-center gap-3.5 px-4 text-slate-200 transition-colors hover:bg-white/4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cyan-400"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-cyan-400/10 text-cyan-300">
                  <FiGlobe className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.95rem] font-semibold">Check out my site</span>
                  <span className="block truncate text-[0.8rem] text-slate-400">The apps and tools I&rsquo;ve built</span>
                </span>
                <FiArrowRight className="size-4 shrink-0 text-slate-450" aria-hidden="true" />
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </main>
  )
}
