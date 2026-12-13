import type { CardBrand } from '@/lib/card'
import type { QrSvg } from '@/lib/qr'

/** The brand's mark on a tile in the ink, filling a code's hole but for half a module of white round it. */
function QrLogo({ at, size, mark, ink }: { at: number; size: number; mark: CardBrand['mark']; ink: string }) {
  const tile = size - 1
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
export default function QrCode({ qr, label, brand }: { qr: QrSvg; label: string; brand: Pick<CardBrand, 'mark' | 'app'> }) {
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
      {qr.hole && <QrLogo at={qr.hole.at} size={qr.hole.size} mark={brand.mark} ink={ink} />}
    </svg>
  )
}
