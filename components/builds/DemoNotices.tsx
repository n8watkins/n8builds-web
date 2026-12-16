import Image from 'next/image'
import { BUILT_WITH } from '@/components/builds/BuiltWith'
import type { BuildDemo } from '@/data/builds'

/**
 * The notices a demo drawn with Slint carries, right under the demo so they are
 * easy to find: Slint's attribution badge (Royalty-free 2.0, section 2(b); the
 * logo is CC-BY-ND-4.0, so it is shown unmodified) and one credit per typeface
 * the app's window embeds (SIL Open Font License 1.1; each app's own license
 * texts are in public/third-party/).
 */
export default function DemoNotices({ fonts }: { fonts: NonNullable<BuildDemo['notices']>['fonts'] }) {
  const slint = BUILT_WITH.slint
  return (
    <div data-demo-notices="" className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-slate-450">
      <a
        href={slint.href}
        target="_blank"
        rel="noopener noreferrer"
        className="-m-1 block rounded-full p-1 transition-transform hover:scale-[1.03] motion-reduce:transition-none"
      >
        <Image src={slint.src} alt={slint.alt} width={slint.width} height={slint.height} unoptimized className="h-8 w-auto" />
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
      {fonts.map((font) => (
        <span key={font.name}>
          Typeface{' '}
          <a href={font.href} className="underline decoration-white/20 underline-offset-2 hover:text-slate-200">
            {font.name}, SIL Open Font License
          </a>
        </span>
      ))}
    </div>
  )
}
