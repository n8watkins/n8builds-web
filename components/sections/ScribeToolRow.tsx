import Image from 'next/image'
import { ProjectTour, type ProjectTourVideo } from '@/components/sections/FeaturedProjectIslands'
import ScribeActions from '@/components/sections/ScribeActions'
import RepoButtons from '@/components/ui/RepoButtons'
import Reveal from '@/components/ui/Reveal'
import { scribeDownload } from '@/lib/downloads'

/** The tour of the app itself (scripts/scribe-tour/), the same one as the Lab's Scribe row. */
export const SCRIBE_TOUR: ProjectTourVideo = {
  webm: '/builds/scribe/tour.webm',
  mp4: '/builds/scribe/tour.mp4',
  phoneMp4: '/builds/scribe/tour.mp4',
  poster: '/builds/scribe/tour-poster.webp',
  alt: 'A tour of the Scribe app, recorded as someone uses it: starting a dictation and watching the words appear live, then History, the Dictation, Words, Models and Hotkeys settings, and switching to the Emerald theme',
}

/**
 * Scribe in the homepage's "Tools I built and use" (owner, 2026-11-08): the
 * tour of the app beside its name, tagline and one line on what it does, then
 * its buttons. No tech pills or feature checks here: its build page ("Full
 * story") has those. The Windows download leads on Windows, the full story
 * anywhere else (ScribeActions). /loadout keeps the Lab's full Scribe row.
 */
export default async function ScribeToolRow() {
  const download = await scribeDownload()
  return (
    <article aria-labelledby="scribe-title" className="group/scribe">
      <Reveal className="flex flex-col items-center gap-6 md:flex-row md:gap-12 tight:gap-3">
        <ProjectTour
          title="Scribe"
          tour={SCRIBE_TOUR}
          frameClassName="rounded-2xl border border-white/8 transition-colors duration-200 group-hover/scribe:border-sky-300/30"
          // A shorter window on the tight phone page.
          aspect="aspect-16/10 tight:aspect-[2/1]"
        />
        <div className="flex w-full flex-col md:w-1/2">
          <div className="flex items-center gap-3 tight:gap-2.5">
            <Image
              src="/builds/scribe/app-icon.png"
              alt=""
              width={44}
              height={44}
              className="h-10 w-10 shrink-0 rounded-xl ring-1 ring-white/10 sm:h-11 sm:w-11 tight:size-8 tight:rounded-lg"
            />
            <div className="min-w-0">
              <h5 id="scribe-title" className="text-2xl font-bold tracking-tight text-slate-50 transition-colors duration-200 group-hover/scribe:text-sky-100 sm:text-3xl tight:text-lg tight:leading-tight">
                Scribe
              </h5>
              <p className="text-sm font-semibold text-blue-300 tight:text-xs">Speech-to-text for Windows</p>
            </div>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-pretty text-muted-blue sm:text-[0.95rem] tight:hidden">
            I dictate with Scribe every day: hold a hotkey, talk and let go, and your words land at the cursor. Speech
            becomes text on your own PC.
          </p>
          {/* One line on the tight phone page (owner, 2026-12-17: "Scribe gets a 1-line description"). */}
          <p className="mt-1.5 hidden truncate text-[13px] leading-snug text-muted-blue tight:block" data-scribe-short>
            Hold a hotkey and talk: it types at your cursor.
          </p>
          <div className="mt-5 tight:mt-2.5">
            <ScribeActions download={download} story="/builds/scribe" />
          </div>
          <div className="mt-3 tight:mt-1">
            <RepoButtons href="https://github.com/n8watkins/scribe" name="Scribe" className="w-full" halfClassName="h-10" />
          </div>
        </div>
      </Reveal>
    </article>
  )
}
