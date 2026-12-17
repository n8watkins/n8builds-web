import type { CardBrand } from '@/lib/card'
import type { QrSvg } from '@/lib/qr'

/** The brand's mark on a tile in the ink, filling a code's hole but for half a module of white round it. */
function QrLogo({ at, size, mark, ink, picture }: { at: number; size: number; mark: CardBrand['mark']; ink: string; picture: boolean }) {
  const tile = size - 1
  // A picture with its own background (the Tech for Pros icon) is a rounded square inside the ink tile, not a mark on it.
  if (picture) {
    const side = tile * 0.8
    const x = at + 0.5 + (tile - side) / 2
    const y = x
    const clip = `qr-logo-clip-${at}`
    return (
      <g>
        <rect x={at + 0.5} y={at + 0.5} width={tile} height={tile} rx={tile * 0.24} fill={ink} />
        <clipPath id={clip}>
          <rect x={x} y={y} width={side} height={side} rx={side * 0.2} />
        </clipPath>
        <image href={mark.src} x={x} y={y} width={side} height={side} clipPath={`url(#${clip})`} />
      </g>
    )
  }
  const width = tile * 0.68
  const height = (width * mark.height) / mark.width
  return (
    <g>
      <rect x={at + 0.5} y={at + 0.5} width={tile} height={tile} rx={tile * 0.24} fill={ink} />
      <image href={mark.src} x={at + 0.5 + (tile - width) / 2} y={at + 0.5 + (tile - height) / 2} width={width} height={height} />
    </g>
  )
}

/**
 * A QR code as the card draws it (scripts/card-pdf.mjs draws the same): modules
 * in the brand's dark ink (its theme color) on white with the quiet zone,
 * rounded corner eyes and the brand's mark in the hole lib/qr.ts leaves for it.
 * No colored or inverted modules: those are what make phone cameras fail.
 */
export default function QrCode({
  qr,
  label,
  brand,
  logo,
}: {
  qr: QrSvg
  label: string
  brand: Pick<CardBrand, 'mark' | 'app'>
  /** Another picture for the hole (a square with its own background) instead of the brand's mark. */
  logo?: CardBrand['mark']
}) {
  const ink = brand.app.themeColor
  return (
    <svg viewBox={`0 0 ${qr.size} ${qr.size}`} role="img" aria-label={label} className="block h-auto w-full">
      <rect width={qr.size} height={qr.size} fill="#fff" />
      <path d={qr.path} fill={ink} shapeRendering="crispEdges" />
      {/* The three corner eyes, rounded: a ring one module thick round a 3x3 center. */}
      {qr.eyes.map(([x, y]) => (
        <g key={`${x},${y}`}>
          <rect x={x + 0.5} y={y + 0.5} width={6} height={6} rx={1.7} fill="none" stroke={ink} strokeWidth={1} />
          <rect x={x + 2} y={y + 2} width={3} height={3} rx={0.9} fill={ink} />
        </g>
      ))}
      {qr.hole && <QrLogo at={qr.hole.at} size={qr.hole.size} mark={logo ?? brand.mark} ink={ink} picture={!!logo} />}
    </svg>
  )
}
