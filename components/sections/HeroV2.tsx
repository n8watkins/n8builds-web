import React, { useId } from 'react'
import { FiBriefcase, FiGithub } from 'react-icons/fi'
import { CiLinkedin } from 'react-icons/ci'
import { FaXTwitter } from 'react-icons/fa6'
import FadeIn from '@/components/ui/FadeIn'
import CardLights from '@/components/card/CardLights'
import { PortraitRing } from '@/components/card/CardBackdrop'
import { CELL, COLS, ROWS } from '@/components/card/cardGrid'
import { whoamiTyping } from '@/components/features/WhoamiTerminal'
import HeroChainMeter from '@/components/sections/HeroChainMeter'
import HeroPortraitPhoto from '@/components/sections/HeroPortraitPhoto'
import { whoami, whoamiTitle } from '@/data/loadout'
import { LINKEDIN_URL } from '@/lib/links'
import { refHref } from '@/lib/referrals'
import styles from './HeroV2.module.css'

/** The portrait's rendered width at each breakpoint (its size-* classes below), less its 3px border. */
const PORTRAIT_SIZES = '(max-width: 359px) 7rem, (max-width: 767px) 8rem, (max-width: 1023px) 9rem, 10rem'

const SOCIALS = [
  { href: 'https://github.com/n8watkins', label: 'GitHub', icon: <FiGithub className="h-[1.6rem] w-[1.6rem]" /> },
  { href: LINKEDIN_URL, label: 'LinkedIn', icon: <CiLinkedin className="h-8 w-8" /> },
  { href: 'https://x.com/n8watkins', label: 'X', icon: <FaXTwitter className="h-[1.4rem] w-[1.4rem]" /> },
]

/**
 * The home page hero, redesigned, on the preview at /preview/sidebar only
 * (owner, 2026-12-12: "dramatically change how the hero looks", keep the
 * copy and the prompt -> build -> ship -> repeat chain, and "do what we did
 * with the card ... have that line animation on our hero section"). The live
 * hero (Hero.tsx) is unchanged.
 *
 * One idea: the networking card's grid, with its lights racing along the
 * lines, spread across the whole hero, and the hero's copy set on it as one
 * centered nameplate. The lights run in the open between and around the
 * blocks of copy (each marked data-card-block), never under them. The
 * portfolio site's hero is a split (text left, portrait right, a terminal
 * window); this one is centered, has no window, and carries the card's
 * turning ring round the portrait and its running light round the one link a
 * recruiter needs.
 *
 * Rendered on the server: the copy fades in with CSS from the first paint;
 * only the lights' canvas, the chain's wire meter and the portrait's photo
 * fade run script. The canvas stops while the hero is off screen or the tab is
 * hidden; under reduced motion it is off and the grid stands still.
 */
