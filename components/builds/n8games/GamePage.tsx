import Image from 'next/image'
import Link from 'next/link'
import type { CSSProperties } from 'react'
import { LuGithub } from 'react-icons/lu'
import Reveal from '@/components/ui/Reveal'
import { N8GAMES_PAGE, N8GAMES_URL, gamePage } from '@/data/n8games'
import { N8GAMES_GAMES } from '@/data/n8games/games'
import { THEMES, paletteVars } from '@/data/n8games/themes'
import type { GameTheme, N8Game } from '@/data/n8games/types'
import { media, mediaClip } from '@/lib/media'
import { preload } from 'react-dom'
import { baloo, nunito } from './fonts'
import { GAME_FACES, gameFaceCss, gameFaceStack } from './gameFaces'
import { BackArrow, MADE_ICONS } from './icons'
import LoopVideo from './LoopVideo'
import { CreditCard, Floaters, StatusChip } from './N8gamesPage'
import styles from './n8games.module.css'

const vars = (v: Record<string, string | number>) => v as CSSProperties

/** Each game's touch of style (n8games.module.css); its heading face is in gameFaces.ts. */
const LOOK: Record<GameTheme, string> = {
  cork: styles.themeCork,
  potato: styles.themePotato,
  who: styles.themeWho,
  derby: styles.themeDerby,
  masks: styles.themeMasks,
}

/**
 * Go play to the game itself, while it is live (`play.live`). A game that is not
 * live yet never says Go play: its main button goes to the games site instead.
 */
function Actions({ game, end = false }: { game: N8Game; end?: boolean }) {
  return (
    <div className={`${styles.heroGo} ${end ? styles.endGo : ''}`}>
      {game.play.live ? (
        <a className={`${styles.btn} ${styles.btnPlay}`} href={game.play.href} target="_blank" rel="noopener noreferrer" aria-label={`Go play ${game.name} (opens in a new tab)`}>
          Go play
        </a>
      ) : (
        <a className={`${styles.btn} ${styles.btnPlay}`} href={N8GAMES_URL} target="_blank" rel="noopener noreferrer" aria-label="See the games site (opens in a new tab)">
          See the games site
        </a>
      )}
      {game.code && (
        <a className={`${styles.btn} ${styles.btnPlain}`} href={game.code} target="_blank" rel="noopener noreferrer" aria-label={`Get the code for ${game.name} (opens in a new tab)`}>
          <LuGithub aria-hidden className={styles.btnIcon} />
          Get the code
        </a>
      )}
      {game.play.live && game.play.also && (
        <a className={styles.back} href={game.play.also.href} target="_blank" rel="noopener noreferrer" aria-label={`${game.play.also.label} (opens in a new tab)`}>
          {game.play.also.label}
        </a>
      )}
      {end && (
        <Link className={styles.back} href={`${N8GAMES_PAGE}#games`}>
          <BackArrow className={styles.backIcon} />
          All of n8games
        </Link>
      )}
    </div>
  )
}

/**
 * One game's own page (/builds/n8games/<slug>): what it is in two lines, a clip
 * of it being played and a few pictures, how a round goes, how it's made as
 * short items with icons, Go play, the code and credits. One layout for all
 * five, driven by the game's data file, with a touch of the game's own style
 * on top of the n8games look (owner, 2026-11-16).
 */
