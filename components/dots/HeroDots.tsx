import Image from 'next/image'
import FadeIn from '@/components/ui/FadeIn'
import DotIcon from '@/components/dots/DotIcon'
import HeroLoop from '@/components/dots/HeroLoop'
import { whoami, whoamiTitle } from '@/data/loadout'
import { LINKEDIN_URL } from '@/lib/links'
import { refHref } from '@/lib/referrals'
import styles from './HeroDots.module.css'

const SOCIALS = [
  { href: 'https://github.com/n8watkins', label: 'GitHub', icon: 'github' },
  { href: LINKEDIN_URL, label: 'LinkedIn', icon: 'linkedin' },
  { href: 'https://x.com/n8watkins', label: 'X', icon: 'x' },
] as const

/**
 * The home page hero in the dots look (owner, 2026-12-16; a preview at
 * /preview/dots). The live hero's copy, with the build loop as its
 * centerpiece: each step changes what the dots behind it do. The portrait is
 * printed in the same dots and turns back into the photo under the pointer.
 */
export default function HeroDots() {
  return (
    <div id="home" className={styles.hero}>
      <div className={styles.inner}>
        <div className={styles.plate}>
          <div className={styles.portrait} tabIndex={0} role="img" aria-label="Nathan Watkins - builder based in Los Angeles">
            <Image src="/hero/portrait.jpg" alt="" fill sizes="176px" className={styles.photo} />
            <Image src="/hero/portrait-dots.webp" alt="" fill sizes="352px" preload className={styles.print} />
          </div>
          <div className={styles.names}>
            <FadeIn as="h1" className={styles.name}>
              n8builds.dev
            </FadeIn>
            <FadeIn as="p" delay={0.1} className={styles.line}>
              Think big. Ship fast.
            </FadeIn>
          </div>
        </div>

        <FadeIn delay={0.15} className={styles.whoami}>
          <p className={styles.path}>
            <span>{whoamiTitle.path}</span> :: {whoamiTitle.name}
          </p>
          {whoami.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </FadeIn>

        <HeroLoop />

        <div className={styles.links}>
          <a href={refHref('portfolio', 'hero')} target="_blank" rel="noopener noreferrer" className={styles.hire}>
            <span>Check out my portfolio</span>
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          <nav aria-label="Social links">
            {SOCIALS.map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={`${s.label} (opens in a new tab)`} className={styles.social}>
                <DotIcon name={s.icon} className="size-8" />
              </a>
            ))}
          </nav>
        </div>
      </div>
    </div>
  )
}