export default function HeroV2() {
  const grid = useId()
  return (
    <div
      id="home"
      data-lights-root=""
      className="relative isolate flex flex-col items-center justify-center overflow-hidden select-none md:min-h-[min(calc(100svh-250px),1000px)]"
    >
      {/* The backdrop: a still pool of light, and the card's grid with its lights. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className={styles.glow} />
        <div className={styles.grid}>
          <svg
            className="absolute top-0 left-1/2 -translate-x-1/2"
            width={COLS * CELL}
            height={ROWS * CELL}
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
          >
            <defs>
              <pattern id={grid} width={CELL} height={CELL} patternUnits="userSpaceOnUse">
                <path d={`M.5 ${CELL}V.5H${CELL}`} stroke="rgba(148,163,184,0.085)" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#${grid})`} />
          </svg>
          {/* Subdued, and behind everything (owner on the card, 2026-12-09). */}
          <CardLights dim={0.62} most={5} />
        </div>
      </div>

      <div className="relative mx-auto flex w-full max-w-site flex-col items-center px-5 pt-24 pb-16 text-center sm:px-8 md:pt-[5.5rem] md:pb-10">
        {/* The nameplate: the portrait in its turning ring, beside the name from md up, above it on phones. */}
        <div data-card-block="" className="flex flex-col items-center gap-5 md:flex-row md:gap-9">
          <div className="hero-portrait-in relative size-28 shrink-0 min-[360px]:size-32 md:size-36 lg:size-40">
            <PortraitRing />
            <div className="absolute inset-0 rounded-full bg-darkBlue p-[3px]">
              <HeroPortraitPhoto sizes={PORTRAIT_SIZES} />
            </div>
          </div>
          <div className="flex flex-col items-center md:items-start">
            <FadeIn
              as="h1"
              delay={0.08}
              // One line on every phone: the font scales with the screen, at most 3.2rem.
              className="text-[min(3.2rem,calc((100vw-2.5rem)/6.6))] leading-none font-extrabold tracking-tight whitespace-nowrap text-slate-50 sm:text-6xl/none lg:text-[5.25rem]/none"
            >
              n8builds.dev
            </FadeIn>
            <FadeIn
              as="p"
              delay={0.16}
              className="mt-3 bg-linear-to-r from-cyan-300 via-cyan-400 to-blue-500 bg-clip-text text-[min(1.5rem,calc((100vw-2.5rem)/10.25))] font-bold tracking-tight whitespace-nowrap text-transparent sm:text-3xl md:mt-4"
            >
              Think big. Ship fast.
            </FadeIn>
          </div>
        </div>

        {/* whoami, without the terminal window (the portfolio's hero has that window):
            its title, then its two lines typing themselves out (whoami-type, app/globals.css). */}
        <div data-card-block="" className="mt-9 md:mt-11">
          <FadeIn delay={0.1} data-terminal="" className="font-mono">
            <p data-terminal-title="" className="text-[0.7rem] tracking-wide text-slate-400 min-[360px]:text-[0.75rem] sm:text-[0.8rem]">
              <span className="text-cyan-400/80">{whoamiTitle.path}</span>
              <span className="text-slate-475"> :: </span>
              <span className="text-slate-200">{whoamiTitle.name}</span>
            </p>
            <div className="mt-2.5 space-y-1 text-[min(1rem,calc((100vw-2.5rem)/23.4))] leading-relaxed whitespace-nowrap sm:text-[1.05rem] lg:text-lg">
              {whoami.map((line, i) => (
                <p key={i} className="text-slate-200">
                  <span
                    className="whoami-type"
                    style={{
                      ['--chars' as string]: line.length,
                      ['--start' as string]: `${whoamiTyping.starts[i]}s`,
                      ['--hold' as string]: `${whoamiTyping.holds[i]}s`,
                    }}
                  >
                    <span>{line}</span>
                  </span>
                  {i === whoami.length - 1 && (
                    <span className="whoami-prompt" style={{ ['--start' as string]: `${whoamiTyping.end}s` }}>
                      <span className="whoami-cursor" aria-hidden="true" />
                    </span>
                  )}
                </p>
              ))}
            </div>
          </FadeIn>
        </div>

        {/* The build loop, as on the live hero: a comet traces each chip, then
            runs the loop-back wire from repeat back into prompt. Its styles are
            .n8-cnode and friends in app/globals.css. */}
        <div data-card-block="" className="mt-8 md:mt-9">
          <FadeIn
            effect="in"
            delay={0.45}
            className="relative w-fit font-mono text-[0.66rem] select-none [--n8wire:280px] min-[360px]:text-[0.74rem] sm:text-[0.9rem] sm:[--n8wire:335px]"
          >
            <HeroChainMeter />
            <div className="flex items-center gap-1 min-[360px]:gap-1.5">
              {['prompt', 'build', 'ship', 'repeat'].map((w, i, arr) => (
                <React.Fragment key={w}>
                  <span
                    className={`n8-cnode rounded-md border px-1.5 py-1 tracking-wide lowercase min-[360px]:px-2 sm:px-3 sm:py-1.5${
                      i === 0 ? ' n8-first' : i < arr.length - 1 ? ' n8-split' : ''
                    }`}
                    style={{
                      ['--n8delay' as string]: `${(i === 0 ? -0.53 : i * 1.8) - 8.2}s`,
                      ['--n8start' as string]: i === 0 ? '153deg' : i === arr.length - 1 ? '172deg' : '0deg',
                      ...(i === 0 ? { ['--n8k' as string]: 0.92, ['--n8tail' as string]: '21.5%', ['--n8mid' as string]: '23.5%' } : {}),
                    }}
                  >
                    {w}
                  </span>
                  {i < arr.length - 1 && (
                    <span className="n8-carrow" style={{ animationDelay: `${(i === 0 ? 0.43 : i * 1.8 + 0.88) - 8.2}s` }}>
                      →
                    </span>
                  )}
                </React.Fragment>
              ))}
            </div>
            <svg className="n8-loop" viewBox="0 0 100 16" preserveAspectRatio="none" aria-hidden="true">
              <path
                className="n8-loop-base"
                d="M98,0 L98,9 Q98,14 93,14 L7,14 Q2,14 2,9 L2,0"
                fill="none"
                strokeWidth="1.25"
                vectorEffect="non-scaling-stroke"
              />
              <path
                className="n8-loop-comet"
                d="M98,0 L98,9 Q98,14 93,14 L7,14 Q2,14 2,9 L2,0"
                fill="none"
                strokeWidth="2"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray="16 999"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </FadeIn>
        </div>

        {/* For someone hiring, the portfolio, in the card's running light; then the profiles. */}
        <div data-card-block="" className="mt-9 flex flex-col items-center gap-3 sm:flex-row sm:gap-5 md:mt-10">
          <FadeIn as="p" effect="in" delay={0.55} className="flex items-center gap-3 text-sm text-slate-400">
            <span>Hiring?</span>
            {/* Counted and in a new tab, like every Portfolio link (2026-11-08). */}
            <a
              href={refHref('portfolio', 'hero')}
              target="_blank"
              rel="noopener noreferrer"
              className={`${styles.hire} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300`}
            >
              <span className={`${styles.hireFace} min-h-10 px-4 text-sm font-semibold text-cyan-100`}>
                <FiBriefcase className="h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
                Check out my portfolio
                <span className="sr-only"> (opens in a new tab)</span>
              </span>
            </a>
          </FadeIn>
          <span aria-hidden="true" className="hidden h-6 w-px bg-white/10 sm:block" />
          <FadeIn effect="in" delay={0.65} as="nav" aria-label="Social links" className="flex items-center gap-0.5">
            {SOCIALS.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${s.label} (opens in a new tab)`}
                className="flex h-12 w-12 items-center justify-center rounded-lg text-slate-400 transition-all duration-150 hover:bg-white/8 hover:text-slate-200 focus-visible:outline-2 focus-visible:outline-cyan-300"
              >
                {s.icon}
              </a>
            ))}
          </FadeIn>
        </div>
      </div>
    </div>
  )
}
