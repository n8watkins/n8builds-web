import Image from 'next/image'
import { FiDownload, FiGithub } from 'react-icons/fi'
import { FaWindows } from 'react-icons/fa6'
import type { BuildFacts } from '@/components/builds/BuildSidebar'
import { TechGlyph, TECH } from '@/lib/tech-icons'

/** What the identity block shows: the app, its one line and its one download. */
export type AppIdentityProps = {
  name: string
  icon?: string
  /** "Desktop app", and its status if it has one. */
  kind: string
  tagline: string
  download: { href: string; label: string; facts?: string }
  windowsOnly: boolean
}

/** The download: one plain button, what it fetches under it. */
function Download({ download, id, windowsOnly }: { download: AppIdentityProps['download']; id?: string; windowsOnly: boolean }) {
  return (
    <div>
      <a
        id={id}
        href={download.href}
        aria-describedby={download.facts ? `${id ?? 'app'}-facts` : undefined}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-linear-to-r from-blue-600 to-cyan-700 px-4 py-3 text-base font-semibold whitespace-nowrap lg:text-sm xl:text-[0.95rem] text-white shadow-lg shadow-blue-900/30 transition-colors duration-200 hover:from-blue-700 hover:to-cyan-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
        data-app-download
      >
        <FiDownload aria-hidden className="h-4 w-4" />
        {download.label}
      </a>
      {download.facts || windowsOnly ? (
        <div id={`${id ?? 'app'}-facts`} className="mt-2 text-xs leading-snug text-slate-400">
          {windowsOnly ? (
            <p className="flex items-center gap-1.5 font-semibold text-slate-300" data-windows-only>
              <FaWindows aria-hidden className="h-3 w-3 shrink-0 text-cyan-300" />
              Windows only
            </p>
          ) : null}
          {download.facts ? <p className={`text-balance ${windowsOnly ? 'mt-1' : ''}`}>{download.facts}</p> : null}
        </div>
      ) : null}
    </div>
  )
}

function Head({ name, icon, kind, tagline, as: H }: Pick<AppIdentityProps, 'name' | 'icon' | 'kind' | 'tagline'> & { as: 'h1' | 'p' }) {
  return (
    <>
      <p className="font-mono text-[0.7rem] font-semibold tracking-[0.16em] text-cyan-300/90 uppercase">{kind}</p>
      <div className="mt-2.5 flex items-center gap-3">
        {icon ? (
          <Image
            src={icon}
            alt=""
            width={48}
            height={48}
            unoptimized={icon.endsWith('.svg')}
            className="h-12 w-12 shrink-0 rounded-2xl ring-1 ring-white/10"
          />
        ) : null}
        <H className="text-3xl font-bold tracking-tight">
          <span className="bg-linear-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">{name}</span>
        </H>
      </div>
      <p className="mt-2 text-[0.95rem] leading-snug text-slate-300">{tagline}</p>
    </>
  )
}

/**
 * The app's identity at the top of the sidebar from 1024px (owner,
 * 2026-12-16: "Traybay with the icon, simplified, with a simple download
 * button"), where it stays in view as the page scrolls (BuildSidebar). The
 * page's heading is here; the phone layout (AppIdentityPhone) carries it below 1024px.
 */
export function AppIdentitySidebar(props: AppIdentityProps) {
  return (
    <div className="mb-6 border-b border-white/[0.07] pb-6" data-app-identity="sidebar">
      <Head {...props} as="h1" />
      <div className="mt-5">
        <Download download={props.download} id="app-download-side" windowsOnly={props.windowsOnly} />
      </div>
    </div>
  )
}

/**
 * Below 1024px: the same identity at the top of the page, with the basics
 * the sidebar lists (stack, license, version, source) in one compact block
 * under it, never folded away. Once its Download has scrolled under the site's
 * bar, StickyAppBar keeps the app's icon, name and Download in view.
 */
export function AppIdentityPhone({ facts, ...props }: AppIdentityProps & { facts: BuildFacts }) {
  return (
    <div className="lg:hidden" data-app-identity="phone">
      <Head {...props} as="h1" />
      <div className="mt-5 sm:max-w-sm">
        <Download download={props.download} id="app-download-phone" windowsOnly={props.windowsOnly} />
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 rounded-2xl border border-white/8 bg-white/3 px-4 py-3.5 text-sm sm:grid-cols-4" data-app-facts>
        {facts.tech.length ? (
          <div>
            <dt className={factLabel}>Stack</dt>
            <dd className="mt-1">
              <ul aria-label={`${facts.name}'s stack`} className="flex flex-wrap gap-1">
                {facts.tech.map((t) => (
                  <li key={t} title={TECH[t].label} className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/8 bg-[#0a1428]">
                    <TechGlyph tech={t} className="h-3.5 w-3.5" />
                    <span className="sr-only">{TECH[t].label}</span>
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        ) : null}
        {facts.license ? (
          <div>
            <dt className={factLabel}>License</dt>
            <dd className="mt-1 text-slate-200">{facts.license}</dd>
          </div>
        ) : null}
        {facts.version ? (
          <div>
            <dt className={factLabel}>Version</dt>
            <dd className="mt-1 font-mono text-slate-200">{facts.version}</dd>
          </div>
        ) : null}
        {facts.repo ? (
          <div className="min-w-0">
            <dt className={factLabel}>Source</dt>
            <dd className="mt-1 min-w-0">
              <a
                href={facts.repo.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex max-w-full items-center gap-1 font-semibold text-cyan-200 hover:text-cyan-100"
              >
                <FiGithub aria-hidden className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{facts.repo.label.split('/').pop()}</span>
                <span className="sr-only"> on GitHub (opens in a new tab)</span>
              </a>
            </dd>
          </div>
        ) : null}
      </dl>
    </div>
  )
}

const factLabel = 'font-mono text-[0.65rem] font-semibold tracking-[0.16em] text-slate-450 uppercase'
