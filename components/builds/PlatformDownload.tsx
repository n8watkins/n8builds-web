import type { IconType } from 'react-icons'
import { FaApple, FaLinux, FaWindows } from 'react-icons/fa6'
import { FiDownload } from 'react-icons/fi'
import type { AvailableOn } from '@/data/builds'
import type { DesktopOs, PlatformDownload as Download } from '@/lib/downloads'

const OS: Record<DesktopOs, { name: string; quiet: string; icon: IconType }> = {
  windows: { name: 'Windows', quiet: 'Windows', icon: FaWindows },
  mac: { name: 'macOS', quiet: 'Mac (beta, not notarized)', icon: FaApple },
  linux: { name: 'Linux', quiet: 'Linux (beta)', icon: FaLinux },
}
const ORDER: DesktopOs[] = ['windows', 'mac', 'linux']

/** One version of the block per platform; `other` is a phone, a tablet, ChromeOS, a crawler or no script. */
type Variant = DesktopOs | 'other'
const VARIANTS: Variant[] = ['windows', 'mac', 'linux', 'other']

/**
 * Which version shows, from the attribute the root layout puts on <html> before
 * the first paint (lib/platform.ts). Only one is ever displayed; the others are
 * display: none, so they are out of the accessibility tree too. `other` shows
 * when the attribute is missing (no script) or says `other`.
 */
const SHOW: Record<Variant, string> = {
  windows: 'hidden [[data-visitor-os=windows]_&]:flex',
  mac: 'hidden [[data-visitor-os=mac]_&]:flex',
  linux: 'hidden [[data-visitor-os=linux]_&]:flex',
  other: 'flex [[data-visitor-os=windows]_&]:hidden [[data-visitor-os=mac]_&]:hidden [[data-visitor-os=linux]_&]:hidden',
}

/** "Windows", "Windows and macOS", "Windows, macOS and Linux". */
function list(names: string[]) {
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
}

/**
 * A desktop app's download on its build page (owner, round 7 of 2026-11-09):
 * the main button is the download for the visitor's OS, as the homepage's
 * Scribe row does, with what it fetches under it (the Mac's first-run step,
 * Linux's .deb); the other OSes are the quiet links under it. A phone, a
 * tablet or a crawler gets the Windows download, the others quiet.
 *
 * Since 2026-11-29 an OS can have no download (Pulse is Windows only; Traybay
 * has no Mac or Linux build yet). The line above the download then says so
 * plainly, there is no button, and only the systems that do have a download
 * are linked, quiet, under it.
 *
 * The server renders every version and CSS shows the visitor's (SHOW), so the
 * first paint is already right: no "You're on Windows." for a Mac while the
 * page hydrates, nothing that moves, and the same markup on server and client.
 */
export default function PlatformDownload({
  name: app,
  downloads,
  availableOn,
  left = false,
}: {
  name: string
  downloads: Record<DesktopOs, Download | null>
  availableOn?: AvailableOn
  /** From 1024px, aligned to the left (a header beside its picture) instead of centred. */
  left?: boolean
}) {
  return (
    <>
      {VARIANTS.map((variant) => (
        <Variant key={variant} variant={variant} app={app} downloads={downloads} availableOn={availableOn} left={left} />
      ))}
    </>
  )
}

function Variant({
  variant,
  app,
  downloads,
  availableOn,
  left,
}: {
  variant: Variant
  app: string
  downloads: Record<DesktopOs, Download | null>
  availableOn?: AvailableOn
  left: boolean
}) {
  // A phone or a crawler is offered the Windows download, as before.
  const os: DesktopOs = variant === 'other' ? 'windows' : variant
  const main = downloads[os]
  const { name, icon: Icon } = OS[os]
  const support = availableOn?.[os]
  const others = ORDER.filter((o) => o !== os && downloads[o])
  const factsId = `build-download-facts-${variant}`
  const runsOn = availableOn ? list(ORDER.filter((o) => availableOn[o].works).map((o) => OS[o].name)) : ''
  const works = variant === 'other' || (support?.works ?? false)
  // Whether this app runs on the visitor's system, said before anything to click (owner, 2026-11-29).
  // Where it runs, the "Download for <system>" button says so: no line (owner, 2026-12-10, "this line seems unnecessary").
  const line = availableOn && (variant === 'other' || support?.works === false)
  return (
    <div className={`${SHOW[variant]} flex-col ${left ? 'items-center lg:items-start' : 'items-center'}`} data-build-platform={variant}>
      {line ? (
        <p
          data-os-line={variant}
          data-os-supported={variant === 'other' ? undefined : String(works)}
          data-no-download={main ? undefined : os}
          className={`max-w-xl text-center leading-relaxed ${left ? 'lg:text-left' : ''} ${main ? 'mb-4 text-sm' : 'text-base'} ${works ? 'text-slate-300' : 'text-amber-200'}`}
        >
          {variant === 'other' || support?.works !== false ? (
            <>
              {app} is a desktop app for {runsOn}.
            </>
          ) : (
            <>
              <span className="font-semibold text-slate-100">You&apos;re on {name}.</span> {support.here}
            </>
          )}
        </p>
      ) : null}
      {main ? (
        <div className={`flex max-w-full flex-col items-center gap-1.5 ${left ? 'lg:items-start' : ''}`}>
          <a
            href={main.href}
            aria-describedby={factsId}
            className="inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-blue-600 to-cyan-700 px-6 py-3 text-base font-semibold text-white shadow-lg shadow-blue-900/30 transition-colors duration-200 hover:from-blue-700 hover:to-cyan-800"
          >
            <FiDownload aria-hidden className="h-4 w-4" />
            <span>
              Download for <Icon className="mr-1 inline-block h-3.5 w-3.5 align-[-2px]" aria-hidden="true" />
              {name}
            </span>
            {main.beta && <span className="rounded-md bg-white/15 px-1.5 py-px text-[0.65rem] font-bold tracking-wider uppercase">Beta</span>}
          </a>
          <p id={factsId} className={`text-center text-xs text-slate-400 ${left ? 'lg:text-left' : ''}`}>
            {main.facts}
            {main.alt && (
              <>
                {' · '}
                <a href={main.alt.href} className="font-semibold text-slate-300 underline decoration-white/25 underline-offset-2 hover:text-white">
                  Also as a {main.alt.label}
                </a>
              </>
            )}
            {main.note && <span className="block">{main.note}</span>}
          </p>
        </div>
      ) : // No download for this system: the line above says so, and there is no button to a file that doesn't run here.
      null}
      {/* The other systems that have a download share one line, quiet, wrapping on phones. */}
      {others.length > 0 && (
        <div className={`${main ? 'mt-3' : 'mt-2'} flex flex-wrap items-center justify-center gap-x-5 gap-y-1 ${left ? 'lg:justify-start' : ''}`} data-other-platforms>
          {others.map((o) => {
            const { quiet, icon: Mark } = OS[o]
            return (
              <a
                key={o}
                href={downloads[o]!.href}
                className="inline-flex items-center gap-1.5 py-1 text-sm font-semibold text-slate-300 transition-colors hover:text-cyan-200"
              >
                {/* One underline under the whole label, its mark included. */}
                <span className="border-b border-white/30 pb-px">
                  <Mark className="mr-1 inline-block h-3.5 w-3.5 align-[-2px]" aria-hidden="true" />
                  {main ? quiet : `Download for ${OS[o].name}`}
                </span>
              </a>
            )
          })}
        </div>
      )}
    </div>
  )
}