export default function GamePage({ game }: { game: N8Game }) {
  const face = GAME_FACES[game.theme]
  // This game's face only, from the <head>, so the heading paints in it rather than reflowing when it arrives.
  if (face) preload(face.url, { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' })
  const others = N8GAMES_GAMES.filter((g) => g.slug !== game.slug)
  const [first, ...rest] = game.name.split(' ')
  const phonePics = game.pictures[0].height > game.pictures[0].width
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className={`${styles.n8g} ${LOOK[game.theme]} ${baloo.variable} ${nunito.variable} focus:outline-none`}
      style={vars({ ...paletteVars(THEMES[game.theme]), ...(face && { [face.variable]: gameFaceStack(face) }) })}
      data-game={game.slug}
    >
      {face && (
        <style href={`n8g-face-${game.theme}`} precedence="default">
          {gameFaceCss(face)}
        </style>
      )}
      <div className={styles.page}>
        <Floaters />
        <div className={`${styles.wrap} ${styles.backRow}`}>
          <Link className={styles.back} href={`${N8GAMES_PAGE}#games`}>
            <BackArrow className={styles.backIcon} />
            All of n8games
          </Link>
        </div>

        <section className={`${styles.hero} ${styles.gameHero} ${styles.wrap}`} aria-labelledby="game-title">
          <div className={styles.heroText}>
            <StatusChip live={game.play.live} className={styles.enter} />
            {/* One line, sized to fit its column (--len: its letters); the plate wraps it tight. */}
            <h1 id="game-title" className={`${styles.gameTitle} ${styles.enter}`} style={vars({ '--i': 0, '--len': game.name.length })}>
              {first}
              {rest.length > 0 && <span> {rest.join(' ')}</span>}
            </h1>
            <div className={`${styles.gameIntro} ${styles.enter}`} style={vars({ '--i': 1 })}>
              {game.intro.map((l) => (
                <p key={l}>{l}</p>
              ))}
            </div>
            <div className={styles.enter} style={vars({ '--i': 2 })}>
              <Actions game={game} />
            </div>
          </div>
          <div className={`${styles.heroStage} ${styles.enter} ${game.clip.frame === 'phone' ? styles.phoneStage : ''}`} style={vars({ '--i': 3 })}>
            {/* Pause sits under the frame, so it never covers the game's own buttons. */}
            <LoopVideo
              clip={mediaClip(game.clip)}
              alt={game.clip.alt}
              label={`clip of ${game.name}`}
              priority
              frameClassName={`${styles.heroView} ${game.clip.frame === 'phone' ? styles.phoneView : ''}`}
              frameStyle={vars({ '--ratio': `${game.clip.width} / ${game.clip.height}` })}
              caption={game.clip.caption}
            />
          </div>
        </section>

        <Reveal as="section" className={`${styles.sec} ${styles.wrap}`}>
          <h2 className="sr-only">Pictures</h2>
          {/* Phone screens scroll sideways on a phone: a region the keyboard can reach and scroll. */}
          <div
            className={`${styles.pics} ${phonePics ? styles.picsPhone : ''}`}
            {...(phonePics ? { role: 'region', tabIndex: 0, 'aria-label': `Pictures of ${game.name}` } : {})}
          >
            {game.pictures.map((p, i) => (
              <figure key={p.src} className={styles.pic} style={vars({ '--tilt': `${[-1.2, 1, -0.6, 0.8][i]}deg` })}>
                <div className={styles.picFrame}>
                  <Image
                    src={media(p.src)}
                    alt={p.alt}
                    width={p.width}
                    height={p.height}
                    sizes={p.height > p.width ? '(min-width: 760px) 240px, 45vw' : '(min-width: 980px) 340px, (min-width: 620px) 45vw, 92vw'}
                  />
                </div>
                <figcaption>{p.caption}</figcaption>
              </figure>
            ))}
          </div>
        </Reveal>

        <Reveal as="section" className={`${styles.sec} ${styles.wrap}`}>
          <div className={styles.secHead}>
            <h2 className={styles.sticker} id="round-title">
              How a round goes
            </h2>
          </div>
          <ol className={styles.steps} aria-labelledby="round-title">
            {game.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </Reveal>

        <Reveal as="section" className={`${styles.sec} ${styles.wrap}`}>
          <div className={styles.secHead}>
            <h2 className={`${styles.sticker} ${styles.stApricot}`} id="made-title">
              How it&apos;s made
            </h2>
            <p className={styles.lede}>
              From{' '}
              {game.madeFrom.href ? (
                <a href={game.madeFrom.href} target="_blank" rel="noopener noreferrer">
                  {game.madeFrom.label.charAt(0).toLowerCase() + game.madeFrom.label.slice(1)}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : (
                game.madeFrom.label.charAt(0).toLowerCase() + game.madeFrom.label.slice(1)
              )}
              .
            </p>
          </div>
          <ul className={styles.made} aria-labelledby="made-title">
            {game.made.map((m) => {
              const Icon = MADE_ICONS[m.icon]
              return (
                <li key={m.title} className={styles.madeItem}>
                  <span className={styles.madeIcon} aria-hidden="true">
                    <Icon />
                  </span>
                  <h3>{m.title}</h3>
                  <p>{m.body}</p>
                </li>
              )
            })}
          </ul>
        </Reveal>

        <Reveal as="section" className={`${styles.sec} ${styles.wrap}`}>
          <div className={styles.secHead}>
            <h2 className={`${styles.sticker} ${styles.stCream}`} id="credit-title">
              Credit
            </h2>
          </div>
          <div className={styles.thanks}>
            {game.credits.map((c) => (
              <CreditCard key={c.heading} credit={c} />
            ))}
          </div>
          <Actions game={game} end />
        </Reveal>

        <Reveal as="section" className={`${styles.sec} ${styles.wrap}`}>
          <h2 className={styles.otherTitle} id="others-title">
            The other games
          </h2>
          <ul className={styles.others} aria-labelledby="others-title">
            {others.map((g) => (
              <li key={g.slug}>
                <Link href={gamePage(g.slug)} className={styles.other}>
                  <Image src={media(g.card.tile)} alt="" width={420} height={560} sizes="96px" />
                  <span>{g.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </main>
  )
}
