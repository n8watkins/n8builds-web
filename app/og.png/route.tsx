import { dataUrl, shareCard } from '@/lib/family-card'
import { readPublicFile } from '@/lib/publicFile'

// The site-wide share card: /og.png (DEFAULT_PREVIEW in lib/seo.ts). The
// n8builds family layout every app's card uses: the name, the accent line,
// one body line and the n8builds.dev mark, with the apps' icons on the right.

export const dynamic = 'force-static'

const APPS = [
  ['scribe.png', 'image/png'],
  ['feelium-tile.svg', 'image/svg+xml'],
  ['p-tile.svg', 'image/svg+xml'],
  ['fitflow7.svg', 'image/svg+xml'],
  ['openping.svg', 'image/svg+xml'],
  ['portfoliorank.svg', 'image/svg+xml'],
  ['keysready.svg', 'image/svg+xml'],
  ['whoami.svg', 'image/svg+xml'],
  ['cutelyaskme.png', 'image/png'],
] as const

export async function GET() {
  // Inter (OFL, public/og/Inter-LICENSE.txt), the tab icon and the app icons, from public/.
  const [medium, extraBold, n8, ...icons] = await Promise.all([
    readPublicFile('/og/Inter-Medium.ttf'),
    readPublicFile('/og/Inter-ExtraBold.ttf'),
    readPublicFile('/tab/n8-icon-192.png'),
    ...APPS.map(([file]) => readPublicFile(`/og/apps/${file}`)),
  ])
  const n8Icon = dataUrl(n8, 'image/png')

  return shareCard({
    colors: {
      bg: '#050812',
      bgImage: 'radial-gradient(circle at 85% 40%, rgba(34,211,238,0.16), rgba(5,8,18,0) 55%)',
      ink: '#f8fafc',
      muted: '#94a3b8',
      body: '#b6c3d6',
      accent: '#22d3ee',
    },
    font: 'Inter',
    fonts: [
      { name: 'Inter', data: medium, weight: 500 },
      { name: 'Inter', data: extraBold, weight: 800 },
    ],
    logo: n8Icon,
    n8Icon,
    host: 'Public builder lab',
    name: 'n8builds',
    subheader: 'Think big. Ship fast.',
    tagline: 'Apps, AI tools and the build logs behind them.',
    visual: <AppShelf icons={icons.map((bytes, i) => dataUrl(bytes, APPS[i][1]))} />,
  })
}

/** The lab's apps, three by three. */
function AppShelf({ icons }: { icons: string[] }) {
  const tile = 150
  const gap = 26
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap, position: 'absolute', left: 676, top: 62, width: tile * 3 + gap * 2 }}>
      {icons.map((src, i) => (
        <div
          key={i}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: tile,
            height: tile,
            borderRadius: 34,
            overflow: 'hidden',
            background: '#0d1424',
            border: '1.5px solid #1e2a44',
            boxShadow: '0 18px 40px rgba(0,0,0,0.45)',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser */}
          <img src={src} width={tile - 2} height={tile - 2} alt="" style={{ borderRadius: 33 }} />
        </div>
      ))}
    </div>
  )
}
