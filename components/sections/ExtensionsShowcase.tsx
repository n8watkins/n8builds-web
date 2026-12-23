import React from 'react'
import Image from 'next/image'
import Link from '@/components/ui/IntentLink'
import { FiArrowUpRight } from 'react-icons/fi'
import RepoButtons from '@/components/ui/RepoButtons'
import TagPill from '@/components/ui/TagPill'
import { getBuild } from '@/data/builds'
import { formatStars, repoFromUrl, repoStars } from '@/lib/github-stars'
import LabSubheader from '@/components/sections/LabSubheader'
import { PuzzleIcon } from '@/components/ui/PartIcons'
import ExtensionsCarousel from '@/components/sections/ExtensionsCarousel'
import { ProjectTour, type ProjectTourVideo } from '@/components/sections/FeaturedProjectIslands'

interface Ext {
  slug: string
  icon: string
  shot: string | null
  /**
   * A short muted loop of the extension in use (owner, 2026-11-09: clips, not
   * stills), recorded with the real extension loaded unpacked; shown instead
   * of the screenshot.
   */
  clip?: ProjectTourVideo
  oss: boolean
  blurb: string
  /**
   * A few words on one line, the subtitle of its row on the tight phone page
   * (owner's wording, 2026-12-17), in place of the tagline and the blurb.
   */
  short: string
}

// The 3 extensions to push (open source - ask for stars). Details derive from builds.tsx.
const exts: Ext[] = [
  {
    slug: 'voicedock',
    icon: '/builds/voicedock/icon.svg',
    shot: '/builds/voicedock/popup.png',
    clip: {
      webm: '/builds/voicedock/clip.webm',
      mp4: '/builds/voicedock/clip.mp4',
      poster: '/builds/voicedock/clip-poster.webp',
      alt: 'A short clip of VoiceDock in use: two paragraphs of an n8builds.dev post selected, then VoiceDock reading them aloud with a local Piper voice, its player bar showing in the corner',
      durationMs: 12800,
    },
    oss: true,
    blurb: 'Highlight text on any page and hear it read aloud by a voice engine running on your own machine: Piper, Kokoro or Pocket TTS. No API keys.',
    short: 'Read any page aloud',
  },
  {
    slug: 'tubevault',
    icon: '/builds/tubevault/icon.svg',
    shot: '/builds/tubevault/tubevault-popup.png',
    oss: true,
    blurb: 'Save YouTube videos, playlists and channels to your own disk, with thumbnails and metadata. No remote servers.',
    short: 'Local YouTube downloader',
  },
  {
    slug: 'tldw',
    icon: '/builds/tldw/icon.svg',
    shot: null,
    clip: {
      webm: '/builds/tldw/clip.webm',
      mp4: '/builds/tldw/clip.mp4',
      poster: '/builds/tldw/clip-poster.webp',
      alt: "A short clip of TL;DW in use: on a YouTube video, a press on TL;DW under it, then the video's summary from Gemini with the visitor's own key, in a panel right on the page, which the camera closes in on and reads along",
      durationMs: 14600,
    },
    oss: true,
    blurb: "Get a short summary of any YouTube video right on the page, from Gemini: in a Gemini tab with no key, or faster with your own free key.",
    short: 'YouTube summaries',
  },
]

/**
 * An extension's detail. `starsTop` (the preview's, owner 2026-12-13: "the star
 * count be kinda level with the header with the github button but on the right
 * side"): Star | GitHub sits on the right of the name's line instead of beside
 * Read more.
 */
