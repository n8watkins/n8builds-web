// Generates the site's tab and app icons from the brand mark.
// Run: node scripts/gen-brand-icons.mjs
//
// The master is public/brand/n8-mark.png: the lowercase "n8" (white "n",
// blue "8") on a transparent background, trimmed to its edges. The navbar
// and footer show it as it is; every square icon puts it on the dark navy
// rounded tile below. dev-portfolio runs a copy of this script with its own
// ICONS list, so both sites' icons come out the same.
import { writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const MASTER = 'public/brand/n8-mark.png'

// [path, size, style]: 'tile' is the rounded tile with a faint sky edge
// (tabs, Android, cards); 'full' fills the square edge to edge, for Apple's
// touch icon (iOS rounds the corners itself, so a tile would get a black rim).
const ICONS = [
  ['public/tab/n8-icon.png', 512, 'tile'],
  ['public/tab/n8-icon-192.png', 192, 'tile'],
  ['public/tab/apple-icon.png', 180, 'full'],
]

// The mark's width as a share of the icon: large enough to read at 16px,
// clear of the tile's rounded corners.
const MARK = { tile: 0.86, full: 0.78 }

const background = (size, style) => {
  const edge = style === 'tile' ? Math.max(1, size / 64) : 0
  const inset = edge / 2
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0d1a33"/>
      <stop offset="1" stop-color="#060b18"/>
    </linearGradient>
  </defs>
  <rect x="${inset}" y="${inset}" width="${size - edge}" height="${size - edge}"
    rx="${style === 'tile' ? size * 0.22 : 0}" fill="url(#g)"
    ${edge ? `stroke="rgba(56,189,248,0.35)" stroke-width="${edge}"` : ''}/>
</svg>`)
}

for (const [path, size, style] of ICONS) {
  const mark = await sharp(MASTER)
    .resize({ width: Math.round(size * MARK[style]), kernel: 'lanczos3' })
    .toBuffer({ resolveWithObject: true })
  await sharp(background(size, style))
    .composite([
      {
        input: mark.data,
        left: Math.round((size - mark.info.width) / 2),
        top: Math.round((size - mark.info.height) / 2),
      },
    ])
    .png({ compressionLevel: 9 })
    .toFile(path)
  console.log(`wrote ${path} (${size}px, ${style})`)
}

// /favicon.ico, which browsers, feed readers and search engines ask for by name
// whatever the page says. An .ico is a small directory of images; PNGs are allowed.
const ICO_SIZES = [16, 32, 48]
const pngs = await Promise.all(ICO_SIZES.map((size) => sharp('public/tab/n8-icon-192.png').resize(size, size, { kernel: 'lanczos3' }).png({ compressionLevel: 9 }).toBuffer()))
const directory = Buffer.alloc(6 + 16 * pngs.length)
directory.writeUInt16LE(1, 2) // an icon, not a cursor
directory.writeUInt16LE(pngs.length, 4)
let offset = directory.length
pngs.forEach((png, i) => {
  const at = 6 + 16 * i
  directory.writeUInt8(ICO_SIZES[i], at)
  directory.writeUInt8(ICO_SIZES[i], at + 1)
  directory.writeUInt16LE(1, at + 4) // color planes
  directory.writeUInt16LE(32, at + 6) // bits per pixel
  directory.writeUInt32LE(png.length, at + 8)
  directory.writeUInt32LE(offset, at + 12)
  offset += png.length
})
await writeFile('public/favicon.ico', Buffer.concat([directory, ...pngs]))
console.log(`wrote public/favicon.ico (${ICO_SIZES.join(', ')}px)`)
