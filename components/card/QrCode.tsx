import type { QrSvg } from '@/lib/qr'

// The site's dark blue (--color-darkBlue), for the codes' modules.
const INK = '#050812'
// The n8 mark's own proportions (public/brand/n8-mark.png, 1086 x 826).
const MARK_RATIO = 826 / 1086

/** The n8 mark on a dark rounded tile, filling a code's hole but for half a module of white round it. */
function QrLogo({ at, size }: { at: number; size: number }) {
  const tile = size - 1
  const width = tile * 0.68
  const height = width * MARK_RATIO
  return (
    <g>
      <rect x={at + 0.5} y={at + 0.5} width={tile} height={tile} rx={tile * 0.24} fill={INK} />
      <image href="/brand/n8-mark.png" x={at + 0.5 + (tile - width) / 2} y={at + 0.5 + (tile - height) / 2} width={width} height={height} />
    </g>
  )
}

/**
 * A QR code as the card draws it (scripts/card-pdf.mjs draws the same): dark
 * navy modules on white with the quiet zone, rounded corner eyes and the n8
 * mark in the hole lib/qr.ts leaves for it. No colored or inverted modules:
 * those are what make phone cameras fail.
 */
export default function QrCode({ qr, label }: { qr: QrSvg; label: string }) {
  return (
    <svg viewBox={`0 0 ${qr.size} ${qr.size}`} role="img" aria-label={label} className="block h-auto w-full">
      <rect width={qr.size} height={qr.size} fill="#fff" />
      <path d={qr.path} fill={INK} shapeRendering="crispEdges" />
      {/* The three corner eyes, rounded: a ring one module thick round a 3x3 center. */}
      {qr.eyes.map(([x, y]) => (
        <g key={`${x},${y}`}>
          <rect x={x + 0.5} y={y + 0.5} width={6} height={6} rx={1.7} fill="none" stroke={INK} strokeWidth={1} />
          <rect x={x + 2} y={y + 2} width={3} height={3} rx={0.9} fill={INK} />
        </g>
      ))}
      {qr.hole && <QrLogo at={qr.hole.at} size={qr.hole.size} />}
    </svg>
  )
}