const Detail = ({ ext, starsTop = false }: { ext: Ext; starsTop?: boolean }) => {
  const build = getBuild(ext.slug)
  if (!build) return null
  return (
    // The screenshot takes the smaller share, so the copy leads (smaller since 2026-10-26).
    <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:items-center">
      {/* Visual: the extension in use, as a short muted loop where there is one (2026-11-09),
          else a still that opens the extension's own page (2026-11-08). */}
      {ext.clip ? (
        <ProjectTour
          title={build.name}
          tour={ext.clip}
          className="mx-auto w-full max-w-60 md:max-w-none"
          sizes="(max-width: 768px) 240px, 30vw"
        />
      ) : (
        <Link
          href={`/builds/${build.slug}`}
          aria-label={`${build.name}: full story`}
          className="group/visual relative mx-auto block aspect-16/10 w-full max-w-60 overflow-hidden rounded-2xl border border-white/8 bg-[#07101d] md:max-w-none"
        >
          {ext.shot ? (
            <Image
              src={ext.shot}
              alt={`${build.name} screenshot`}
              fill
              className="object-cover object-top transition-transform duration-500 group-hover/visual:scale-[1.03]"
              sizes="(max-width: 768px) 240px, 30vw"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-linear-to-br from-[#0a1a33] to-[#081427]">
              <Image src={ext.icon} alt={`${build.name} icon`} width={88} height={88} unoptimized className="rounded-2xl ring-1 ring-white/10" />
            </div>
          )}
          <div className="absolute inset-0 bg-linear-to-t from-darkBlue/50 to-transparent" />
        </Link>
      )}

      {/* Text */}
      <div className="flex flex-col gap-3">
        {starsTop ? (
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3" data-detail-header>
            <Image src={ext.icon} alt="" width={36} height={36} unoptimized className="row-span-2 self-start rounded-xl ring-1 ring-white/10" />
            <h3 className="text-xl font-extrabold leading-tight text-slate-50" data-title>
              {build.name}
            </h3>
            {build.github ? (
              <div className="col-start-3 row-start-1 justify-self-end" data-header-repo>
                <RepoButtons href={build.github} name={build.name} halfClassName="px-2.5 py-1.5 text-[0.8125rem]" />
              </div>
            ) : null}
            <p className="col-span-2 col-start-2 text-sm text-slate-400">{build.tagline}</p>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <Image src={ext.icon} alt="" width={36} height={36} unoptimized className="rounded-xl ring-1 ring-white/10" />
            <div>
              <h3 className="text-xl font-extrabold leading-tight text-slate-50">{build.name}</h3>
              <p className="text-sm text-slate-400">{build.tagline}</p>
            </div>
          </div>
        )}
        <p className="text-muted-blue leading-relaxed">{ext.blurb}</p>
        <div className="flex flex-wrap gap-1.5">
          {build.tags.map((t) => (
            <TagPill key={t} tag={t} />
          ))}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          {build.github && !starsTop && <RepoButtons href={build.github} name={build.name} />}
          <Link
            href={`/builds/${build.slug}`}
            className="flex items-center gap-2 rounded-xl border border-white/12 bg-white/4 px-4 py-2 text-sm font-semibold text-slate-300 transition-all duration-200 hover:scale-[1.02] hover:bg-white/8"
          >
            Read more<span className="sr-only"> about {build.name}</span>
            <FiArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  )
}

/**
 * One extension as a slim phone card (the preview's, owner 2026-12-13: the part
 * was long on a phone): its name and tagline with Star | GitHub level with the
 * name on the right, then the blurb, then a still beside Read more. Folded away
 * against the full card: the clip (its poster is the
 * still, and the clip plays on the extension's page, which the still opens),
 * the icon beside the name (the still stands for it) and the tags.
 */
const SlimRow = ({ ext }: { ext: Ext }) => {
  const build = getBuild(ext.slug)
  if (!build) return null
  const still = ext.clip?.poster ?? ext.shot
  return (
    <article
      aria-labelledby={`ext-slim-${ext.slug}`}
      data-ext-slim-row={ext.slug}
      className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-x-4 gap-y-3 rounded-[1.25rem] border border-white/8 bg-white/2 p-3 [grid-template-areas:'head_head'_'text_text'_'media_actions']"
    >
      <Link
        href={`/builds/${build.slug}`}
        aria-label={`${build.name}: full story`}
        className="relative aspect-16/10 self-center overflow-hidden rounded-xl border border-white/8 bg-[#07101d] [grid-area:media]"
      >
        {still ? (
          <Image src={still} alt="" fill sizes="240px" className="object-cover object-top" />
        ) : (
          <Image src={ext.icon} alt="" width={40} height={40} unoptimized className="m-auto mt-3 rounded-xl ring-1 ring-white/10" />
        )}
      </Link>
      {/* The name's line, Star | GitHub level with it on the right (owner, 2026-12-13). */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-1 pt-0.5 [grid-area:head]" data-detail-header>
        <h3 id={`ext-slim-${ext.slug}`} className="text-lg leading-tight font-extrabold text-slate-50" data-title>
          {build.name}
        </h3>
        {build.github ? (
          <div className="col-start-2 row-start-1" data-header-repo>
            <RepoButtons href={build.github} name={build.name} halfClassName="px-2.5 py-1.5 text-[0.8125rem]" />
          </div>
        ) : null}
        <p className="col-span-2 mt-0.5 text-[0.8rem] leading-snug text-slate-400">{build.tagline}</p>
      </div>
      <p className="px-1 text-sm leading-relaxed text-muted-blue [grid-area:text]">{ext.blurb}</p>
      <div className="grid self-center [grid-area:actions]">
        <Link
          href={`/builds/${build.slug}`}
          className="flex items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/4 px-3 py-2 text-sm font-semibold text-slate-300 transition-colors duration-200 hover:bg-white/8"
        >
          Read more<span className="sr-only"> about {build.name}</span>
          <FiArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  )
}

/**
 * One extension as a row of a list, for the tight phone page (owner,
 * 2026-12-16: "dramatically tighter"): its mark, its name (to its full story,
 * where the clip plays) and Star | GitHub on the right, then its few words
 * (`short`) under the whole line, from the row's left edge, so they never run
 * into the buttons (owner, 2026-12-17: the tagline was cut off, "Read any page
 * alou...", and the blurb left empty space under the mark). No clip or still:
 * the row is a line of a list, as on johnrush.me, and the picture is one tap away.
 */
const TightRow = ({ ext }: { ext: Ext }) => {
  const build = getBuild(ext.slug)
  if (!build) return null
  return (
    <li>
      <article
        aria-labelledby={`ext-tight-${ext.slug}`}
        data-ext-tight-row={ext.slug}
        className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-1 px-3 py-2.5"
      >
        <Image src={ext.icon} alt="" width={32} height={32} unoptimized className="size-8 rounded-lg ring-1 ring-white/10" />
        <h4 id={`ext-tight-${ext.slug}`} className="min-w-0 text-lg leading-tight font-extrabold tracking-tight text-slate-50">
          <Link href={`/builds/${build.slug}`} className="underline decoration-white/0 underline-offset-4 hover:decoration-white/40">
            {build.name}
            <span className="sr-only">: full story</span>
          </Link>
        </h4>
        {build.github ? <RepoButtons href={build.github} name={build.name} halfClassName="px-2 py-1 text-xs" labelClassName="sr-only" /> : <span />}
        <p className="col-span-3 text-[13px] leading-snug text-muted-blue" data-ext-short>
          {ext.short}
        </p>
      </article>
    </li>
  )
}

/**
 * The Lab's Chrome extensions, rendered on the server. On desktop the three
 * cards and the detail panel cycle in a client island (ExtensionsCarousel),
 * which gets each detail already rendered; on phones they simply stack, as the
 * full card or, with `slimPhone` (the preview's, 2026-12-13), as SlimRow.
 * `slimPhone` also puts every Star | GitHub on the right of its name's line, the
 * desktop tabs' and the detail panel's included (owner, 2026-12-13).
 * `tightPhone` (the tight preview's, 2026-12-16): under 640px, one list of
 * TightRow instead; 640px and up are unchanged.
 */
const ExtensionsShowcase = async ({ slimPhone = false, tightPhone = false }: { slimPhone?: boolean; tightPhone?: boolean }) => (
  // A full-bleed part of the Lab in its own indigo wash (`.lab-part-wash` in app/globals.css).
  <section
    id="extensions"
    aria-label="Chrome Extensions"
    data-ext-slim={slimPhone || undefined}
    className={`lab-accent-extensions lab-part-wash ${slimPhone ? 'py-10 md:py-12' : 'py-12'} tight:py-4`}
  >
    <div className="mx-auto max-w-site px-5 sm:px-8">
    <LabSubheader title="Chrome Extensions" icon={<PuzzleIcon />} />

    {/* ===== Desktop: 3 side-by-side + auto-cycle detail ===== */}
    <ExtensionsCarousel
      cards={await Promise.all(
        exts.map(async (ext) => {
          const build = getBuild(ext.slug)
          // Each tab carries its repo's star count (owner, 2026-12-12: "GitHub stars in the Chrome
          // extensions tab view"): the same cached read as the detail's RepoButtons, formatted here
          // so the client island gets a string and no GitHub code.
          const repo = build?.github ? repoFromUrl(build.github) : null
          const stars = repo ? await repoStars(repo) : null
          return {
            slug: ext.slug,
            icon: ext.icon,
            name: build?.name,
            tagline: build?.tagline,
            github: build?.github,
            stars: stars !== null && stars > 0 ? formatStars(stars) : null,
          }
        }),
      )}
      details={exts.map((ext) => (
        <Detail key={ext.slug} ext={ext} starsTop={slimPhone} />
      ))}
      starsTop={slimPhone}
    />

    {/* ===== Tight phone page: one list of rows under 640px ===== */}
    {tightPhone && (
      <ul className="divide-y divide-white/6 rounded-2xl border border-white/8 bg-white/2 sm:hidden" aria-label="Chrome extensions">
        {exts.map((ext) => (
          <TightRow key={ext.slug} ext={ext} />
        ))}
      </ul>
    )}

    {/* ===== Mobile: stacked, each with its detail (no hover/cycle), or slim ===== */}
    {slimPhone ? (
      <div className="flex flex-col gap-3 md:hidden">
        {exts.map((ext) => (
          <SlimRow key={ext.slug} ext={ext} />
        ))}
      </div>
    ) : (
      <div className={`flex flex-col gap-5 md:hidden ${tightPhone ? 'max-sm:hidden' : ''}`}>
        {exts.map((ext) => (
          <div key={ext.slug} className="rounded-2xl border border-white/8 bg-white/2 p-5">
            <Detail ext={ext} />
          </div>
        ))}
      </div>
    )}
    </div>
  </section>
)

export default ExtensionsShowcase
