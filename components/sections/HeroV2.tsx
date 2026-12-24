import React from 'react'
import { FiBriefcase, FiGithub } from 'react-icons/fi'
import { CiLinkedin } from 'react-icons/ci'
import { FaXTwitter } from 'react-icons/fa6'
import { LuFlaskConical } from 'react-icons/lu'
import FadeIn from '@/components/ui/FadeIn'
import CardLights from '@/components/card/CardLights'
import { PortraitRing } from '@/components/card/CardBackdrop'
import { CELL } from '@/components/card/cardGrid'
import { HERO_FIELD, heroFieldStyle } from '@/components/sections/HeroField'
import { whoamiTyping } from '@/components/features/WhoamiTerminal'
import BuildLoop from '@/components/ui/BuildLoop'
import HeroPortraitPhoto from '@/components/sections/HeroPortraitPhoto'
import { whoami, whoamiTitle } from '@/data/loadout'
import { LINKEDIN_URL } from '@/lib/links'
import { refHref } from '@/lib/referrals'
import styles from './HeroV2.module.css'

/** The portrait's rendered width at each breakpoint (its size-* classes below), less its 3px border. */
const PORTRAIT_SIZES = '(max-width: 359px) 170px, (max-width: 767px) 190px, (max-width: 1023px) 9rem, 10rem'

const SOCIALS = [
  { href: 'https://github.com/n8watkins', label: 'GitHub', icon: <FiGithub className="h-[1.6rem] w-[1.6rem]" /> },
  { href: LINKEDIN_URL, label: 'LinkedIn', icon: <CiLinkedin className="h-8 w-8" /> },
  { href: 'https://x.com/n8watkins', label: 'X', icon: <FaXTwitter className="h-[1.4rem] w-[1.4rem]" /> },
]

/**
 * The home page hero (owner, 2026-12-12: "dramatically change how the hero
 * looks", keep the copy and the prompt -> build -> ship -> repeat chain, and
 * "do what we did with the card ... have that line animation on our hero
 * section"; live on / since 2026-12-13). It replaced the split hero with the
 * terminal window and the lit squares.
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
  return (
    <div
      id="home"
      data-lights-root=""
      className="relative isolate flex flex-col items-center justify-center overflow-hidden select-none md:min-h-[min(calc(100svh-250px),1000px)]"
    >
      {/* The backdrop: a still pool of light, and the card's grid with its lights. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className={styles.glow} />
        <div data-hero-field="" className={styles.grid} style={{ ...heroFieldStyle, ['--cell' as string]: `${CELL}px` }}>
          <div className={styles.lines} />
          {/* Subdued, and behind everything (owner on the card, 2026-12-09); only inside the fade. */}
          <CardLights dim={0.62} most={5} field={HERO_FIELD} />
        </div>
      </div>

      <div className="relative mx-auto flex w-full max-w-site flex-col items-center px-5 pt-[5.5rem] pb-16 text-center sm:px-8 md:pt-[5.5rem] md:pb-10 tight:pt-[5.25rem] tight:pb-5">
        {/* The nameplate: the portrait in its turning ring, beside the name from md up, above it on phones. */}
        <div data-card-block="" className="flex flex-col items-center gap-5 md:flex-row md:gap-9 tight:gap-3">
          <div className="hero-portrait-in relative size-44 shrink-0 xs:size-[196px] md:size-36 lg:size-40 tight:size-32">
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
        <div data-card-block="" className="mt-7 md:mt-11 tight:mt-5">
          <FadeIn delay={0.1} data-terminal="" className="font-mono">
            <p data-terminal-title="" className="text-[0.7rem] tracking-wide text-slate-400 xs:text-[0.75rem] sm:text-[0.8rem]">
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

        {/* The build loop: a comet traces each chip, then
            runs the loop-back wire from repeat back into prompt. Its styles are
            .n8-cnode and friends in app/globals.css. */}
        <div data-card-block="" className="mt-7 md:mt-9 tight:mt-4">
          <FadeIn
            effect="in"
            delay={0.45}
            className="relative w-fit font-mono text-[0.66rem] select-none [--n8wire:280px] xs:text-[0.74rem] sm:text-[0.9rem] sm:[--n8wire:335px]"
          >
            <BuildLoop />
          </FadeIn>
        </div>

        {/* For someone hiring, the portfolio, in the card's running light; for everyone else, the Lab
            further down this page (owner, 2026-12-24); then the profiles. One row from lg up, the
            profiles on a row of their own below that, and on phones the buttons stack at one width. */}
        <div data-card-block="" className="mt-7 flex flex-col items-center gap-1 sm:gap-3 md:mt-10 lg:flex-row lg:gap-5 tight:mt-5 tight:gap-1">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-6">
            <FadeIn as="p" effect="in" delay={0.55} className="flex items-center gap-3 text-sm text-slate-400">
              <span>Hiring?</span>
              {/* Counted and in a new tab, like every Portfolio link (2026-11-08). */}
              <a
                href={refHref('portfolio', 'hero')}
                target="_blank"
                rel="noopener noreferrer"
                className={`${styles.hire} focus-visible:focus-ring`}
              >
                {/* 41px, and the light's 1.5px edge on each side: 44px to the finger. */}
                <span className={`${styles.hireFace} min-h-[41px] px-4 text-sm font-semibold text-cyan-100`}>
                  <FiBriefcase className="h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
                  Check out my portfolio
                  <span className="sr-only"> (opens in a new tab)</span>
                </span>
              </a>
            </FadeIn>
            <FadeIn effect="in" delay={0.6} className="flex">
              {/* A plain jump: html's scroll-padding and smooth scrolling (app/globals.css) land it under the navbar. */}
              <a href="#lab" className={`${styles.lab} min-h-11 w-full px-4 text-sm font-semibold focus-visible:focus-ring`}>
                <LuFlaskConical className="h-4 w-4 shrink-0" aria-hidden="true" />
                See what I&apos;m building
              </a>
            </FadeIn>
          </div>
          <span aria-hidden="true" className="hidden h-6 w-px bg-white/10 lg:block" />
          <FadeIn effect="in" delay={0.65} as="nav" aria-label="Social links" className="flex items-center gap-0.5">
            {SOCIALS.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${s.label} (opens in a new tab)`}
                className="flex h-12 w-12 tight:size-10 items-center justify-center rounded-lg text-slate-400 transition-all duration-150 hover:bg-white/8 hover:text-slate-200 focus-visible:outline-2 focus-visible:outline-cyan-300"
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
