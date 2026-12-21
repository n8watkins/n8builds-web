import Image from 'next/image'
import Link from 'next/link'
import { FiArrowRight, FiArrowUpRight, FiBookOpen, FiGithub, FiLinkedin } from 'react-icons/fi'
import { FaXTwitter } from 'react-icons/fa6'
import CardActions from '@/components/card/CardActions'
import CardBackdrop, { PortraitRing } from '@/components/card/CardBackdrop'
import HeroPortraitSwap from '@/components/sections/HeroPortraitSwap'
import CardShareButton from '@/components/card/CardShareButton'
import layout from '@/components/card/CardLayout.module.css'
import { PORTRAIT_BLUR } from '@/components/sections/HeroPortraitBlur'
import { redirect } from 'next/navigation'
import { CARD, VCARD_PATH, cardSummary, fullName, primaryActions } from '@/lib/card'
import { phoneFor } from '@/lib/card-phone'
import { cardAccess } from '@/lib/card-token'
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
  LinkedIn: <FiLinkedin className="size-4" aria-hidden="true" />,
  GitHub: <FiGithub className="size-4" aria-hidden="true" />,
  X: <FaXTwitter className="size-[0.95rem]" aria-hidden="true" />,
}

// One link tile of the two by two grid: icon, handle and arrow on a line, and what the tile does under it.
const tile =
  'flex h-full flex-col gap-1 rounded-xl border border-white/8 bg-[#0a1122] px-3 py-(--link-pad) text-slate-200 transition-colors hover:border-white/16 hover:bg-[#121a2e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 max-[400px]:px-2.5'
// The brand's cyan, on a cyan-tinted tile (owner, 2026-12-09: "the icons themselves should be blue").
const tileIcon = 'flex size-7 shrink-0 items-center justify-center rounded-lg bg-cyan-400/12 text-cyan-300 ring-1 ring-inset ring-cyan-300/25'
const tileAction = 'block whitespace-nowrap text-[0.86rem] font-semibold leading-tight max-[400px]:text-[0.8rem] max-[340px]:text-[0.74rem]'
// The handle beside the icon; a 320px screen has no room for it, and the icon already says which network it is.
const tileHandle = 'min-w-0 flex-1 truncate text-[0.78rem] text-slate-400 max-[400px]:text-[0.72rem] max-[340px]:invisible'

/**
 * n8builds.dev/card: the owner's networking card, for someone he just met
 * (the printed card's QR, his phone, or a shared link). Its job is to
 * connect: save his contact, reach him, send him yours. The whole card fits
 * one phone screen without scrolling (sizes in CardLayout.module.css). Unlisted for now
 * (app/card/layout.tsx).
 *
 * Only with a card token (owner, 2026-12-13: "if you go to /card it just
 * redirects you, because you can only access it from my QR code, or maybe if I
 * give you a temporary share link"): `?k=<token>` from his card app, or the
 * printed card's own `?src=card` (and the PDF's `?src=pdf`). Anything else goes
 * home. The token's kind picks the number Call, Text and Save contact carry,
 * read per request from the Worker's secrets (lib/card-phone.ts); the printed
 * card has none.
 */
