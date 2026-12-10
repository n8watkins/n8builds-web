import Image from 'next/image'

/**
 * Attribution badges a build's license asks for, shown as a quiet "Built with"
 * row near the bottom of its page. Add a key here and set `builtWith` on the
 * build in data/builds.tsx.
 *
 * Slint (Royalty-free Desktop, Mobile, and Web Applications License 2.0,
 * section 2(b)): "Display the Slint attribution badge on a public webpage,
 * preferably where the binaries of your Application can be downloaded from".
 * The badge is Slint's own MadeWithSlint-logo-dark.svg, unmodified and
 * unoptimized (the logos are CC-BY-ND-4.0, so no changes), in public/third-party/.
 * Slint's logo README: "For Dark mode/backgrounds, use the versions with dark"
 * (a white pill with dark text, which reads on this dark-only site).
 */
export const BUILT_WITH = {
  slint: {
    name: 'Slint',
    href: 'https://slint.dev',
    src: '/third-party/MadeWithSlint-logo-dark.svg',
    alt: 'Made with Slint',
    width: 212,
    height: 97,
  },
} as const

export type BuiltWithKey = keyof typeof BUILT_WITH

export default function BuiltWith({ items }: { items: readonly BuiltWithKey[] }) {
  if (items.length === 0) return null
  return (
    <section
      aria-label="Built with"
      data-built-with=""
      className="mt-12 flex items-center justify-center gap-4 border-t border-white/8 pt-6 sm:justify-start"
    >
      <h2 className="text-xs font-bold uppercase tracking-widest text-slate-450">Built with</h2>
      <ul className="flex items-center gap-4">
        {items.map((key) => {
          const item = BUILT_WITH[key]
          return (
            <li key={key}>
              <a
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="-m-1 block rounded-full p-1 transition-transform hover:scale-[1.03] motion-reduce:transition-none"
              >
                <Image
                  src={item.src}
                  alt={item.alt}
                  width={item.width}
                  height={item.height}
                  unoptimized
                  className="h-11 w-auto"
                />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
