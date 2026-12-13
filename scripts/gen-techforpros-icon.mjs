// Makes the site's small Tech for Pros icons from the owner's 1254px master
// ("logo -blue background.png", kept in the techforpros.com repo, not here):
//   node scripts/gen-techforpros-icon.mjs "<path to the master>"
// Writes public/brands/techforpros.webp (the full square, 256px). Corners are
// rounded in CSS, not baked in. The auto-reply email's tile is made from the full square by
// scripts/gen-email-icons.mjs.
import sharp from 'sharp'

const master = process.argv[2]
if (!master) throw new Error('Usage: node scripts/gen-techforpros-icon.mjs <master png>')

await sharp(master).resize(256, 256).webp({ quality: 88 }).toFile('public/brands/techforpros.webp')
console.log('wrote public/brands/techforpros.webp')