export default async function CardPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams
  const kind = await cardAccess(query)
  if (!kind) redirect('/')
  const card = { ...CARD, phone: phoneFor(kind) }
  // The contact file takes the same pass as the page.
  const vcardPath = `${VCARD_PATH}?${typeof query.k === 'string' ? `k=${encodeURIComponent(query.k)}` : `src=${query.src}`}`
  const name = fullName(card)
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="relative isolate focus:outline-none min-h-svh overflow-hidden bg-darkBlue text-slate-100 sm:flex sm:items-center sm:justify-center sm:py-6"
    >
      {/* A faint grid with lights racing along its lines, over two drifting glows. */}
      <CardBackdrop />

      <div
        data-card-block="sm"
        // Call and Text add a row of buttons, which the one-screen fit has to count (CardLayout.module.css).
        data-phone={card.phone ? '' : undefined}
        className={`${layout.fit} mx-auto w-full max-w-[26rem] px-5 pb-(--gap) sm:rounded-3xl sm:border sm:border-white/8 sm:bg-slate-950/90 sm:px-7 sm:pb-8 sm:shadow-[0_30px_80px_-30px_rgba(8,145,178,0.35)] sm:backdrop-blur-sm`}
      >
        <header className="flex h-(--header) items-center justify-between">
          <Link href="/" aria-label="n8builds.dev home" className="-ml-1 flex min-h-11 items-center gap-2 rounded-lg px-1 text-sm font-bold tracking-tight text-slate-200 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300">
            <Image src={card.brand.mark.src} alt="" width={card.brand.mark.width} height={card.brand.mark.height} sizes="30px" className="h-[22px] w-auto" />
            {card.brand.siteLabel}
          </Link>
          <CardShareButton />
        </header>

        <section aria-labelledby="card-name" className="mt-[calc(var(--gap)*0.5)] flex flex-col items-center text-center">
          <div data-card-block="" className="relative size-(--portrait)">
            <PortraitRing />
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
            {/* The homepage hero's second look: the watercolor portrait fades in and out over the photo, inside its border. */}
            <div className="absolute inset-[3px]">
              <HeroPortraitSwap sizes="112px" />
            </div>
          </div>
          {/* A block for the backdrop's lights: none runs behind the name (owner, 2026-12-09: "a little bit distracting"). */}
          <div data-card-block="" className="mt-(--name-gap) px-2">
            <h1 id="card-name" className="text-(length:--name) font-extrabold leading-none tracking-tight text-slate-50">
              {name}
            </h1>
            <p className="mt-2 text-[0.95rem] font-semibold leading-snug text-cyan-200">{CARD.title}</p>
            <p className="mt-0.5 text-[0.9rem] leading-snug text-balance text-slate-300">{CARD.tagline}</p>
          </div>
        </section>

        <CardActions
          actions={primaryActions(card)}
          email={card.email}
          phone={card.phone}
          vcardPath={vcardPath}
          turnstileSiteKey={turnstileSiteKey()}
        />

        {/* The site gets a tile of its own, bigger than the links under it, with a light running round it: the owner wants people to visit it (2026-12-08). */}
        <Link href="/" data-card-block="" className={`${layout.site} group mt-(--gap) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300`}>
          <span className={`${layout.siteInner} gap-3 px-3.5 py-(--tile-pad) max-[340px]:gap-2.5`}>
            <span className={`${layout.neon} flex size-(--tile-logo) shrink-0 items-center justify-center rounded-xl`}>
              <Image src={card.brand.mark.src} alt="" width={card.brand.mark.width} height={card.brand.mark.height} sizes="32px" className="h-auto w-[62%]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block whitespace-nowrap text-[1.1rem] font-extrabold leading-tight tracking-tight text-slate-50 max-[340px]:text-base">Check out my site</span>
              <span className="mt-0.5 block text-[0.9rem] font-semibold leading-snug text-cyan-200">{card.brand.siteLabel}</span>
              <span className="block whitespace-nowrap text-[0.8rem] leading-snug text-slate-300 max-[340px]:text-[0.72rem]">The apps and tools I&rsquo;ve built</span>
            </span>
            <span className={`${layout.arrow} flex size-8 shrink-0 items-center justify-center rounded-full bg-cyan-300 text-slate-950`}>
              <FiArrowRight className="size-[1.15rem]" aria-hidden="true" strokeWidth={2.6} />
            </span>
          </span>
        </Link>

        {/* Two by two: the three profiles and the newsletter (owner, 2026-12-08), so the card still fits one screen. */}
        <nav aria-label="Find me online" className="mt-2.5">
          <ul className="grid grid-cols-2 gap-2">
            {CARD.socials.map((s) => (
              <li key={s.label}>
                <a href={s.tapUrl ?? s.url} target="_blank" rel="noopener noreferrer" className={tile}>
                  <span className="flex items-center gap-2">
                    <span className={tileIcon}>{ICONS[s.label]}</span>
                    <span className={tileHandle}>{s.handle}</span>
                    <FiArrowUpRight className="size-3.5 shrink-0 text-slate-450" aria-hidden="true" />
                  </span>
                  <span className={tileAction}>
                    {s.action}
                    {/* The icon names the network for the eye; this names it for a screen reader. */}
                    <span className="sr-only"> on {s.label}</span>
                    <span className="sr-only"> (opens in a new tab)</span>
                  </span>
                </a>
              </li>
            ))}
            <li>
              <Link href={CARD.newsletter.path} className={tile}>
                <span className="flex items-center gap-2">
                  <span className={tileIcon}>
                    <FiBookOpen className="size-4" aria-hidden="true" />
                  </span>
                  <span className={tileHandle}>{CARD.newsletter.name}</span>
                  <FiArrowRight className="size-3.5 shrink-0 text-slate-450" aria-hidden="true" />
                </span>
                <span className={tileAction}>{CARD.newsletter.action}</span>
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </main>
  )
}
