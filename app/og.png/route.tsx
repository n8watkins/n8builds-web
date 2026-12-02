import { dataUrl, shareCard } from '@/lib/family-card'
import { readPublicFile } from '@/lib/publicFile'
import { shareApps, type ShareApp } from '@/lib/share-apps'

// The site-wide share card: /og.png (DEFAULT_PREVIEW in lib/seo.ts). The
// n8builds family layout every app's card uses: the name, the accent line,
// one body line and the n8builds.dev mark, with the apps' icons on the right.
// The apps come from the site's own data (lib/share-apps.ts), so a retired
// or new app changes the card without anyone editing it.

export const dynamic = 'force-static'

const mimeOf = (path: string) => (path.endsWith('.svg') ? 'image/svg+xml' : 'image/png')

export async function GET() {
  const apps = shareApps().filter((a): a is ShareApp & { mark: string } => Boolean(a.mark))
  // Inter (OFL, public/og/Inter-LICENSE.txt), the tab icon and the app icons, from public/.
  const [medium, extraBold, n8, ...icons] = await Promise.all([
    readPublicFile('/og/Inter-Medium.ttf'),
    readPublicFile('/og/Inter-ExtraBold.ttf'),
    readPublicFile('/tab/n8-icon-192.png'),
    ...apps.map((a) => readPublicFile(a.mark)),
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
    visual: <AppShelf icons={icons.map((bytes, i) => ({ src: dataUrl(bytes, mimeOf(apps[i].mark)), zoom: apps[i].zoom ?? 1 }))} />,
  })
}

/** The lab's apps in a grid, four across, centered in the right half. */
function AppShelf({ icons }: { icons: { src: string; zoom: number }[] }) {
  const columns = icons.length > 9 ? 4 : 3
  const rows = Math.ceil(icons.length / columns)
  const tile = columns === 4 ? 112 : 150
  const gap = columns === 4 ? 18 : 26
  const width = tile * columns + gap * (columns - 1)
  const height = tile * rows + gap * (rows - 1)
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap,
        position: 'absolute',
        left: 628 + Math.round((572 - width) / 2),
        top: Math.round((630 - height) / 2),
        width,
      }}
    >
      {icons.map(({ src, zoom }, i) => (
        <div
          key={i}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: tile,
            height: tile,
            borderRadius: Math.round(tile * 0.23),
            overflow: 'hidden',
            background: '#0d1424',
            border: '1.5px solid #1e2a44',
            boxShadow: '0 18px 40px rgba(0,0,0,0.45)',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser */}
          <img src={src} width={tile - 2} height={tile - 2} alt="" style={{ borderRadius: Math.round(tile * 0.22), transform: `scale(${zoom})` }} />
        </div>
      ))}
    </div>
  )
}
